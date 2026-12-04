import Phaser from 'phaser';
import { preloadSwordSaint, registerSwordSaintAnimations, SWORD_SAINT_ANIMATION, SWORD_SAINT_ONI_ANIMATION,
  SWORD_SAINT_SPRITE, SWORD_SAINT_TEXTURE, SWORD_SAINT_ONI_TEXTURE } from './game/SwordSaintSprites';
import { SwordSaintOniAura } from './game/SwordSaintOniAura';
import { SwordSaintBlackLightning } from './game/SwordSaintBlackLightning';
import { SwordSaintThunderWorld, THUNDER_GROUND_TEXTURE, THUNDER_WORLD_TEXTURE } from './game/SwordSaintThunderWorld';
import './style.css';
import './sword-saint.css';

/** An art preview, separate from playable boss encounters. */
class SwordSaintPreview extends Phaser.Scene {
  private knight!: Phaser.GameObjects.Sprite;
  private landscape!: Phaser.GameObjects.Image;
  private ground!: Phaser.GameObjects.Graphics;
  private shadow!: Phaser.GameObjects.Ellipse;
  private elapsed = 0;
  private motionTime = 0;
  private phase = '';
  private aura!: SwordSaintOniAura;
  private lightning!: SwordSaintBlackLightning;
  private world!: SwordSaintThunderWorld;
  private form: 'normal' | 'oni' | 'thunder' = (()=>{
    const value=new URLSearchParams(location.search).get('form');
    return value==='oni'||value==='thunder'?value:'normal';
  })();
  private get oni() { return this.form!=='normal'; }
  private auraStrength = 0;
  private changedAt = 0;
  constructor() { super('sword-saint-preview'); }
  preload() {
    preloadSwordSaint(this);
    SwordSaintThunderWorld.preload(this);
    this.load.image('preview-shrine',import.meta.env.BASE_URL+'art/shrine.webp');
  }
  create() {
    if ([SWORD_SAINT_TEXTURE,SWORD_SAINT_ONI_TEXTURE,THUNDER_WORLD_TEXTURE,THUNDER_GROUND_TEXTURE].some(key=>!this.textures.exists(key))) {
      document.getElementById('sprite-loading')!.textContent='스프라이트를 불러오지 못했습니다.';
      return;
    }
    registerSwordSaintAnimations(this);
    this.landscape=this.add.image(0,0,'preview-shrine').setOrigin(0).setAlpha(.24);
    this.ground=this.add.graphics().setDepth(1);
    this.shadow=this.add.ellipse(0,0,70,10,0x34302a,.18).setDepth(2);
    this.world=new SwordSaintThunderWorld(this,this.scale.width,this.scale.height,this.scale.height*.8,
      matchMedia('(prefers-reduced-motion: reduce)').matches);
    this.aura=new SwordSaintOniAura(this,matchMedia('(prefers-reduced-motion: reduce)').matches,3);
    this.lightning=new SwordSaintBlackLightning(this,matchMedia('(prefers-reduced-motion: reduce)').matches,6);
    this.knight=this.add.sprite(200*this.scale.width/1280,this.scale.height*.8,SWORD_SAINT_TEXTURE)
      .setOrigin(.5,SWORD_SAINT_SPRITE.foot/SWORD_SAINT_SPRITE.height).setDepth(5);
    for (const button of document.querySelectorAll<HTMLButtonElement>('.sprite-form')) button.addEventListener('click',()=>{
      const form=button.dataset.form;
      if(form!=='normal'&&form!=='oni'&&form!=='thunder')return;
      this.form=form;this.changedAt=this.elapsed;
      this.world.clear();this.lightning.clear();
      if(form==='thunder') {this.auraStrength=0;this.aura.clear();}
      else document.getElementById('sword-saint-preview')!.classList.remove('thunder-world');
      this.refreshForm();
    });
    this.refreshForm();
    document.getElementById('sprite-loading')!.hidden=true;
    document.getElementById('sword-saint-preview')!.dataset.ready='true';
  }
  private refreshForm() {
    for(const button of document.querySelectorAll<HTMLButtonElement>('.sprite-form'))
      button.setAttribute('aria-pressed',String(button.dataset.form===this.form));
    document.getElementById('sprite-form-name')!.textContent=this.form==='thunder'?'3페이즈 · 흑뢰'
      :this.form==='oni'?'2페이즈 · 오니화':'이동 스프라이트';
  }
  update(_time:number,delta:number) {
    if(!this.knight)return;
    this.elapsed+=Math.min(delta,34);
    const unit=this.scale.width/1280,floor=this.scale.height*.8;
    this.world.resize(this.scale.width,this.scale.height,floor);
    this.world.draw(this.elapsed,this.form==='thunder',{x:this.knight.x,y:floor-62*unit});
    if(!this.world.holding)this.motionTime+=Math.min(delta,34);
    const now=this.motionTime%7420;
    document.getElementById('sword-saint-preview')!.classList.toggle('thunder-world',this.world.revealed>.35);
    const clips=this.oni?SWORD_SAINT_ONI_ANIMATION:SWORD_SAINT_ANIMATION;
    let x=200,jump=0,face=1,label='대기',clip:string=clips.idle;
    if(now<900) { /* Idle and blink. */ }
    else if(now<2100) {x=200+(now-900)/1200*180;clip=clips.walk;label='걷기';}
    else if(now<3100) {x=380+(now-2100)/1000*440;clip=clips.run;label='달리기';}
    else if(now<3220) {x=820;clip=clips.jumpWind;label='도약 준비';}
    else if(now<4000) {
      const t=(now-3220)/780;x=820+t*180;jump=Math.sin(t*Math.PI)*145*unit;
      clip=t<.3?clips.rise:t<.53?clips.apex:clips.fall;
      label=t<.3?'상승':t<.53?'정점':'낙하';
    } else if(now<4220) {x=1000;clip=clips.land;label='착지';}
    else if(now<4320) {x=1000;}
    else if(now<5520) {x=1000-(now-4320)/1200*180;face=-1;clip=clips.walk;label='걷기';}
    else if(now<6520) {x=820-(now-5520)/1000*620;face=-1;clip=clips.run;label='달리기';}
    else {face=-1;}
    this.landscape.setDisplaySize(this.scale.width,this.scale.height);
    const g=this.ground.clear();
    g.fillStyle(0xf2eee8).fillRect(0,floor,this.scale.width,this.scale.height-floor);
    g.lineStyle(2,0x48413a,.75).lineBetween(0,floor,this.scale.width,floor);
    g.lineStyle(1,0x938574,.2).lineBetween(0,floor+6,this.scale.width,floor+6);
    const scale=SWORD_SAINT_SPRITE.scale*unit;
    this.knight.setPosition(x*unit,floor-jump).setScale(scale).setFlipX(face<0).play(clip,true);
    if(this.world.holding)this.knight.anims.pause();else this.knight.anims.resume();
    this.auraStrength=Phaser.Math.Clamp(this.auraStrength+(this.form==='oni'?1:-1)*Math.min(delta,34)/240,0,1);
    this.aura.draw(this.elapsed,{x:x*unit,y:floor-jump,scale,direction:face},this.auraStrength,this.elapsed-this.changedAt);
    this.lightning.draw(this.elapsed,{x:x*unit,y:floor-jump,scale,direction:face,frame:Number(this.knight.frame.name)},this.form==='thunder');
    this.shadow.setPosition(x*unit,floor+2).setScale(unit*(1-jump/(350*unit)),unit).setAlpha(.18-jump/(1800*unit));
    if(label!==this.phase) {this.phase=label;document.getElementById('sprite-phase')!.textContent=label;}
  }
}
new Phaser.Game({
  type:Phaser.AUTO,parent:'sprite-game',width:1280,height:720,backgroundColor:'#f2eee8',
  scale:{mode:Phaser.Scale.RESIZE},render:{antialias:true,roundPixels:false},
  input:{keyboard:false,mouse:false,touch:false},scene:[new SwordSaintPreview()],
});
