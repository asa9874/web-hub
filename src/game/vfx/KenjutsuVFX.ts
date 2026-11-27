import Phaser from 'phaser';
import type { Actor } from '../Arena';
import type { SwordPoint } from '../SwordSaintBladeGeometry';
import { SWORD_SAINT_KENJUTSU_TEXTURE, SWORD_SAINT_KENJUTSU } from '../SwordSaintSprites';

type CutKind='cut'|'rise'|'dive'|'land';
type Stroke={from:SwordPoint;to:SwordPoint;u:SwordPoint;kind:CutKind;born:number;heavy:boolean;duration:number};
type Fleck={born:number;x:number;y:number;vx:number;vy:number;size:number;life:number;light:boolean};
type Echo={x:number;y:number;frame:number;flip:boolean;born:number;scale:number};
export type SwordWarning={kind:'cut'|'rise'|'dive';from:SwordPoint;to:SwordPoint;direction:number;progress:number};
const clamp=(v:number)=>Phaser.Math.Clamp(v,0,1);
const noise=(v:number)=>{const n=Math.sin(v*127.1+37.7)*43758.5453;return n-Math.floor(n);};

/** Ink-and-ivory sword ribbons, analytical flecks and bounded sprite afterimages. */
export class KenjutsuVFX {
  private readonly back:Phaser.GameObjects.Graphics;
  private readonly front:Phaser.GameObjects.Graphics;
  private readonly ghosts:Phaser.GameObjects.Sprite[];
  private readonly flecks:Fleck[]=Array.from({length:48},()=>({born:-Infinity,x:0,y:0,vx:0,vy:0,size:0,life:1,light:false}));
  private readonly strokes:Stroke[]=[];
  private readonly echoes:Echo[]=[];
  private last?:Echo;
  private nextEcho=0;
  private cursor=0;
  constructor(scene:Phaser.Scene,private readonly reduced:boolean){
    this.back=scene.add.graphics().setDepth(5.2);this.front=scene.add.graphics().setDepth(9.2);
    this.ghosts=Array.from({length:8},()=>scene.add.sprite(0,0,SWORD_SAINT_KENJUTSU_TEXTURE)
      .setOrigin(.5,SWORD_SAINT_KENJUTSU.foot/SWORD_SAINT_KENJUTSU.height).setDepth(5.5).setTint(0x746c62).setVisible(false));
  }
  strike(now:number,from:SwordPoint,to:SwordPoint,u:SwordPoint,kind:CutKind,heavy=false,duration=90){
    this.strokes.push({from:{...from},to:{...to},u:{...u},kind,born:now,heavy,duration});if(this.strokes.length>5)this.strokes.shift();
    const count=this.reduced?4:kind==='land'?22:12;
    for(let i=0;i<count;i++){
      const p=this.flecks[this.cursor++%this.flecks.length],seed=now*.13+i*7,r=noise(seed),a=noise(seed+2);
      const floor=kind==='land';
      Object.assign(p,{born:now,x:from.x+(floor?(r-.5)*70:u.x*(40+r*70)),y:from.y-(floor?2:60),
        vx:floor?(r-.5)*570:u.x*(160+r*250)+(a-.5)*210,
        vy:floor?-100-a*250:u.y*(160+r*250)+(a-.5)*280,
        size:2+noise(seed+8)*(heavy?8:5),life:floor?390:240,light:i%3!==0});
    }
  }
  clear(){this.strokes.length=this.echoes.length=0;this.flecks.forEach(p=>p.born=-Infinity);this.last=undefined;this.nextEcho=0;this.back.clear();this.front.clear();this.ghosts.forEach(g=>g.setVisible(false));}
  draw(now:number,actor:Actor,warning:SwordWarning|undefined,fast:boolean){
    const b=this.back.clear(),g=this.front.clear();this.ghosts.forEach(s=>s.setVisible(false));
    if(warning){
      const {from,to,direction:dir,kind}=warning,t=clamp(warning.progress),a=.12+t*.38;
      if(kind==='dive'){
        const dx=to.x-from.x,dy=to.y-from.y,len=Math.hypot(dx,dy),u={x:dx/(len||1),y:dy/(len||1)};
        for(let d=25;d<len;d+=24)b.lineStyle(1.4,0x4a4138,a).lineBetween(from.x+u.x*d,from.y-50+u.y*d,from.x+u.x*(d+10),from.y-50+u.y*(d+10));
        b.lineStyle(2,0x4a4138,a+.1).lineBetween(to.x-50,to.y-3,to.x-15,to.y-3).lineBetween(to.x+15,to.y-3,to.x+50,to.y-3);
        g.lineStyle(1.2,0xfff9e9,a+.3).lineBetween(to.x-45,to.y-5,to.x+45,to.y-5);
      }else{
        const rise=kind==='rise',pts:Phaser.Math.Vector2[]=[];
        for(let i=0;i<=24;i++){const angle=-1.25+i/24*2.5;
          pts.push(new Phaser.Math.Vector2(from.x+dir*(28+Math.cos(angle)*(rise?125:180)),from.y-62+Math.sin(angle)*(rise?145:78)-(rise?60:0)));}
        b.lineStyle(1.3,0x5c5145,a).strokePoints(pts,false);
      }
      const x=from.x+dir*25,y=from.y-65,sz=3+t*7;
      g.lineStyle(1.5,0xfffcf0,.55+t*.4).lineBetween(x-sz,y,x+sz,y).lineBetween(x,y-sz*.7,x,y+sz*.7);
    }
    if(fast&&!this.reduced&&now>=this.nextEcho&&this.last){
      this.echoes.unshift({...this.last,born:now});this.echoes.length=Math.min(8,this.echoes.length);this.nextEcho=now+22;
    }
    for(let i=this.strokes.length-1;i>=0;i--){
      const s=this.strokes[i],age=now-s.born,life=s.kind==='land'?360:230;if(age>=life){this.strokes.splice(i,1);continue;}
      const t=clamp(age/life),fade=(1-t)**1.5,u=s.u,n={x:-u.y,y:u.x};
      if(s.kind==='land'){
        for(let j=0;j<7;j++){
          const side=j%2?1:-1,reach=(35+j*18)*(1-(1-t)**3),height=(18+j%3*9)*(1-t);
          g.fillStyle(j%2?0x27231f:0xfff9eb,fade*.85).fillTriangle(s.from.x,s.from.y-2,s.from.x+side*reach,s.from.y-2,s.from.x+side*reach*.45,s.from.y-height);
        }
        b.lineStyle(2,0x605448,fade*.65).lineBetween(s.from.x-120*t,s.from.y,s.from.x+120*t,s.from.y);
      }else{
        const dir=u.x<0?-1:1,rotate=s.kind==='rise'?-.65*dir:s.kind==='dive'?Math.atan2(u.y*dir,Math.abs(u.x)):0;
        const travel=1-(1-clamp(age/s.duration))**3;
        const center={x:s.from.x+(s.to.x-s.from.x)*travel,y:s.from.y+(s.to.y-s.from.y)*travel-62};
        const ribbon=(width:number,color:number,alpha:number,inset=0)=>{
          const outer:Phaser.Math.Vector2[]=[],inner:Phaser.Math.Vector2[]=[],head=Math.min(1,age/45+.12);
          for(let j=0;j<=28;j++){
            const reverse=s.kind==='rise'||(s.kind==='cut'&&s.heavy);
            const q=j/28,angle=(reverse?1.35-q*2.75:-1.4+q*2.75)*head;
            const thickness=width*Math.sin(q*Math.PI),rx=174-inset,ry=(s.kind==='rise'?123:86)-inset*.3;
            const at=(r:number,rr:number)=>{const x=dir*(20+Math.cos(angle)*r),y=Math.sin(angle)*rr;return new Phaser.Math.Vector2(center.x+x*Math.cos(rotate)-y*Math.sin(rotate),center.y+x*Math.sin(rotate)+y*Math.cos(rotate));};
            outer.push(at(rx,ry));inner.push(at(rx-thickness,ry-thickness*.55));
          }
          g.fillStyle(color,alpha).fillPoints(outer.concat(inner.reverse()),true);
        };
        ribbon(s.heavy?29:22,0x29251f,fade*.95);ribbon(s.heavy?13:9,0xfffbed,fade*.98,5);
        // Long tapered wake follows actual displacement, rather than a fixed screen stripe.
        const len=Math.hypot(s.to.x-s.from.x,s.to.y-s.from.y),lead=len*travel;
        for(let j=0;j<(this.reduced?2:5);j++){
          const off=(j-2)*15,tip={x:s.from.x+u.x*lead+n.x*off,y:s.from.y-60+u.y*lead+n.y*off};
          b.fillStyle(j%2?0xfff9ea:0x5c5044,fade*.5).fillTriangle(tip.x,tip.y,tip.x-u.x*(110+len*.55)+n.x*2,tip.y-u.y*(110+len*.55)+n.y*2,tip.x-u.x*20-n.x*2,tip.y-u.y*20-n.y*2);
        }
      }
    }
    for(const p of this.flecks){
      const age=now-p.born;if(age<0||age>p.life)continue;const t=age/1000,fade=(1-age/p.life)**1.5;
      const x=p.x+p.vx*t,y=p.y+p.vy*t+450*t*t,size=p.size*fade;
      g.fillStyle(p.light?0xfffaea:0x393027,fade*.9).fillTriangle(x,y,x-size,y-size*.5,x-size*.3,y+size*1.4);
    }
    for(let i=this.echoes.length-1;i>=0;i--){const e=this.echoes[i],t=(now-e.born)/170;if(t>=1){this.echoes.splice(i,1);continue;}
      this.ghosts[i].setVisible(true).setFrame(e.frame).setPosition(e.x,e.y).setFlipX(e.flip).setScale(e.scale).setAlpha((1-t)**2*.36);}
    if(actor.image.texture.key===SWORD_SAINT_KENJUTSU_TEXTURE)this.last={x:actor.image.x,y:actor.image.y,frame:Number(actor.image.frame.name),flip:actor.image.flipX,scale:actor.scale,born:now};
  }
}
