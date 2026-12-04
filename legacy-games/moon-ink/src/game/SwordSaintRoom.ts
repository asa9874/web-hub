import Phaser from 'phaser';
import type { Actor } from './Arena';
import { BLACK_THUNDER, SwordSaintThunder } from './SwordSaintThunder';
import type { ThunderCue } from './SwordSaintThunder';
import { SwordSaintIai, WORLD_CUT } from './SwordSaintIai';
import type { IaiCue } from './SwordSaintIai';
import { SwordSaintRush, SWORD_RUSH } from './SwordSaintRush';
import type { RushCue } from './SwordSaintRush';
import { SwordSaintPlatforms } from './SwordSaintPlatforms';
import { SwordSaintMotion } from './SwordSaintMotion';
import { SwordSaintDirector } from './SwordSaintDirector';
import { SwordSaintKenjutsu, KENJUTSU } from './SwordSaintKenjutsu';
import type { BladeCue } from './SwordSaintKenjutsu';
import { SwordSaintThunderWorld, THUNDER_WORLD } from './SwordSaintThunderWorld';
import { SwordSaintOniAura } from './SwordSaintOniAura';
import { SwordSaintBlackLightning } from './SwordSaintBlackLightning';
import { registerSwordSaintAnimations, SWORD_SAINT_ANIMATION, SWORD_SAINT_ONI_ANIMATION,
  SWORD_SAINT_TEXTURE, SWORD_SAINT_ONI_TEXTURE, SWORD_SAINT_IAI_TEXTURE, SWORD_SAINT_IAI,
  SWORD_SAINT_RUSH_TEXTURE, SWORD_SAINT_RUSH, SWORD_SAINT_FRAME,
  SWORD_SAINT_KENJUTSU_TEXTURE, SWORD_SAINT_KENJUTSU } from './SwordSaintSprites';

import { SWORD_SAINT_HP } from './SwordSaintBalance';
export { SWORD_SAINT_HP } from './SwordSaintBalance';
export class SwordSaintRoom {
  readonly thunder:SwordSaintThunder;
  readonly iai:SwordSaintIai;
  readonly rush:SwordSaintRush;
  readonly platforms:SwordSaintPlatforms;
  readonly motion:SwordSaintMotion;
  readonly kenjutsu:SwordSaintKenjutsu;
  readonly director=new SwordSaintDirector();
  private readonly world:SwordSaintThunderWorld;
  private readonly aura:SwordSaintOniAura;
  private readonly lightning:SwordSaintBlackLightning;
  phase:1|2|3=1;
  active=false;
  private state:'idle'|'awakening'|'cast'|'iai'|'rush'|'blade'|'dead'='idle';
  private nextPattern:'thunder'|'iai'='thunder';
  private since=0;
  private nextAttackAt=Infinity;
  private hurtAt=-Infinity;
  private moving=false;
  constructor(private readonly scene:Phaser.Scene,readonly actor:Actor,private readonly width:number,
    private readonly height:number,private readonly floor:number,private readonly reducedMotion:boolean,player:Phaser.GameObjects.Zone) {
    registerSwordSaintAnimations(scene);
    this.thunder=new SwordSaintThunder(scene,width,floor,reducedMotion);
    this.iai=new SwordSaintIai(scene,width,reducedMotion);
    this.rush=new SwordSaintRush(scene,width,floor,reducedMotion);
    this.platforms=new SwordSaintPlatforms(scene,width,floor,player);
    this.motion=new SwordSaintMotion(this.platforms,width);
    this.kenjutsu=new SwordSaintKenjutsu(scene,width,this.platforms,reducedMotion);
    this.world=new SwordSaintThunderWorld(scene,width,height,floor,reducedMotion,2.4);
    this.aura=new SwordSaintOniAura(scene,reducedMotion,4);
    this.lightning=new SwordSaintBlackLightning(scene,reducedMotion,7);
    actor.body.setAllowGravity(false).setImmovable(true).stop();
    actor.image.play(SWORD_SAINT_ANIMATION.idle);
  }
  get maxHP(){return SWORD_SAINT_HP[this.phase];}
  get title(){return this.phase===3?'검성 · 흑뢰':this.phase===2?'검성 · 오니화':'검성';}
  get vulnerable(){return this.active&&this.state!=='awakening'&&this.state!=='dead';}
  get defeated(){return this.state==='dead';}
  get awakening(){return this.state==='awakening';}
  activate(now:number){if(this.active)return false;this.active=true;this.since=now;this.nextAttackAt=now+950;return true;}
  reactToHit(now:number) {
    this.hurtAt=now;
    if(this.phase===1)this.director.hit(now);
    if(this.actor.hp>0)return false;
    this.thunder.clear();this.iai.clear();this.rush.clear();this.kenjutsu.clear();this.motion.stop();this.actor.body.stop();
    this.since=now;
    if(this.phase===3){this.state='dead';return false;}
    this.phase=this.phase===1?2:3;this.state='awakening';this.actor.hp=this.maxHP;
    return true;
  }
  update(now:number,delta:number,player:Actor,vulnerable:boolean):{cues:(ThunderCue|IaiCue|RushCue|BladeCue)[];hit:boolean;ready:boolean;hitDirection?:number} {
    const result={cues:[] as (ThunderCue|IaiCue|RushCue|BladeCue)[],hit:false,ready:false,hitDirection:undefined as number|undefined};
    if(!this.active||this.defeated)return result;
    const e=this.actor,dx=player.x-e.x;
    e.direction=Math.abs(dx)>5?Math.sign(dx):e.direction;
    if(this.awakening) {
      if(now-this.since>=(this.phase===3?THUNDER_WORLD.duration+80:850)) {
        this.state='idle';this.nextAttackAt=now+650;result.ready=true;
      }
      return result;
    }
    // Choose before navigation starts another hop; landings are real attack opportunities.
    if(this.phase===1&&this.state==='idle'&&now>=this.nextAttackAt){
      this.motion.update(now,0,e,player,false,0);
      const decision=this.director.choose(now,e,player,this.motion.grounded);
      if(decision){
        this.motion.stop();this.since=now;
        if(decision.kind==='rush'){this.state='rush';this.rush.start(now,e,player);}
        else{this.state='blade';this.kenjutsu.start(now,e,player,decision);}
      }
    }
    if(this.state!=='rush'&&this.state!=='blade')this.motion.update(now,delta,e,player,this.state==='idle',this.phase===1?660:this.phase===2?480:680,this.phase===1);
    if(this.state==='idle'&&this.phase===3&&this.motion.grounded&&now>=this.nextAttackAt) {
      this.motion.stop();
      this.since=now;
      if(this.nextPattern==='iai'){this.state='iai';this.iai.start(now,e,player.body.center);}
      else {this.state='cast';this.thunder.start(now);}
    }
    if(this.state==='rush'){
      const rush=this.rush.update(now,e,vulnerable?player.body:undefined);result.cues=rush.cues;result.hit=rush.hit;
      if(rush.hit)result.hitDirection=e.direction;
      if(this.rush.recovering||!this.rush.attacking)this.motion.update(now,delta,e,player,false,0);
      if(!this.rush.attacking){this.state='idle';this.nextAttackAt=now+SWORD_RUSH.rest;}
    }else if(this.state==='blade'){
      const blade=this.kenjutsu.update(now,e,player,vulnerable?player.body:undefined);result.cues=blade.cues;result.hit=blade.hit;
      if(blade.cues.some(c=>c.kind==='bladeLink'))this.director.link(now);
      if(blade.hit)result.hitDirection=blade.direction;
      if(this.kenjutsu.recovering||!this.kenjutsu.attacking)this.motion.update(now,delta,e,player,false,0);
      if(!this.kenjutsu.attacking){this.state='idle';this.nextAttackAt=now+KENJUTSU.rest;}
    }else if(this.state==='cast') {
      const volley=this.thunder.update(now,player.body.center,vulnerable?player.body:undefined);
      result.cues=volley.cues;result.hit=volley.hit;
      if(!this.thunder.attacking){this.state='idle';this.nextPattern='iai';this.nextAttackAt=now+BLACK_THUNDER.recovery;}
    }else if(this.state==='iai'){
      const cut=this.iai.update(now,e,player.body.center,vulnerable?player.body:undefined);
      e.direction=this.iai.direction;result.cues=cut.cues;result.hit=cut.hit;
      if(!this.iai.attacking){this.state='idle';this.nextPattern='thunder';this.nextAttackAt=now+WORLD_CUT.recovery;}
    }
    this.moving=this.motion.moving;
    return result;
  }
  draw(now:number) {
    const e=this.actor,unit=this.width/1280;
    this.world.draw(now,this.phase===3,{x:e.x,y:e.y-62*unit});
    const clip=this.phase===1?SWORD_SAINT_ANIMATION:SWORD_SAINT_ONI_ANIMATION;
    const isIai=this.state==='iai',isRush=this.state==='rush'&&this.rush.attacking&&!this.rush.recovering;
    const isBlade=this.state==='blade'&&this.kenjutsu.attacking&&(!this.kenjutsu.recovering||this.motion.grounded);
    const texture=isBlade?SWORD_SAINT_KENJUTSU_TEXTURE:isRush?SWORD_SAINT_RUSH_TEXTURE:isIai?SWORD_SAINT_IAI_TEXTURE:this.phase===1?SWORD_SAINT_TEXTURE:SWORD_SAINT_ONI_TEXTURE;
    if(e.image.texture.key!==texture)e.image.setTexture(texture);
    e.image.setOrigin(.5,isBlade?SWORD_SAINT_KENJUTSU.foot/SWORD_SAINT_KENJUTSU.height:isRush?SWORD_SAINT_RUSH.foot/SWORD_SAINT_RUSH.height:isIai?SWORD_SAINT_IAI.foot/SWORD_SAINT_IAI.height:151/156)
      .setPosition(e.x,e.y).setFlipX(e.direction<0).setScale(e.scale).setRotation(isRush?this.rush.rotation:0).setAlpha(this.defeated?Math.max(0,1-(now-this.since)/850):1);
    if(isBlade)e.image.stop().setFrame(this.kenjutsu.frame).setScale(e.scale*(this.kenjutsu.fast?1.035:1),e.scale*(this.kenjutsu.fast?.98:1));
    else if(isRush)e.image.stop().setFrame(this.rush.braking&&!this.platforms.standing(e.x,e.y)?1:this.rush.frame)
      .setScale(e.scale*(this.rush.rushing?1.08:1),e.scale*(this.rush.rushing?.97:1));
    else if(isIai)e.image.stop().setFrame(this.iai.frame);
    else if(this.awakening||this.state==='cast')e.image.stop().setFrame(this.awakening?10:0);
    else if(!this.motion.grounded)e.image.stop().setFrame(Math.abs(this.motion.velocityY)<120?SWORD_SAINT_FRAME.apex:this.motion.velocityY<0?SWORD_SAINT_FRAME.rise:SWORD_SAINT_FRAME.fall);
    else if(now-this.motion.landedAt<120)e.image.stop().setFrame(SWORD_SAINT_FRAME.land);
    else e.image.play(this.moving?(this.phase===1?clip.run:clip.walk):clip.idle,true);
    if(isRush){const a=e.image.rotation;e.image.setPosition(e.x-Math.sin(a)*60,e.y-60+Math.cos(a)*60);}
    e.image.setTint(now-this.hurtAt<110?0xe5ddf1:0xffffff);
    if(this.defeated)e.image.setRotation(e.direction*Phaser.Math.Clamp((now-this.since)/800,0,1)*1.4);
    const owner={x:e.x,y:e.y,scale:e.scale,direction:e.direction,frame:Number(e.image.frame.name)};
    this.aura.draw(now,owner,this.phase===2&&!this.defeated?Math.min(1,(now-this.since)/450):0,now-this.since);
    this.lightning.draw(now,owner,this.phase===3&&!this.defeated&&!isIai);
    this.thunder.draw(now);
    this.iai.draw(now,{x:e.x+e.direction*10*e.scale,y:e.y-54*e.scale});
    this.rush.draw(now,e,!!this.platforms.standing(e.x,e.y));
    this.kenjutsu.draw(now,e);
  }
  cancel(){this.active=false;this.thunder.clear();this.iai.clear();this.rush.clear();this.kenjutsu.clear();this.motion.stop();}
  defeatFinished(now:number){return this.defeated&&now-this.since>=1100;}
}
