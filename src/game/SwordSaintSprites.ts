import type Phaser from 'phaser';

export const SWORD_SAINT_TEXTURE = 'sword-saint-motion';
export const SWORD_SAINT_IDLE_TEXTURE = 'sword-saint-idle';
export const SWORD_SAINT_ONI_TEXTURE = 'sword-saint-oni-motion';
export const SWORD_SAINT_ONI_IDLE_TEXTURE = 'sword-saint-oni-idle';
export const SWORD_SAINT_IAI_TEXTURE='sword-saint-iai';
export const SWORD_SAINT_IAI={width:288,height:192,foot:185} as const;
export const SWORD_SAINT_RUSH_TEXTURE='sword-saint-rush';
export const SWORD_SAINT_RUSH={width:288,height:192,foot:185} as const;
export const SWORD_SAINT_KENJUTSU_TEXTURE='sword-saint-kenjutsu';
export const SWORD_SAINT_KENJUTSU={width:288,height:240,foot:217} as const;
export const SWORD_SAINT_SPRITE = { width: 192, height: 156, foot: 151, heightInPixels: 122, scale: 1.17 } as const;
export const SWORD_SAINT_FRAME = {
  idle: 0, blink: 1, walkA: 2, walkB: 3, walkC: 4, walkD: 5,
  runA: 6, runB: 7, runC: 8, runD: 9,
  jumpWind: 10, rise: 11, apex: 12, fall: 13, land: 14, settle: 15,
} as const;
export const SWORD_SAINT_ANIMATION = {
  idle: 'sword-saint/idle', walk: 'sword-saint/walk', run: 'sword-saint/run',
  jumpWind: 'sword-saint/jump-wind', rise: 'sword-saint/rise', apex: 'sword-saint/apex',
  fall: 'sword-saint/fall', land: 'sword-saint/land',
} as const;

export const SWORD_SAINT_ONI_ANIMATION=Object.fromEntries(Object.entries(SWORD_SAINT_ANIMATION)
  .map(([name,key])=>[name,key.replace('sword-saint/','sword-saint-oni/')])) as Record<keyof typeof SWORD_SAINT_ANIMATION,string>;

/** Shared movement art. Combat scheduling and hitboxes belong to SwordSaintRoom. */
export function preloadSwordSaint(scene: Phaser.Scene) {
  const art = import.meta.env.BASE_URL + 'art/';
  if(!scene.textures.exists(SWORD_SAINT_KENJUTSU_TEXTURE))scene.load.spritesheet(SWORD_SAINT_KENJUTSU_TEXTURE,art+SWORD_SAINT_KENJUTSU_TEXTURE+'.png',{
    frameWidth:SWORD_SAINT_KENJUTSU.width,frameHeight:SWORD_SAINT_KENJUTSU.height,
  });
  if(!scene.textures.exists(SWORD_SAINT_RUSH_TEXTURE))scene.load.spritesheet(SWORD_SAINT_RUSH_TEXTURE,art+SWORD_SAINT_RUSH_TEXTURE+'.png',{
    frameWidth:SWORD_SAINT_RUSH.width,frameHeight:SWORD_SAINT_RUSH.height,
  });
  if(!scene.textures.exists(SWORD_SAINT_IAI_TEXTURE))scene.load.spritesheet(SWORD_SAINT_IAI_TEXTURE,art+SWORD_SAINT_IAI_TEXTURE+'.png',{
    frameWidth:SWORD_SAINT_IAI.width,frameHeight:SWORD_SAINT_IAI.height,
  });
  if (!scene.textures.exists(SWORD_SAINT_IDLE_TEXTURE)) scene.load.image(SWORD_SAINT_IDLE_TEXTURE, art + SWORD_SAINT_IDLE_TEXTURE + '.png');
  if (!scene.textures.exists(SWORD_SAINT_TEXTURE)) scene.load.spritesheet(SWORD_SAINT_TEXTURE, art + SWORD_SAINT_TEXTURE + '.png', {
    frameWidth: SWORD_SAINT_SPRITE.width, frameHeight: SWORD_SAINT_SPRITE.height,
  });
  if (!scene.textures.exists(SWORD_SAINT_ONI_IDLE_TEXTURE)) scene.load.image(SWORD_SAINT_ONI_IDLE_TEXTURE,art+SWORD_SAINT_ONI_IDLE_TEXTURE+'.png');
  if (!scene.textures.exists(SWORD_SAINT_ONI_TEXTURE)) scene.load.spritesheet(SWORD_SAINT_ONI_TEXTURE,art+SWORD_SAINT_ONI_TEXTURE+'.png',{
    frameWidth:SWORD_SAINT_SPRITE.width,frameHeight:SWORD_SAINT_SPRITE.height,
  });
}

export function registerSwordSaintAnimations(scene: Phaser.Scene) {
  for(const [texture,clip] of [[SWORD_SAINT_TEXTURE,SWORD_SAINT_ANIMATION],[SWORD_SAINT_ONI_TEXTURE,SWORD_SAINT_ONI_ANIMATION]] as const) {
    const cel = (frame: number, duration: number) => ({ key: texture, frame, duration });
    const frame = SWORD_SAINT_FRAME;
    const clips = [
      { key: clip.idle, frames: [cel(frame.idle,650), cel(frame.blink,95), cel(frame.idle,1950)], repeat: -1 },
      { key: clip.walk, frames: [frame.walkA,frame.walkB,frame.walkC,frame.walkD].map(i => cel(i,145)), repeat: -1 },
      { key: clip.run, frames: [frame.runA,frame.runB,frame.runC,frame.runD].map(i => cel(i,85)), repeat: -1 },
      { key: clip.jumpWind, frames: [cel(frame.jumpWind,120)], repeat: 0 },
      { key: clip.rise, frames: [cel(frame.rise,150)], repeat: 0 },
      { key: clip.apex, frames: [cel(frame.apex,120)], repeat: 0 },
      { key: clip.fall, frames: [cel(frame.fall,150)], repeat: 0 },
      { key: clip.land, frames: [cel(frame.land,90),cel(frame.settle,110),cel(frame.idle,100)], repeat: 0 },
    ];
    for (const definition of clips) if (!scene.anims.exists(definition.key)) scene.anims.create({ ...definition, frameRate: 1000 });
  }
}
