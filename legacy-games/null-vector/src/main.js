import { advanceConstellation, constellationHits, drawConstellation } from './constellation.js'
import { advanceSigils, drawSigils, sigilsHit } from './sigil-array.js'
import { drawAstra, overtureDuration } from './astra.js'
import './style.css'
import { advanceBladeZone, drawBladeZone, zoneHits } from './blade-zone.js'
import { createSword, drawSwords, updateSwords } from './swords.js'
import { drawLaser, laserHits, updateLaser } from './laser.js'
import { createComet, drawCometTrail, steerComet } from './comets.js'
import { playEffect, setMusicScene, toggleEffects, toggleMusic, unlockMusic } from './music.js'

const width = 960
const height = 540
const margin = 14
const dashDuration = 0.15
const dashCooldown = 0.65
const canvas = document.querySelector('canvas')
const ctx = canvas.getContext('2d')
const mode = document.querySelector('#mode')
const musicButton = document.querySelector('#music-toggle')
const effectsButton = document.querySelector('#effects-toggle')
effectsButton.addEventListener('click', () => {
  const on = toggleEffects()
  effectsButton.textContent = on ? 'SFX ON' : 'SFX OFF'
  effectsButton.setAttribute('aria-pressed', String(on))
})
function showMusicState(on) {
  musicButton.textContent = on ? 'MUSIC ON' : 'MUSIC OFF'
  musicButton.setAttribute('aria-pressed', String(on))
}
musicButton.addEventListener('click', () => showMusicState(toggleMusic()))
function enableMusic() {
  if (musicButton.getAttribute('aria-pressed') === 'false' && !musicButton.dataset.unlocked) {
    if (unlockMusic()) {
      musicButton.dataset.unlocked = 'true'
      showMusicState(true)
    }
  }
}
musicButton.addEventListener('click', () => { musicButton.dataset.unlocked = 'true' })
const position = document.querySelector('#position')
const charge = document.querySelector('#charge')
const patternDuration = 20
const patterns = {
  fan: { name: 'STARLIGHT FAN' },
  comet: { name: 'PRISM COMET', interval: .34 },
  laser: { name: 'CRIMSON RIFT' },
  sigils: { name: 'PRISM ARRAY' },
  constellation: { name: 'CONSTELLATION CROSS' },
  sword: { name: 'ASTRAL BLADE', interval: .59 },
  zone: { name: 'BLADE SIEGE' },
}
let pattern = 'fan'
const laser = { phase: 0, angle: 0, hit: false }
const patternName = document.querySelector('.pattern-name')
const cometButton = document.querySelector('#comet-start')
const bulletRadius = 4.5
const bullets = []
const swords = []
let bladeZone
let sigils
let constellation
let remaining = patternDuration
let nextVolley = 0
const fanBeats = [1.1, 2.7, 4.3, 5.9, 7.5, 9.1, 10.7, 12.3, 13.9, 15.5, 17, 17.55]
const fanColors = ['#f5a2d0', '#bd9bff', '#93ddff']
let fanVolley = 0
let patternActive = false
const boss = { x: width / 2, y: 92, size: 23 }
const bossTitle = document.querySelector('#boss-title')
const arrivalTime = overtureDuration
const dialogue = document.querySelector('#boss-dialogue')
const introLines = [
  '짜잔~! 별빛을 수놓는 마법소녀, 아스트라 루체 등장!',
  '후훗, 그렇게 놀란 표정 짓지 않아도 돼.',
  '오늘 밤 가장 아름다운 마법을 보여줄 테니까!',
]
let introLine = -1
let bossMotion = 0
let arrival = 0
const gameHud = document.querySelector('.game-hud')
const timeText = document.querySelector('#pattern-time')
const timeFill = document.querySelector('#pattern-fill')
const patternPrompt = document.querySelector('#pattern-prompt')
const promptTitle = patternPrompt.querySelector('strong')
const startButton = document.querySelector('#pattern-start')
const lifeDisplay = document.querySelector('#life')
const offline = document.querySelector('#offline')
const maxLives = 3
let lives = maxLives
let impact = 0
const collapseTime = 0.46
const blastTime = 1.08
const deathDuration = collapseTime + blastTime
let deathTime = 0
const fragments = []
const dashState = document.querySelector('#dash-state')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const bindings = {
  left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'],
  focus: ['ShiftLeft', 'ShiftRight'], dash: ['Space'], hit: ['KeyH'], restart: ['KeyR'],
}
const gameKeys = new Set(Object.values(bindings).flat())
const held = new Set()
const active = action => bindings[action].some(key => held.has(key))
let dashPressed = false
const player = { x: width / 2, y: height / 2, dx: 1, dy: 0, stretch: 0 }
const trail = []
const sparks = []
const rings = []
let dash = 0
let cooldown = 0
let sample = 0
let focus = false
let boosting = false

window.addEventListener('keydown', event => {
  if (!gameKeys.has(event.code) || event.ctrlKey || event.metaKey || event.altKey) return
  event.preventDefault()
  enableMusic()
  if (event.code === bindings.dash[0] && !event.repeat) dashPressed = true
  if (!event.repeat && bindings.hit.includes(event.code)) takeHit()
  if (!event.repeat && bindings.restart.includes(event.code)) restart()
  held.add(event.code)
})
window.addEventListener('keyup', event => held.delete(event.code))
function startPattern(selection = pattern) {
  if (patternActive || arrival > 0 || lives === 0) return
  if (remaining === 0) restart()
  pattern = selection
  patternName.textContent = patterns[pattern].name
  enableMusic()
  playEffect('overture')
  introLine = -1
  arrival = arrivalTime
  patternPrompt.hidden = true
  startButton.blur()
}
startButton.addEventListener('click', () => startPattern())
cometButton.addEventListener('click', () => startPattern('comet'))
document.querySelector('#laser-start').addEventListener('click', () => startPattern('laser'))
document.querySelector('#sword-start').addEventListener('click', () => startPattern('sword'))
document.querySelector('#constellation-start').addEventListener('click', () => startPattern('constellation'))
document.querySelector('#sigil-start').addEventListener('click', () => startPattern('sigils'))
document.querySelector('#zone-start').addEventListener('click', () => startPattern('zone'))
bossTitle.addEventListener('animationend', () => { bossTitle.hidden = true })
window.addEventListener('keydown', event => {
  if (event.code !== 'Enter' || event.repeat) return
  event.preventDefault()
  startPattern()
})

function clearInput() {
  held.clear()
  dashPressed = false
  dash = 0
}
window.addEventListener('blur', clearInput)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearInput()
})

function burst(count, dx, dy, power, color) {
  if (reduced.matches) return
  for (let index = 0; index < count; index++) {
    const spread = (Math.random() - 0.5) * power
    const speed = power * (0.25 + Math.random() * 0.75)
    sparks.push({
      x: player.x, y: player.y, vx: dx * speed - dy * spread,
      vy: dy * speed + dx * spread, life: 0.16 + Math.random() * 0.25, color,
    })
  }
}

function shatterLife(pip) {
  const wave = document.createElement('span')
  wave.className = 'life-wave'
  pip.append(wave)
  const pulse = wave.animate([
    { transform: 'scale(.55)', opacity: 1 },
    { transform: 'scale(2.2)', opacity: .85, offset: .2 },
    { transform: 'scale(4.6)', opacity: 0 },
  ], { duration: 730, easing: 'ease-out' })
  pulse.onfinish = () => wave.remove()

  for (let i = 0; i < 22; i++) {
    const shard = document.createElement('span')
    const angle = i * 2.39996
    const distance = 25 + Math.random() * 41
    const size = i < 9 ? 5 + Math.random() * 4 : 2 + Math.random() * 2
    shard.className = i < 9 ? 'life-shard' : 'life-spark'
    shard.style.width = size + 'px'
    shard.style.height = size + 'px'
    pip.append(shard)
    const dx = Math.cos(angle) * distance
    const dy = Math.sin(angle) * distance
    const flight = shard.animate([
      { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
      { transform: 'translate(calc(-50% + ' + dx * .65 + 'px), calc(-50% + ' +
          dy * .65 + 'px)) rotate(' + i * 28 + 'deg)', opacity: 1, offset: .23 },
      { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' +
          (dy + 10) + 'px)) rotate(' + (i * 51 - 180) + 'deg) scale(.25)', opacity: 0 },
    ], { duration: 720 + Math.random() * 480, easing: 'cubic-bezier(.15,.65,.32,1)' })
    flight.onfinish = () => shard.remove()
  }
}

function updateLife() {
  lifeDisplay.setAttribute('aria-label', lives + ' of ' + maxLives + ' lives')
  Array.from(lifeDisplay.children).forEach((pip, index) => {
    const spent = index >= lives
    if (spent && !pip.classList.contains('spent') && !reduced.matches) shatterLife(pip)
    pip.classList.toggle('spent', spent)
    if (!spent) pip.replaceChildren()
  })
}

function takeHit() {
  if (lives === 0 || impact > 0) return
  lives--
  const dead = lives === 0
  impact = dead ? 0 : 0.28
  playEffect('hit')
  if (!dead && !reduced.matches) {
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      burst(4, dx, dy, 110, '#ffc8a7')
    }
  }
  if (dead) {
    patternActive = false
    setMusicScene('idle')
    arrival = 0
    dialogue.hidden = true
    bossTitle.hidden = true
    patternPrompt.hidden = true
    bullets.length = 0
    swords.length = 0
    clearInput()
    boosting = false
    trail.length = 0
  }
  updateLife()
}

function updateClock() {
  const fraction = remaining / patternDuration
  const label = (Math.ceil(remaining * 10) / 10).toFixed(1) + 's'
  if (timeText.textContent !== label) timeText.textContent = label
  timeFill.style.transform = 'scaleX(' + fraction + ')'
  timeFill.style.backgroundColor = 'hsl(' + fraction * 132 + ' 86% 63%)'
}

function updatePattern(dt, oldX, oldY) {
  if (arrival > 0) {
    const previousElapsed = arrivalTime - arrival
    arrival = Math.max(0, arrival - dt)
    const elapsed = arrivalTime - arrival
    for (const [time, cue] of [[.72, 1], [2.52, 2], [4.1, 3], [8.35, 4]]) {
      if (previousElapsed < time && elapsed >= time) {
        playEffect('overture', cue)
        if (cue === 4) setMusicScene('boss')
      }
    }
    const line = elapsed >= 7.45 ? 2 : elapsed >= 5.8 ? 1 : elapsed >= 4.25 ? 0 : -1
    if (line !== introLine) {
      introLine = line
      dialogue.textContent = introLines[line] ?? ''
      dialogue.hidden = line < 0
      if (line === 0) bossTitle.hidden = false
    }
    if (arrival === 0) {
      patternActive = true
      setMusicScene('pattern')
      gameHud.dataset.patternVisible = 'true'
      dialogue.hidden = true
    }
    return
  }
  if (!patternActive) return
  remaining = Math.max(0, remaining - dt)
  updateClock()
  if (remaining === 0) {
    patternActive = false
    setMusicScene('idle')
    bullets.length = 0
    swords.length = 0
    promptTitle.textContent = 'PATTERN CLEAR'
    startButton.textContent = 'REPLAY / ENTER'
    patternPrompt.hidden = false
    return
  }

  if (pattern === 'zone') {
    bladeZone = advanceBladeZone(bladeZone, patternDuration - remaining, width, height)
    if (impact === 0 && zoneHits(bladeZone, player)) {
      bladeZone.hit = true
      takeHit()
    }
    return
  }
  if (pattern === 'constellation') {
    constellation = advanceConstellation(constellation, patternDuration - remaining, width, height)
    if (constellation.fired) playEffect('laser')
    if (impact === 0 && constellationHits(constellation, player.x, player.y, oldX, oldY)) {
      constellation.hit = true
      takeHit()
    }
    return
  }
  if (pattern === 'sigils') {
    sigils = advanceSigils(sigils, patternDuration - remaining, width)
    if (sigils.fired) playEffect('laser')
    if (impact === 0 && sigilsHit(sigils, player.x, oldX)) {
      sigils.hit = true
      takeHit()
    }
    return
  }
  if (pattern === 'laser') {
    if (updateLaser(laser, boss, player, patternDuration - remaining)) {
      laser.hit = false
      playEffect('laser')
    }
    if (!laser.hit && impact === 0 && laserHits(laser, boss, player, oldX, oldY)) {
      laser.hit = true
      takeHit()
    }
    return
  }

  if (pattern === 'fan') {
    const elapsed = patternDuration - remaining
    if (elapsed >= fanBeats[fanVolley]) {
      const turn = fanVolley < 4 ? 0 : Math.sin((fanVolley - 3) * .76) * .29
      const gap = fanVolley < 4 ? .20 : .17
      const originY = boss.y - 42 + (reduced.matches ? 0 : Math.sin(bossMotion * 2.7) * 3)
      for (let ray = -4; ray <= 4; ray++) {
        const angle = Math.PI / 2 + turn + ray * gap
        const speed = fanVolley < 4 ? 145 : 170
        bullets.push({
          x: boss.x + 53, y: originY,
          vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
          starColor: fanColors[(ray + 4 + fanVolley) % fanColors.length],
        })
      }
      playEffect('fan')
      fanVolley++
    }
  } else {
    nextVolley -= dt
    while (nextVolley <= 0) {
      if (pattern === 'comet') bullets.push(createComet(boss, player))
      if (pattern === 'sword') swords.push(createSword(boss))
      const interval = patterns[pattern].interval
      nextVolley += pattern === 'comet' ? interval * (.72 + Math.random() * .62) : interval
    }
  }
  if (pattern === 'sword') {
    if (updateSwords(swords, player, dt, width, height, reduced.matches) && impact === 0) takeHit()
    return
  }

  for (let i = bullets.length - 1; i >= 0; i--) {
    const bullet = bullets[i]
    if (bullet.trail) steerComet(bullet, player, dt)
    const x = bullet.x - oldX
    const y = bullet.y - oldY
    const dx = bullet.vx * dt - (player.x - oldX)
    const dy = bullet.vy * dt - (player.y - oldY)
    bullet.x += bullet.vx * dt
    bullet.y += bullet.vy * dt
    const movementSquared = dx * dx + dy * dy
    const along = movementSquared ? Math.max(0, Math.min(1, -(x * dx + y * dy) / movementSquared)) : 0
    if (impact === 0 && Math.hypot(x + dx * along, y + dy * along) < bulletRadius + 6) {
      bullets.splice(i, 1)
      takeHit()
      if (lives === 0) return
    } else if (bullet.x < -16 || bullet.x > width + 16 || bullet.y < -16 || bullet.y > height + 16) {
      bullets.splice(i, 1)
    }
  }
}

function restart() {
  sigils = undefined
  constellation = undefined
  dialogue.hidden = true
  bladeZone = undefined
  setMusicScene('idle')
  gameHud.dataset.patternVisible = 'false'
  bossTitle.hidden = true
  patternActive = false
  arrival = 0
  remaining = patternDuration
  pattern = 'fan'
  nextVolley = fanVolley = laser.phase = 0
  bullets.length = 0
  swords.length = 0
  promptTitle.textContent = 'STARLIGHT FAN'
  startButton.textContent = 'START / ENTER'
  patternPrompt.hidden = false
  updateClock()
  clearInput()
  lives = maxLives
  impact = cooldown = sample = deathTime = 0
  fragments.length = 0
  focus = boosting = false
  Object.assign(player, { x: width / 2, y: height / 2, dx: 1, dy: 0, stretch: 0 })
  trail.length = sparks.length = rings.length = 0
  updateLife()
}

function update(dt) {
  bossMotion += dt
  impact = Math.max(0, impact - dt)
  if (lives === 0 && deathTime < deathDuration) {
    const before = deathTime
    deathTime = Math.min(deathDuration, deathTime + dt)
    const detonated = before < collapseTime && deathTime >= collapseTime
    if (detonated) playEffect('blast')
    if (detonated && !reduced.matches) {
      for (let i = 0; i < 92; i++) {
        fragments.push({
          angle: i * 2.39996,
          speed: 65 + Math.random() * 380,
          size: 1 + Math.random() * 4,
          color: ['#fff2cf', '#ff9d83', '#fa5875', '#63ffe2'][i % 4],
        })
      }
    }
  }
  offline.hidden = lives > 0 || deathTime < (reduced.matches ? 0.2 : deathDuration)
  const movement = lives > 0
  const x = movement * (Number(active('right')) - Number(active('left')))
  const y = movement * (Number(active('down')) - Number(active('up')))
  const length = Math.hypot(x, y)
  const dx = length ? x / length : 0
  const dy = length ? y / length : 0
  const nextFocus = movement && active('focus')
  if (nextFocus && !focus && !reduced.matches) rings.push({ x: player.x, y: player.y, life: 0.22, dash: false })
  focus = nextFocus
  cooldown = Math.max(0, cooldown - dt)

  if (dash <= 0 && length) {
    if (player.dx * dx + player.dy * dy < 0.8) {
      burst(7, -player.dx, -player.dy, 118, '#58efcb')
      player.stretch = 0.37
    }
    player.dx = dx
    player.dy = dy
  }
  if (movement && dashPressed && cooldown === 0) {
    playEffect('dash')
    dash = dashDuration
    cooldown = dashCooldown
    if (!reduced.matches) rings.push({ x: player.x, y: player.y, life: 0.36, dash: true })
    burst(26, -player.dx, -player.dy, 285, '#b1ffeb')
  }
  dashPressed = false
  boosting = dash > 0

  const dashStep = Math.min(dash, dt)
  const dashDistance = (560 + 740 * (dash - dashStep / 2) / dashDuration) * dashStep
  dash -= dashStep
  const moveDistance = (focus ? 122 : 340) * (dt - dashStep)
  const oldX = player.x
  const oldY = player.y
  player.x = Math.max(margin, Math.min(width - margin, player.x + player.dx * dashDistance + dx * moveDistance))
  player.y = Math.max(margin, Math.min(height - margin, player.y + player.dy * dashDistance + dy * moveDistance))
  updatePattern(dt, oldX, oldY)
  const moved = Math.hypot(player.x - oldX, player.y - oldY)
  const target = boosting ? 0.84 : moved > 0.01 && !focus ? 0.19 : 0
  player.stretch += (target - player.stretch) * (1 - Math.exp(-dt * 22))

  sample -= dt
  if (moved > 0.01 && sample <= 0 && !reduced.matches) {
    sample = boosting ? 0.008 : 0.022
    trail.push({ x: oldX, y: oldY, life: boosting ? 0.35 : focus ? 0.15 : 0.23, dash: boosting, focus })
    if (!focus || boosting) burst(1, -player.dx, -player.dy, boosting ? 135 : 85, '#55e7ce')
  }
  for (const collection of [trail, sparks, rings]) {
    for (let i = collection.length - 1; i >= 0; i--) {
      collection[i].life -= dt
      if (collection[i].life <= 0) collection.splice(i, 1)
    }
  }
  for (const spark of sparks) {
    spark.x += spark.vx * dt
    spark.y += spark.vy * dt
  }

  const label = lives === 0 ? 'OFFLINE' : boosting ? 'DASH' : focus ? 'FOCUS' : length ? 'TRAVERSE' : 'STANDBY'
  if (mode.textContent !== label) mode.textContent = label
  const coordinates = Math.round(player.x) + ' / ' + Math.round(player.y)
  if (position.textContent !== coordinates) position.textContent = coordinates
  charge.style.transform = 'scaleX(' + (1 - cooldown / dashCooldown) + ')'
  const status = cooldown > 0 ? 'RECOVER' : 'READY'
  if (dashState.textContent !== status) dashState.textContent = status
}

const background = document.createElement('canvas')
background.width = width
background.height = height
const bg = background.getContext('2d')
const glow = bg.createRadialGradient(width / 2, height / 2, 30, width / 2, height / 2, 520)
glow.addColorStop(0, '#14242d')
glow.addColorStop(1, '#080d13')
bg.fillStyle = glow
bg.fillRect(0, 0, width, height)
bg.fillStyle = '#29404b'
for (let x = 24; x < width; x += 24) {
  for (let y = 24; y < height; y += 24) bg.fillRect(x, y, 1, 1)
}
bg.strokeStyle = '#223640'
bg.strokeRect(28.5, 28.5, width - 57, height - 57)
bg.beginPath()
bg.moveTo(width / 2 + 0.5, 29)
bg.lineTo(width / 2 + 0.5, height - 29)
bg.moveTo(29, height / 2 + 0.5)
bg.lineTo(width - 29, height / 2 + 0.5)
bg.stroke()
bg.strokeStyle = '#2c4650'
bg.beginPath()
bg.arc(width / 2, height / 2, 72, 0, Math.PI * 2)
bg.stroke()
bg.font = '10px monospace'
bg.fillStyle = '#64808a'
bg.textAlign = 'center'
bg.fillText('+ Y', width / 2, height - 39)
bg.fillText('+ X', width - 47, height / 2 - 10)

function drawBlast(age) {
  const { x, y } = player
  const progress = Math.min(1, age / blastTime)
  const fade = 1 - progress
  const radius = 8 + 510 * (1 - fade ** 2.7)
  const band = 12 + progress * 20

  // Refract the background in narrow concentric bands around the wavefront.
  for (let i = -3; i <= 3; i++) {
    const outer = radius + (i + 1) * band / 3
    if (outer <= 0) continue
    ctx.save()
    ctx.beginPath()
    ctx.arc(x, y, outer, 0, Math.PI * 2)
    const inner = Math.max(0, outer - band / 3)
    if (inner > 0) ctx.arc(x, y, inner, 0, Math.PI * 2)
    ctx.clip('evenodd')
    const scale = 1 + Math.cos(i * 0.45) * 0.19 * fade
    ctx.translate(x, y)
    ctx.scale(scale, scale)
    ctx.drawImage(background, -x, -y)
    ctx.restore()
  }
  ctx.save()
  for (const offset of [0, -band * 0.8]) {
    ctx.globalAlpha = fade ** 2 * (offset ? 0.36 : 0.9)
    ctx.strokeStyle = offset ? '#63ffe2' : '#ffd0ad'
    ctx.lineWidth = offset ? 1 : 2.5
    ctx.beginPath()
    ctx.arc(x, y, Math.max(1, radius + offset), 0, Math.PI * 2)
    ctx.stroke()
  }
  const flash = Math.max(0, 1 - age / 0.17)
  if (flash > 0) {
    const halo = ctx.createRadialGradient(x, y, 0, x, y, 95 + age * 200)
    halo.addColorStop(0, '#fff7da')
    halo.addColorStop(0.24, '#ffaf81')
    halo.addColorStop(1, '#ff537000')
    ctx.globalAlpha = flash ** 2 * 0.85
    ctx.fillStyle = halo
    ctx.fillRect(x - 130, y - 130, 260, 260)
  }
  for (const fragment of fragments) {
    const dx = Math.cos(fragment.angle)
    const dy = Math.sin(fragment.angle)
    const distance = fragment.speed * (1 - Math.exp(-age * 4))
    const px = x + dx * distance
    const py = y + dy * distance
    const streak = fragment.size + fragment.speed * 0.09 * fade ** 3
    ctx.globalAlpha = fade ** 1.6
    ctx.lineWidth = Math.max(1, fragment.size * fade)
    ctx.strokeStyle = fragment.color
    ctx.beginPath()
    ctx.moveTo(px, py)
    ctx.lineTo(px - dx * streak, py - dy * streak)
    ctx.stroke()
  }
  ctx.restore()
}

function drawFanStar(x, y, size, color, glow) {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = color
  if (glow && !reduced.matches) {
    ctx.shadowColor = color
    ctx.shadowBlur = 14
  }
  ctx.beginPath()
  for (let point = 0; point < 10; point++) {
    const angle = point * Math.PI / 5 - Math.PI / 2
    const radius = point % 2 ? size * .46 : size
    ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius)
  }
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function draw() {
  ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
  const cinematic = lives === 0 && deathTime < deathDuration && !reduced.matches
  const collapse = cinematic && deathTime < collapseTime
  const age = Math.max(0, deathTime - collapseTime)
  if (cinematic) {
    const zoom = collapse
      ? 1 + 0.42 * (deathTime / collapseTime) ** 2
      : 1 + 0.42 * Math.exp(-age * 12) * (1 - age / blastTime)
    const kick = collapse ? 0 : Math.sin(age * 67) * Math.exp(-age * 16) * 8
    ctx.translate(player.x, player.y)
    ctx.scale(zoom, zoom)
    ctx.translate(-player.x, -player.y)
    // Keep the canvas covered even when the player dies at a wall.
    const overdraw = 1 - 1 / zoom
    ctx.translate(Math.min(overdraw * player.x, Math.max(-overdraw * (width - player.x), kick)), 0)
  }
  ctx.drawImage(background, 0, 0)
  if (cinematic && !collapse) drawBlast(age)
  if (patternActive && pattern === 'zone' && bladeZone) drawBladeZone(ctx, bladeZone, width, height, reduced.matches)
  if (patternActive && pattern === 'constellation' && constellation) drawConstellation(ctx, constellation, reduced.matches)
  if (patternActive && pattern === 'sigils' && sigils) drawSigils(ctx, sigils, height, reduced.matches)
  if (patternActive && pattern === 'laser') drawLaser(ctx, background, laser, boss, reduced.matches)
  if (arrival > 0) {
    const elapsed = arrivalTime - arrival
    ctx.fillStyle = 'rgb(11 5 26 / ' + Math.max(0, .34 - Math.max(0, elapsed - 7.6) * .23) + ')'
    ctx.fillRect(0, 0, width, height)
    drawAstra(ctx, boss, elapsed, true, reduced.matches)
  } else if (patternActive) {
    drawAstra(ctx, boss, bossMotion, false, reduced.matches)
  }
  if (patternActive && pattern === 'sword') drawSwords(ctx, swords, reduced.matches)
  if (patternActive) {
    if (pattern === 'comet' && !reduced.matches) {
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      for (const bullet of bullets) drawCometTrail(ctx, bullet)
      ctx.restore()
    }
    if (pattern === 'fan') {
      const until = fanBeats[fanVolley] - (patternDuration - remaining)
      if (until >= 0 && until < .42) {
        const bob = reduced.matches ? 0 : Math.sin(bossMotion * 2.7) * 3
        drawFanStar(boss.x + 53, boss.y - 42 + bob, 5 + 10 * (1 - until / .42), '#ffe3a0', true)
      }
    }
    for (const bullet of bullets) {
      if (bullet.starColor) {
        drawFanStar(bullet.x, bullet.y, 6.5, bullet.starColor, false)
        continue
      }
      ctx.fillStyle = bullet.color ?? '#d05caa'
      ctx.beginPath()
      ctx.arc(bullet.x, bullet.y, bulletRadius + 2, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = bullet.trail ? '#f4ffff' : '#ffd3ed'
      ctx.beginPath()
      ctx.arc(bullet.x, bullet.y, bulletRadius - 1, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  for (const point of trail) {
    const size = point.dash ? 20 : point.focus ? 4 : 9
    ctx.globalAlpha = Math.min(0.7, point.life * (point.focus ? 3 : 2))
    ctx.fillStyle = point.dash ? '#84ffe4' : '#43dabc'
    ctx.fillRect(point.x - size / 2, point.y - size / 2, size, size)
  }
  for (const spark of sparks) {
    ctx.globalAlpha = Math.min(0.8, spark.life * 3)
    ctx.strokeStyle = spark.color
    ctx.beginPath()
    ctx.moveTo(spark.x, spark.y)
    ctx.lineTo(spark.x - spark.vx * 0.025, spark.y - spark.vy * 0.025)
    ctx.stroke()
  }
  for (const ring of rings) {
    const progress = 1 - ring.life / (ring.dash ? 0.36 : 0.22)
    const radius = 12 + (ring.dash ? 44 : 17) * progress
    ctx.globalAlpha = (1 - progress) * 0.65
    ctx.strokeStyle = '#82ffe0'
    ctx.strokeRect(ring.x - radius, ring.y - radius, radius * 2, radius * 2)
  }
  ctx.globalAlpha = 1
  ctx.save()
  ctx.translate(player.x, player.y)
  if (collapse) {
    const tension = deathTime / collapseTime
    ctx.translate(Math.sin(deathTime * 108) * tension * 6, Math.cos(deathTime * 91) * tension * 5)
    ctx.rotate(Math.sin(deathTime * 82) * tension * 0.42)
    ctx.scale(1 - tension * 0.45, 1 - tension * 0.45)
    ctx.strokeStyle = '#ffae93'
    ctx.globalAlpha = tension * 0.65
    const radius = 10 + 37 * (1 - tension) ** 2
    ctx.strokeRect(-radius, -radius, radius * 2, radius * 2)
    ctx.globalAlpha = 1
  }
  if (impact > 0 && !reduced.matches) {
    const duration = 0.28
    const fade = impact / duration
    const radius = 10 + 24 * (1 - fade * fade)
    ctx.globalAlpha = fade * 0.8
    ctx.strokeStyle = '#ff9f94'
    ctx.strokeRect(-radius, -radius, radius * 2, radius * 2)
    ctx.globalAlpha = 1
    ctx.rotate(Math.sin(fade * Math.PI * 3) * fade * 0.26)
    ctx.scale(1 + fade * 0.22, 1 - fade * 0.24)
  }
  if (lives === 0 && !collapse) {
    ctx.restore()
    return
  }
  if (focus && !boosting) {
    ctx.strokeStyle = '#81ffe0'
    for (const x of [-1, 1]) {
      for (const y of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(x * 8, y * 13)
        ctx.lineTo(x * 13, y * 13)
        ctx.lineTo(x * 13, y * 8)
        ctx.stroke()
      }
    }
  }
  const stretch = reduced.matches ? 0 : player.stretch
  const angle = Math.atan2(player.dy, player.dx)
  ctx.rotate(angle)
  ctx.scale(1 + stretch, 1 / (1 + stretch * 0.65))
  ctx.rotate(-angle)
  const size = focus && !boosting ? 11 : 15
  ctx.shadowColor = '#46ffd0'
  ctx.shadowBlur = boosting ? 24 : 13
  ctx.fillStyle = collapse ? '#fff0d7' : impact > 0 ? '#ff9f94' : boosting ? '#b9ffef' : '#51f1cf'
  ctx.fillRect(-size / 2, -size / 2, size, size)
  ctx.shadowBlur = 0
  ctx.strokeStyle = '#dbfff5'
  ctx.strokeRect(-size / 2 + 0.5, -size / 2 + 0.5, size - 1, size - 1)
  ctx.restore()
}

function resize() {
  const scale = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale))
  canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale))
}
new ResizeObserver(resize).observe(canvas)
resize()
let previous = performance.now()
function frame(now) {
  update(Math.max(0, Math.min(0.04, (now - previous) / 1000)))
  previous = now
  draw()
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
