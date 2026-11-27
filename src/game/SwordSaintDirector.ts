import type { Actor } from './Arena';

export type SwordPattern='rush'|'flurry'|'rising'|'dive';
export type SwordDecision={kind:SwordPattern;retreat:boolean;link:boolean};
const COOLDOWN:Record<SwordPattern,number>={rush:2800,flurry:2300,rising:3400,dive:3800};

/** Decisions use visible positions / movement and remembered damage, never input or bullet reads. */
export class SwordSaintDirector {
  private readonly used:Partial<Record<SwordPattern,number>>={};
  private history:SwordPattern[]=[];
  private pressure=0;
  private lastHit=-Infinity;
  private decisions=0;
  private lastLink=-Infinity;
  hit(now:number){this.pressure=now-this.lastHit<1400?Math.min(4,this.pressure+1):1;this.lastHit=now;}
  link(now:number){this.lastLink=now;this.used.dive=now;this.history.push('dive');if(this.history.length>3)this.history.shift();}
  choose(now:number,boss:Actor,player:Actor,grounded:boolean):SwordDecision|undefined{
    const dx=Math.abs(player.x-boss.x),dy=player.y-boss.y;
    if(!grounded&&dy<95)return;
    const weights:Record<SwordPattern,number>={
      rush:dx>570?10:dx>320?6:1,
      flurry:grounded&&Math.abs(dy)<85?(dx<250?12:dx<430?5:-8):-15,
      rising:grounded&&dx<470?(dy< -65?13:player.body.velocity.y< -150?9:2):-15,
      dive:dy>100?13:dx>240&&dx<1050?6:4,
    };
    if(!grounded){weights.rush=weights.flurry=weights.rising=-100;}
    for(const kind of Object.keys(weights) as SwordPattern[]){
      if(now-(this.used[kind]??-Infinity)<COOLDOWN[kind])weights[kind]-=9;
      if(this.history.at(-1)===kind)weights[kind]-=11;
      if(this.history.at(-2)===kind)weights[kind]-=2;
      // Small deterministic tie-breaker. Geometry and recent history dominate the choice.
      weights[kind]+=Math.sin(this.decisions*2.1+Object.keys(weights).indexOf(kind)*3.7)*.65;
    }
    const kind=(Object.keys(weights) as SwordPattern[]).sort((a,b)=>weights[b]-weights[a])[0];
    if(weights[kind]<0)return;
    this.used[kind]=now;this.history.push(kind);if(this.history.length>3)this.history.shift();this.decisions++;
    const retreat=kind==='flurry'&&dx<190&&this.pressure>=2&&now-this.lastHit<1600;
    if(retreat)this.pressure=0;
    return {kind,retreat,link:kind==='rising'&&now-this.lastLink>6200&&this.history.at(-2)!=='dive'&&dx<400};
  }
}
