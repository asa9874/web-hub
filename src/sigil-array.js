const cycle = 3.2
const ignition = 1.42
const cutoff = 2.08

export function advanceSigils(state, elapsed, width) {
  const wave = Math.floor(elapsed / cycle)
  const phase = elapsed - wave * cycle
  if (!state || state.wave !== wave) {
    const lanes = Array.from({ length: 12 }, (_, i) => i)
    const safe = Math.floor(Math.random() * 11)
    lanes.splice(safe, 2)
    for (let i = 0; i < 2; i++) lanes.splice(Math.floor(Math.random() * lanes.length), 1)
    state = { wave, phase: 0, hit: false, centers: lanes.map(i => (i + .5) * width / 12) }
  }
  state.fired = state.phase < ignition && phase >= ignition
  state.phase = phase
  return state
}

function beamWidth(phase) {
  return 24 * (1 - (1 - Math.min(1, Math.max(0, (phase - ignition) / .12))) ** 2)
}

export function sigilsHit(state, x, oldX) {
  if (state.hit || state.phase < ignition || state.phase >= cutoff) return false
  const radius = beamWidth(state.phase) + 6
  return state.centers.some(center =>
    Math.min(x, oldX) < center + radius && Math.max(x, oldX) > center - radius)
}

export function drawSigils(ctx, state, height, reduced) {
  const { phase, centers } = state
  if (phase >= cutoff + .38) return
  const firing = phase >= ignition
  const fade = 1 - Math.max(0, phase - cutoff) / .38
  const radius = beamWidth(phase) * fade
  ctx.save()
  for (const [index, x] of centers.entries()) {
    const charge = Math.max(0, Math.min(1, (phase - index * .075) / .48))
    if (!charge) continue
    const y = height - 15
    if (firing) {
      const glow = ctx.createLinearGradient(x - radius * 1.8, 0, x + radius * 1.8, 0)
      glow.addColorStop(0, '#4a55ff00')
      glow.addColorStop(.32, '#7a7cff80')
      glow.addColorStop(.5, '#edfbff')
      glow.addColorStop(.68, '#a074ff80')
      glow.addColorStop(1, '#4a55ff00')
      ctx.globalAlpha = fade
      ctx.fillStyle = glow
      ctx.fillRect(x - radius * 1.8, 0, radius * 3.6, y)
      ctx.fillStyle = '#f1fcff'
      ctx.beginPath()
      ctx.moveTo(x, y)
      for (let p = y; p >= -32; p -= 24) {
        const ripple = reduced ? 0 : Math.sin(p * .043 + phase * 53 + index) * radius * .16
        ctx.lineTo(x - radius * .26 + ripple, p)
      }
      for (let p = -24; p <= y; p += 24) {
        const ripple = reduced ? 0 : Math.sin(p * .053 - phase * 43 + index) * radius * .14
        ctx.lineTo(x + radius * .26 + ripple, p)
      }
      ctx.fill()
    }
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(charge, charge * .45)
    ctx.globalAlpha = charge * fade
    ctx.strokeStyle = firing ? '#eafaff' : '#e6adff'
    ctx.lineWidth = 2
    for (const r of [20, 28]) {
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.rotate(reduced ? 0 : phase * (index % 2 ? 1 : -1))
    for (const rotation of [0, Math.PI / 3]) {
      ctx.beginPath()
      for (let point = 0; point < 3; point++) {
        const angle = rotation + point * Math.PI * 2 / 3
        ctx.lineTo(Math.cos(angle) * 25, Math.sin(angle) * 25)
      }
      ctx.closePath()
      ctx.stroke()
    }
    ctx.restore()
  }
  ctx.restore()
}
