"""Build the locally served audio assets from the CC0 sources in AUDIO.md."""

import argparse
import re
import subprocess
import wave
from pathlib import Path

import numpy as np


RATE = 44100
OUT = Path(__file__).resolve().parents[1] / "public" / "audio"


def frames(seconds):
    return round(seconds * RATE)


def amplitude(db):
    return 10 ** (db / 20)


def edge_fade(samples, attack, release):
    output = samples.copy()
    for count, start in ((frames(attack), True), (frames(release), False)):
        count = min(count, len(output))
        if count < 2:
            continue
        ramp = np.linspace(0, 1, count, dtype=np.float32)[:, None]
        if start:
            output[:count] *= ramp
        else:
            output[-count:] *= ramp[::-1]
    return output


def balance(samples, peak_db, rms_db):
    peak = float(np.max(np.abs(samples)))
    if not peak:
        raise ValueError("Empty audio selection")
    active = samples[np.abs(samples) > peak * .08]
    rms = float(np.sqrt(np.mean(active ** 2)))
    gain = min(amplitude(peak_db) / peak, amplitude(rms_db) / rms)
    return samples * gain


def layer_mix(*layers):
    length = max(frames(offset) + len(data) for data, offset, gain in layers)
    mix = np.zeros((length, 1), dtype=np.float32)
    for data, offset, gain in layers:
        start = frames(offset)
        mix[start:start + len(data)] += data * gain
    return mix


class AudioBuild:
    def __init__(self, stage, ffmpeg):
        self.stage = stage
        self.ffmpeg = ffmpeg

    def run(self, *arguments, data=None):
        return subprocess.run(
            [self.ffmpeg, "-hide_banner", "-nostdin", *map(str, arguments)],
            input=data, capture_output=True, check=True,
        )

    def decode(self, name, eq, *, start=0, duration=None, channels=1):
        path = self.stage / name
        if not path.is_file():
            raise FileNotFoundError(path)
        limit = ("-t", duration) if duration else ()
        pcm = self.run(
            "-loglevel", "error", "-ss", start, "-i", path, *limit, "-af", eq,
            "-ar", RATE, "-ac", channels, "-c:a", "pcm_f32le", "-f", "f32le", "pipe:1"
        ).stdout
        return np.frombuffer(pcm, dtype="<f4").reshape(-1, channels)

    def take(self, name, eq, length, *, pre=.014, search=.095, threshold=.12):
        data = self.decode(name, eq)
        block = frames(.004)
        usable = data[:len(data) // block * block].reshape(-1, block)
        envelope = np.sqrt(np.mean(usable ** 2, axis=1))
        peak = int(np.argmax(envelope))
        scan = max(0, peak - frames(search) // block)
        onset = scan + int(np.flatnonzero(envelope[scan:peak + 1] >= envelope[peak] * threshold)[0])
        start = max(0, onset * block - frames(pre))
        return edge_fade(data[start:start + frames(length)], .002, min(.055, length * .25))

    def save(self, name, samples, peak_db, rms_db):
        data = balance(samples, peak_db, rms_db)
        with wave.open(str(OUT / (name + ".wav")), "wb") as clip:
            clip.setparams((data.shape[1], 2, RATE, 0, "NONE", "not compressed"))
            clip.writeframes(np.rint(data * 32767).astype("<i2").tobytes())

    def loop(self, name, source, eq, duration, seam, target_lufs, peak_limit, *, start=0):
        data = self.decode(source, eq, start=start, duration=duration, channels=2)
        count = frames(seam)
        ramp = np.linspace(0, 1, count, endpoint=False, dtype=np.float32)[:, None]
        wrap = data[-count:] * (1 - ramp) + data[:count] * ramp
        data = np.concatenate((data[count:-count], wrap))
        input_flags = ("-f", "f32le", "-ar", RATE, "-ac", 2, "-i", "pipe:0")
        levels = self.run(*input_flags, "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-",
                          data=data.astype("<f4").tobytes()).stderr.decode()
        lufs = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", levels)[-1])
        peak = float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", levels)[-1])
        data = (data * amplitude(min(target_lufs - lufs, peak_limit - peak))).astype("<f4").tobytes()
        self.run("-loglevel", "error", "-y", *input_flags, "-c:a", "libvorbis", "-q:a", 4,
                 OUT / (name + ".ogg"), data=data)
        self.run("-loglevel", "error", "-y", *input_flags, "-c:a", "libmp3lame", "-q:a", 4,
                 OUT / (name + ".mp3"), data=data)

    def build(self):
        def steps(code):
            return f"steps/Fantozzi-footsteps/flac/Fantozzi-{code}.flac"

        def towel(index):
            return f"towel/wet_towel_on_floor/wet_towel_on_floor-{index:02}.flac"

        def hit(index):
            return f"hits/hits/hit{index:02}.mp3.flac"

        def wet(index):
            return f"wet/impsplat/impactsplat{index:02}.mp3.flac"

        def cloth(start, duration, eq="highpass=f=300,lowpass=f=6000"):
            return edge_fade(self.decode("cloth.ogg", eq, start=start, duration=duration), .012, .057)

        step_eq = "highpass=f=95,lowpass=f=6800"
        low_eq = "aresample=44100,asetrate=34900,highpass=f=45,lowpass=f=270,equalizer=f=115:t=q:w=1:g=3"
        for i, step in enumerate(("SandL1", "SandR1", "SandL2", "SandR3"), 1):
            self.save(f"footstep-{i}", self.take(steps(step), step_eq, .144), -12, -22)

        for i, (step, rustle, body) in enumerate(zip(
            ("StoneL1", "StoneR2", "StoneL3"), (2.31, 4.01, 6.61), (3, 7, 10)
        ), 1):
            ground = balance(self.take(steps(step), step_eq, .154), -8, -17)
            sleeve = balance(cloth(rustle, .22), -9, -18)
            leap = layer_mix((ground, 0, .48), (sleeve, .023, .86))
            self.save(f"jump-{i}", leap, -11, -20)

            thud = balance(self.take(towel(body), low_eq, .23), -8, -17)
            grit = balance(self.take(steps(("SandR2", "SandL3", "SandR1")[i - 1]), step_eq, .16), -9, -18)
            landing = layer_mix((ground, 0, 1), (thud, .012, .92), (grit, .042, .55))
            self.save(f"land-{i}", landing, -8.5, -18)

        for i, choice in enumerate((18, 25, 27, 36), 1):
            air = self.take(f"bamboo/swosh-{choice:02}.flac",
                            "highpass=f=125,lowpass=f=8500,equalizer=f=2100:t=q:w=1.1:g=1.8",
                            .28, pre=.021, threshold=.10)
            self.save(f"swing-{i}", air, -8, -19)

        for i, (edge, body, tail) in enumerate(zip((9, 10, 14), (3, 7, 10), (3, 7, 8)), 1):
            self.save(f"hit-edge-{i}", self.take(hit(edge), "highpass=f=360,lowpass=f=8200", .105), -8, -18)
            self.save(f"hit-body-{i}", self.take(towel(body), low_eq, .19), -10, -17)
            self.save(f"hit-tail-{i}", self.take(wet(tail), "highpass=f=360,lowpass=f=5500", .275), -14, -22)

        for i, (edge, body, rustle) in enumerate(zip((6, 12, 18), (1, 4, 8), (7.10, 11.36, 13.61)), 1):
            self.save(f"hurt-edge-{i}", self.take(hit(edge), "highpass=f=210,lowpass=f=5400", .123), -8, -18)
            self.save(f"hurt-body-{i}", self.take(towel(body), low_eq, .228), -9, -16)
            self.save(f"hurt-tail-{i}", cloth(rustle, .29), -14, -22)

        for i, (squelch, thud, rustle) in enumerate(zip((4, 7), (9, 11), (16.50, 16.88)), 1):
            soft = self.take(wet(squelch), "highpass=f=160,lowpass=f=3200", .24)
            self.save(f"wind-{i}", edge_fade(soft[::-1], .036, .04), -15, -24)
            self.save(f"slime-land-{i}", soft, -13, -22)
            collapse = self.take(towel(thud), "highpass=f=65,lowpass=f=1700", .35)
            down = layer_mix((balance(collapse, -9, -18), 0, .92), (balance(cloth(rustle, .33), -12, -20), .084, .85))
            self.save(f"death-{i}", down, -10, -19)

        for i, name in enumerate(("Clic04", "Clic05", "button02"), 1):
            click = self.take(f"buttons/buttons_and_clicks/{name}.mp3.flac", "highpass=f=180,lowpass=f=6100", .11, pre=.005)
            self.save(f"click-{i}", click, -12, -22)

        win = self.decode("piano.wav", "highpass=f=145,lowpass=f=8500", start=1.12, duration=2.15, channels=2)
        self.save("clear-1", edge_fade(win, .035, .81), -9, -18)
        self.loop("shrine-forest", "forest.mp3", "highpass=f=75,lowpass=f=9200", 44.6, 1.35, -24.5, -6)
        self.loop("shrine-piano", "piano.wav", "highpass=f=43,lowpass=f=14000", 106, 2.6, -20, -4, start=.4)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, required=True, help="Extracted CC0 archives and source tracks")
    parser.add_argument("--ffmpeg", default="ffmpeg")
    args = parser.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    AudioBuild(args.input, args.ffmpeg).build()
    print(f"Prepared WAV and loop assets in {OUT}")


if __name__ == "__main__":
    main()
