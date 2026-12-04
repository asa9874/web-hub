import Phaser from 'phaser';
import { MOON_SEAL } from '../MoonSeal';
import type { SealCharge, SealFlight, SealPulse } from '../MoonSeal';
import noise from './shaders/flowNoise.glsl?raw';
import fragment from './shaders/moonSeal.frag?raw';

type Node = { size: [number,number]; mode: number; age: number; life: number; progress: number;
  power: number; seed: number; floor: number; images: Phaser.GameObjects.Shader[] };
const INK=0x30383b, GOLD=0xc69b53, IVORY=0xfff3cf, SAGE=0x9db6ad;
const clamp=(n:number)=>Phaser.Math.Clamp(n,0,1);

/** Fixed pools of local shaders; gameplay and contact detection live in Talismans. */
export class MoonSealVFX {
  private now=0;
  private readonly bolts: Node[];
  private readonly bursts: Node[];
  private readonly gathering: Node;
  private readonly strokes: Phaser.GameObjects.Graphics;
  constructor(scene:Phaser.Scene,private readonly floor:number,private readonly reducedMotion:boolean) {
    const make=(depth:number):Node=>{
      const node:Node={size:[360,180],mode:2,age:0,life:1,progress:0,power:1,seed:0,floor:9999,images:[]};
      if(scene.game.renderer.type===Phaser.WEBGL)for(let pass=0;pass<2;pass++) {
        const image=scene.add.shader({name:'MoonInkMoonSeal',shaderName:'MoonInkMoonSealV1',
          fragmentSource:fragment.replace('/* FLOW_NOISE */',noise),
          setupUniforms:(set:(name:string,value:unknown)=>void)=>{
            set('uSize',node.size);set('uTime',this.now/1000);set('uAge',node.age/1000);set('uLife',node.life/1000);
            set('uMode',node.mode);set('uProgress',node.progress);set('uPower',node.power);set('uSeed',node.seed);
            set('uFloor',node.floor);set('uPass',pass);set('uMotion',this.reducedMotion?.3:1);
          },
        },0,0,360,180).setDepth(depth+pass*.01).setVisible(false);
        if(pass)image.setBlendMode(Phaser.BlendModes.ADD);
        node.images.push(image);
      }
      return node;
    };
    this.bolts=Array.from({length:MOON_SEAL.maxFlights},()=>make(13));
    this.bursts=Array.from({length:MOON_SEAL.maxPulses},()=>make(15));
    this.gathering=make(12.5);
    this.strokes=scene.add.graphics().setDepth(12);
  }
  private show(node:Node,x:number,y:number,angle:number) {
    node.images.forEach(image=>image.setVisible(true).setSize(...node.size).setOrigin(.5).setPosition(x,y).setRotation(angle));
  }
  clear() {
    for(const node of [...this.bolts,...this.bursts,this.gathering])node.images.forEach(image=>image.setVisible(false));
    this.strokes.clear();
  }
  draw(now:number,flights:readonly SealFlight[],pulses:readonly SealPulse[],charge?:SealCharge) {
    this.now=now;this.clear();const g=this.strokes;
    for(const [index,f] of flights.entries()) {
      const nx=-f.dy,ny=f.dx;
      for(let i=1;i<f.trail.length;i++) {
        const a=f.trail[i-1],b=f.trail[i],age=(now-a.born)/MOON_SEAL.trailLife;
        const alpha=(1-clamp(age))**2;
        for(const side of [-1,1]) {
          const curl=(p:{x:number;y:number;born:number})=>Math.sin((now-p.born)/50+f.id*.9)*side*(4+age*12)+side*5;
          const ca=curl(a),cb=curl(b);
          g.lineStyle(3+alpha*5,INK,alpha*.7).lineBetween(a.x+nx*ca,a.y+ny*ca,b.x+nx*cb,b.y+ny*cb);
          g.lineStyle(1+alpha*2.5,side>0?IVORY:SAGE,alpha*.95).lineBetween(a.x+nx*ca,a.y+ny*ca,b.x+nx*cb,b.y+ny*cb);
        }
        if(!this.reducedMotion&&i%5===0) {
          const x=a.x-nx*(13+age*15),y=a.y-ny*(13+age*15);
          g.fillStyle(GOLD,alpha*.9).fillTriangle(x+f.dx*7,y+f.dy*7,x+nx*3,y+ny*3,x-nx*3,y-ny*3);
        }
      }
      if(!f.active)continue;
      const x=f.x+f.dx*f.travelled,y=f.y+f.dy*f.travelled,node=this.bolts[index];
      node.mode=2;node.size=[360,180];node.age=f.age*1000;node.life=1000;node.seed=f.id*.73;node.power=1;node.floor=9999;
      this.show(node,x,y,f.angle);
      if(!node.images.length) {
        g.lineStyle(15,INK,.9).lineBetween(x-f.dx*70,y-f.dy*70,x,y);
        g.lineStyle(7,IVORY,1).lineBetween(x-f.dx*70,y-f.dy*70,x,y);
      }
    }
    if(charge) {
      const node=this.gathering;
      node.mode=0;node.size=[180,180];node.age=0;node.progress=charge.progress;node.power=1;node.seed=0;node.floor=9999;
      this.show(node,charge.x,charge.y,charge.angle);
      g.lineStyle(2,INK,.65).strokeCircle(charge.x,charge.y,8+charge.progress*22);
    }
    for(const [index,pulse] of pulses.entries()) {
      const node=this.bursts[index],impact=pulse.kind==='impact';
      const life=impact?MOON_SEAL.impactLife:MOON_SEAL.launchLife,age=now-pulse.born,t=clamp(age/life),alpha=(1-t)**1.5;
      node.mode=impact?3:1;node.age=age;node.life=life;node.size=impact?[320,320]:[260,180];
      node.power=pulse.power;node.seed=pulse.id*.73;node.floor=impact?this.floor-pulse.y:9999;
      this.show(node,pulse.x,pulse.y,impact?0:pulse.angle);
      if(!node.images.length)g.lineStyle(3,IVORY,alpha).strokeCircle(pulse.x,pulse.y,15+t*90);
      if(!impact)continue;
      const radius=18+72*(1-(1-t)**3);
      for(let i=0;i<(this.reducedMotion?4:8);i++) {
        const a=i*Math.PI/4+pulse.id*.7+t*.3;
        const x=pulse.x+Math.cos(a)*radius,y=pulse.y+Math.sin(a)*radius;
        if(y>this.floor-2)continue;
        const size=4+alpha*5;
        g.lineStyle(3,INK,alpha*.82).lineBetween(x-Math.cos(a)*size,y-Math.sin(a)*size,x+Math.cos(a)*size,y+Math.sin(a)*size);
        g.lineStyle(1.4,0xe1b66b,alpha).lineBetween(x-Math.sin(a)*size,y+Math.cos(a)*size,x+Math.sin(a)*size,y-Math.cos(a)*size);
        if(!this.reducedMotion) {
          const length=(18+i%3*14)*alpha,distance=30+t*(100+i%4*17);
          const sx=pulse.x+Math.cos(a)*distance,sy=pulse.y+Math.sin(a)*distance-t*t*24;
          if(sy<this.floor-2) {
            g.lineStyle(3,INK,alpha*.6).lineBetween(sx,sy,sx+Math.cos(a)*length,sy+Math.sin(a)*length);
            g.lineStyle(1.5,i%2?GOLD:IVORY,alpha).lineBetween(sx,sy,sx+Math.cos(a)*length,sy+Math.sin(a)*length);
          }
        }
      }
    }
  }
}
