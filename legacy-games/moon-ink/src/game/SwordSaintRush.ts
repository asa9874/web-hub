import Phaser from 'phaser';
import type { Actor } from './Arena';
import { SWORD_SAINT_RUSH_TEXTURE, SWORD_SAINT_RUSH } from './SwordSaintSprites';

export const SWORD_RUSH={wind:300,rush:190,brake:150,recover:220,rest:650,distance:920,slip:90,margin:170} as const;
type Bounds={left:number;right:number;top:number;bottom:number};
type Point={x:number;y:number};
export type RushPlan={from:Point;end:Point;stop:Point;tangent:Point;direction:number;floor:number};
export type RushCue={kind:'rushWind'|'rushLaunch'|'rushBrake';x:number;index:0};
type Echo={x:number;y:number;frame:number;scaleX:number;scaleY:number;rotation:number;born:number};
const clamp=(v:number)=>Phaser.Math.Clamp(v,0,1);
const hash=(v:number)=>{const n=Math.sin(v*127.1+37.7)*43758.5453;return n-Math.floor(n);};

/** Aim is sampled once. A ray, never a player destination, determines the entire travel. */
export function planSwordRush(from:Point,player:Point,width:number,floor:number):RushPlan{
  const dx=player.x-from.x,dy=player.y-from.y,len=Math.hypot(dx,dy);
  const tangent=len>1?{x:dx/len,y:dy/len}:{x:1,y:0},direction=tangent.x<0?-1:1;
  let limit=SWORD_RUSH.distance+SWORD_RUSH.slip;
  if(tangent.x>1e-6)limit=Math.min(limit,(width-SWORD_RUSH.margin-from.x)/tangent.x);
  if(tangent.x< -1e-6)limit=Math.min(limit,(SWORD_RUSH.margin-from.x)/tangent.x);
  if(tangent.y>1e-6)limit=Math.min(limit,(floor-from.y)/tangent.y);
  if(tangent.y< -1e-6)limit=Math.min(limit,(160-from.y)/tangent.y);
  limit=Math.max(0,limit);
  const at=(d:number)=>({x:from.x+tangent.x*d,y:from.y+tangent.y*d});
  return {from:{x:from.x,y:from.y},end:at(Math.min(SWORD_RUSH.distance,limit)),stop:at(limit),tangent,direction,floor};
}
export function swordRushPoint(plan:RushPlan,elapsed:number):Point{
  const age=elapsed-SWORD_RUSH.wind;
  if(age<=0)return plan.from;
  const travelling=age<SWORD_RUSH.rush,t=travelling?age/SWORD_RUSH.rush:clamp((age-SWORD_RUSH.rush)/SWORD_RUSH.brake);
  const a=travelling?plan.from:plan.end,b=travelling?plan.end:plan.stop,ease=travelling?t+.08*Math.sin(t*Math.PI):1-(1-t)**3;
  return {x:Phaser.Math.Linear(a.x,b.x,ease),y:Phaser.Math.Linear(a.y,b.y,ease)};
}
/** Swept blade, including the space crossed between frames at full speed. */
export function swordRushHits(plan:RushPlan,previous:number,elapsed:number,body:Bounds){
  const end=SWORD_RUSH.wind+SWORD_RUSH.rush;
  if(elapsed<SWORD_RUSH.wind||previous>=end)return false;
  const a=swordRushPoint(plan,Math.max(previous,SWORD_RUSH.wind)),b=swordRushPoint(plan,Math.min(elapsed,end));
  // Project the target AABB into the locked blade basis, then intersect a swept rectangle.
  const u=plan.tangent,n={x:-u.y,y:u.x},project=(p:Point)=>({u:(p.x-a.x)*u.x+(p.y-a.y+60)*u.y,n:(p.x-a.x)*n.x+(p.y-a.y+60)*n.y});
  const corners=[{x:body.left,y:body.top},{x:body.right,y:body.top},{x:body.right,y:body.bottom},{x:body.left,y:body.bottom}].map(project);
  const travel=(b.x-a.x)*u.x+(b.y-a.y)*u.y;
  if(Math.max(...corners.map(p=>p.u))< -14||Math.min(...corners.map(p=>p.u))>travel+148
    ||Math.max(...corners.map(p=>p.n))< -42||Math.min(...corners.map(p=>p.n))>42)return false;
  // World axes complete SAT so diagonal broad-phase corners cannot create phantom hits.
  const points=[{x:a.x-u.x*14+n.x*42,y:a.y-60-u.y*14+n.y*42},
    {x:a.x-u.x*14-n.x*42,y:a.y-60-u.y*14-n.y*42},
    {x:b.x+u.x*148+n.x*42,y:b.y-60+u.y*148+n.y*42},
    {x:b.x+u.x*148-n.x*42,y:b.y-60+u.y*148-n.y*42}];
  return Math.max(...points.map(p=>p.x))>=body.left&&Math.min(...points.map(p=>p.x))<=body.right
    &&Math.max(...points.map(p=>p.y))>=body.top&&Math.min(...points.map(p=>p.y))<=body.bottom;
}

export class SwordSaintRush {
  private readonly back:Phaser.GameObjects.Graphics;
  private readonly front:Phaser.GameObjects.Graphics;
  private readonly ghosts:Phaser.GameObjects.Sprite[];
  private readonly history:Echo[]=[];
  private previousPose?:Echo;
  private nextEcho=0;
  private since=0;
  private elapsed=0;
  private active=false;
  private windShown=false;
  private launchShown=false;
  private brakeShown=false;
  private spent=false;
  private plan?:RushPlan;
  constructor(scene:Phaser.Scene,private readonly width:number,private readonly floor:number,private readonly reduced:boolean){
    this.back=scene.add.graphics().setDepth(5);this.front=scene.add.graphics().setDepth(9);
    this.ghosts=Array.from({length:7},()=>scene.add.sprite(0,0,SWORD_SAINT_RUSH_TEXTURE)
      .setOrigin(.5,SWORD_SAINT_RUSH.foot/SWORD_SAINT_RUSH.height).setTint(0x8f7d70).setDepth(5.5).setVisible(false));
  }
  get attacking(){return this.active;}
  get direction(){return this.plan?.direction??1;}
  get frame(){return this.elapsed<SWORD_RUSH.wind?0:this.elapsed<SWORD_RUSH.wind+80?1:this.elapsed<SWORD_RUSH.wind+SWORD_RUSH.rush?2:this.braking&&Math.abs(this.plan?.tangent.y??0)>.06?1:3;}
  get rushing(){return this.active&&this.elapsed>=SWORD_RUSH.wind&&this.elapsed<SWORD_RUSH.wind+SWORD_RUSH.rush;}
  get braking(){return this.active&&this.elapsed>=SWORD_RUSH.wind+SWORD_RUSH.rush&&this.elapsed<SWORD_RUSH.wind+SWORD_RUSH.rush+SWORD_RUSH.brake;}
  get recovering(){return this.active&&this.elapsed>=SWORD_RUSH.wind+SWORD_RUSH.rush+SWORD_RUSH.brake;}
  get rotation(){return this.rushing||this.braking?Math.atan2(this.direction*(this.plan?.tangent.y??0),Math.abs(this.plan?.tangent.x??1)):0;}
  start(now:number,actor:Actor,player:Point){
    this.clear();this.active=true;this.since=now;this.elapsed=0;this.plan=planSwordRush(actor,player,this.width,this.floor);
    actor.body.stop();actor.direction=this.direction;
  }
  clear(){
    this.active=this.windShown=this.launchShown=this.brakeShown=this.spent=false;this.plan=undefined;
    this.history.length=0;this.previousPose=undefined;this.nextEcho=0;this.back.clear();this.front.clear();
    this.ghosts.forEach(g=>g.setVisible(false));
  }
  update(now:number,actor:Actor,target?:Bounds){
    const cues:RushCue[]=[];if(!this.active||!this.plan)return {cues,hit:false};
    const previous=this.elapsed;this.elapsed=Math.max(0,now-this.since);
    const p=this.plan;
    if(!this.windShown){this.windShown=true;cues.push({kind:'rushWind',x:actor.x,index:0});}
    if(!this.launchShown&&this.elapsed>=SWORD_RUSH.wind){this.launchShown=true;cues.push({kind:'rushLaunch',x:actor.x,index:0});}
    if(!this.brakeShown&&this.elapsed>=SWORD_RUSH.wind+SWORD_RUSH.rush){this.brakeShown=true;cues.push({kind:'rushBrake',x:p.end.x,index:0});}
    if(!this.recovering||previous<SWORD_RUSH.wind+SWORD_RUSH.rush+SWORD_RUSH.brake){
      const point=swordRushPoint(p,this.elapsed);actor.body.reset(point.x,point.y-actor.body.halfHeight);actor.body.stop();
      actor.x=point.x;actor.y=point.y;
    }
    actor.direction=p.direction;
    const hit=Boolean(!this.spent&&target&&swordRushHits(p,previous,this.elapsed,target));if(hit)this.spent=true;
    if(this.elapsed>=SWORD_RUSH.wind+SWORD_RUSH.rush+SWORD_RUSH.brake+SWORD_RUSH.recover)this.clear();
    return {cues,hit};
  }
  draw(now:number,actor:Actor,onSurface=false){
    const b=this.back.clear(),g=this.front.clear();this.ghosts.forEach(s=>s.setVisible(false));
    if(!this.active||!this.plan)return;
    const p=this.plan,x=actor.x,y=actor.y,dir=p.direction,u=p.tangent,n={x:-u.y,y:u.x};
    const point=(along:number,across:number)=>new Phaser.Math.Vector2(x+u.x*along+n.x*across,y-60+u.y*along+n.y*across);
    if(this.elapsed<SWORD_RUSH.wind){
      const t=this.elapsed/SWORD_RUSH.wind,alpha=.15+t*.45;
      b.lineStyle(1.3,0x985657,alpha).lineBetween(p.from.x+u.x*40,p.from.y-60+u.y*40,p.end.x,p.end.y-60);
      g.lineStyle(2,0xf8efe1,.7+t*.25).lineBetween(x+dir*15,y-57,x+dir*(27+t*12),y-57);
      for(let i=0;i<4;i++){
        const length=(1-t)*42+10,at=x-dir*(22+i*12);
        b.lineStyle(1,0x60534b,t*.4).lineBetween(at,y-20-i*19,at-dir*length,y-24-i*19);
      }
    }
    if(this.rushing){
      if(!this.reduced&&now>=this.nextEcho&&this.previousPose){
        this.history.unshift({...this.previousPose,born:now});this.history.length=Math.min(this.history.length,this.ghosts.length);this.nextEcho=now+22;
      }
      const phase=(this.elapsed-SWORD_RUSH.wind)/SWORD_RUSH.rush;
      for(let i=0;i<(this.reduced?2:6);i++){
        const lead=-(10+i*11),length=130+i*24,across=42-i*17;
        b.fillStyle(0x51443d,.38-i*.035).fillPoints([point(lead,across-2),point(lead+24,across),point(lead-length,across+2)],true);
        const a=point(lead-length,across),c=point(lead+8,across-1);
        b.lineStyle(1.1,0xf7f0e1,.6).lineBetween(a.x,a.y,c.x,c.y);
      }
      // A thin, tapered crescent follows the blade through the whole travelling slash.
      const ribbon=(inset:number,width:number,color:number,alpha:number)=>{
        const outer:Phaser.Math.Vector2[]=[],inner:Phaser.Math.Vector2[]=[];
        for(let i=0;i<=18;i++){
          const t=i/18,a=-1.42+t*2.85,thickness=width*Math.sin(t*Math.PI);
          outer.push(point(22+Math.cos(a)*(158-inset),Math.sin(a)*(61-inset*.25)));
          inner.push(point(22+Math.cos(a)*(158-inset-thickness),Math.sin(a)*(61-inset*.25-thickness*.55)));
        }
        g.fillStyle(color,alpha).fillPoints(outer.concat(inner.reverse()),true);
      };
      ribbon(0,19,0x28211d,.9-phase*.15);ribbon(4,8,0xfff9e9,.92);
    }
    if(this.braking&&onSurface&&Math.abs(p.tangent.y)<.06){
      const t=(this.elapsed-SWORD_RUSH.wind-SWORD_RUSH.rush)/SWORD_RUSH.brake,fade=1-t;
      b.lineStyle(2,0x504139,fade*.7).lineBetween(p.end.x,y-2,x+dir*20,y-2);
      for(let i=0;i<(this.reduced?3:12);i++){
        const side=hash(i*11),px=x-dir*(10+side*55)*t,py=y-2-Math.sin(t*Math.PI)*(4+side*17);
        g.fillStyle(i%3?0xf2ebdd:0x6c5b4c,fade*.8).fillTriangle(px,py,px-dir*(4+i%3*3),py-3,px-dir*9,py+2);
      }
    }
    for(let i=this.history.length-1;i>=0;i--){
      const e=this.history[i],t=(now-e.born)/145;if(t>=1){this.history.splice(i,1);continue;}
      this.ghosts[i].setVisible(true).setFrame(e.frame).setPosition(e.x,e.y).setFlipX(dir<0)
        .setRotation(e.rotation).setScale(e.scaleX,e.scaleY).setAlpha((1-t)**1.8*.38);
    }
    this.previousPose={x:actor.image.x,y:actor.image.y,frame:Number(actor.image.frame.name),scaleX:actor.image.scaleX,scaleY:actor.image.scaleY,rotation:actor.image.rotation,born:now};
  }
}
