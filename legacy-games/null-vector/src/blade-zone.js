const cycle = 3.45
const warning = 1.05
const retreat = 2.05
const bladeCount = 31
const bladeTypes = [
  { shoulder: .78, taper: .78, breadth: 1, steel: '#8097ad', trim: '#f1d397', gem: '#bdf4ff', crest: 'diamond' },
  { shoulder: .62, taper: .49, breadth: .79, steel: '#557cad', trim: '#b6d8fc', gem: '#4de5ff', crest: 'chevron' },
  { shoulder: .87, taper: 1.18, breadth: 1.22, steel: '#8773a4', trim: '#e7c388', gem: '#d68aff', crest: 'crown' },
  { shoulder: .72, taper: .91, breadth: 1.05, steel: '#a19073', trim: '#ffe1a4', gem: '#ffb854', crest: 'sun' },
  { shoulder: .68, taper: .66, breadth: .91, steel: '#578a8b', trim: '#b4e2ce', gem: '#53ffc0', crest: 'vine' },
]
const clamp = value => Math.max(0, Math.min(1, value))
const ease = t => t * t * (3 - 2 * t)

export function createBladeZone(width, height, index, previousSlot) {
  const choice = Math.floor(Math.random() * (previousSlot === undefined ? 6 : 5))
  const slot = previousSlot !== undefined && choice >= previousSlot ? choice + 1 : choice
  const vertical = slot < 3
  const span = (vertical ? width : height) / 3
  const length = vertical ? height : width
  const direction = Math.random() < .5 ? -1 : 1
  const blades = Array.from({ length: bladeCount }, (_, i) => ({
    type: bladeTypes[Math.floor(Math.random() * bladeTypes.length)],
    lane: span * (i + .5 + (Math.random() - .5) * .8) / bladeCount,
    width: span / bladeCount * (1.35 + Math.random() * 2),
    skew: (Math.random() - .5) * span * .13,
    delay: Math.random() * .26,
    pace: .23 + Math.random() * .29,
    pull: .38 + Math.random() * .34,
    reach: length * (1.13 + Math.random() * .42),
  }))
  return { index, slot, vertical, span, length, direction, blades, hit: false, time: 0 }
}

export function advanceBladeZone(zone, elapsed, width, height) {
  const index = Math.floor(elapsed / cycle)
  if (!zone || zone.index !== index) zone = createBladeZone(width, height, index, zone?.slot)
  zone.time = elapsed - index * cycle
  return zone
}

function reach(blade, time) {
  const extension = ease(clamp((time - warning - blade.delay) / blade.pace))
  const withdrawal = ease(clamp((time - retreat - blade.delay * .65) / blade.pull))
  return blade.reach * extension * (1 - withdrawal)
}

export function zoneHits(zone, player) {
  if (zone.hit || zone.time < warning) return false
  const axis = zone.vertical ? player.y : player.x
  const lane = (zone.vertical ? player.x : player.y) - zone.slot % 3 * zone.span
  const depth = zone.direction > 0 ? axis : zone.length - axis
  if (lane < 0 || lane >= zone.span) return false
  return zone.blades.some(blade => {
    const tip = reach(blade, zone.time)
    if (tip <= 0 || depth > tip) return false

    const progress = 1 + (depth - tip) / blade.reach
    const { shoulder, taper, breadth } = blade.type
    const halfWidth = blade.width * breadth * (progress <= shoulder
      ? 1 + (taper - 1) * progress / shoulder
      : taper * (1 - progress) / (1 - shoulder))
    return Math.abs(lane - blade.lane - blade.skew * progress) <= halfWidth
  })
}
function drawCrest(ctx, type, x, size) {
  ctx.save()
  ctx.translate(x, 0)
  ctx.scale(size, size)
  ctx.lineWidth = .11
  ctx.strokeStyle = type.trim
  ctx.beginPath()
  switch (type.crest) {
    case 'chevron':
      ctx.moveTo(-1.1, -.48)
      ctx.lineTo(-.32, 0)
      ctx.lineTo(-1.1, .48)
      ctx.moveTo(.25, -.48)
      ctx.lineTo(1.03, 0)
      ctx.lineTo(.25, .48)
      break
    case 'crown':
      ctx.moveTo(-1.22, .33)
      ctx.lineTo(-1.07, -.44)
      ctx.lineTo(-.45, -.12)
      ctx.lineTo(0, -.68)
      ctx.lineTo(.45, -.12)
      ctx.lineTo(1.07, -.44)
      ctx.lineTo(1.22, .33)
      ctx.closePath()
      break
    case 'sun':
      ctx.ellipse(0, 0, 1.05, .52, 0, 0, Math.PI * 2)
      break
    case 'vine':
      ctx.moveTo(-1.4, 0)
      ctx.bezierCurveTo(-.55, -.78, .55, .78, 1.4, 0)
      ctx.moveTo(-1.4, 0)
      ctx.bezierCurveTo(-.55, .78, .55, -.78, 1.4, 0)
      break
    default:
      ctx.moveTo(-1.15, 0)
      ctx.lineTo(0, -.56)
      ctx.lineTo(1.15, 0)
      ctx.lineTo(0, .56)
      ctx.closePath()
  }
  ctx.stroke()
  ctx.fillStyle = type.gem
  ctx.beginPath()
  ctx.moveTo(-.47, 0)
  ctx.lineTo(0, -.27)
  ctx.lineTo(.47, 0)
  ctx.lineTo(0, .27)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawRelicBlade(ctx, blade, tip) {
  const { lane, skew, type, reach: length } = blade
  const edge = blade.width * type.breadth
  const shoulder = length * type.shoulder
  const shoulderEdge = edge * type.taper
  const maxEdge = Math.max(edge, shoulderEdge)
  ctx.save()
  ctx.transform(1, skew / length, 0, 1, tip - length, lane)
  ctx.beginPath()
  ctx.moveTo(0, -edge)
  ctx.lineTo(shoulder, -shoulderEdge)
  ctx.lineTo(length, 0)
  ctx.lineTo(shoulder, shoulderEdge)
  ctx.lineTo(0, edge)
  ctx.closePath()
  const steel = ctx.createLinearGradient(0, -maxEdge, 0, maxEdge)
  steel.addColorStop(0, '#e9f4ff')
  steel.addColorStop(.16, '#728298')
  steel.addColorStop(.34, '#ecf3fa')
  steel.addColorStop(.5, '#adbbca')
  steel.addColorStop(.53, '#344255')
  steel.addColorStop(.77, type.steel)
  steel.addColorStop(.93, '#d3e0ec')
  steel.addColorStop(1, '#ffffff')
  ctx.fillStyle = steel
  ctx.fill()
  ctx.strokeStyle = '#252e3c'
  ctx.lineWidth = 1.4
  ctx.stroke()
  ctx.clip()

  ctx.fillStyle = '#172234b8'
  ctx.beginPath()
  ctx.moveTo(length * .06, -edge * .16)
  ctx.lineTo(shoulder, -edge * .17)
  ctx.lineTo(length * .96, 0)
  ctx.lineTo(shoulder, edge * .19)
  ctx.lineTo(length * .06, edge * .16)
  ctx.fill()

  ctx.strokeStyle = type.trim
  ctx.lineWidth = .85
  for (const side of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(length * .08, side * edge * .33)
    ctx.lineTo(shoulder, side * shoulderEdge * .4)
    ctx.lineTo(length * .965, 0)
    ctx.stroke()
  }

  for (const mark of [.31, .49, .66, .82]) {
    drawCrest(ctx, type, length * mark, edge * .84)
  }
  ctx.restore()
}

export function drawBladeZone(ctx, zone, width, height, reduced) {
  const { vertical, span, slot, time, direction, length } = zone
  const start = slot % 3 * span
  const x = vertical ? start : 0
  const y = vertical ? 0 : start
  const w = vertical ? span : width
  const h = vertical ? height : span
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  if (time < warning) {
    const charge = time / warning
    ctx.fillStyle = 'rgb(239 44 76 / ' + (.1 + charge * .22) + ')'
    ctx.fillRect(x, y, w, h)
    ctx.strokeStyle = '#ff586f'
    ctx.lineWidth = 2 + charge * 3
    ctx.setLineDash([13, 9])
    ctx.strokeRect(x + 2, y + 2, w - 4, h - 4)
    ctx.setLineDash([])
    ctx.strokeStyle = '#ff6c783c'
    ctx.lineWidth = 1
    for (let i = -h; i < w; i += 28) {
      const offset = reduced ? 0 : time * 54 % 28
      ctx.beginPath()
      ctx.moveTo(x + i + offset, y + h)
      ctx.lineTo(x + i + h + offset, y)
      ctx.stroke()
    }
  } else {
    if (vertical) {
      ctx.transform(0, direction, 1, 0, start, direction > 0 ? 0 : length)
    } else {
      ctx.transform(direction, 0, 0, 1, direction > 0 ? 0 : length, start)
    }
    for (const blade of zone.blades) {
      const tip = reach(blade, time)
      if (tip <= 0) continue
      drawRelicBlade(ctx, blade, tip)
    }
  }
  ctx.restore()
}
