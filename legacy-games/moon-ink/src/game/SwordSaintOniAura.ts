import Phaser from 'phaser';
import noise from './vfx/shaders/flowNoise.glsl?raw';
import fragment from './vfx/shaders/swordSaintOniAura.frag?raw';

type Owner={x:number;y:number;scale:number;direction:number};
const SIZE:[number,number]=[300,360];

/** An upright, body-following ink aura that always renders behind the character. */
export class SwordSaintOniAura {
  private readonly shader?:Phaser.GameObjects.Shader;
  private readonly flecks:Phaser.GameObjects.Graphics;
  private now=0;
  private strength=0;
  private direction=1;
  private pulse=0;
  constructor(scene:Phaser.Scene,private readonly reducedMotion:boolean,depth=4) {
    this.flecks=scene.add.graphics().setDepth(depth);
    if(scene.game.renderer.type===Phaser.WEBGL)this.shader=scene.add.shader({
      name:'MoonInkSwordSaintOniAura',shaderName:'MoonInkSwordSaintOniAuraV1',
      fragmentSource:fragment.replace('/* FLOW_NOISE */',noise),
      setupUniforms:(set:(name:string,value:unknown)=>void)=>{
        set('uSize',SIZE);set('uTime',this.now/1000*(this.reducedMotion?.25:1));
        set('uStrength',this.strength);set('uDirection',this.direction);set('uPulse',this.pulse);
      },
    },0,0,...SIZE).setDepth(depth).setVisible(false);
  }
  clear() {this.strength=0;this.shader?.setVisible(false);this.flecks.clear();}
  draw(now:number,owner:Owner,strength:number,awakeningAge=Infinity) {
    this.now=now;this.strength=Phaser.Math.Clamp(strength,0,1);this.direction=owner.direction;
    this.pulse=this.reducedMotion?0:Math.exp(-awakeningAge/240);
    const g=this.flecks.clear();
    if(this.strength<.001){this.clear();return;}
    const {x,y,scale,direction}=owner;
    this.shader?.setVisible(true).setPosition(x-direction*5*scale,y-92*scale).setScale(scale);
    if(!this.shader)for(let i=0;i<5;i++) {
      const t=(now/1700+i*.213)%1,cx=x+(Math.sin(i*2.7+t*4)*26-direction*t*18)*scale;
      g.fillStyle(0x111217,this.strength*(1-t)*.5).fillEllipse(cx,y-(30+t*130)*scale,(36-t*16)*scale,(100-t*55)*scale);
    }
    for(let i=0;i<(this.reducedMotion?6:18);i++) {
      const t=(now/(this.reducedMotion?3800:1450)+i*.137)%1;
      const px=x+(Math.sin(i*3.1+t*4)*49-direction*t*16)*scale,py=y-(13+t*220)*scale;
      const size=(1.5+i%3)*scale,alpha=Math.sin(t*Math.PI)*this.strength*.45;
      g.fillStyle(0x131319,alpha).fillTriangle(px,py-size*2,px+size,py,px-size*.6,py+size*2);
    }
  }
}
