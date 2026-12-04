import Phaser from 'phaser';

export const SCRATCH_WIND_MS = 710;
export const SCRATCH_FOLLOWUP_MS = 425;
export const SCRATCH_FINISH_MS = 615;
const CUT_MS = 240;
const STAGGER_MS = 48;
const INK = 0x25131b;
const CRIMSON = 0x8f263d;
const LIGHT = 0xffc8a0;

type Lane = { start: number; end: number };
export type ScratchField = { lanes: Lane[]; top: number; floor: number; width: number; direction: number };
export type ScratchView = ScratchField & { age: number; warning: boolean; windMs: number };
type PlayerBounds = { left: number; right: number; top: number; bottom: number };

const clamp = (value: number) => Phaser.Math.Clamp(value, 0, 1);
const widthAt = (width: number, progress: number) => width * (.10 + .90 * Math.sin(progress * Math.PI) ** .63);

export function planWorldScratch(camera: Phaser.Cameras.Scene2D.Camera, floor: number,
  targetX: number, direction: number): ScratchField {
  const span = camera.displayWidth;
  const center = camera.midPoint.x;
  const gap = span * .276;
  const halfTilt = direction * span * .14;
  const nearest = Phaser.Math.Clamp(Math.round((targetX - center - halfTilt) / gap), -1, 1);
  const offset = Phaser.Math.Clamp(targetX - center - halfTilt - nearest * gap, -span * .078, span * .078);
  const lanes = [-1, 0, 1].map(index => {
    const x = center + offset + index * direction * gap;
    return { start: x - halfTilt, end: x + halfTilt };
  });
  return { lanes, top: floor - Math.max(555, camera.displayHeight - 90), floor,
    width: Phaser.Math.Clamp(span * .132, 45, 228), direction };
}

export function scratchHits(field: ScratchField, age: number, previousAge: number, body: PlayerBounds) {
  const { lanes, top, floor, width } = field;
  const height = floor - top;
  for (const [index, lane] of lanes.entries()) {
    const delay = index * STAGGER_MS;
    const from = Math.max(clamp((previousAge - delay) / CUT_MS), (body.top - top - 8) / height);
    const to = Math.min(clamp((age - delay) / CUT_MS), (body.bottom - top + 8) / height);
    if (to <= from) continue;

    const x0 = Phaser.Math.Linear(lane.start, lane.end, from);
    const x1 = Phaser.Math.Linear(lane.start, lane.end, to);
    const padding = widthAt(width, (from + to) / 2) * .48;
    if (body.right >= Math.min(x0, x1) - padding && body.left <= Math.max(x0, x1) + padding) return true;
  }
  return false;
}

function cutRibbon(layer: Phaser.GameObjects.Graphics, field: ScratchField, lane: Lane,
  tip: number, scale: number, color: number, alpha: number) {
  const left: Phaser.Math.Vector2[] = [];
  const right: Phaser.Math.Vector2[] = [];
  for (let point = 0; point <= 18; point++) {
    const t = tip * (point / 18);
    const y = Phaser.Math.Linear(field.top, field.floor, t);
    const center = Phaser.Math.Linear(lane.start, lane.end, t);
    const barbs = 1 + Math.sin(t * 144) * .16 + Math.cos(t * 57) * .11;
    const half = widthAt(field.width, t) * scale * .5 * Math.min(1, (tip - t + .018) * 23);
    left.push(new Phaser.Math.Vector2(center - half * barbs, y));
    right.push(new Phaser.Math.Vector2(center + half / barbs, y));
  }
  layer.fillStyle(color, alpha).fillPoints(left.concat(right.reverse()), true);
}

export function drawWorldScratch(layer: Phaser.GameObjects.Graphics, scratch: ScratchView, reducedMotion: boolean) {
  const { lanes, top, floor, width, age, warning, windMs } = scratch;
  for (const [index, lane] of lanes.entries()) {
    if (warning) {
      const charge = reducedMotion ? .8 : clamp(age / windMs);
      layer.lineStyle(width * (.12 + charge * .14), CRIMSON, .13 + charge * .12)
        .lineBetween(lane.start, top, lane.end, floor);
      layer.lineStyle(2.5, CRIMSON, .36 + charge * .32).lineBetween(lane.start, top, lane.end, floor);
      layer.lineStyle(2.4, CRIMSON, .86).strokeEllipse(lane.end, floor - 9, width * .74, 13);
      continue;
    }

    const elapsed = age - index * STAGGER_MS;
    if (elapsed <= 0) continue;
    const tip = clamp(elapsed / CUT_MS);
    const fade = 1 - clamp((elapsed - CUT_MS - 32) / 246);
    if (fade <= 0) continue;

    cutRibbon(layer, scratch, lane, tip, 1.14, INK, fade * .92);
    cutRibbon(layer, scratch, lane, tip, .76, CRIMSON, fade);
    cutRibbon(layer, scratch, lane, tip, .26, LIGHT, fade * (reducedMotion ? .44 : .82));

    if (reducedMotion) continue;
    for (let chip = 1; chip <= 9; chip++) {
      const t = chip / 10;
      if (t > tip) break;
      const y = Phaser.Math.Linear(top, floor, t);
      const side = chip % 2 ? -1 : 1;
      const edge = Phaser.Math.Linear(lane.start, lane.end, t) + widthAt(width, t) * side * (.72 + chip % 3 * .16);
      layer.fillStyle(chip % 3 ? CRIMSON : LIGHT, fade * .76)
        .fillTriangle(edge, y - 15, edge + width * .15 * side, y - 4, edge + 3 * side, y + 11);
    }
    if (tip === 1) {
      const ring = clamp((elapsed - CUT_MS) / 190);
      layer.lineStyle(3, LIGHT, (1 - ring) * .9).strokeEllipse(lane.end, floor - 6, width * (.56 + ring * .82), 10 + ring * 9);
    }
  }
}
