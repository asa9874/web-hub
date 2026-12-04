import { DIRECTIONS, MAP_EXIT_HALF_SIZE, regionPort, regionRect } from '../game/maps/world';
import type { WorldRegion } from '../game/maps/world';

function stroke(ax: number, ay: number, bx: number, by: number, seed: number) {
  const length = Math.hypot(bx - ax, by - ay), steps = Math.max(1, Math.ceil(length / 18));
  const nx = -(by - ay) / length, ny = (bx - ax) / length;
  let path = `M${ax},${ay}`;
  for (let i = 1; i <= steps; i++) {
    const jitter = i === steps ? 0 : Math.sin(i * 7.3 + seed) * 1.15;
    path += ` L${ax + (bx - ax) * i / steps + nx * jitter},${ay + (by - ay) * i / steps + ny * jitter}`;
  }
  return path;
}

/** Draw open-ended ink walls from rectangular world bounds, not framed UI cards. */
export function mapRoom(region: WorldRegion, index: number) {
  const { x, y, width: w, height: h } = regionRect(region);
  const vertical = h > w, cx = x + w / 2, cy = y + h / 2;
  let outline = '', hatch = '';
  for (const [i, direction] of DIRECTIONS.entries()) {
    const p = regionPort(region, direction);
    const horizontal = direction === 'north' || direction === 'south';
    const a = horizontal ? { x: x + 5, y: p.y } : { x: p.x, y: y + 5 };
    const b = horizontal ? { x: x + w - 5, y: p.y } : { x: p.x, y: y + h - 5 };
    const length = horizontal ? w - 10 : h - 10;
    const gap = region.links[direction] ? horizontal ? MAP_EXIT_HALF_SIZE.x : MAP_EXIT_HALF_SIZE.y : 0;
    if (gap) {
      outline += stroke(a.x, a.y, horizontal ? p.x - gap : p.x, horizontal ? p.y : p.y - gap, i + index);
      outline += stroke(horizontal ? p.x + gap : p.x, horizontal ? p.y : p.y + gap, b.x, b.y, i + index + 3);
    } else outline += stroke(a.x, a.y, b.x, b.y, i + index);
    const ox = direction === 'east' ? 1 : direction === 'west' ? -1 : 0;
    const oy = direction === 'south' ? 1 : direction === 'north' ? -1 : 0;
    for (let d = 14; d < length - 10; d += 19) {
      const doorway = horizontal ? p.x - a.x : p.y - a.y;
      if (gap && Math.abs(d - doorway) < gap + 12) continue;
      const hx = a.x + (horizontal ? d : 0), hy = a.y + (horizontal ? 0 : d);
      const depth = 5 + (Math.sin(d * .7 + index) + 1) * 3;
      hatch += `M${hx + ox * 3},${hy + oy * 3} l${ox * depth - (horizontal ? 4 : 0)},${oy * depth - (horizontal ? 0 : 4)}`;
    }
  }
  outline += `M${x + 5},${y}L${x},${y + 5} M${x + w - 5},${y}L${x + w},${y + 5}` +
    ` M${x + 5},${y + h}L${x},${y + h - 5} M${x + w - 5},${y + h}L${x + w},${y + h - 5}`;
  const floor = `M${x + 5},${y}H${x + w - 5}L${x + w},${y + 5}V${y + h - 5}L${x + w - 5},${y + h}H${x + 5}L${x},${y + h - 5}V${y + 5}Z`;
  const portrait = region.boss === 'nekotama'
    ? { file: 'nekotama.png', x: 58, y: 24, width: 82, height: 84, imageWidth: 768, imageHeight: 468 }
    : region.boss === 'dragon-maiden'
      ? { file: 'dragon-maiden-idle-v2.png', x: 56, y: 25, width: 88, height: 88, imageWidth: 192, imageHeight: 156 }
      : region.boss === 'elise'
        ? { file: 'elise-marionette.png', x: 56, y: 24, width: 84, height: 84, imageWidth: 192, imageHeight: 156 }
        : region.boss === 'sword-saint'
          ? {file:'sword-saint-idle.png',x:65,y:25,width:75,height:85,imageWidth:192,imageHeight:156}
          : undefined;
  return `<path class="wm-room-fill" d="${floor}"/>
    <path class="wm-room-wash" d="${floor}"/>
    <path class="wm-room-grid" d="${floor}"/>
    <path class="wm-wall-bleed" d="${outline}"/>
    <path class="wm-room-outline" d="${outline}"/>
    <path class="wm-cut-face" d="${hatch}"/>
    ${region.name ? `<text class="wm-room-name" x="${x + 10}" y="${y + 18}">${region.name}</text>` : ''}
    ${portrait ? `<svg class="wm-boss-face" x="${cx - 28}" y="${cy - 32}" width="56" height="56" viewBox="${portrait.x} ${portrait.y} ${portrait.width} ${portrait.height}" overflow="hidden" aria-hidden="true">
      <defs><clipPath id="wm-boss-crop-${region.id}"><rect x="${portrait.x}" y="${portrait.y}" width="${portrait.width}" height="${portrait.height}"/></clipPath></defs>
      <image href="${import.meta.env.BASE_URL}art/${portrait.file}" x="0" y="0" width="${portrait.imageWidth}" height="${portrait.imageHeight}" clip-path="url(#wm-boss-crop-${region.id})"/>
    </svg>` : ''}
    <g class="wm-you" transform="translate(${vertical ? cx : x + w - 56},${vertical ? y + h - 48 : cy})" aria-hidden="true">
      <g transform="scale(.72)">
      <circle class="wm-you-ripple" r="20"/>
      <path d="M0-16Q13-4 8 5Q5 12 0 14Q-11 8-9 0Q-7-7 0-16Z"/>
      <path class="wm-you-core" d="M0-6Q6 2 0 7Q-5 2 0-6Z"/>
      </g>
    </g>`;
}
