import Phaser from 'phaser';
import { WorldCutVFX } from './vfx/WorldCutVFX';
type Point={x:number;y:number};
type Bounds={left:number;right:number;top:number;bottom:number};
export type IaiCue={kind:'iaiCharge'|'iaiLock'|'iaiCut'|'iaiClose';x:number;index:0};
export const WORLD_CUT={wind:2800,lock:420,hitStart:24,active:100,end:1460,recovery:1450,halfWidth:18} as const;
export type IaiPlan={point:Point;tangent:Point};
export function iaiHits(plan:IaiPlan,body:Bounds){
  const n={x:-plan.tangent.y,y:plan.tangent.x};
  const values=[{x:body.left,y:body.top},{x:body.right,y:body.top},{x:body.right,y:body.bottom},{x:body.left,y:body.bottom}]
    .map(p=>(p.x-plan.point.x)*n.x+(p.y-plan.point.y)*n.y);
  return Math.min(...values)<=WORLD_CUT.halfWidth&&Math.max(...values)>=-WORLD_CUT.halfWidth;
}

export class SwordSaintIai {
  readonly vfx:WorldCutVFX;
  private startedAt=-Infinity;
  private now=0;
  private enabled=false;
  private locked=false;
  private cut=false;
  private closed=false;
  private spent=false;
  private initialCue=false;
  direction=1;
  private plan:IaiPlan={point:{x:0,y:0},tangent:{x:1,y:0}};
  constructor(scene:Phaser.Scene,private readonly width:number,reduced:boolean){this.vfx=new WorldCutVFX(scene,width,reduced);}
  get attacking(){return this.enabled;}
  get frame(){const age=this.now-this.startedAt-WORLD_CUT.wind;return age<0?(age>-650?1:0):age<110?2:3;}
  start(now:number,owner:Point,player:Point){
    this.clear();this.enabled=true;this.startedAt=this.now=now;this.direction=Math.sign(player.x-owner.x)||1;this.aim(player);
  }
  clear(){this.enabled=this.locked=this.cut=this.closed=this.spent=this.initialCue=false;this.vfx.clear();}
  private aim(player:Point){
    const angle=player.x<this.width/2?-.43:.43;
    this.plan={point:{...player},tangent:{x:Math.cos(angle),y:Math.sin(angle)}};
  }
  update(now:number,owner:Point,player:Point,target?:Bounds){
    this.now=now;const cues:IaiCue[]=[],age=now-this.startedAt-WORLD_CUT.wind;
    if(!this.enabled)return {cues,hit:false};
    if(!this.initialCue){this.initialCue=true;cues.push({kind:'iaiCharge',x:owner.x,index:0});}
    if(!this.locked){
      this.aim(player);this.direction=Math.sign(player.x-owner.x)||this.direction;
      if(age>=-WORLD_CUT.lock){this.locked=true;cues.push({kind:'iaiLock',x:this.plan.point.x,index:0});}
    }
    if(!this.cut&&age>=0){this.cut=true;cues.push({kind:'iaiCut',x:this.plan.point.x,index:0});}
    const hit=Boolean(!this.spent&&target&&age>=WORLD_CUT.hitStart&&age<WORLD_CUT.hitStart+WORLD_CUT.active&&iaiHits(this.plan,target));
    if(hit)this.spent=true;
    if(!this.closed&&age>=1260){this.closed=true;cues.push({kind:'iaiClose',x:this.plan.point.x,index:0});}
    if(age>=WORLD_CUT.end){this.clear();}
    return {cues,hit};
  }
  draw(now:number,owner:Point){
    if(!this.enabled){this.vfx.clear();return;}
    const age=now-this.startedAt-WORLD_CUT.wind;
    this.vfx.draw({owner,point:this.plan.point,tangent:this.plan.tangent,age,
      charge:Phaser.Math.Clamp((now-this.startedAt)/WORLD_CUT.wind,0,1),locked:this.locked},now);
  }
}
