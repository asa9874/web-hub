import Phaser from 'phaser';
import {
  PLAYER_MAX_FALL_SPEED, ACTOR_MAX_SPEED, AIR_JUMP_SPEED, DODGE, FOX,
  JUMP_SPEED, PLAYER_GRAVITY, RUN_ACCELERATION, RUN_SPEED, playerGravity, dodgeSpeed,
} from './PlayerMotion';

type Stone = { x: number; width: number; height: number; bottom?: number; thorns?: boolean };
type Lesson = {
  id: 'jump' | 'double-jump' | 'dash';
  near: number; end: number; start: number; jumpAt: number;
  label: { x: number; above: number; keys: string; action: string; note?: string };
};
type Course = { spawn: number; stones: readonly Stone[]; lessons: readonly Lesson[] };

// Heights are relative to the room's grid-derived floor. The 198-high wall exceeds
// a full first jump (~144). The dash slot is 88 high for a 70-high player: its
// 190-unit length exceeds the time available to run/double-jump through it.
export const TUTORIAL_COURSES: Readonly<Record<string, Course>> = {
  'start-west': {
    spawn: 145,
    stones: [{ x: 325, width: 110, height: 100 }, { x: 850, width: 140, height: 198 }],
    lessons: [
      { id: 'jump', near: 90, end: 495, start: 145, jumpAt: 205,
        label: { x: 285, above: 270, keys: 'A · D     SPACE', action: '이동          점프' } },
      { id: 'double-jump', near: 500, end: 1055, start: 520, jumpAt: 535,
        label: { x: 770, above: 365, keys: 'SPACE  →  SPACE', action: '공중에서 한 번 더 · 이단 점프' } },
    ],
  },
  'path-west': {
    spawn: 145,
    stones: [
      { x: 600, width: 190, height: 110, thorns: true },
      { x: 600, width: 190, height: 500, bottom: 198 },
    ],
    lessons: [
      { id: 'dash', near: 210, end: 915, start: 360, jumpAt: 455,
        label: { x: 330, above: 260, keys: 'SPACE  →  마우스 우클릭', action: '도약 후, 커서 방향으로 대쉬', note: '착지하면 다시 사용할 수 있다' } },
    ],
  },
};

type TutorialPlayer = { zone: Phaser.GameObjects.Zone; body: Phaser.Physics.Arcade.Body };

/** Proximity-driven, non-blocking hints and a ghost using real Arcade collisions. */
export class Tutorial {
  readonly solids: Phaser.GameObjects.Zone[] = [];
  readonly completed = new Set<string>();
  private readonly art: Phaser.GameObjects.Graphics;
  private readonly hint: Phaser.GameObjects.Container;
  private readonly keys: Phaser.GameObjects.Text;
  private readonly action: Phaser.GameObjects.Text;
  private readonly note: Phaser.GameObjects.Text;
  private readonly ghost: Phaser.GameObjects.Sprite;
  private readonly ghostZone: Phaser.GameObjects.Zone;
  private readonly ghostBody: Phaser.Physics.Arcade.Body;
  private readonly echoes: Phaser.GameObjects.Sprite[];
  private readonly motes: Phaser.GameObjects.Graphics;
  private lesson?: Lesson;
  private alpha = 0;
  private clock = 0;
  private waitUntil = 0;
  private ghostPhase: 'waiting' | 'run' | 'jump' | 'double' | 'dash' | 'land' | 'finish' = 'waiting';
  private finishAt = 0;
  private dashAt = -Infinity;
  private nextEcho = 0;
  private echoIndex = 0;
  private retryUntil = 0;
  private retryX = 440;
  private readonly course: Course;

  static spawnFor(regionId: string) { return TUTORIAL_COURSES[regionId]?.spawn; }

  constructor(private readonly scene: Phaser.Scene, regionId: string, private readonly floor: number,
    private readonly player: TutorialPlayer, floorZone: Phaser.GameObjects.Zone,
    private readonly reducedMotion: boolean, private readonly retry: (x: number) => void) {
    this.course = TUTORIAL_COURSES[regionId];
    this.art = scene.add.graphics().setDepth(3);
    this.motes = scene.add.graphics().setDepth(8);
    for (const stone of this.course.stones) {
      const bottom = floor - (stone.bottom ?? 0);
      const zone = scene.add.zone(stone.x + stone.width / 2, bottom - stone.height / 2, stone.width, stone.height);
      scene.physics.add.existing(zone, true);
      this.solids.push(zone);
      // The fox artwork's head extends ~30 above its body collider. Reserve that
      // same visual headroom under the ceiling so the sprite never clips stone.
      const headroom = stone.bottom ? 30 : 0;
      this.paintStone({ ...stone, height: stone.height - headroom }, bottom - headroom);
    }
    scene.physics.add.collider(player.zone, this.solids);

    this.ghostZone = scene.add.zone(0, 0, 37, 70);
    scene.physics.add.existing(this.ghostZone);
    this.ghostBody = this.ghostZone.body as Phaser.Physics.Arcade.Body;
    this.ghostBody.setGravityY(PLAYER_GRAVITY).setMaxVelocity(ACTOR_MAX_SPEED, PLAYER_MAX_FALL_SPEED);
    this.ghostBody.enable = false;
    scene.physics.add.collider(this.ghostZone, [floorZone, ...this.solids]);
    this.ghost = scene.add.sprite(0, 0, 'fox', FOX.idle).setOrigin(.5, 151 / 156).setScale(.88)
      .setTint(0x82989b).setAlpha(0).setDepth(6);
    this.echoes = Array.from({ length: 7 }, () => scene.add.sprite(0, 0, 'fox', FOX.rise)
      .setOrigin(.5, 151 / 156).setScale(.88).setTint(0x82989b).setAlpha(0).setDepth(5));
    const textStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: '"Nanum Myeongjo", "Batang", serif', fontSize: '21px', color: '#4f4943',
      align: 'center', padding: { x: 5, y: 5 },
      shadow: { offsetX: 0, offsetY: 1, color: '#fffdf3', blur: 5, fill: true },
    };
    this.keys = scene.add.text(0, 0, '', { ...textStyle, color: '#783d3d', fontSize: '23px' }).setOrigin(.5);
    this.action = scene.add.text(0, 36, '', textStyle).setOrigin(.5);
    this.note = scene.add.text(0, 69, '', { ...textStyle, fontSize: '15px' }).setOrigin(.5).setAlpha(.75);
    this.hint = scene.add.container(0, 0, [this.keys, this.action, this.note]).setDepth(10).setAlpha(0);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.completed.clear());
  }

  private paintStone(stone: Stone, bottom: number) {
    const g = this.art, { x, width: w, height: h } = stone, top = bottom - h;
    // Uneven ink-cut stone, weathered faces and a thin paper-coloured crest.
    const outline = [
      { x, y: top + 5 }, { x: x + w * .28, y: top }, { x: x + w * .72, y: top + 2 },
      { x: x + w, y: top + 7 }, { x: x + w - 2, y: bottom - 10 },
      { x: x + w, y: bottom }, { x: x + 3, y: bottom }, { x: x + 1, y: top + h * .42 },
    ].map(p => new Phaser.Math.Vector2(p.x, p.y));
    g.fillStyle(0xdad6cc, 1).fillPoints(outline, true);
    g.fillStyle(0xf3eee3, .7).fillRect(x + 5, top + 10, 12, h - 11);
    g.fillStyle(0x7a746b, .16).fillRect(x + w - 17, top + 9, 15, h - 10);
    g.lineStyle(2.6, 0x37332f, .9).strokePoints(outline, true);
    g.lineStyle(2, 0xfffcf0, .9).lineBetween(x + 3, top + 5, x + w - 4, top + 6);
    for (let y = top + 36; y < bottom - 12; y += 43) {
      const seed = Math.floor(y * 3 + x) % 17;
      g.lineStyle(1, 0x625c53, .35).lineBetween(x + 9, y, x + w - 11, y + seed * .25);
      g.lineBetween(x + 27 + seed, y, x + 34 + seed, y + 22);
      g.lineStyle(1, 0x736e65, .12).lineBetween(x + 25, y + 12, x + w - 25, y + 9);
      g.lineBetween(x + w - 33, y + 17, x + w - 22, y + 13);
    }
    if (stone.thorns) {
      g.lineStyle(2, 0x873e43, .85).lineBetween(x, top + 3, x + w, top + 3);
      for (let i = 7; i < w; i += 15) {
        g.fillStyle(0x74353c, .9).fillTriangle(x + i - 4, top + 2, x + i + 4, top + 2, x + i, top - 7);
      }
    } else if (!stone.bottom) {
      // A few quiet grass strokes at the base, rather than a rectangular UI-like frame.
      g.lineStyle(2, 0x6e6b58, .8);
      for (let i = 0; i < 4; i++) g.lineBetween(x - 9 + i * 5, bottom, x - 12 + i * 6, bottom - 12 - i % 2 * 6);
    }
  }

  update(delta: number) {
    this.clock += delta;
    const b = this.player.body;
    if (b.blocked.down && Math.abs(b.bottom - this.floor) < 2) {
      if (b.center.x < 560) this.retryX = 440;
      else if (b.center.x > 840) this.retryX = 950;
    }
    for (const lesson of this.course.lessons) {
      if (b.left > lesson.end && b.blocked.down) this.completed.add(lesson.id);
      if (b.center.x < lesson.near - 40) this.completed.delete(lesson.id);
    }
    const near = this.course.lessons.find(l => b.center.x >= l.near && b.center.x <= l.end + 30 && !this.completed.has(l.id));
    if (near && near !== this.lesson) this.begin(near);
    const visible = !!near && near === this.lesson;
    this.alpha = Phaser.Math.Linear(this.alpha, visible ? 1 : 0, Math.min(1, delta / 180));
    if (this.lesson) {
      const bob = this.reducedMotion ? 0 : Math.sin(this.clock / 850) * 3;
      this.hint.setPosition(this.lesson.label.x, this.floor - this.lesson.label.above + bob).setAlpha(this.alpha * .72);
    }
    this.motes.clear();
    this.echoes.forEach(e => e.setAlpha(Math.max(0, e.alpha - delta / 950)));
    if (visible) this.advanceGhost(delta);
    else {
      this.ghostBody.enable = false;
      this.ghost.setAlpha(this.alpha * .29);
      if (this.alpha < .01) this.lesson = undefined;
    }
    if (this.clock >= this.retryUntil && this.course.stones.some(s => s.thorns && this.onThorns(b, s))) {
      this.retryUntil = this.clock + 350;
      this.retry(this.retryX);
    }
  }

  private onThorns(b: Phaser.Physics.Arcade.Body, s: Stone) {
    const y = this.floor - s.height;
    return b.right > s.x + 1 && b.left < s.x + s.width - 1 && b.bottom >= y - 2 && b.top < y + 9;
  }

  private begin(lesson: Lesson) {
    this.lesson = lesson;
    this.keys.setText(lesson.label.keys);
    this.action.setText(lesson.label.action);
    this.note.setText(lesson.label.note ?? '');
    this.waitUntil = this.clock + 420;
    this.resetGhost();
  }

  private resetGhost() {
    const b = this.ghostBody, l = this.lesson!;
    b.enable = true;
    b.reset(l.start, this.floor - b.halfHeight);
    b.setAllowGravity(true).setMaxVelocity(ACTOR_MAX_SPEED, PLAYER_MAX_FALL_SPEED).stop();
    this.ghostPhase = 'waiting';
    this.dashAt = -Infinity;
  }

  private advanceGhost(delta: number) {
    const b = this.ghostBody, lesson = this.lesson!;
    if (this.ghostPhase === 'finish') {
      this.ghost.setAlpha(this.alpha * .31 * Math.max(0, 1 - (this.clock - this.finishAt) / 240));
      if (this.clock >= this.waitUntil) {
        this.resetGhost();
        this.waitUntil = this.clock + 300;
      }
      return;
    }
    if (this.ghostPhase === 'waiting' && this.clock >= this.waitUntil) this.ghostPhase = 'run';
    if (this.ghostPhase === 'run' && b.center.x >= lesson.jumpAt) {
      b.setVelocityY(-JUMP_SPEED);
      this.ghostPhase = 'jump';
      this.leaveEcho(FOX.rise);
    }
    if (lesson.id === 'double-jump' && this.ghostPhase === 'jump' && b.velocity.y > -70) {
      b.setVelocityY(-AIR_JUMP_SPEED);
      this.ghostPhase = 'double';
      this.leaveEcho(FOX.rise);
    }
    if (lesson.id === 'dash' && this.ghostPhase === 'jump' && b.center.x >= 605) {
      this.dashAt = this.clock;
      b.setAllowGravity(false).setMaxVelocity(DODGE.speed, DODGE.speed).setVelocity(DODGE.speed, 0);
      this.ghostPhase = 'dash';
    }
    if (this.ghostPhase === 'dash') {
      const t = (this.clock - this.dashAt) / DODGE.duration;
      if (t >= 1) {
        b.setAllowGravity(true).setMaxVelocity(ACTOR_MAX_SPEED, PLAYER_MAX_FALL_SPEED).setVelocity(RUN_SPEED, 0);
        this.ghostPhase = 'land';
      } else {
        b.setVelocityX(dodgeSpeed(t));
        if (this.clock >= this.nextEcho) {
          this.leaveEcho(FOX.runA);
          this.nextEcho = this.clock + 28;
        }
        // The cursor mark demonstrates aiming right, independently of the real cursor.
        this.motes.lineStyle(1, 0x6b7c7c, this.alpha * .4).strokeCircle(900, b.bottom - 42, 7);
        this.motes.lineBetween(888, b.bottom - 42, 912, b.bottom - 42);
        this.motes.lineBetween(900, b.bottom - 54, 900, b.bottom - 30);
      }
    } else if (this.ghostPhase !== 'waiting') {
      b.setVelocityX(Math.min(RUN_SPEED, b.velocity.x + RUN_ACCELERATION * delta / 1000));
    }
    b.setGravityY(playerGravity(b.velocity.y));
    const finished = b.center.x > lesson.end && b.blocked.down;
    const failed = (lesson.id === 'dash' && this.course.stones.some(s => s.thorns && this.onThorns(b, s)))
      || (b.blocked.right && this.ghostPhase !== 'waiting' && b.velocity.y >= 0 && b.bottom >= this.floor - 1);
    if (finished || failed) {
      this.waitUntil = this.clock + (finished ? 1100 : 600);
      this.finishAt = this.clock;
      b.stop();
      b.enable = false;
      this.ghostPhase = 'finish';
    }
    const moving = this.ghostPhase !== 'waiting';
    const frame = this.ghostPhase === 'dash' ? FOX.runA : !b.blocked.down ? b.velocity.y < 0 ? FOX.rise : FOX.fall
      : moving ? Math.floor(this.clock / 120) % 2 ? FOX.runA : FOX.runB : FOX.idle;
    this.ghost.setFrame(frame).setPosition(b.center.x, b.bottom).setAlpha(this.alpha * (moving ? .31 : .2));
    this.ghost.setScale(.88 * (this.ghostPhase === 'dash' ? 1.15 : 1), .88 * (this.ghostPhase === 'dash' ? .9 : 1));
  }

  private leaveEcho(frame: number) {
    if (this.reducedMotion) return;
    const e = this.echoes[this.echoIndex++ % this.echoes.length];
    e.setPosition(this.ghostBody.center.x, this.ghostBody.bottom).setFrame(frame).setAlpha(.16 * this.alpha);
  }
}
