const windup = .62
const launchSpeed = 380
const acceleration = 1650
const scale = 1.55
const bladeLength = 39 * scale
const pivot = 24 * scale
const embedTime = .92
const turn = Math.PI * 2

export function createSword(boss) {
  const side = Math.random() < .5 ? -1 : 1
  return {
    x: boss.x, y: boss.y, origin: boss, side,
    reach: 60 + Math.random() * 55, lift: -30 + Math.random() * 56,
    age: 0, angle: 0, embedded: 0, trail: [], hit: false,
  }
}

function moveSword(sword, player, dt, width, height) {
  if (sword.embedded > 0) {
    sword.embedded += dt
    return
  }
  const previousAge = sword.age
  sword.age += dt
  if (previousAge < windup) {
    const t = Math.min(1, sword.age / windup)
    const ease = t * t * (3 - 2 * t)
    const centerX = sword.origin.x + sword.side * sword.reach * ease
    const centerY = sword.origin.y + sword.lift * ease - Math.sin(t * Math.PI) * 30
    const aim = Math.atan2(player.y - centerY, player.x - centerX)
    sword.angle = aim + sword.side * turn * (ease - 1)
    sword.x = centerX + Math.cos(sword.angle) * pivot
    sword.y = centerY + Math.sin(sword.angle) * pivot
    if (t < 1) return
  }

  const flightAge = sword.age - windup
  const dtFlight = Math.min(dt, flightAge)
  const distance = (launchSpeed + acceleration * (flightAge - dtFlight / 2)) * dtFlight
  const dx = Math.cos(sword.angle)
  const dy = Math.sin(sword.angle)
  const wallX = dx > 0 ? width - 2 : 2
  const wallY = dy > 0 ? height - 2 : 2
  const wallDistance = Math.min(
    dx === 0 ? Infinity : (wallX - sword.x) / dx,
    dy === 0 ? Infinity : (wallY - sword.y) / dy,
  )
  const travel = Math.min(distance, wallDistance + bladeLength / 2)
  const relX = player.x - sword.x
  const relY = player.y - sword.y
  const along = relX * dx + relY * dy
  const across = relY * dx - relX * dy
  sword.x += dx * travel
  sword.y += dy * travel
  if (travel < distance) sword.embedded = Number.EPSILON
  return along >= -bladeLength - 6 && along <= travel + 6 && Math.abs(across) < 6 + 4 * scale
}

export function updateSwords(swords, player, dt, width, height, reduced) {
  let hit = false
  for (let i = swords.length - 1; i >= 0; i--) {
    const sword = swords[i]
    if (!reduced && sword.embedded === 0) {
      sword.trail.push({ x: sword.x, y: sword.y, angle: sword.angle, life: .18 })
    }
    const crossed = moveSword(sword, player, dt, width, height)
    if (crossed && !sword.hit) {
      sword.hit = true
      hit = true
    }
    for (const mark of sword.trail) mark.life -= dt
    while (sword.trail[0]?.life <= 0) sword.trail.shift()
    if (sword.embedded >= embedTime) swords.splice(i, 1)
  }
  return hit
}

function drawBlade(ctx, x, y, angle, alpha, glow) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.scale(scale, scale)
  ctx.globalAlpha = alpha
  if (glow) {
    ctx.shadowColor = '#658aff'
    ctx.shadowBlur = 21
  }
  ctx.fillStyle = '#a8bdff'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(-13, -5)
  ctx.lineTo(-35, -4)
  ctx.lineTo(-39, 0)
  ctx.lineTo(-35, 4)
  ctx.lineTo(-13, 5)
  ctx.closePath()
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.fillStyle = '#f4faff'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(-33, -2)
  ctx.lineTo(-36, 0)
  ctx.lineTo(-33, 2)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#8a77ff'
  ctx.fillRect(-40, -8, 4, 16)
  ctx.fillStyle = '#cfbfff'
  ctx.fillRect(-48, -2, 9, 4)
  ctx.restore()
}

export function drawSwords(ctx, swords, reduced) {
  for (const sword of swords) {
    for (const mark of sword.trail) {
      drawBlade(ctx, mark.x, mark.y, mark.angle, mark.life / .18 * .22, false)
    }
    if (sword.embedded > 0 && !reduced) {
      const fade = Math.max(0, 1 - sword.embedded / .34)
      ctx.save()
      ctx.translate(sword.x - Math.cos(sword.angle) * bladeLength / 2, sword.y - Math.sin(sword.angle) * bladeLength / 2)
      ctx.rotate(sword.angle)
      ctx.strokeStyle = '#c1baff'
      ctx.globalAlpha = fade
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(-8 - 22 * (1 - fade), i * (3 + 10 * (1 - fade)))
        ctx.stroke()
      }
      ctx.restore()
    }
    drawBlade(ctx, sword.x, sword.y, sword.angle, Math.min(1, (embedTime - sword.embedded) * 4), !reduced)
  }
}
