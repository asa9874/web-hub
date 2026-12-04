import Phaser from 'phaser';
import { BUSES, CUES, DEFAULT_LEVELS, LOOPS, LOOP_IDS, MAX_SHOT_VOICES, clipKey } from './catalog';
import type { Bus, Cue, CueId, LoopId } from './catalog';

const MASTER_GAIN = .60;
const LEVELS_KEY = 'moon-ink-audio-levels';
const { COMPLETE, STOP } = Phaser.Sound.Events;

type PlayOptions = { variant?: number; pan?: number; strength?: number; heavy?: boolean };
type Voice = { sound: Phaser.Sound.BaseSound; bus: Bus; gain: number };
type Shot = { cue: CueId; priority: number; voices: Set<Voice> };

export function preloadAudio(scene: Phaser.Scene) {
  const audio = import.meta.env.BASE_URL + 'audio/';
  const queued = new Set<string>();
  for (const cue of Object.values(CUES)) {
    for (let variant = 1; variant <= cue.count; variant++) {
      for (const layer of cue.layers) {
        const key = clipKey(layer, variant);
        if (!queued.has(key) && !scene.cache.audio.exists(key)) {
          queued.add(key);
          scene.load.audio(key, audio + key + '.wav');
        }
      }
    }
  }
  for (const loop of Object.values(LOOPS)) {
    if (!scene.cache.audio.exists(loop.file)) {
      scene.load.audio(loop.file, [audio + loop.file + '.ogg', audio + loop.file + '.mp3']);
    }
  }
}

function loadLevels(): Record<Bus, number> {
  const levels = { ...DEFAULT_LEVELS };
  try {
    const saved = JSON.parse(localStorage.getItem(LEVELS_KEY) ?? '{}') as Partial<Record<Bus, unknown>>;
    for (const bus of BUSES) {
      const level = saved?.[bus];
      if (typeof level === 'number' && Number.isFinite(level)) levels[bus] = Phaser.Math.Clamp(level, 0, 1);
    }
  } catch {
    // Audio remains usable when storage is disabled or contains invalid data.
  }
  return levels;
}

export class SFXManager {
  private readonly levels = loadLevels();
  private readonly shots = new Set<Shot>();
  private readonly loops = new Map<LoopId, Voice>();
  private readonly lastPlayed = new Map<CueId, number>();
  private readonly lastVariant = new Map<CueId, number>();
  private readonly buses = new Map<Bus, GainNode>();
  private readonly webAudio?: Phaser.Sound.WebAudioSoundManager;
  private readonly musicDuck?: GainNode;
  private muted = false;
  private duckUntil = 0;
  private resuming?: Promise<boolean>;

  constructor(
    private readonly manager: Phaser.Sound.BaseSoundManager,
    private readonly cache: Phaser.Cache.BaseCache,
  ) {
    manager.volume = MASTER_GAIN;
    if (!(manager instanceof Phaser.Sound.WebAudioSoundManager)) return;

    this.webAudio = manager;
    const { context } = manager;
    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -10;
    compressor.knee.value = 5;
    compressor.ratio.value = 6;
    compressor.attack.value = .003;
    compressor.release.value = .14;
    compressor.connect(manager.destination);

    this.musicDuck = context.createGain();
    this.musicDuck.connect(compressor);
    for (const bus of BUSES) {
      const node = context.createGain();
      node.gain.value = this.busGain(bus);
      node.connect(bus === 'music' ? this.musicDuck : compressor);
      this.buses.set(bus, node);
    }
  }

  unlock(): Promise<boolean> {
    if (!this.webAudio) return Promise.resolve(!(this.manager instanceof Phaser.Sound.NoAudioSoundManager));
    if (this.webAudio.context.state === 'running') return Promise.resolve(true);
    if (this.resuming) return this.resuming;
    this.resuming = this.webAudio.context.resume()
      .then(() => true, () => false)
      .finally(() => { this.resuming = undefined; });
    return this.resuming;
  }

  toggleMute() {
    this.muted = !this.muted;
    this.manager.mute = this.muted;
    return this.muted;
  }

  getLevel(bus: Bus) {
    return this.levels[bus];
  }

  setLevel(bus: Bus, value: number) {
    this.levels[bus] = Phaser.Math.Clamp(value, 0, 1);
    const gain = this.buses.get(bus)?.gain;
    if (gain && this.webAudio) {
      const now = this.webAudio.context.currentTime;
      const current = gain.value;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(current, now);
      gain.linearRampToValueAtTime(this.busGain(bus), now + .028);
      return;
    }
    for (const shot of this.shots) {
      for (const voice of shot.voices) this.updateFallback(voice, bus);
    }
    for (const voice of this.loops.values()) this.updateFallback(voice, bus);
  }

  saveLevels() {
    try { localStorage.setItem(LEVELS_KEY, JSON.stringify(this.levels)); } catch { /* Private storage. */ }
  }

  get activeVoices() {
    let count = this.loops.size;
    for (const shot of this.shots) count += shot.voices.size;
    return count;
  }

  play(id: CueId, options: PlayOptions = {}): number | undefined {
    const cue: Cue = CUES[id];
    const now = performance.now();
    if (this.muted || now - (this.lastPlayed.get(id) ?? -Infinity) < cue.cooldown) return;
    if ([...this.shots].filter(shot => shot.cue === id).length >= cue.limit) return;

    const fixed = options.variant !== undefined;
    const variant = options.variant ?? this.pickVariant(id, cue.count);
    if (variant < 1 || variant > cue.count || !Number.isInteger(variant)) return;
    if (cue.layers.some(layer => !this.cache.exists(clipKey(layer, variant)))) return;

    const priority = cue.priority + (options.heavy ? 1 : 0);
    if (!this.reserve(cue.layers.length, priority)) return;
    const shot: Shot = { cue: id, priority, voices: new Set() };
    this.shots.add(shot);
    const jitter = fixed ? 1 : 10 ** (Phaser.Math.FloatBetween(-.85, .85) / 20);
    const pitch = fixed ? 0 : Phaser.Math.Between(-cue.pitch, cue.pitch);
    const strength = options.strength ?? 1;
    for (const layer of cue.layers) {
      const heavyBoost = options.heavy ? (layer.body ? 1.32 : 1.10) : 1;
      const voice = this.makeVoice(clipKey(layer, variant), cue.bus, layer.gain * strength * jitter * heavyBoost);
      shot.voices.add(voice);
      const release = () => {
        if (!shot.voices.delete(voice)) return;
        voice.sound.destroy();
        if (!shot.voices.size) this.shots.delete(shot);
      };
      voice.sound.once(COMPLETE, release).once(STOP, release);
      if (!voice.sound.play({
        volume: this.voiceGain(voice),
        detune: pitch - (options.heavy ? 38 : 0),
        pan: options.pan ?? 0,
        delay: layer.delay ?? 0,
      })) release();
    }
    if (!shot.voices.size) return;
    this.lastPlayed.set(id, now);
    this.lastVariant.set(id, variant);
    if (options.heavy || id === 'hurt' || id === 'clear') this.duckMusic(id === 'clear' ? .85 : .19);
    return variant;
  }

  startLoop(id: LoopId): boolean {
    if (this.loops.has(id)) return true;
    const loop = LOOPS[id];
    if (!this.cache.exists(loop.file)) return false;
    const voice = this.makeVoice(loop.file, id, loop.gain);
    if (!voice.sound.play({ volume: this.voiceGain(voice), loop: true })) {
      voice.sound.destroy();
      return false;
    }
    this.loops.set(id, voice);
    return true;
  }

  stopLoop(id: LoopId) {
    this.loops.get(id)?.sound.destroy();
    this.loops.delete(id);
  }

  stopEffects() {
    for (const shot of this.shots) this.stopShot(shot);
    this.lastPlayed.clear();
  }

  stopAll() {
    this.stopEffects();
    for (const id of LOOP_IDS) this.stopLoop(id);
  }

  private makeVoice(key: string, bus: Bus, gain: number): Voice {
    const sound = this.manager.add(key);
    const node = this.buses.get(bus);
    if (node && this.webAudio && sound instanceof Phaser.Sound.WebAudioSound) {
      const output = sound.pannerNode ?? sound.spatialNode ?? sound.volumeNode;
      output.disconnect(this.webAudio.destination);
      output.connect(node);
    }
    return { sound, bus, gain };
  }

  private pickVariant(id: CueId, count: number) {
    const previous = this.lastVariant.get(id);
    if (!previous || count === 1) return Phaser.Math.Between(1, count);
    const index = Phaser.Math.Between(1, count - 1);
    return index >= previous ? index + 1 : index;
  }

  private reserve(needed: number, priority: number) {
    let available = MAX_SHOT_VOICES - (this.activeVoices - this.loops.size);
    if (available >= needed) return true;

    const candidates = [...this.shots].filter(shot => shot.priority < priority)
      .sort((a, b) => a.priority - b.priority);
    if (available + candidates.reduce((total, shot) => total + shot.voices.size, 0) < needed) return false;
    for (const shot of candidates) {
      available += shot.voices.size;
      this.stopShot(shot);
      if (available >= needed) break;
    }
    return true;
  }

  private stopShot(shot: Shot) {
    this.shots.delete(shot);
    const voices = [...shot.voices];
    shot.voices.clear();
    for (const voice of voices) voice.sound.destroy();
  }

  private duckMusic(hold: number) {
    if (!this.musicDuck || !this.webAudio) return;
    const now = this.webAudio.context.currentTime;
    const gain = this.musicDuck.gain;
    this.duckUntil = Math.max(this.duckUntil, now + hold);
    if (typeof gain.cancelAndHoldAtTime === 'function') gain.cancelAndHoldAtTime(now);
    else {
      const current = gain.value;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(current, now);
    }
    gain.linearRampToValueAtTime(.66, now + .036);
    gain.setValueAtTime(.66, this.duckUntil);
    gain.linearRampToValueAtTime(1, this.duckUntil + .31);
  }

  private busGain(bus: Bus) {
    return this.levels[bus] ** 2;
  }

  private voiceGain(voice: Voice) {
    return Math.min(1, voice.gain) * (this.webAudio ? 1 : this.busGain(voice.bus));
  }

  private updateFallback(voice: Voice, bus: Bus) {
    if (voice.bus === bus && voice.sound instanceof Phaser.Sound.HTML5AudioSound) {
      voice.sound.setVolume(this.voiceGain(voice));
    }
  }
}
