const cycle = 4
const ignition = 1.8
const cutoff = 2.38
const fadeTime = .32
const count = 40

export function advanceConstellation(state, elapsed, width, height) {
  const wave = Math.floor(elapsed / cycle)
  const phase = elapsed - wave * cycle
  if (!state || state.wave !== wave) {
    const perimeter = 2 * (width + height)
    const safeX = width * (.27 + Math.random() * .46)
    const safeY = height * (.27 + Math.random() * .46)
    const beams = Array.from({ length: count }, (_, index) => {
      const distance = perimeter * (index + .12 + Math.random() * .76) / count
      let x, y, inward
      if (distance < width) {
        x = distance; y = 0; inward = Math.PI / 2
      } else if (distance < width + height) {
        x = width; y = distance - width; inward = Math.PI
      } else if (distance < 2 * width + height) {
        x = 2 * width + height - distance; y = height; inward = -Math.PI / 2
      } else {
        x = 0; y = perimeter - distance; inward = 0
      }
      let angle = inward + (Math.random() - .5) * 2
      const side = (safeY - y) * Math.cos(angle) - (safeX - x) * Math.sin(angle)
      if (Math.abs(side) < 44) {
        const aim = Math.atan2(safeY - y, safeX - x)
        angle = aim + (side >= 0 ? -1 : 1) * Math.asin(44 / Math.hypot(safeX - x, safeY - y))
      }
      return { x, y, angle }
    })
    state = { wave, phase: 0, hit: false, beams, length: Math.hypot(width, height) }
  }
  state.fired = state.phase < ignition && phase >= ignition
  state.phase = phase
  return state
}

function expansion(phase) {
  return 1 - (1 - Math.min(1, Math.max(0, (phase - ignition) / .12))) ** 2
}

export function constellationHits(state, x, y, oldX, oldY) {
  if (state.hit || state.phase < ignition || state.phase >= cutoff) return false
  const radius = 6 + expansion(state.phase) * 6
  return state.beams.some(beam => {
    const dx = Math.cos(beam.angle)
    const dy = Math.sin(beam.angle)
    const side = (y - beam.y) * dx - (x - beam.x) * dy
    const oldSide = (oldY - beam.y) * dx - (oldX - beam.x) * dy
    return Math.min(side, oldSide) < radius && Math.max(side, oldSide) > -radius
  })
}

export function drawConstellation(ctx, state, reduced) {
  const { phase, beams, length } = state
  if (phase >= cutoff + fadeTime) return
  const firing = phase >= ignition
  const fade = 1 - Math.max(0, phase - cutoff) / fadeTime
  const charge = Math.min(1, phase / ignition)
  const width = Math.max(.5, 6 * expansion(phase) * fade)
  for (const [index, beam] of beams.entries()) {
    const reveal = Math.min(1, Math.max(0, (phase - index * .017) / .23))
    if (!reveal) continue
    ctx.save()
    ctx.translate(beam.x, beam.y)
    ctx.rotate(beam.angle)
    if (firing) {
      ctx.globalAlpha = fade
      const glow = ctx.createLinearGradient(0, -width * 2.7, 0, width * 2.7)
      glow.addColorStop(0, '#b16bff00')
      glow.addColorStop(.31, '#927dff88')
      glow.addColorStop(.5, '#f6fcff')
      glow.addColorStop(.69, '#85bcff88')
      glow.addColorStop(1, '#85bcff00')
      ctx.fillStyle = glow
      ctx.fillRect(0, -width * 2.7, length, width * 5.4)
      ctx.fillStyle = '#eefaff'
      ctx.fillRect(0, -width * .19, length, width * .38)
    } else {
      ctx.globalAlpha = reveal * (.18 + charge * .38)
      ctx.strokeStyle = '#ffc0e5'
      ctx.lineWidth = .8 + charge * .65
      ctx.setLineDash([8 - charge * 3, 15 - charge * 9])
      ctx.beginPath()
      ctx.moveTo(10, 0)
      ctx.lineTo(length, 0)
      ctx.stroke()
      ctx.setLineDash([])
    }
    ctx.globalAlpha = reveal * fade
    ctx.strokeStyle = firing ? '#f8f2ff' : '#e9b1ff'
    ctx.lineWidth = 1.3
    ctx.translate(8, 0)
    ctx.beginPath()
    ctx.arc(0, 0, 10 * reveal, 0, Math.PI * 2)
    ctx.stroke()
    ctx.rotate(reduced || firing ? 0 : phase * 1.8)
    ctx.beginPath()
    for (let point = 0; point < 8; point++) {
      const angle = point * Math.PI / 4
      const r = (point % 2 ? 3 : 8) * reveal
      ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r)
    }
    ctx.closePath()
    ctx.stroke()
    ctx.restore()
  }
}
