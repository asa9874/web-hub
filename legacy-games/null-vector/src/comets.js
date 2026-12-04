const guidance = .56
const trailLimit = 26
const colors = ['#91f8ff', '#b6a3ff', '#ffc0ef']

const randomBetween = (min, max) => min + Math.random() * (max - min)

export function createComet(boss, player) {
  const aim = Math.atan2(player.y - boss.y, player.x - boss.x)
  const back = aim + Math.PI
  const flip = Math.random() < .5 ? -1 : 1
  const controlAngle = back + flip * randomBetween(.03, .65)
  const exitAngle = back + flip * randomBetween(.35, 1.45)
  const reach = randomBetween(36, 99)
  const depth = reach * randomBetween(.45, .72)
  const controlX = Math.cos(controlAngle) * depth
  const controlY = Math.sin(controlAngle) * depth
  const endX = Math.cos(exitAngle) * reach
  const endY = Math.sin(exitAngle) * reach
  const windup = randomBetween(.32, .58)
  const exitSpeed = 2 * Math.hypot(endX - controlX, endY - controlY) / windup
  return {
    x: boss.x, y: boss.y, vx: 0, vy: 0, age: 0,
    originX: boss.x, originY: boss.y,
    controlX, controlY, endX, endY,
    windup, exitSpeed,
    heading: Math.atan2(endY - controlY, endX - controlX),
    spread: randomBetween(-.12, .12),
    color: colors[Math.floor(Math.random() * colors.length)], trail: [], sample: 0,
  }
}
export function steerComet(bullet, player, dt) {
  if (dt <= 0) return
  const { windup } = bullet
  bullet.age += dt
  if (bullet.age <= windup) {
    const t = bullet.age / windup
    const curve = 2 * t * (1 - t)
    bullet.vx = (bullet.originX + curve * bullet.controlX + t * t * bullet.endX - bullet.x) / dt
    bullet.vy = (bullet.originY + curve * bullet.controlY + t * t * bullet.endY - bullet.y) / dt
  } else {
    const flight = bullet.age - windup
    if (flight <= guidance) {
      const target = Math.atan2(player.y - bullet.y, player.x - bullet.x) + bullet.spread
      const difference = target - bullet.heading
      const turn = Math.atan2(Math.sin(difference), Math.cos(difference))
      const maxTurn = 6.7 * dt
      bullet.heading += Math.max(-maxTurn, Math.min(maxTurn, turn))
    }
    const speed = bullet.exitSpeed + (Math.max(614, bullet.exitSpeed) - bullet.exitSpeed) * Math.min(1, flight / .49) ** 1.45
    bullet.vx = Math.cos(bullet.heading) * speed
    bullet.vy = Math.sin(bullet.heading) * speed
  }
  bullet.sample -= dt
  if (bullet.sample <= 0) {
    bullet.sample = .018
    bullet.trail.push({ x: bullet.x, y: bullet.y })
    if (bullet.trail.length > trailLimit) bullet.trail.shift()
  }
}

export function drawCometTrail(ctx, bullet) {
  const points = bullet.trail
  ctx.strokeStyle = bullet.color
  ctx.lineCap = 'round'
  for (let i = 1; i <= points.length; i++) {
    const from = points[i - 1]
    const to = points[i] ?? bullet
    const weight = i / points.length
    ctx.globalAlpha = weight ** 2 * .64
    ctx.lineWidth = 1 + weight * 5
    ctx.beginPath()
    ctx.moveTo(from.x, from.y)
    ctx.lineTo(to.x, to.y)
    ctx.stroke()
  }
}
