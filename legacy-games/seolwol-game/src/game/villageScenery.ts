import Phaser from 'phaser';
import { keepInScreenSpace } from './cameraFraming.ts';
import { makeTextures, pine } from './scenery.ts';
import { VILLAGE_MAP } from './maps.ts';
import { VILLAGE_DIMENSIONS } from './villageAssets.ts';
import { MOMO_ANIMATIONS, MOMO_WALK } from './npcAssets.ts';
import { NpcRoam } from './npcRoam.ts';
import { timedFrame } from './assets.ts';
import { BRIDGE_DECK_Y, CANALS, HOUSES, LANTERN_WORKSHOP, NAMED_RESIDENTS, RESIDENTS, STALLS, VILLAGE_LAYERS, VILLAGE_RAIN_ROOFS } from './villageData.ts';
import type { VillageLight, VillageOccluder } from './villageData.ts';
import windowRegions from '../../assets/environment/moon-market/light-regions.json';
import { buildSacredSakura } from './sacredSakura.ts';
import { WaterReflections, waterRippleShift } from './waterReflections.ts';
import { buildLanternWorkshop } from './lanternWorkshop.ts';
import { VillageRain } from './villageRain.ts';

export interface VillageView {
  lights: Phaser.GameObjects.Image[];
  lightSources: VillageLight[];
  occluders: VillageOccluder[];
  residents: { id: string; named: boolean; visibleHeight: number; sprite: Phaser.GameObjects.Image; footY: number; groundY: number; shadow: Phaser.GameObjects.Ellipse; roam?: NpcRoam; occluder: VillageOccluder }[];
  sakura: ReturnType<typeof buildSacredSakura>;
  reflections: WaterReflections;
  workshop: ReturnType<typeof buildLanternWorkshop>;
  rain?: VillageRain;
  update(time: number, dt: number, conversation: { talking: boolean; playerX: number }): void;
}

export function buildVillage(scene: Phaser.Scene, reducedMotion: boolean, rainy: boolean): VillageView {
  makeTextures(scene);
  // A small stepped halo replaces the smooth radial-gradient texture used by the training map.
  for (const radius of [35,38,48]) {
    if (scene.textures.exists(`village-pixel-glow-${radius}`)) continue;
    const pixelGlow = scene.textures.createCanvas(`village-pixel-glow-${radius}`, radius*2, radius*2)!;
    const glowContext = pixelGlow.getContext();
    for (let y=0;y<radius*2;y+=2) for (let x=0;x<radius*2;x+=2) {
      const distance=Math.hypot(x+1-radius,y+1-radius)/(radius-2);
      const band=Math.floor((1-distance)*5);
      if(band<=0) continue;
      glowContext.fillStyle=`rgba(255,172,105,${band*.045})`;
      glowContext.fillRect(x,y,2,2);
    }
    pixelGlow.refresh();
  }
  const width = VILLAGE_MAP.width;
  const lights: Phaser.GameObjects.Image[] = [];
  const lightSources: VillageLight[] = [];
  const occluders: VillageOccluder[] = [];
  const residents: VillageView['residents'] = [];
  const reflectedScenery: Phaser.GameObjects.Image[] = [];
  const flickers: { image: Phaser.GameObjects.Image; alpha: number; phase: number }[] = [];
  let sequence = 0;
  const glow = (id: string, x: number, y: number, radius: number, intensity: number, layer: VillageLight['layer'], type: VillageLight['type']) => {
    const lampIndex=Number(id.replace('lantern-',''));
    lightSources.push({ id, x, y, radius, color: 0xffc28e, intensity, layer, type,
      castsShadow: type==='lantern' && (id.startsWith('bridge-cap-') || lampIndex%3===0) });
    const image = scene.add.image(Math.round(x), Math.round(y), `village-pixel-glow-${radius}`).setDepth(3.2).setAlpha(intensity*.65).setBlendMode(Phaser.BlendModes.ADD);
    lights.push(image); flickers.push({ image, alpha: intensity*.65, phase: sequence++ * 1.71 });
  };

  const sky = scene.add.graphics().setDepth(-100);
  keepInScreenSpace(scene.cameras.main, sky);
  if (rainy) sky.fillGradientStyle(0x1c2537, 0x202b3c, 0x405167, 0x334256, 1);
  else sky.fillGradientStyle(0x171c32,0x25223d,0x51435a,0x353348,1);
  sky.fillRect(0,0,640,360);
  if (rainy) {
    sky.fillStyle(0x101725, .22);
    sky.fillPoints([{ x: 0, y: 23 }, { x: 165, y: 23 }, { x: 198, y: 33 }, { x: 317, y: 33 },
      { x: 356, y: 27 }, { x: 640, y: 27 }, { x: 640, y: 53 }, { x: 519, y: 53 },
      { x: 472, y: 61 }, { x: 278, y: 61 }, { x: 224, y: 48 }, { x: 0, y: 48 }], true);
    sky.fillStyle(0x526378, .14);
    sky.fillPoints([{ x: 0, y: 90 }, { x: 210, y: 90 }, { x: 268, y: 80 }, { x: 493, y: 80 },
      { x: 555, y: 88 }, { x: 640, y: 88 }, { x: 640, y: 107 }, { x: 407, y: 107 },
      { x: 348, y: 100 }, { x: 140, y: 100 }, { x: 90, y: 112 }, { x: 0, y: 112 }], true);
  } else {
    sky.fillStyle(0xd3b6c2,0.45);
    for (let index=0;index<45;index++) sky.fillRect((index*97+19)%640,12+(index*31)%130,1,1);
    sky.fillStyle(0xe5d8c7);sky.fillCircle(513,53,20);
    sky.fillStyle(0x26233d);sky.fillCircle(520,48,18);
  }
  const hills = scene.add.graphics().setDepth(-90).setScrollFactor(.12,.08);
  hills.fillStyle(0x37384f);
  const ridge=[{x:-100,y:360}];
  for(let x=-100;x<1700;x+=20) ridge.push({x,y:Math.round(152+Math.sin(x*.009)*25+Math.sin(x*.022)*12)});
  ridge.push({x:1700,y:360});hills.fillPoints(ridge,true);
  const trees=scene.add.graphics().setDepth(-80).setScrollFactor(.25,.12);
  for(let x=-30;x<2300;x+=51) pine(trees,x,297,64+(x*13%71),0x2a3047);

  // A separate, cooler row of roofs makes the settlement feel dense without obscuring the path.
  const farAssets=['house-home','house-gabled','house-tea','house-merchant'];
  for(let index=0;index<22;index++) {
    const asset=farAssets[index%4];
    reflectedScenery.push(scene.add.image(index*174-60,266+(index%3)*8,`village-${asset}`)
      .setOrigin(0,1).setScale(.63).setDepth(-55).setScrollFactor(.52,.24).setTint(0x79758e).setAlpha(.8));
  }

  if (!scene.textures.exists('village-paving')) {
    const bankTexture=scene.textures.createCanvas('village-paving',40,24)!;
    const brick=bankTexture.getContext();
    brick.fillStyle='#272837';brick.fillRect(0,0,40,24);
    for(let row=0;row<2;row++) for(let column=-1;column<3;column++) {
      const x=column*20+row*10,y=row*12;
      brick.fillStyle=row?'#3c3545':'#484050';brick.fillRect(x+1,y+1,18,10);
      brick.fillStyle='#655666';brick.fillRect(x+2,y+1,15,1);
      brick.fillStyle='#2d2939';brick.fillRect(x+2,y+9,16,2);
      brick.fillStyle='#514555';brick.fillRect(x+5,y+4,5,2);
    }
    bankTexture.refresh();
  }
  const water=scene.add.graphics().setDepth(-14);
  for(const canal of CANALS) {
    water.fillGradientStyle(0x232b44,0x232b44,0x1a2639,0x1a2639,1);
    water.fillRect(canal.x,297,canal.width,180);
  }
  const waterMotion=scene.add.graphics().setDepth(-11);
  const ground=scene.add.graphics().setDepth(1);
  for(const surface of VILLAGE_MAP.surfaces.filter(item=>item.kind==='ground')) {
    scene.add.tileSprite(surface.x,304,surface.width,160,'village-paving').setOrigin(0).setDepth(0);
    ground.fillStyle(0x8c7880);ground.fillRect(surface.x,304,surface.width,2);
    ground.fillStyle(0x625262);ground.fillRect(surface.x,306,surface.width,5);
    ground.fillStyle(0x302b3b);ground.fillRect(surface.x,311,surface.width,2);
    for(let x=surface.x+9;x<surface.x+surface.width-5;x+=31) {
      ground.fillStyle(0x82707b,.55);ground.fillRect(x,300,15,3);
      ground.fillStyle(0x626454);ground.fillRect(x+2,298,3,2);
    }
  }

  function building(asset: string,x:number,bottom:number,depth:number,layer:VillageLight['layer']) {
    const size=VILLAGE_DIMENSIONS[asset];
    const image=scene.add.image(x,bottom,`village-${asset}`).setOrigin(0,1).setDepth(depth).setTint(0xc5b9d3);
    reflectedScenery.push(image);
    occluders.push({id:`${asset}-${x}`,asset:`village-${asset}`,mask:`village-${asset}-occlusion`,x,y:bottom-size.height,scale:1,layer});
    const emissionKey=`village-${asset}-emission`;
    if(scene.textures.exists(emissionKey)) {
      // Emissive pixels bypass the background's multiply pass, but remain behind residents/player.
      const emission=scene.add.image(x,bottom,emissionKey).setOrigin(0,1).setDepth(3.1).setAlpha(.86);
      flickers.push({image:emission,alpha:.86,phase:sequence++});
      const regions=(windowRegions as Record<string,number[][]>)[asset]??[];
      regions.forEach(([left,top,right,base],index)=>glow(`${asset}-${x}-window-${index}`,x+(left+right)/2,bottom-size.height+(top+base)/2,38,.23,layer,'window'));
    }
    return image;
  }
  for(const house of HOUSES) building(house.asset,house.x,300,-24,'buildings');
  const sakura = buildSacredSakura(scene, lights, lightSources, occluders);
  const workshop = buildLanternWorkshop(scene);
  reflectedScenery.push(...workshop.scenery);

  // Feet stay on the collision baseline; lighting projects their alpha silhouettes separately.
  const residentDefinitions = [
    ...RESIDENTS.map((resident,index)=>({...resident,id:`resident-${index}`,named:false})),
    ...NAMED_RESIDENTS.map(resident=>({...resident,named:true})),
  ];
  for(const [index,resident] of residentDefinitions.entries()) {
    const size=VILLAGE_DIMENSIONS[resident.asset];
    const surface=VILLAGE_MAP.surfaces.find(item=>item.kind!=='platform'&&resident.x>=item.x&&resident.x<item.x+item.width);
    const groundY=surface?.y??VILLAGE_MAP.spawn.y;
    const footY=size.footY??size.height;
    const shadow=scene.add.ellipse(resident.x,groundY+1,resident.named?17:20,3,0x111b2b,.25).setDepth(1);
    const sprite=scene.add.image(resident.x,groundY,`village-${resident.asset}`,resident.named?0:undefined).setOrigin(.5,footY/size.height).setDepth(resident.named?6:4).setFlipX(resident.flip).setTint(index%3===0?0xd7c7d6:0xe0cdd9);
    const occluder: VillageOccluder = {id:resident.id,asset:`village-${resident.asset}`,mask:`village-${resident.asset}`,x:resident.x-size.width/2,y:groundY-footY,scale:1,layer:'street'};
    const roam = 'roam' in resident ? new NpcRoam({
      homeX:resident.x,minX:Math.max(resident.x-resident.roam.radius,(surface?.x??0)+16),
      maxX:Math.min(resident.x+resident.roam.radius,(surface?surface.x+surface.width:width)-16),
      speed:MOMO_WALK.data.speed,idleMin:resident.roam.idleMin,idleMax:resident.roam.idleMax,
    }) : undefined;
    residents.push({id:resident.id,named:resident.named,visibleHeight:size.visibleHeight??size.height,sprite,footY,groundY,shadow,roam,occluder});
    occluders.push(occluder);
  }
  for(const stall of STALLS) {
    building(stall.asset,stall.x,300,-5,'street');
    scene.add.text(stall.x+69,300,stall.sign,{fontFamily:'Malgun Gothic, sans-serif',fontSize:'7px',color:'#c9b2b8',backgroundColor:'#453345'}).setOrigin(.5,1).setDepth(5).setPadding(4,2,4,2).setResolution(2);
  }

  const lanternBodies: { image: Phaser.GameObjects.Container; x:number; y:number; phase:number }[]=[];
  const cords=scene.add.graphics().setDepth(-3);
  const lantern=(x:number,y:number,index:number,depth = -2,intensity = .7) => {
    const body=scene.add.graphics();
    body.fillStyle(0x562e43);body.fillRect(-6,-10,12,20);body.fillRect(-4,-13,8,3);body.fillRect(-4,10,8,3);
    body.fillStyle(index%3===0?0xc35f6b:0xcf9b7d);body.fillRect(-5,-9,10,18);
    body.fillStyle(index%3===0?0xe79a8b:0xf4c994);body.fillRect(-3,-8,6,16);
    body.fillStyle(0x95606b,.7);for(const offset of [-5,0,5]) body.fillRect(-5,offset,10,1);
    const container=scene.add.container(x,y,[body]).setDepth(depth);
    lanternBodies.push({image:container,x,y,phase:index*1.9});
    glow(`lantern-${index}`,x,y,48,intensity,'street','lantern');
  };
  const strings=[[90,590,185],[640,1280,190],[1295,1785,184],[1830,2340,179],[2390,3020,184],[3060,3540,182],[3600,4060,183],[4090,4580,181]];
  const poles=scene.add.graphics().setDepth(-4);
  let lanternIndex=0;
  for(const [left,right,top] of strings) {
    for(const x of [left,right]) {
      poles.fillStyle(0x352c40);poles.fillRect(x-2,top-23,4,304-top+23);
      poles.fillStyle(0x8c5b6a);poles.fillRect(x-1,top-23,1,304-top+23);
      poles.fillStyle(0x7d4b5d);poles.fillRect(x-5,top-26,10,3);
    }
    cords.lineStyle(1,0x9c7680,.75);cords.beginPath();
    for(let offset=0;offset<=20;offset++) {
      const t=offset/20;const x=left+(right-left)*t,y=top+Math.sin(t*Math.PI)*13;
      if(!offset) cords.moveTo(x,y);else cords.lineTo(x,y);
    }
    cords.strokePath();
    for(let x=left+35;x<right-10;x+=58) {
      const t=(x-left)/(right-left);const y=top+Math.sin(t*Math.PI)*13;
      lantern(x,y+13,lanternIndex++);cords.lineStyle(1,0x9b7c82,.8);cords.lineBetween(x,y,x,y+4);
    }
  }
  lantern(LANTERN_WORKSHOP.lamp.x,LANTERN_WORKSHOP.lamp.y,lanternIndex,VILLAGE_LAYERS.foreground.depth + .1,.95);

  const bankEnds=scene.add.graphics().setDepth(2);
  for(const canal of CANALS) {
    const top=304-BRIDGE_DECK_Y;
    reflectedScenery.push(scene.add.image(canal.x,top,'village-bridge').setOrigin(0).setDepth(-1).setTint(0xc7afc7));
    occluders.push({id:`bridge-${canal.x}`,asset:'village-bridge',mask:'village-bridge-occlusion',x:canal.x,y:top,scale:1,layer:'bridge'});
    for(const x of [canal.x,canal.x+canal.width]) {
      bankEnds.fillStyle(0x67556a);bankEnds.fillRect(x-7,303,14,15);
      bankEnds.fillStyle(0xa28a94);bankEnds.fillRect(x-8,302,16,3);
      glow(`bridge-cap-${x}`,x,top+5,35,.27,'bridge','lantern');
    }
  }
  const foreground=scene.add.graphics().setDepth(25).setScrollFactor(1.02,1);
  for(const x of [25,720,1955,2650,3910,4570]) {
    foreground.fillStyle(0x282438);foreground.fillRect(x,336,32,24);
    foreground.fillStyle(0x514051);foreground.fillRect(x-3,332,38,5);
    foreground.fillStyle(0x454a48);foreground.fillRect(x+6,325,5,8);foreground.fillRect(x+20,323,4,10);
    foreground.fillStyle(0x716071);foreground.fillRect(x+2,332,24,1);
  }
  keepInScreenSpace(scene.cameras.main, scene.add.image(0,0,'vignette').setOrigin(0).setDepth(100).setAlpha(.5));
  const reflections = new WaterReflections(scene, reflectedScenery, residents, lightSources, reducedMotion);
  const rain = rainy ? new VillageRain(scene, width, VILLAGE_MAP.surfaces, VILLAGE_RAIN_ROOFS, reducedMotion) : undefined;

  return {
    lights, lightSources, occluders, residents, sakura, reflections, workshop, rain,
    update(time:number, dt:number, conversation) {
      sakura.update(time, dt);
      for (const resident of residents) {
        if (!resident.roam) continue;
        resident.roam.step(dt,conversation.talking,conversation.playerX);
        const state = resident.roam.state, asset = MOMO_ANIMATIONS[state.action];
        const frame = timedFrame(asset.data.frames,state.animationTime*1000,true);
        resident.sprite.setTexture(asset.key,frame).setX(state.x).setFlipX(state.facing<0);
        resident.shadow.x = state.x;
        resident.occluder.x = state.x-resident.sprite.displayOriginX;
        resident.occluder.asset = asset.key; resident.occluder.mask = asset.key;
      }
      for(const item of flickers) item.image.setAlpha(item.alpha*(.94+Math.sin(time*2.1+item.phase)*.06));
      for(const lantern of lanternBodies) {
        lantern.image.setRotation(Math.sin(time*1.5+lantern.phase)*.025);
        lantern.image.y=lantern.y+Math.sin(time*1.3+lantern.phase)*.4;
      }
      waterMotion.clear();
      const rippleTime = reducedMotion ? 0 : time;
      for(const canal of CANALS) {
        for(let index=0;index<42;index++) {
          const x=canal.x+((index*57+rippleTime*(index%2?5:-4)+4000)%canal.width);
          const y=315+(index*17)%65;
          waterMotion.fillStyle(index%4===0?0xd39c84:0x72657f,index%4===0?.26:.24);
          waterMotion.fillRect(Math.round(x),y,Math.min(9+index%14,canal.x+canal.width-x),1);
        }
        for(let index=0;index<6;index++) {
          const x=canal.x+52+index*58;
          const sway=waterRippleShift(rippleTime, canal.x, index*7);
          waterMotion.fillStyle(0xdca78c,.16);
          waterMotion.fillRect(Math.round(x+sway),319+(index%3)*7,15,1);
        }
      }
    },
  };
}
