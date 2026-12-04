import Phaser from 'phaser';
import type { Actor } from './Arena';
import type { SwordSaintPlatforms } from './SwordSaintPlatforms';
import type { SwordDecision } from './SwordSaintDirector';
import { sweptSwordHits } from './SwordSaintBladeGeometry';
import type { SwordPoint, SwordBounds } from './SwordSaintBladeGeometry';
import { KenjutsuVFX } from './vfx/KenjutsuVFX';
import type { SwordWarning } from './vfx/KenjutsuVFX';

export const KENJUTSU={flurryWind:320,flurryFirst:90,flurryFollow:250,flurrySecond:100,
  risingWind:380,risingCut:230,divePrep:210,diveLeap:300,diveWind:340,recovery:560,rest:240} as const;
export type BladeCue={kind:'bladeWind'|'bladeCut'|'bladeRise'|'bladeLeap'|'bladeDive'|'bladeLand'|'bladeLink';x:number;power:number};
type Strike={start:number;end:number;from:SwordPoint;to:SwordPoint;u:SwordPoint;reach:number;width:number;heavy:boolean};
const clamp=(v:number)=>Phaser.Math.Clamp(v,0,1);
const ease=(v:number)=>{const t=clamp(v);return 1-(1-t)**3;};
const mix=(a:SwordPoint,b:SwordPoint,t:number)=>({x:Phaser.Math.Linear(a.x,b.x,t),y:Phaser.Math.Linear(a.y,b.y,t)});
const unit=(a:SwordPoint,b:SwordPoint)=>{const d=Math.hypot(b.x-a.x,b.y-a.y)||1;return {x:(b.x-a.x)/d,y:(b.y-a.y)/d};};
const at=(s:Strike,t:number)=>mix(s.from,s.to,ease((t-s.start)/(s.end-s.start)));

/** Three committed sword techniques. Each whole technique, including a linked dive, hits once. */
export class SwordSaintKenjutsu {
  readonly vfx:KenjutsuVFX;
  private active=false;
  private since=0;
  private elapsed=0;
  private spent=false;
  private kind:'flurry'|'rising'|'dive'='flurry';
  private root:'flurry'|'rising'|'dive'='flurry';
  private linked=false;
  private allowLink=false;
  private direction=1;
  private from:SwordPoint={x:0,y:0};
  private windEnd:SwordPoint={x:0,y:0};
  private apex:SwordPoint={x:0,y:0};
  private landing:SwordPoint={x:0,y:0};
  private diveStart=0;
  private diveDuration=200;
  private airEntry=false;
  private secondLocked=false;
  private diveLocked=false;
  private readonly shown=new Set<string>();
  private strikes:Strike[]=[];
  constructor(scene:Phaser.Scene,private readonly width:number,private readonly platforms:SwordSaintPlatforms,reduced:boolean){this.vfx=new KenjutsuVFX(scene,reduced);}
  get attacking(){return this.active;}
  get pattern(){return this.root;}
  get facing(){return this.direction;}
  private get recoveryAt(){return this.kind==='flurry'?760:this.kind==='rising'?610:this.diveStart+this.diveDuration;}
  get recovering(){return this.active&&this.elapsed>=this.recoveryAt;}
  get fast(){return this.active&&!this.recovering&&(this.strikes.some(s=>this.elapsed>=s.start&&this.elapsed<s.end)
    ||this.kind==='dive'&&!this.airEntry&&this.elapsed>=KENJUTSU.divePrep&&this.elapsed<KENJUTSU.divePrep+KENJUTSU.diveLeap);}
  get frame(){
    if(this.recovering)return 7;
    if(this.kind==='flurry')return this.elapsed<320?0:this.elapsed<410?1:this.elapsed<660?0:2;
    if(this.kind==='rising')return this.elapsed<380?3:4;
    return this.elapsed<this.diveStart?this.elapsed<KENJUTSU.divePrep&&!this.airEntry?0:5:6;
  }
  get warning():SwordWarning|undefined{
    if(!this.active||this.recovering)return;
    if(this.kind==='flurry'){
      if(this.elapsed<320)return {kind:'cut',from:this.windEnd,to:this.strikes[0].to,direction:this.direction,progress:this.elapsed/320};
      if(this.elapsed>=410&&this.elapsed<660)return {kind:'cut',from:this.strikes[0].to,to:this.strikes[1].to,direction:this.direction,progress:(this.elapsed-410)/250};
    }else if(this.kind==='rising'&&this.elapsed<380)return {kind:'rise',from:this.from,to:this.strikes[0].to,direction:this.direction,progress:this.elapsed/380};
    else if(this.kind==='dive'&&this.diveLocked&&this.elapsed<this.diveStart)return {kind:'dive',from:this.apex,to:this.landing,direction:this.direction,progress:1-(this.diveStart-this.elapsed)/KENJUTSU.diveWind};
  }
  start(now:number,actor:Actor,player:Actor,decision:SwordDecision){
    this.clear();this.active=true;this.kind=this.root=decision.kind==='rush'?'flurry':decision.kind;
    this.since=now;this.direction=Math.sign(player.x-actor.x)||actor.direction;this.from={x:actor.x,y:actor.y};this.allowLink=decision.link;
    if(this.kind==='dive'){this.prepareDive(now,actor,player,!this.platforms.standing(actor.x,actor.y));return;}
    this.windEnd={x:this.bound(actor.x-(decision.retreat?this.direction*95:0)),y:actor.y};
    if(this.kind==='flurry'){
      const end={x:this.bound(this.windEnd.x+this.direction*135),y:actor.y};
      this.strikes=[{start:320,end:410,from:this.windEnd,to:end,u:{x:this.direction,y:0},reach:185,width:52,heavy:false},
        {start:660,end:760,from:end,to:{x:this.bound(end.x+this.direction*155),y:actor.y},u:{x:this.direction,y:0},reach:195,width:56,heavy:true}];
    }else{
      const to={x:this.bound(actor.x+this.direction*Phaser.Math.Clamp(Math.abs(player.x-actor.x)+30,150,340)),y:Math.max(220,actor.y-250)};
      this.strikes=[{start:380,end:610,from:this.from,to,u:unit(this.from,to),reach:140,width:50,heavy:true}];
    }
    actor.body.stop();actor.direction=this.direction;
  }
  clear(){this.active=false;this.elapsed=0;this.spent=false;this.linked=false;this.allowLink=false;this.secondLocked=this.diveLocked=false;this.shown.clear();this.strikes=[];this.vfx.clear();}
  private bound(x:number){return Phaser.Math.Clamp(x,170,this.width-170);}
  private prepareDive(now:number,actor:Actor,player:Actor,airEntry:boolean){
    this.kind='dive';this.since=now;this.elapsed=0;this.airEntry=airEntry;this.shown.clear();this.strikes=[];this.diveLocked=false;
    this.from={x:actor.x,y:actor.y};this.direction=Math.sign(player.x-actor.x)||actor.direction;
    this.apex=airEntry?{...this.from}:{x:this.bound(actor.x+this.direction*Math.min(440,Math.abs(player.x-actor.x)*.72)),y:Math.max(220,Math.min(actor.y-240,player.y-240))};
    this.diveStart=(airEntry?0:KENJUTSU.divePrep+KENJUTSU.diveLeap)+KENJUTSU.diveWind;
    this.diveDuration=230;
    if(airEntry)this.lockDive(player);
    actor.body.stop();actor.direction=this.direction;
  }
  private lockDive(player:Actor){
    const aim={x:this.bound(player.x+Phaser.Math.Clamp(player.body.velocity.x*.06,-45,45)),y:Math.min(this.platforms.floor,Math.max(this.apex.y+130,player.y))};
    const u=unit(this.apex,aim);let distance=Infinity;
    for(const surface of this.platforms.surfaces){
      if(surface.y<this.apex.y+20)continue;
      const d=(surface.y-this.apex.y)/Math.max(.05,u.y),x=this.apex.x+u.x*d;
      if(d>0&&x>=surface.left&&x<=surface.right&&d<distance)distance=d;
    }
    if(!Number.isFinite(distance))distance=Math.hypot(aim.x-this.apex.x,aim.y-this.apex.y);
    this.landing={x:this.bound(this.apex.x+u.x*distance),y:Math.min(this.platforms.floor,this.apex.y+u.y*distance)};
    this.diveDuration=Phaser.Math.Clamp(distance/2700*1000,160,300);this.diveLocked=true;
    this.strikes=[{start:this.diveStart,end:this.diveStart+this.diveDuration,from:this.apex,to:this.landing,u:unit(this.apex,this.landing),reach:120,width:43,heavy:true}];
    this.direction=Math.sign(u.x)||this.direction;
  }
  update(now:number,actor:Actor,player:Actor,target?:SwordBounds){
    const cues:BladeCue[]=[];if(!this.active)return {cues,hit:false,direction:this.direction};
    const previous=this.elapsed;this.elapsed=Math.max(0,now-this.since);
    const cue=(key:string,kind:BladeCue['kind'],power=1)=>{if(this.shown.has(key))return;this.shown.add(key);cues.push({kind,x:actor.x,power});};
    cue('wind','bladeWind',.7);
    if(this.kind==='flurry'&&!this.secondLocked&&this.elapsed>=410){
      this.secondLocked=true;this.direction=Math.sign(player.x-this.strikes[0].to.x)||this.direction;
      const s=this.strikes[1];s.u={x:this.direction,y:0};s.to={x:this.bound(s.from.x+this.direction*155),y:s.from.y};cue('secondWind','bladeWind',.85);
    }
    if(this.kind==='dive'){
      if(!this.airEntry&&this.elapsed>=KENJUTSU.divePrep)cue('leap','bladeLeap',.7);
      if(!this.diveLocked&&this.elapsed>=KENJUTSU.divePrep+KENJUTSU.diveLeap){this.lockDive(player);cue('diveWind','bladeWind',1);}
    }
    let hit=false;
    for(let i=0;i<this.strikes.length;i++){
      const s=this.strikes[i];
      if(this.elapsed>=s.start&&!this.shown.has('cut'+i)){
        cue('cut'+i,this.kind==='rising'?'bladeRise':this.kind==='dive'?'bladeDive':'bladeCut',s.heavy?1:.7);
        this.vfx.strike(this.since+s.start,s.from,s.to,s.u,this.kind==='rising'?'rise':this.kind==='dive'?'dive':'cut',s.heavy,s.end-s.start);
      }
      if(!this.spent&&target&&this.elapsed>=s.start&&previous<s.end){
        if(sweptSwordHits(at(s,Math.max(previous,s.start)),at(s,Math.min(this.elapsed,s.end)),s.u,target,s.reach,s.width)){
          this.spent=hit=true;this.direction=Math.sign(s.u.x)||this.direction;
        }
      }
    }
    if(!this.recovering||previous<this.recoveryAt){
      let point=this.from;
      if(this.kind==='flurry')point=this.elapsed<320?mix(this.from,this.windEnd,ease(this.elapsed/160)):this.elapsed<660?at(this.strikes[0],this.elapsed):at(this.strikes[1],this.elapsed);
      else if(this.kind==='rising')point=at(this.strikes[0],this.elapsed);
      else if(this.elapsed<this.diveStart){
        if(this.airEntry)point=this.apex;
        else{const q=clamp((this.elapsed-KENJUTSU.divePrep)/KENJUTSU.diveLeap);point=mix(this.from,this.apex,q*q*(3-2*q));point.y-=Math.sin(q*Math.PI)*45;}
      }else if(this.strikes.length)point=at(this.strikes[0],this.elapsed);
      actor.body.reset(point.x,point.y-actor.body.halfHeight);actor.body.stop();actor.x=point.x;actor.y=point.y;
    }
    actor.direction=this.direction;
    if(this.kind==='dive'&&this.recovering&&!this.shown.has('land')){
      cue('land','bladeLand',1);this.vfx.strike(now,this.landing,this.landing,{x:0,y:1},'land',true);
      if(!this.spent&&target&&target.right>=this.landing.x-105&&target.left<=this.landing.x+105&&target.bottom>=this.landing.y-40&&target.top<=this.landing.y+3){this.spent=hit=true;}
    }
    if(this.kind==='rising'&&this.recovering&&this.allowLink&&!this.linked&&player.y-actor.y>95&&Math.abs(player.x-actor.x)<560){
      this.linked=true;this.prepareDive(now,actor,player,true);cue('link','bladeLink',.8);
    }else if(this.elapsed>=this.recoveryAt+KENJUTSU.recovery)this.active=false;
    return {cues,hit,direction:this.direction};
  }
  draw(now:number,actor:Actor){this.vfx.draw(now,actor,this.warning,this.fast);}
}
