import Phaser from 'phaser';
import fragment from './vfx/shaders/swordSaintThunder.frag?raw';

export const BLACK_THUNDER={count:5,wind:320,interval:660,active:100,tail:570,recovery:1350,halfWidth:24,splash:62} as const;
const BOLT={width:560,life:300} as const;
type Point={x:number;y:number};
type BoltPath={points:Point[];radii:number[]};
type Bounds={left:number;right:number;top:number;bottom:number};
export type ThunderStrike={x:number;warnAt:number;hitAt:number;index:number;fired:boolean;spent:boolean};
export type ThunderCue={kind:'lock'|'strike';x:number;index:number};
const clamp=(v:number)=>Phaser.Math.Clamp(v,0,1);
const hash=(v:number)=>{const n=Math.sin(v*127.1+41.7)*43758.5453;return n-Math.floor(n);};

/** Each warning locks a fresh player X. Visual branches never widen the damage column. */
export function blackThunderHits(strike:ThunderStrike,now:number,floor:number,body:Bounds,unit=1) {
  const age=now-strike.hitAt;
  if(age<0||age>=BLACK_THUNDER.active||strike.spent)return false;
  const column=body.right>=strike.x-BLACK_THUNDER.halfWidth*unit&&body.left<=strike.x+BLACK_THUNDER.halfWidth*unit
    &&body.bottom>=0&&body.top<=floor;
  const splash=body.right>=strike.x-BLACK_THUNDER.splash*unit&&body.left<=strike.x+BLACK_THUNDER.splash*unit
    &&body.bottom>=floor-24*unit&&body.top<=floor+8*unit;
  return column||splash;
}

/** A bounded five-strike sequence. Scene simulation time owns all scheduling and damage. */
export class SwordSaintThunder {
  private readonly back:Phaser.GameObjects.Graphics;
  private readonly front:Phaser.GameObjects.Graphics;
  private readonly shader?:Phaser.GameObjects.Shader;
  private readonly segments=new Float32Array(64*4);
  private readonly radii=new Float32Array(64*2);
  private count=0;
  private age=0;
  private seed=0;
  private startedAt=-Infinity;
  private nextAt=Infinity;
  private cancelled=true;
  private readonly strikes:ThunderStrike[]=[];
  private readonly paths:BoltPath[]=[];
  constructor(private readonly scene:Phaser.Scene,private readonly width:number,private readonly floor:number,
    private readonly reducedMotion:boolean) {
    this.back=scene.add.graphics().setDepth(8);
    this.front=scene.add.graphics().setDepth(13);
    if(scene.game.renderer.type===Phaser.WEBGL)this.shader=scene.add.shader({
      name:'MoonInkFallingBlackThunder',shaderName:'MoonInkFallingBlackThunderV1',fragmentSource:fragment,
      setupUniforms:(set:(key:string,value:unknown)=>void)=>{
        set('uSize',[BOLT.width*this.unit,this.floor+24*this.unit]);set('uSegments[0]',this.segments);
        set('uRadii[0]',this.radii);set('uCount',this.count);set('uAge',this.age);
        set('uSeed',this.seed);set('uUnit',this.unit);set('uMotion',this.reducedMotion?.25:1);
      },
    },0,0,BOLT.width*this.unit,this.floor+24*this.unit).setOrigin(.5,0).setDepth(10).setVisible(false);
  }
  private get unit(){return this.width/1280;}
  get attacking(){return !this.cancelled;}
  get firedCount(){return this.strikes.filter(s=>s.fired).length;}
  start(now:number){this.clear();this.cancelled=false;this.startedAt=this.nextAt=now;}
  clear(){this.cancelled=true;this.nextAt=Infinity;this.strikes.length=0;this.paths.length=0;
    this.front.clear();this.back.clear();this.shader?.setVisible(false);}
  update(now:number,player:Point,target?:Bounds):{cues:ThunderCue[];hit:boolean} {
    const cues:ThunderCue[]=[];
    if(this.cancelled)return {cues,hit:false};
    // A delayed frame starts its next full warning now; it never catches up with invisible hits.
    if(this.strikes.length<BLACK_THUNDER.count&&now>=this.nextAt) {
      const x=Phaser.Math.Clamp(player.x,32*this.unit,this.width-32*this.unit),index=this.strikes.length;
      this.strikes.push({x,index,warnAt:now,hitAt:now+BLACK_THUNDER.wind,fired:false,spent:false});
      this.nextAt=now+BLACK_THUNDER.interval;cues.push({kind:'lock',x,index});
    }
    let hit=false;
    for(const strike of this.strikes) {
      if(!strike.fired&&now>=strike.hitAt){strike.fired=true;cues.push({kind:'strike',x:strike.x,index:strike.index});}
      // Room size controls spectacle, not physics: actors and dodge distance stay in world units.
      if(!hit&&target&&blackThunderHits(strike,now,this.floor,target)){strike.spent=true;hit=true;}
    }
    const last=this.strikes[BLACK_THUNDER.count-1];
    if(last&&now>=last.hitAt+BLACK_THUNDER.tail)this.cancelled=true;
    return {cues,hit};
  }
  private build(index:number,tick:number) {
    this.paths.length=0;this.count=0;
    const unit=this.unit,center=BOLT.width/2*unit;
    const seed=index*191+tick*37;
    const add=(points:Point[],radii:number[])=>{
      this.paths.push({points,radii});
      for(let i=1;i<points.length&&this.count<64;i++) {
        const a=points[i-1],b=points[i];this.segments.set([a.x,a.y,b.x,b.y],this.count*4);
        this.radii.set([radii[i-1],radii[i]],this.count*2);this.count++;
      }
    };
    const trunk:Point[]=[],widths:number[]=[],steps=34;
    for(let i=0;i<=steps;i++) {
      const t=i/steps,coarse=t*7,k=Math.floor(coarse),blend=coarse-k;
      const drift=Phaser.Math.Linear(hash(seed+k*13),hash(seed+(k+1)*13),blend)-.5;
      const anchor=1-clamp((t-.88)/.12);
      // Uneven steps and torn widths replace the regular sawtooth and round joins.
      trunk.push({x:center+(drift*66+(hash(seed+i*7.9)-.5)*23)*unit*anchor,
        y:t*(this.floor+12*unit)+(i===0||i===steps?0:(hash(seed+i*4.1)-.5)*this.floor/steps*.65)});
      widths.push(i===steps?0:(8+hash(seed+i*11.3)*14)*(1-t*.48)*unit);
    }
    add(trunk,widths);
    for(let i=0;i<9;i++) {
      const at=3+i*3,start=trunk[at],side=hash(seed+i*3)>.5?1:-1;
      const reach=(65+hash(seed+i*17)*135)*unit;
      const drop=Math.min((60+hash(seed+i*19)*125)*unit,this.floor-start.y+6*unit);
      add([start,{x:start.x+side*reach*(.3+hash(seed+i*23)*.3),y:start.y+drop*.24},
        {x:start.x+side*reach*(.17+hash(seed+i*29)*.4),y:start.y+drop*.54},{x:start.x+side*reach,y:start.y+drop}],
        [widths[at]*.58,(3+hash(seed+i)*5)*unit,2.2*unit,0]);
    }
  }
  private ribbon(g:Phaser.GameObjects.Graphics,path:BoltPath,x:number,color:number,alpha:number,expand=0) {
    const {points,radii}=path,offset=x-BOLT.width/2*this.unit;
    g.fillStyle(color,alpha).beginPath();
    for(let i=0;i<points.length;i++) {
      const p=points[i],r=radii[i]+expand*(1-i/(points.length-1));
      if(i===0)g.moveTo(offset+p.x-r,p.y);else g.lineTo(offset+p.x-r,p.y);
    }
    for(let i=points.length-1;i>=0;i--) {
      const p=points[i],r=radii[i]+expand*(1-i/(points.length-1));g.lineTo(offset+p.x+r,p.y);
    }
    g.closePath().fillPath();
  }
  draw(now:number) {
    const g=this.front.clear(),b=this.back.clear(),unit=this.unit,floor=this.floor;
    this.shader?.setVisible(false);
    if(!this.strikes.length)return;
    let bolt:ThunderStrike|undefined;
    for(const s of this.strikes) {
      const age=now-s.hitAt;
      if(age<0) {
        const t=clamp((now-s.warnAt)/BLACK_THUNDER.wind),pulse=.5+Math.sin(t*23)*.15;
        // Thin vermilion vertical target and contracting floor seals; lock stops following immediately.
        b.lineStyle(unit,0xef6b75,.25+t*.55).lineBetween(s.x,0,s.x,floor);
        for(const side of [-1,1])b.lineStyle(1,0xef6b75,.22+t*.5)
          .lineBetween(s.x+side*BLACK_THUNDER.halfWidth,0,s.x+side*BLACK_THUNDER.halfWidth,floor);
        b.lineStyle((2+t)*unit,0x200d17,.8).strokeEllipse(s.x,floor-1,(150-44*t)*unit,(18-6*t)*unit);
        g.lineStyle(1.5*unit,0xff7882,pulse+t*.25).strokeEllipse(s.x,floor-2,BLACK_THUNDER.splash*2,13*unit);
        for(const direction of [-1,1])g.lineStyle(2*unit,0xffc3c7,t).lineBetween(s.x+direction*15*unit,floor-13*unit,s.x,floor-3*unit);
        // Torn cloud aperture folds inward overhead.
        for(let i=0;i<7;i++) {
          const a=i/7*Math.PI*2+t*2,r=(72-25*t)*unit;
          b.lineStyle((5-i%3)*unit,0x070812,.25+t*.5).lineBetween(s.x+Math.cos(a)*r,48*unit+Math.sin(a)*r*.27,
            s.x+Math.cos(a+.5)*r*.66,48*unit+Math.sin(a+.5)*r*.18);
        }
      }
      if(age>=0&&age<BOLT.life)bolt=s;
      if(age<0||age>1250)continue;
      const life=clamp(age/BLACK_THUNDER.tail),fade=(1-life)**2,spread=(1-Math.exp(-age/55))*260*unit;
      // Ground fracture, white pressure ring, black upward splinters and electric cinders.
      for(let i=0;i<7;i++) {
        const side=i%2?1:-1,reach=(65+hash(i+s.index*11)*150)*unit;
        const points=[{x:s.x,y:floor+1},{x:s.x+side*reach*.5,y:floor+(6+i%3*5)*unit},
          {x:s.x+side*reach*.7,y:floor+(1+i%2*5)*unit},{x:s.x+side*reach,y:floor+(11+i%3*10)*unit}];
        for(const [color,size,alpha] of [[0xd6cedf,3,clamp(1-age/1100)*.6],[0x070712,1.5,clamp(1-age/1250)]] as const) {
          b.lineStyle(size*unit,color,alpha).beginPath();
          points.forEach((p,i)=>i?b.lineTo(p.x,p.y):b.moveTo(p.x,p.y));b.strokePath();
        }
      }
      for(const side of [-1,1]) {
        g.lineStyle((1+fade*3)*unit,0xece4ff,fade*.8).beginPath().moveTo(s.x,floor-3*unit);
        for(let i=1;i<=9;i++)g.lineTo(s.x+side*spread*i/9,floor+(hash(i*17+s.index)*14-7)*unit*fade);
        g.strokePath();
      }
      for(let i=0;i<(this.reducedMotion?12:54);i++) {
        const h=hash(i*13+s.index*39),side=i%2?1:-1,t=age/(240+h*350);
        if(t>1)continue;
        const vx=side*(28+h*210)*unit,vy=-(40+hash(i+3)*165)*unit;
        const launch=1-(1-t)**3;
        const x=s.x+vx*launch,y=floor+vy*launch+70*unit*t*t;
        const len=(4+h*18)*unit*(1-t);
        g.lineStyle((1+h*2)*unit,i%3?0x080912:0xe8ddff,(1-t)*.9)
          .lineBetween(x,y,x+side*len,y-len*.6);
      }
      if(age<150&&!this.reducedMotion) {
        const flare=(1-age/150)**2;
        for(let i=0;i<13;i++) {
          const angle=-Math.PI*.95+hash(i*7+s.index*19)*Math.PI*.9,length=(45+hash(i+s.index*19)*155)*unit*flare;
          const x=s.x+Math.cos(angle)*length,y=floor+Math.sin(angle)*length;
          const base=(2+hash(i*9)*5)*unit;
          b.fillStyle(0xd7c7f3,flare*.85).fillTriangle(s.x-base-1,floor,s.x+base+1,floor,x,y);
          b.fillStyle(0x070811,flare).fillTriangle(s.x-base,floor,s.x+base,floor,x,y);
        }
      }
    }
    if(bolt) {
      this.age=(now-bolt.hitAt)/1000;this.seed=bolt.index;
      this.build(bolt.index,Math.floor((now-bolt.hitAt)/(this.reducedMotion?100:50)));
      this.shader?.setPosition(bolt.x,0).setVisible(true);
      if(!this.shader)for(const path of this.paths) {
        const alpha=clamp(1-(now-bolt.hitAt)/BOLT.life);
        this.ribbon(g,path,bolt.x,0xdcd6ec,alpha*.6,1.8*unit);
        this.ribbon(g,path,bolt.x,0x050710,alpha);
      }
    }
  }
}
