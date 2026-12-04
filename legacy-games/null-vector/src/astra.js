import portraitUrl from './astra.png'
const portrait = new Image()
portrait.src = portraitUrl
function drawPortrait(ctx, height) {
  if (!portrait.naturalWidth) return
  const width = height * portrait.naturalWidth / portrait.naturalHeight
  ctx.drawImage(portrait, -width / 2, -height / 2, width, height)
}

export const overtureDuration = 9.2
const tau = Math.PI * 2
const clamp = t => Math.min(1, Math.max(0, t))

function star(ctx, x, y, radius, inner = .44, angle = 0) {
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5 - Math.PI / 2 + angle
    const r = radius * (i % 2 ? inner : 1)
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r)
  }
  ctx.closePath()
}

export function drawAstra(ctx, boss, t, intro, reduced) {
  const motion = reduced ? 0 : t
  const y = boss.y + Math.sin(motion * 2.7) * 3
  const reveal = intro ? clamp((t - 2.45) / .48) : 1
  ctx.save()
  ctx.translate(boss.x, y)
  if (intro && t < 3.05) {
    const fall = clamp(t / .9)
    ctx.fillStyle = '#ffe5a0'
    star(ctx, 0, -108 * (1 - fall) ** 2, 7 + fall * 4)
    ctx.fill()
    const prism = clamp((t - .65) / .8) * (1 - clamp((t - 2.55) / .5))
    if (prism > 0) {
      ctx.globalAlpha = prism
      ctx.strokeStyle = '#f8cfe5'
      star(ctx, 0, 0, 78, .72, motion * .35)
      ctx.stroke()
      for (let i = 0; i < 6; i++) {
        const a = i * tau / 6 + motion * 1.8
        const b = a + tau / 6
        ctx.fillStyle = ['#cba2ff69','#ffb8da69','#ffe3a569','#acdcff69','#e6b0ff69','#fff3dd69'][i]
        ctx.beginPath()
        ctx.moveTo(0, -59)
        ctx.lineTo(Math.cos(a) * 43, Math.sin(a) * 18)
        ctx.lineTo(0, 62)
        ctx.lineTo(Math.cos(b) * 43, Math.sin(b) * 18)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
      }
      if (t > 1.5 && portrait.naturalWidth) {
        ctx.filter = 'brightness(0) invert(1)'
        ctx.globalAlpha = .46 * prism * clamp((t - 1.5) / .4)
        drawPortrait(ctx, 104)
        ctx.filter = 'none'
      }
    }
  }
  if (reveal > 0) {
    ctx.save()
    ctx.globalAlpha = reveal
    const spin = intro && !reduced ? clamp((t - 2.85) / .87) : 1
    ctx.scale(Math.cos(spin * tau), 1)
    const lift = intro && !reduced ? Math.sin(Math.PI * clamp((t - 3.55) / 1.15)) : 0
    ctx.translate(0, -lift * 8)
    drawPortrait(ctx, 136)
    if (intro && !reduced && t >= 3.9 && t < 4.65) {
      ctx.globalAlpha *= 1 - (t - 3.9) / .75
      ctx.fillStyle = '#fff1bc'
      star(ctx, 53, -42, 8 + lift * 10, .2)
      ctx.fill()
    }
    ctx.restore()
  }
  if (intro && !reduced) {
    for (const [start, count] of [[2.52, 27], [4.1, 34]]) {
      const p = clamp((t - start) / 1.3)
      if (!p || p >= 1) continue
      ctx.globalAlpha = (1 - p) ** 2
      for (let i = 0; i < count; i++) {
        const a = i * 2.39996
        const r = (24 + i % 8 * 13) * (1 - (1 - p) ** 2)
        ctx.fillStyle = ['#ffd67d', '#ffa9e0', '#c9aaff'][i % 3]
        star(ctx, Math.cos(a) * r, Math.sin(a) * r, 2 + i % 5, .38, a + p)
        ctx.fill()
      }
    }
  }
  ctx.restore()
}
