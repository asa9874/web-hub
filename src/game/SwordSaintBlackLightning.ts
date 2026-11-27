import Phaser from 'phaser';
import fragment from './vfx/shaders/swordSaintBlackLightning.frag?raw';

type Point={x:number;y:number};
type Owner=Point&{scale:number;direction:number;frame:number};
type Echo=Point&{born:number;direction:number;scale:number;seed:number};
const SIZE:[number,number]=[260,240];
const INK=0x080b10,SILVER=0xc2c3cb;
const clamp=(v:number)=>Phaser.Math.Clamp(v,0,1);
const hash=(v:number)=>{const n=Math.sin(v*127.1+37.7)*43758.5453;return n-Math.floor(n);};

// Pixel anchors: horns, shoulder, palm, hip, katana tip and both boots.
// Frame order is shared with SwordSaintSprites; the effects follow each movement pose.
const POSES:readonly (readonly number[])[]=[
  [94,43,112,40,88,101,90,120,100,132,154,141,86,148,113,148],
  [94,43,112,40,88,101,90,120,100,132,154,141,86,148,113,148],
  [96,43,114,40,91,101,94,120,101,132,154,140,78,147,122,149],
  [96,43,114,40,92,101,95,119,101,132,150,134,96,149,112,143],
  [96,43,114,40,91,101,94,121,101,132,157,140,72,147,121,149],
  [96,43,114,40,92,101,95,120,101,132,155,136,98,149,114,143],
  [105,43,122,40,103,100,107,119,108,133,152,133,58,140,128,149],
  [107,46,124,43,105,101,109,120,109,134,152,131,99,150,75,127],
  [105,46,122,43,103,102,107,120,108,133,154,134,58,141,128,149],
  [107,46,124,43,105,102,109,121,109,134,154,131,99,150,75,128],
  [105,58,122,56,102,111,108,128,103,137,155,140,83,150,119,150],
  [105,52,123,50,104,106,108,121,105,136,151,128,95,151,112,147],
  [105,59,123,57,103,113,105,126,102,137,150,129,88,150,107,149],
  [104,48,122,46,104,104,108,120,105,135,150,130,94,150,112,148],
  [105,58,122,56,102,111,108,128,103,137,155,140,83,150,119,150],
  [96,46,114,43,91,104,94,123,101,134,155,142,86,148,113,148],
];

/** Black lightning on the body and sword. No fog, background aura or damage. */
export class SwordSaintBlackLightning {
  private readonly shader?:Phaser.GameObjects.Shader;
  private readonly front:Phaser.GameObjects.Graphics;
  private readonly back:Phaser.GameObjects.Graphics;
  private readonly segments=new Float32Array(32*4);
  private readonly widths=new Float32Array(32*2);
  private readonly paths:Point[][]=[];
  private readonly echoes:Echo[]=[];
  private count=0;
  private direction=1;
  private strength=0;
  private crack=0;
  private born=-Infinity;
  private now=0;
  private lastTick=-1;
  private lastFrame=-1;
  private nextEchoAt=0;
  private previous?:Point;
  constructor(scene:Phaser.Scene,private readonly reducedMotion:boolean,depth=6) {
    this.back=scene.add.graphics().setDepth(depth-2);
    this.front=scene.add.graphics().setDepth(depth+.1);
    if(scene.game.renderer.type===Phaser.WEBGL)this.shader=scene.add.shader({
      name:'MoonInkSwordSaintBlackLightning',shaderName:'MoonInkSwordSaintBlackLightningV1',fragmentSource:fragment,
      setupUniforms:(set:(name:string,value:unknown)=>void)=>{
        set('uSize',SIZE);set('uSegments[0]',this.segments);set('uWidths[0]',this.widths);set('uCount',this.count);
        set('uDirection',this.direction);set('uStrength',this.strength);set('uCrack',this.crack);
      },
    },0,0,...SIZE).setDepth(depth).setVisible(false);
  }
  clear() {
    this.shader?.setVisible(false);this.front.clear();this.back.clear();
    this.strength=0;this.count=0;this.born=-Infinity;this.lastTick=this.lastFrame=-1;
    this.echoes.length=0;this.paths.length=0;this.previous=undefined;this.nextEchoAt=0;
  }
  private arc(a:Point,b:Point,seed:number,amplitude:number,steps=3) {
    const path:Point[]=[a],dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy)||1;
    for(let i=1;i<steps;i++) {
      const t=i/steps,z=(i%2?1:-1)*(.35+hash(seed+i*4.7)*.65)*amplitude;
      path.push({x:a.x+dx*t-dy/length*z,y:a.y+dy*t+dx/length*z});
    }
    path.push(b);this.paths.push(path);
    for(let i=1;i<path.length&&this.count<32;i++) {
      this.segments.set([path[i-1].x,path[i-1].y,path[i].x,path[i].y],this.count*4);
      this.widths.set([.18+(1-(i-1)/steps)*.85,.18+(1-i/steps)*.85],this.count*2);
      this.count++;
    }
  }
  private build(frame:number,tick:number,burst:boolean) {
    this.paths.length=0;this.count=0;
    const pose=POSES[Phaser.Math.Clamp(frame,0,15)];
    const point=(index:number):Point=>({x:pose[index*2]-96,y:pose[index*2+1]-151});
    const left=point(0),right=point(1),shoulder=point(2),palm=point(3),hip=point(4),tip=point(5);
    const routes:[Point,Point,number,number?][]=[
      [left,{x:left.x-19,y:left.y+49},5.5,5],
      [right,{x:right.x+19,y:right.y+46},5.5,5],
      [shoulder,palm,4],
      [{x:shoulder.x+28,y:shoulder.y+2},hip,4],
      [hip,point(6),3.5,2],
      [hip,point(7),3.5,2],
      [palm,tip,3.5,4],
    ];
    for(const [i,[a,b,width,steps]] of routes.entries()) {
      if(!burst&&(i+Math.floor(tick/3))%3===0)continue;
      this.arc(a,b,tick*3.7+i*19,width,steps??3);
    }
    if(burst&&!this.reducedMotion) {
      this.arc({x:left.x-13,y:left.y+25},{x:left.x-48-hash(tick)*17,y:left.y-10},tick+911,7,4);
      this.arc({x:tip.x-12,y:tip.y-4},{x:tip.x+25+hash(tick+1)*18,y:tip.y-33},tick+441,6,4);
    }
  }
  private stroke(g:Phaser.GameObjects.Graphics,path:readonly Point[],owner:Owner,alpha:number,width:number) {
    for(const [color,size,opacity] of [[SILVER,width+1.8,alpha*.72],[INK,width,alpha]] as const) {
      for(let i=1;i<path.length;i++) {
        const a=path[i-1],b=path[i],taper=.25+.75*(1-(i-1)/(path.length-1));
        g.lineStyle(size*owner.scale*taper,color,opacity).lineBetween(
          owner.x+a.x*owner.scale*owner.direction,owner.y+a.y*owner.scale,
          owner.x+b.x*owner.scale*owner.direction,owner.y+b.y*owner.scale);
      }
    }
  }
  draw(now:number,owner:Owner,enabled:boolean) {
    this.now=now;
    if(!enabled){this.clear();return;}
    if(!Number.isFinite(this.born))this.born=now;
    const age=now-this.born,cycle=age%620;
    const snap=cycle<42?1-cycle/42:cycle>=78&&cycle<146?(1-(cycle-78)/68)*.85:0;
    this.crack=this.reducedMotion?snap*.25:snap;
    this.strength=(this.reducedMotion?.75:.9)*clamp(age/95);
    this.direction=owner.direction;
    const tick=Math.floor(age/(this.reducedMotion?150:38)),burst=this.reducedMotion?cycle<140:snap>.05;
    if(tick!==this.lastTick||owner.frame!==this.lastFrame||burst!==(this.lastBurst??false)) {
      this.build(owner.frame,tick,burst);this.lastTick=tick;this.lastFrame=owner.frame;this.lastBurst=burst;
    }
    const g=this.front.clear(),back=this.back.clear();
    this.shader?.setVisible(true).setPosition(owner.x,owner.y-76*owner.scale).setScale(owner.scale);
    if(!this.shader)for(const path of this.paths)this.stroke(g,path,owner,this.strength,2.1+this.crack);
    // Short cracks stay at their previous world positions while the boss moves on.
    if(!this.reducedMotion&&this.previous&&Math.hypot(owner.x-this.previous.x,owner.y-this.previous.y)>2&&now>=this.nextEchoAt) {
      this.echoes.unshift({...this.previous,born:now,direction:owner.direction,scale:owner.scale,seed:tick});
      this.echoes.length=Math.min(6,this.echoes.length);this.nextEchoAt=now+35;
    }
    this.previous={x:owner.x,y:owner.y};
    for(let i=this.echoes.length-1;i>=0;i--) {
      const echo=this.echoes[i],t=(now-echo.born)/145;
      if(t>=1){this.echoes.splice(i,1);continue;}
      const y=-40-hash(echo.seed)*60;
      const path=[{x:-8,y},{x:-28,y:y-7},{x:-20,y:y+2},{x:-52,y:y-10}];
      this.stroke(back,path,{...echo,frame:0},(1-t)**2*.52,1.5);
    }
    const pose=POSES[Phaser.Math.Clamp(owner.frame,0,15)];
    for(let i=0;i<(this.reducedMotion?4:14);i++) {
      const life=100+i%3*24,t=((age+i*47)%620)/life;
      if(t>1)continue;
      const node=(i%4+2)*2,seed=Math.floor(age/620)*31+i*7;
      const angle=hash(seed)*Math.PI*2,speed=18+hash(seed+1)*34;
      const px=pose[node]-96+Math.cos(angle)*speed*t,py=pose[node+1]-151+Math.sin(angle)*speed*t;
      const size=(1-t)*(4+i%3*3),a=(1-t)*this.strength;
      const x=owner.x+px*owner.scale*owner.direction,y=owner.y+py*owner.scale;
      const dx=Math.cos(angle)*size*owner.scale*owner.direction,dy=Math.sin(angle)*size*owner.scale;
      g.lineStyle(3*owner.scale,SILVER,a*.7).lineBetween(x,y,x+dx,y+dy);
      g.lineStyle(1.5*owner.scale,INK,a).lineBetween(x,y,x+dx,y+dy);
    }
    if(this.crack>.35&&!this.reducedMotion) {
      const index=6,px=pose[index]-96,py=pose[index+1]-151;
      const x=owner.x+px*owner.scale*owner.direction,y=owner.y+py*owner.scale,size=(4+this.crack*7)*owner.scale;
      g.lineStyle(2,SILVER,this.crack*.85).lineBetween(x-size,y,x+size,y);
      g.lineStyle(3,INK,this.crack).lineBetween(x,y-size*.6,x,y+size*.6);
    }
  }
  private lastBurst=false;
}
