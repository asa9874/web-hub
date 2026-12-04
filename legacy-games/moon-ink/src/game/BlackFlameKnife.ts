import Phaser from 'phaser';
import noise from './vfx/shaders/flowNoise.glsl?raw';
import source from './vfx/shaders/blackFlameKnife.frag?raw';

export const DRAGON_KNIFE_THROW_TEXTURE = 'dragon-maiden-knife-throw';
export const BLACK_KNIFE_TEXTURE = 'black-flame-knife';
export const BLACK_KNIFE = { count: 5, comboGap: 220, wind: 650, lock: 170, speed: 1850, inkSpeed: 2150, length: 155, radius: 12,
  recoil: 180, recover: 350, blastRadius: 180, grow: 85, activeStart: 18, activeEnd: 175, blastLife: 820 } as const;
type Point = { x: number; y: number };
type Bounds = { left: number; right: number; top: number; bottom: number };
type Owner = Point & { scale: number; direction: number };
type Surface = 'player' | 'wall' | 'floor' | 'ceiling' | 'platform';
type Flight = Point & { origin: Point; direction: Point; born: number; speed: number };
type Blast = Point & { at: number; surface: Surface; direct: boolean; spent: boolean };
export type KnifeCue = 'knifeWind' | 'knifeFire' | 'knifeImpact';
const clamp = (n: number) => Phaser.Math.Clamp(n, 0, 1);

/** Entry along the complete movement segment, expanded by the physical blade's thickness. */
export function knifeBoxEntry(from: Point, to: Point, box: Bounds, radius: number) {
  let low = 0, high = 1;
  for (const [a,b,min,max] of [[from.x,to.x,box.left-radius,box.right+radius], [from.y,to.y,box.top-radius,box.bottom+radius]]) {
    const d = b-a;
    if (Math.abs(d) < 1e-8) { if (a < min || a > max) return; continue; }
    const t1 = (min-a)/d, t2 = (max-a)/d;
    low = Math.max(low,Math.min(t1,t2)); high = Math.min(high,Math.max(t1,t2));
    if (low > high) return;
  }
  return low;
}

/** One committed straight throw; the first surface contact becomes one shared, non-stacking blast. */
export class BlackFlameKnife {
  private state: 'idle' | 'wind' | 'throw' | 'recover' = 'idle';
  private since = 0;
  private ink = false;
  private facing = 1;
  private aim: Point = { x: 0,y: 0 };
  private flight?: Flight;
  private blast?: Blast;
  private readonly blade: Phaser.GameObjects.Image;
  private readonly fx?: Phaser.GameObjects.Shader;
  private readonly marks: Phaser.GameObjects.Graphics;
  private readonly trail: (Point & { at: number })[] = [];
  private now = 0;
  private mode = 0;
  private power = 0;
  private fxAge = 0;
  private fxSize: [number,number] = [420,240];
  private fxFloor = 0;

  constructor(scene: Phaser.Scene, private readonly width: number, private readonly floor: number,
    private readonly platforms: readonly Phaser.GameObjects.Zone[], private readonly reducedMotion: boolean) {
    this.blade = scene.add.image(0,0,BLACK_KNIFE_TEXTURE).setOrigin(1,.21831).setDepth(11).setVisible(false);
    this.marks = scene.add.graphics().setDepth(10.5);
    if (scene.game.renderer.type === Phaser.WEBGL) this.fx = scene.add.shader({ name:'MoonInkBlackKnife',
      shaderName:'MoonInkBlackKnifeV1',fragmentSource:source.replace('/* FLOW_NOISE */',noise),
      setupUniforms:(set:(name:string,value:unknown)=>void)=>{
        set('uSize',this.fxSize);set('uTime',this.now/1000 * (this.reducedMotion ? .35 : 1));set('uAge',this.fxAge/1000);
        set('uMode',this.mode);set('uStrength',this.power);set('uFloor',this.fxFloor);
        set('uBlastRadius',BLACK_KNIFE.blastRadius);set('uGrow',BLACK_KNIFE.grow/1000);set('uLife',BLACK_KNIFE.blastLife/1000);
      },
    },0,0,420,240).setDepth(10).setVisible(false);
  }
  get attacking() { return this.state !== 'idle'; }
  get released() { return this.state === 'throw' || this.state === 'recover'; }
  get direction() { return this.facing; }
  get impact() { return this.blast; }
  private get windTime() { return BLACK_KNIFE.wind / (this.ink?1.25:1); }
  private hand(owner: Owner, frame: 0 | 1) {
    const pin = frame === 0 ? [63,85] : [156,98];
    return { x: owner.x + (pin[0]-96)*owner.scale*this.facing, y: owner.y+(pin[1]-151)*owner.scale };
  }
  start(now: number, owner: Owner, player: Point, ink: boolean) {
    this.clear();this.state='wind';this.since=now;this.ink=ink;
    this.facing=Math.sign(player.x-owner.x)||owner.direction;this.aim={...player};
  }
  update(now: number, owner: Owner, player: Point, body?: Bounds): KnifeCue | undefined {
    if (this.flight && this.advance(now,body)) return 'knifeImpact';
    if (this.blast && now-this.blast.at >= BLACK_KNIFE.blastLife) this.blast=undefined;
    const age=now-this.since;
    if (this.state==='wind') {
      if (age<this.windTime-BLACK_KNIFE.lock) {
        this.facing=Math.sign(player.x-owner.x)||this.facing;this.aim={...player};
      }
      if (age>=this.windTime) {
        const hand=this.hand(owner,1),dx=this.aim.x-hand.x,dy=this.aim.y-hand.y,len=Math.hypot(dx,dy)||1;
        this.flight={...hand,origin:hand,direction:{x:dx/len,y:dy/len},born:now,speed:this.ink?BLACK_KNIFE.inkSpeed:BLACK_KNIFE.speed};
        this.state='throw';this.since=now;
        return this.advance(now,body,true)?'knifeImpact':'knifeFire';
      }
    } else if (this.state==='throw' && age>=BLACK_KNIFE.recoil) {this.state='recover';this.since=now;}
    else if (this.state==='recover' && age>=BLACK_KNIFE.recover && !this.flight && !this.blast) this.state='idle';
  }
  private advance(now: number, player: Bounds | undefined, launch=false) {
    const f=this.flight!,u=f.direction,travel=BLACK_KNIFE.length+Math.max(0,now-f.born)/1000*f.speed;
    const to={x:f.origin.x+u.x*travel,y:f.origin.y+u.y*travel},from={x:f.x,y:f.y};
    let t=Infinity,surface:Surface='wall',point:Point|undefined;
    const r=BLACK_KNIFE.radius;
    for (const [a,b,min,max,lowSurface,highSurface] of [
      [from.x,to.x,r,this.width-r,'wall','wall'],[from.y,to.y,r,this.floor-r,'ceiling','floor'],
    ] as const) {
      const d=b-a;
      if (d<0 && b<=min) {const hit=(min-a)/d;if(hit>=0&&hit<t){t=hit;surface=lowSurface;}}
      if (d>0 && b>=max) {const hit=(max-a)/d;if(hit>=0&&hit<t){t=hit;surface=highSurface;}}
    }
    for (const platform of this.platforms) {
      const hit=knifeBoxEntry(from,to,platform.body as Phaser.Physics.Arcade.StaticBody,r);
      if(hit!==undefined&&hit<t){t=hit;surface='platform';}
    }
    if (player) {
      const back=launch?0:BLACK_KNIFE.length,extended={x:from.x-u.x*back,y:from.y-u.y*back};
      const hit=knifeBoxEntry(extended,to,player,r);
      if(hit!==undefined){
        const step=Math.hypot(to.x-from.x,to.y-from.y),distance=hit*(step+back)-back;
        const fraction=Math.max(0,distance/Math.max(step,1e-6));
        if(fraction<t){t=fraction;surface='player';point={x:extended.x+(to.x-extended.x)*hit,y:extended.y+(to.y-extended.y)*hit};}
      }
    }
    if (t<=1) {
      const p=point??{x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t};
      this.blast={...p,at:now,surface,direct:surface==='player',spent:false};this.flight=undefined;this.blade.setVisible(false);
      return true;
    }
    f.x=to.x;f.y=to.y;
    if (!this.trail.length||now-this.trail[0].at>22) {this.trail.unshift({x:f.x,y:f.y,at:now});this.trail.length=Math.min(12,this.trail.length);}
    return false;
  }
  hits(now:number,body:Bounds) {
    const b=this.blast;if(!b||b.spent)return false;
    const age=now-b.at;
    if(age>BLACK_KNIFE.activeEnd)return false;
    if(!b.direct&&age<BLACK_KNIFE.activeStart)return false;
    const radius=Math.max(b.direct?BLACK_KNIFE.radius+1:0,BLACK_KNIFE.blastRadius*(1-(1-clamp(age/BLACK_KNIFE.grow))**3));
    const x=Phaser.Math.Clamp(b.x,body.left,body.right),y=Phaser.Math.Clamp(b.y,body.top,body.bottom);
    if((x-b.x)**2+(y-b.y)**2>radius*radius)return false;
    b.spent=true;return true;
  }
  pose(now:number) {
    const age=now-this.since,charge=this.state==='wind'?clamp(age/this.windTime):0;
    const recoil=this.state==='throw'?Math.exp(-age/85):0;
    return {frame:this.state==='wind'?0:this.state==='throw'?1:2,
      sx:this.reducedMotion?1:1-charge*.04+recoil*.08,sy:this.reducedMotion?1:1+charge*.035-recoil*.05};
  }
  clear() {
    this.state='idle';this.flight=undefined;this.blast=undefined;this.trail.length=0;
    this.blade.setVisible(false);this.fx?.setVisible(false);this.marks.clear();
  }
  draw(now:number,owner:Owner,playing:boolean) {
    this.now=now;const g=this.marks.clear();this.blade.setVisible(false);this.fx?.setVisible(false);
    if(!playing){this.clear();return;}
    if(!this.attacking)return;
    let tip:Point|undefined,angle=0;
    if(this.state==='wind') {
      const charge=clamp((now-this.since)/this.windTime),hand=this.hand(owner,0);
      angle=this.facing>0?-.9+charge*.2:Math.PI+.9-charge*.2;
      tip={x:hand.x+Math.cos(angle)*BLACK_KNIFE.length,y:hand.y+Math.sin(angle)*BLACK_KNIFE.length};
      this.power=charge;this.mode=0;this.fxAge=now-this.since;
      const dx=this.aim.x-hand.x,dy=this.aim.y-hand.y,len=Math.hypot(dx,dy)||1;
      g.lineStyle(1.5,0x81567e,charge*.4).lineBetween(hand.x,hand.y,hand.x+dx/len*Math.min(300,len),hand.y+dy/len*Math.min(300,len));
    } else if(this.flight) {
      tip=this.flight;angle=Math.atan2(this.flight.direction.y,this.flight.direction.x);
      this.power=1;this.mode=1;this.fxAge=now-this.flight.born;
    }
    if(tip) {
      this.blade.setVisible(true).setPosition(tip.x,tip.y).setRotation(angle+(this.reducedMotion?0:Math.sin(now/45)*.055));
      this.fxSize=[420,240];this.fxFloor=9999;
      this.fx?.setVisible(true).setSize(...this.fxSize).setOrigin(.5).setPosition(tip.x,tip.y).setRotation(angle);
      if(!this.fx)g.lineStyle(11,0x38263f,this.power*.8).lineBetween(tip.x,tip.y,tip.x-Math.cos(angle)*165,tip.y-Math.sin(angle)*165);
    }
    this.trail.forEach((p,i)=>{
      const t=(now-p.at)/280;if(t>1)return;
      const alpha=(1-t)*.45;
      g.fillStyle(i%2?0x342238:0x705378,alpha).fillEllipse(p.x,p.y-t*22,22+28*t,9+20*t);
    });
    const b=this.blast;if(!b)return;
    const age=now-b.at,t=clamp(age/BLACK_KNIFE.blastLife),alpha=1-t;
    this.mode=2;this.power=1;this.fxAge=age;this.fxSize=[560,560];this.fxFloor=this.floor-b.y;
    this.fx?.setVisible(true).setSize(...this.fxSize).setOrigin(.5).setPosition(b.x,b.y).setRotation(0);
    if(!this.fx)g.fillStyle(0x221b2c,alpha).fillCircle(b.x,b.y,BLACK_KNIFE.blastRadius*(1-(1-clamp(age/85))**3));
    for(let i=0;i<(this.reducedMotion?10:32);i++) {
      const a=i*2.399,r=20+t*(100+i%5*38),x=b.x+Math.cos(a)*r,y=Math.min(this.floor-2,b.y+Math.sin(a)*r-t*60);
      const s=(3+i%4*2)*alpha;
      g.fillStyle(i%3?0x5f416e:0xc1a0cc,alpha*.8).fillTriangle(x,y-s*2,x+s,y,x-s,y+s);
    }
  }
}
