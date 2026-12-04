"""Split the generated walk cycle with the idle scale, anchor and palette."""
import json
from bisect import bisect_left
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
FOLDER = ROOT / 'assets/characters/white-fox-miko/walk-v1'
DURATIONS = [120] * 8
seed = Image.open(FOLDER.parent / 'idle-v1/generated-source.png').convert('RGBA').resize(
    (256, 384), Image.Resampling.NEAREST)
seed.putalpha(seed.getchannel('A').point(lambda value: 255 if value >= 128 else 0))
opaque_colors = [pixel[:3] for pixel in seed.getdata() if pixel[3]]
swatch = Image.new('RGB', (len(opaque_colors), 1))
swatch.putdata(opaque_colors)
palette = swatch.quantize(colors=128, method=Image.Quantize.MEDIANCUT)
reference_histograms = [channel.histogram(seed.getchannel('A')) for channel in seed.split()[:3]]
source = Image.open(FOLDER / 'generated-source.png').convert('RGBA')
assert source.size == (1536, 1024), source.size
frames = []
for index in range(8):
    left, top = (index % 4) * 384 + 64, (index // 4) * 512 + 96
    frame = source.crop((left, top, left + 256, top + 384))
    alpha = frame.getchannel('A').point(lambda value: 255 if value >= 128 else 0)
    frame.putalpha(alpha)
    # A one-source-pixel floor discrepancy in the second row: translate, never rescale.
    bottom = frame.getbbox()[3]
    assert bottom in (374, 375), (index, frame.getbbox())
    grounded = Image.new('RGBA', frame.size)
    grounded.alpha_composite(frame, (0, 375 - bottom))
    frame = grounded
    alpha = frame.getchannel('A')
    channels = []
    for channel, reference_histogram in zip(frame.split()[:3], reference_histograms):
        cumulative, count = [], 0
        for frequency in reference_histogram:
            count += frequency
            cumulative.append(count)
        reference_total = count
        histogram = channel.histogram(alpha)
        total, count, lookup = sum(histogram), 0, []
        for frequency in histogram:
            count += frequency
            rank = (count - frequency / 2) / total
            lookup.append(min(255, bisect_left(cumulative, rank * reference_total)))
        channels.append(channel.point(lookup))
    frame = Image.merge('RGB', tuple(channels)).quantize(palette=palette, dither=Image.Dither.NONE).convert('RGB')
    frame.putalpha(alpha)
    frame.save(FOLDER / f'walk-{index + 1:02}.png')
    frames.append(frame)

sheet = Image.new('RGBA', (256 * 8, 384))
contact = Image.new('RGBA', (256 * 4, 384 * 2), '#28283e')
previews, backgrounds = [], []
for index, frame in enumerate(frames):
    sheet.alpha_composite(frame, (index * 256, 0))
    contact.alpha_composite(frame, ((index % 4) * 256, (index // 4) * 384))
    preview = frame.resize((512, 768), Image.Resampling.NEAREST)
    previews.append(preview)
    background = Image.new('RGBA', preview.size, '#28283e')
    background.alpha_composite(preview)
    backgrounds.append(background.convert('RGB'))
sheet.save(FOLDER / 'walk-right-sheet.png')
contact.save(FOLDER / 'walk-right-contact.png')
previews[0].save(FOLDER / 'walk-right-preview.png', save_all=True, append_images=previews[1:],
                 duration=DURATIONS, loop=0, disposal=2)
gif_palette = contact.convert('RGB').quantize(colors=256)
gif_frames = [frame.quantize(palette=gif_palette, dither=Image.Dither.NONE) for frame in backgrounds]
gif_frames[0].save(FOLDER / 'walk-right-preview.gif', save_all=True, append_images=gif_frames[1:],
                   duration=DURATIONS, loop=0, disposal=2)
metadata = {
    'image': 'walk-right-sheet.png', 'frameWidth': 256, 'frameHeight': 384,
    'frameCount': 8, 'columns': 8, 'anchor': [125, 375], 'silhouetteHeight': 335,
    'visibleHeight': 68, 'facing': 'right', 'loop': True, 'duration': sum(DURATIONS),
    'paletteColors': 128, 'colorReference': '../idle-v1/generated-source.png',
    'colorNormalization': 'opaque RGB histogram matching, shared reference palette, no dithering',
    'previewSpeed': 25,
    'frames': [{'index': index, 'duration': duration} for index, duration in enumerate(DURATIONS)],
}
(FOLDER / 'walk-right.json').write_text(json.dumps(metadata, indent=2) + '\n', encoding='utf-8')
print(json.dumps({'frames': len(frames), 'duration': sum(DURATIONS), 'bounds': [frame.getbbox() for frame in frames]}))
