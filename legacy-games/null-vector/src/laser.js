const cycle = 2.55
const tracking = .88
const ignition = 1.28
const warningHold = .22
const cutoff = 1.8
const beamLength = 1160
const halfWidth = 20
const bloomTime = .1
const afterglow = .22

function bloom(phase) {
  return 1 - (1 - Math.max(0, Math.min(1, (phase - ignition) / bloomTime))) ** 2
}

export function updateLaser(laser, boss, player, elapsed) {
  const phase = elapsed % cycle
  if (phase < tracking || phase < laser.phase) {
    laser.angle = Math.atan2(player.y - boss.y, player.x - boss.x)
  }
  const fired = phase >= ignition && phase < cutoff && laser.phase < ignition
  laser.phase = phase
  return fired
}

export function laserHits(laser, boss, player, oldX, oldY) {
  if (laser.phase < ignition || laser.phase >= cutoff) return false
  const dx = Math.cos(laser.angle)
  const dy = Math.sin(laser.angle)
  const lateral = (player.y - boss.y) * dx - (player.x - boss.x) * dy
  const oldLateral = (oldY - boss.y) * dx - (oldX - boss.x) * dy
  const forward = (player.x - boss.x) * dx + (player.y - boss.y) * dy
  const oldForward = (oldX - boss.x) * dx + (oldY - boss.y) * dy
  const min = Math.min(lateral, oldLateral)
  const max = Math.max(lateral, oldLateral)
  const radius = Math.max(2, halfWidth * bloom(laser.phase)) + 6
  return Math.max(forward, oldForward) > 18 && min < radius && max > -radius
}

function refract(ctx, background, boss, angle, phase, firing) {
  const dx = Math.cos(angle)
  const dy = Math.sin(angle)
  const buildup = Math.min(1, phase / ignition)
  const power = firing ? (10 + 17 * Math.exp(-(phase - ignition) * 5)) : 2 + 8 * buildup ** 2
  const reach = firing ? 78 : 30 + buildup * 8
  const tile = 12
  // Copy small patches of the actual backdrop with a changing perpendicular displacement.
  for (let y = 0; y < background.height; y += tile) {
    for (let x = 0; x < background.width; x += tile) {
      const rx = x + tile / 2 - boss.x
      const ry = y + tile / 2 - boss.y
      const along = rx * dx + ry * dy
      const side = ry * dx - rx * dy
      if (along < 8 || Math.abs(side) >= reach) continue
      const envelope = (1 - Math.abs(side) / reach) ** 1.6
      const shift = power * envelope * (
        Math.sin(along * .038 - phase * 38 + side * .11) +
        .38 * Math.sin(along * .09 + phase * 51 - side * .24)
      )
      const w = Math.min(tile, background.width - x)
      const h = Math.min(tile, background.height - y)
      const sx = Math.max(0, Math.min(background.width - w, x + dy * shift))
      const sy = Math.max(0, Math.min(background.height - h, y - dx * shift))
      ctx.drawImage(background, sx, sy, w, h, x, y, w, h)
    }
  }
}

function drawRippedLight(ctx, age, size, reduced) {
  const flicker = reduced ? 0 : age * 64
  const layers = [
    { width: 2.8, color: '#245aff24' },
    { width: 1.55, color: '#245dff68' },
    { width: 1.05, color: '#368bffb5' },
    { width: .66, color: '#78d9ffe0' },
    { width: .32, color: '#d9f8ff' },
    { width: .13, color: '#ffffff' },
  ]
  for (const [index, layer] of layers.entries()) {
    const edge = (x, side) => {
      const wave = Math.sin(x * .047 + side * 2 + flicker + index) * .23
      const tear = Math.sin(x * .123 - flicker * 1.7 + index * .9) * .13
      const flare = 1 + .3 * Math.exp(-(x - 18) / 130)
      return side * size * layer.width * flare * (1 + wave + tear)
    }
    ctx.fillStyle = layer.color
    ctx.beginPath()
    ctx.moveTo(15, 0)
    for (let x = 20; x <= beamLength; x += 10) ctx.lineTo(x, edge(x, -1))
    for (let x = beamLength; x >= 20; x -= 10) ctx.lineTo(x, edge(x, 1))
    ctx.closePath()
    ctx.fill()
  }

  if (reduced) return
  ctx.lineWidth = 1
  ctx.strokeStyle = '#bceeffbb'
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 18; i++) {
    const x = 18 + ((i * 139 + age * (1650 + i * 46)) % beamLength)
    const y = Math.sin(i * 2.4) * size * .86
    const length = 52 + (i % 5) * 25
    const filament = ctx.createLinearGradient(x, 0, x + length, 0)
    filament.addColorStop(0, '#62d8ff00')
    filament.addColorStop(.75, i % 3 ? '#82d7ff91' : '#ffffffbd')
    filament.addColorStop(1, '#62d8ff00')
    ctx.strokeStyle = filament
    ctx.lineWidth = i % 4 === 0 ? 2 : 1
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + length * .5, y + Math.sin(age * 36 + i) * size * .38, x + length, y * .65)
    ctx.stroke()
  }
  ctx.strokeStyle = '#bceeffbb'
  ctx.lineWidth = 1
  for (let i = 0; i < 8; i++) {
    const x = 18 + ((i * 173 + age * 1900) % beamLength)
    const y = Math.sin(i * 2.4) * size * 1.7
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + 35 + (i % 3) * 24, y * .68)
    ctx.stroke()
  }
}

function drawBloom(ctx, size, age, reduced) {
  const burst = reduced ? .3 : Math.exp(-age * 8)
  const haloWidth = 35 + size * 4
  ctx.globalCompositeOperation = 'lighter'
  const halo = ctx.createLinearGradient(0, -haloWidth, 0, haloWidth)
  halo.addColorStop(0, '#1456ff00')
  halo.addColorStop(.22, '#1456ff13')
  halo.addColorStop(.5, '#52baff62')
  halo.addColorStop(.78, '#1456ff13')
  halo.addColorStop(1, '#1456ff00')
  ctx.fillStyle = halo
  ctx.fillRect(18, -haloWidth, beamLength, haloWidth * 2)

  const flashSize = 16 + size * 2.8 + burst * 38
  const flash = ctx.createRadialGradient(18, 0, 0, 18, 0, flashSize)
  flash.addColorStop(0, '#ffffff')
  flash.addColorStop(.19, '#d9faffd9')
  flash.addColorStop(.38, '#4dafff83')
  flash.addColorStop(.72, '#234eff35')
  flash.addColorStop(1, '#234eff00')
  ctx.fillStyle = flash
  ctx.fillRect(18 - flashSize, -flashSize, flashSize * 2, flashSize * 2)

  const flareLength = 44 + burst * 105
  const flare = ctx.createLinearGradient(18 - flareLength, 0, 18 + flareLength, 0)
  flare.addColorStop(0, '#357cff00')
  flare.addColorStop(.5, '#defaffed')
  flare.addColorStop(1, '#357cff00')
  ctx.fillStyle = flare
  ctx.beginPath()
  ctx.moveTo(18 - flareLength, 0)
  ctx.lineTo(18, -3 - burst * 5)
  ctx.lineTo(18 + flareLength, 0)
  ctx.lineTo(18, 3 + burst * 5)
  ctx.fill()
}

export function drawLaser(ctx, background, laser, boss, reduced) {
  const { phase, angle } = laser
  if (phase >= cutoff + afterglow) return
  const firing = phase >= ignition
  const fade = 1 - Math.max(0, phase - cutoff) / afterglow
  if (!reduced) {
    ctx.save()
    ctx.globalAlpha = fade
    refract(ctx, background, boss, angle, phase, firing)
    ctx.restore()
  }

  ctx.save()
  ctx.translate(boss.x, boss.y)
  ctx.rotate(angle)
  if (!firing) {
    const warningTime = Math.min(phase, ignition - warningHold)
    const charge = warningTime / (ignition - warningHold)
    const intensity = charge ** 1.5
    ctx.strokeStyle = 'rgb(255 ' + Math.round(48 + intensity * 108) + ' ' +
      Math.round(68 + intensity * 92) + ' / ' + (.56 + intensity * .44) + ')'
    ctx.lineWidth = 1.25 + intensity * 1.85
    ctx.shadowColor = '#ff344f'
    ctx.shadowBlur = 1 + intensity * 8
    ctx.setLineDash([14 - charge * 9, 15 - charge * 12])
    ctx.lineDashOffset = reduced ? 0 : -warningTime * 48
    ctx.beginPath()
    ctx.moveTo(19, 0)
    ctx.lineTo(beamLength, 0)
    ctx.stroke()
  } else {
    const age = phase - ignition
    const size = Math.max(1, halfWidth * bloom(phase)) * (.25 + .75 * fade)
    ctx.globalAlpha = fade ** 1.3
    ctx.save()
    drawBloom(ctx, size, age, reduced)
    ctx.restore()
    drawRippedLight(ctx, age, size, reduced)
  }
  ctx.restore()
}
