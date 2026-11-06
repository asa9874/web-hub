const stepTime = 60 / 112 / 4
const chords = [[45, 52, 55, 60], [41, 48, 52, 55], [48, 55, 59, 62], [43, 50, 53, 57]]
const mixes = { idle: [.78, 0, 0], boss: [.5, .75, 0], pattern: [.3, .65, .8] }
let context
let master
let effects
let effectsEnabled = true
let layers
let scene = 'idle'
let muted = false
let nextStep = 0
let step = 0

const hz = note => 440 * 2 ** ((note - 69) / 12)

function voice(destination, type, pitch, time, duration, volume, attack = .02, endPitch = pitch) {
  const oscillator = context.createOscillator()
  const envelope = context.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(pitch, time)
  if (endPitch !== pitch) oscillator.frequency.exponentialRampToValueAtTime(endPitch, time + duration * .75)
  envelope.gain.setValueAtTime(.0001, time)
  envelope.gain.exponentialRampToValueAtTime(volume, time + attack)
  envelope.gain.exponentialRampToValueAtTime(.0001, time + duration)
  oscillator.connect(envelope).connect(destination)
  oscillator.start(time)
  oscillator.stop(time + duration)
}

function schedule() {
  if (context.state !== 'running') return
  if (nextStep < context.currentTime) nextStep = context.currentTime + .035
  while (nextStep < context.currentTime + .13) {
    const beat = step % 16
    const chord = chords[Math.floor(step / 16) % chords.length]
    const time = nextStep
    if (beat === 0) {
      for (const note of chord.slice(1)) voice(layers[0], 'sine', hz(note), time, 16 * stepTime, .11, .36)
    }
    if (beat % 4 === 2) voice(layers[0], 'triangle', hz(chord[(beat >> 2) % 4] + 12), time, .42, .045)
    if ([0, 3, 6, 8, 11, 14].includes(beat)) voice(layers[1], 'triangle', hz(chord[0] - 12), time, .27, .25)
    if (beat % 4 === 0) voice(layers[1], 'sine', 118, time, .22, .31, .008, 41)
    if (beat % 2 === 0 || beat === 15) {
      const note = chord[[0, 2, 1, 3, 2, 0, 3, 1][beat >> 1]] + 12
      voice(layers[2], 'triangle', hz(note), time, .16, .15, .007)
    }
    if (beat % 4 === 2) voice(layers[2], 'square', 310, time, .054, .025, .004, 175)
    step++
    nextStep += stepTime
  }
}

export function setMusicScene(nextScene) {
  scene = nextScene
  if (!context) return
  for (const [index, level] of mixes[scene].entries()) {
    layers[index].gain.setTargetAtTime(level, context.currentTime, .26)
  }
}

export function unlockMusic() {
  if (!window.AudioContext) return false
  if (!context) {
    context = new AudioContext()
    master = context.createGain()
    master.gain.value = muted ? 0 : .34
    master.connect(context.destination)
    effects = context.createGain()
    effects.gain.value = effectsEnabled ? .38 : 0
    effects.connect(context.destination)
    layers = mixes[scene].map(level => {
      const layer = context.createGain()
      layer.gain.value = level
      layer.connect(master)
      return layer
    })
    setInterval(schedule, 25)
  }
  if (context.state !== 'running') context.resume().catch(() => {})
  return true
}

export function toggleMusic() {
  if (!context) return unlockMusic()
  muted = !muted
  master.gain.setTargetAtTime(muted ? 0 : .34, context.currentTime, .06)
  return !muted
}

export function toggleEffects() {
  effectsEnabled = !effectsEnabled
  if (effects) effects.gain.setTargetAtTime(effectsEnabled ? .38 : 0, context.currentTime, .04)
  return effectsEnabled
}

export function playEffect(name, cue = 0) {
  if (context?.state !== 'running' || !effectsEnabled) return
  const time = context.currentTime
  const variation = .94 + Math.random() * .12
  if (name === 'overture') {
    const phrases = [[81], [76, 81, 85, 88], [93], [81, 85, 88, 93], [88, 93]]
    phrases[cue].forEach((note, index) => {
      const when = time + index * .115
      voice(effects, 'sine', hz(note), when, .56, .19, .015)
      voice(effects, 'triangle', hz(note + 12), when, .35, .047, .009)
    })
  } else if (name === 'fan') {
    voice(effects, 'sine', hz(88), time, .22, .13, .01)
    voice(effects, 'triangle', hz(95), time + .028, .16, .06, .007)
  } else if (name === 'dash') {
    voice(effects, 'triangle', 220 * variation, time, .15, .23, .007, 880 * variation)
    voice(effects, 'sine', 470 * variation, time + .025, .16, .12, .01, 155)
  } else if (name === 'hit') {
    voice(effects, 'square', 295 * variation, time, .085, .16, .004, 72)
    voice(effects, 'sine', 145, time, .21, .37, .005, 43)
  } else if (name === 'laser') {
    voice(effects, 'sawtooth', 195, time, .46, .21, .015, 52)
    voice(effects, 'sine', 98, time, .58, .4, .008, 33)
  } else if (name === 'blast') {
    voice(effects, 'sine', 128, time, .78, .49, .008, 27)
    voice(effects, 'triangle', 228, time, .36, .25, .005, 39)
    voice(effects, 'square', 670, time, .15, .1, .004, 88)
  }
}
