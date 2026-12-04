import Phaser from 'phaser';
import noise from './vfx/shaders/flowNoise.glsl?raw';
import fragment from './vfx/shaders/swordSaintThunderWorld.frag?raw';

export const THUNDER_WORLD_TEXTURE='sword-saint-thunder-world';
export const THUNDER_GROUND_TEXTURE='sword-saint-thunder-ground';
export const THUNDER_WORLD={impact:360,revealStart:380,revealEnd:1420,hold:920,duration:1800} as const;
type Point={x:number;y:number};
const clamp=(v:number)=>Phaser.Math.Clamp(v,0,1);
const hash=(n:number)=>{const f=Math.sin(n*127.1+39.7)*43758.5453;return f-Math.floor(f);};

/** Painted third-phase world, revealed by a spreading fracture rather than a fade. */
export class SwordSaintThunderWorld {
  private readonly backdrop:Phaser.GameObjects.Image;
  private readonly ground:Phaser.GameObjects.TileSprite;
  private readonly layer:Phaser.GameObjects.Container;
  private readonly webMask?:Phaser.Filters.Mask;
  private readonly air:Phaser.GameObjects.Graphics;
  private readonly front:Phaser.GameObjects.Graphics;
  private readonly maskShape:Phaser.GameObjects.Graphics;
  private readonly mask:Phaser.Display.Masks.GeometryMask;
  private readonly shader?:Phaser.GameObjects.Shader;
  private active=false;
  private born=0;
  private now=0;
  private impactShown=false;
  private center:Point={x:0,y:0};
  private centerRatio:Point={x:0,y:0};
  private radius=0;
  private edge=0;
  private reveal=0;
  private maxRadius=1;

  static preload(scene:Phaser.Scene) {
    const art=import.meta.env.BASE_URL+'art/';
    if(!scene.textures.exists(THUNDER_WORLD_TEXTURE))scene.load.image(THUNDER_WORLD_TEXTURE,art+THUNDER_WORLD_TEXTURE+'.webp');
    if(!scene.textures.exists(THUNDER_GROUND_TEXTURE))scene.load.image(THUNDER_GROUND_TEXTURE,art+THUNDER_GROUND_TEXTURE+'.webp');
  }
  constructor(private readonly scene:Phaser.Scene,private width:number,private height:number,
    private floor:number,private readonly reducedMotion:boolean,depth=1.2) {
    this.maskShape=scene.make.graphics({x:0,y:0},false);this.mask=this.maskShape.createGeometryMask();
    this.backdrop=scene.add.image(0,0,THUNDER_WORLD_TEXTURE).setOrigin(0).setDepth(.6).setVisible(false);
    this.ground=scene.add.tileSprite(0,floor,width,height-floor+2,THUNDER_GROUND_TEXTURE).setOrigin(0).setDepth(1.2).setVisible(false);
    this.layer=scene.add.container(0,0,[this.backdrop,this.ground]).setDepth(depth).setVisible(false);
    if(scene.game.renderer.type===Phaser.WEBGL) {
      this.layer.enableFilters();
      this.webMask=this.layer.filters!.external.addMask(this.maskShape,false,scene.cameras.main);
    } else {this.backdrop.setMask(this.mask);this.ground.setMask(this.mask);}
    this.air=scene.add.graphics().setDepth(depth+.4);this.front=scene.add.graphics().setDepth(12);
    if(scene.game.renderer.type===Phaser.WEBGL)this.shader=scene.add.shader({
      name:'MoonInkSwordSaintThunderWorld',shaderName:'MoonInkSwordSaintThunderWorldV1',
      fragmentSource:fragment.replace('/* FLOW_NOISE */',noise),
      setupUniforms:(set:(name:string,value:unknown)=>void)=>{
        set('uSize',[this.width,this.height]);set('uCenter',[this.center.x,this.center.y]);set('uFloor',this.floor);
        set('uTime',(this.now-this.born)/1000*(this.reducedMotion?.3:1));set('uRadius',this.radius);
        set('uEdge',this.edge);set('uReveal',this.reveal);set('uMotion',this.reducedMotion?.2:1);
      },
    },0,0,width,height).setOrigin(0).setDepth(depth+.3).setVisible(false);
    this.resize(width,height,floor);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>{this.mask.destroy();this.maskShape.destroy();});
  }
  get holding() {return this.active&&!this.reducedMotion&&this.now-this.born<THUNDER_WORLD.hold;}
  get transitioning() {return this.active&&this.now-this.born<THUNDER_WORLD.duration;}
  get revealed() {return this.reveal;}
  resize(width:number,height:number,floor:number) {
    this.width=width;this.height=height;this.floor=floor;
    const source=this.backdrop.texture.getSourceImage(),scale=Math.max(width/source.width,height/source.height);
    this.backdrop.setDisplaySize(source.width*scale,source.height*scale).setPosition((width-source.width*scale)/2,(height-source.height*scale)/2);
    this.ground.setPosition(0,floor).setSize(width,height-floor+2);
    this.ground.setTileScale((height-floor+12)/this.ground.texture.getSourceImage().height);
    this.shader?.setSize(width,height).setOrigin(0);
    this.center={x:this.centerRatio.x*width,y:this.centerRatio.y*height};
    this.maxRadius=Math.hypot(Math.max(this.center.x,width-this.center.x)/1.18,Math.max(this.center.y,height-this.center.y))+50;
  }
  clear() {
    this.active=false;this.reveal=0;this.edge=0;this.radius=0;this.impactShown=false;
    this.backdrop.setVisible(false);this.ground.setVisible(false);this.shader?.setVisible(false);
    this.layer.setVisible(false);if(this.webMask)this.webMask.active=false;
    this.air.clear();this.front.clear();this.maskShape.clear();
    this.scene.cameras.main.shakeEffect.reset();this.scene.cameras.main.flashEffect.reset();
  }
  private fracture(g:Phaser.GameObjects.Graphics,from:Point,to:Point,seed:number,alpha:number,width:number) {
    const dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy)||1,steps=Math.max(3,Math.ceil(length/(54*this.width/1280)));
    const points:Point[]=[from];
    for(let i=1;i<steps;i++) {
      const t=i/steps,jitter=(hash(seed+i*2.7)*2-1)*(8+16*Math.sin(t*Math.PI))*this.width/1280;
      points.push({x:from.x+dx*t-dy/length*jitter,y:from.y+dy*t+dx/length*jitter});
    }
    points.push(to);
    for(const [color,size,opacity] of [[0xcdd1d9,width+2,alpha*.8],[0x080c12,width,alpha]] as const) {
      g.lineStyle(size,color,opacity).beginPath();
      points.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.strokePath();
    }
  }
  draw(now:number,enabled:boolean,origin:Point) {
    this.now=now;
    if(!enabled){if(this.active)this.clear();return;}
    if(!this.active) {
      this.active=true;this.born=now;this.impactShown=false;
      this.centerRatio={x:clamp(origin.x/this.width),y:clamp(origin.y/this.height)};
      this.resize(this.width,this.height,this.floor);
    }
    const age=now-this.born,unit=this.width/1280;
    const progress=clamp((age-THUNDER_WORLD.revealStart)/(THUNDER_WORLD.revealEnd-THUNDER_WORLD.revealStart));
    this.reveal=progress;this.radius=this.maxRadius*(1-(1-progress)**2);
    this.edge=progress>0&&progress<1?(this.reducedMotion?.32:1):0;
    const mask=this.maskShape.clear().fillStyle(0xffffff);
    if(progress>=1)mask.fillRect(-5,-5,this.width+10,this.height+10);
    else if(progress>0) {
      const points:Phaser.Math.Vector2[]=[];
      for(let i=0;i<=80;i++) {
        const angle=i/80*Math.PI*2,jag=Math.sin(angle*17)*9*unit+hash(i*3.9)*18*unit;
        const r=Math.max(0,this.radius+jag*Math.sin(progress*Math.PI));
        points.push(new Phaser.Math.Vector2(this.center.x+Math.cos(angle)*r*1.18,this.center.y+Math.sin(angle)*r));
      }
      mask.fillPoints(points,true);
    }
    this.backdrop.setVisible(progress>0);this.ground.setVisible(progress>0);this.layer.setVisible(progress>0);this.shader?.setVisible(progress>0);
    if(this.webMask)this.webMask.active=progress>0&&progress<1;
    const air=this.air.clear(),front=this.front.clear();
    if(!this.impactShown&&age>=THUNDER_WORLD.impact) {
      this.impactShown=true;
      if(!this.reducedMotion) {this.scene.cameras.main.shake(260,.0048,true);this.scene.cameras.main.flash(55,221,225,234,true);}
    }
    if(age<THUNDER_WORLD.duration) {
      const reach=clamp(age/480)*this.maxRadius,fade=age<400?clamp(age/120):1-clamp((age-400)/740);
      for(let i=0;i<(this.reducedMotion?4:11);i++) {
        const angle=i*2.399+.3,tip={x:this.center.x+Math.cos(angle)*reach*1.18,y:this.center.y+Math.sin(angle)*reach};
        this.fracture(front,this.center,tip,93+i*13,fade*.85,(this.reducedMotion?1:2.5)*unit);
      }
      const after=(age-THUNDER_WORLD.impact)/1000;
      if(after>=0)for(let i=0;i<(this.reducedMotion?12:64);i++) {
        const angle=i*2.399,speed=(85+hash(i+2)*520)*unit;
        const x=this.center.x+Math.cos(angle)*speed*after;
        const y=this.floor-8*unit-(160+hash(i+3)*330)*unit*after+500*unit*after*after;
        const alpha=(1-clamp(after/1.35))**1.4,size=(3+hash(i+4)*8)*unit*(1-clamp(after/1.5));
        if(y>this.height+20)continue;
        const spin=angle+after*(hash(i+5)-.5)*8;
        const p=(a:number,r:number)=>new Phaser.Math.Vector2(x+Math.cos(spin+a)*r,y+Math.sin(spin+a)*r);
        front.fillStyle(i%5?0x242730:0xcdd2da,alpha).fillPoints([p(0,size*1.7),p(2.2,size),p(4.4,size*.7)],true);
      }
      if(after>=0&&after<.75) {
        const radius=(35+after*1000)*unit,alpha=(1-after/.75)*.55;
        front.lineStyle(4*unit,0x0b1017,alpha).strokeEllipse(this.center.x,this.floor,radius*2,radius*.6);
        front.lineStyle(1.5*unit,0xe2e5eb,alpha).strokeEllipse(this.center.x,this.floor-2,radius*2,radius*.6);
      }
    }
    if(progress<=0)return;
    const storm=(age-THUNDER_WORLD.revealStart)%2100,cycle=Math.floor((age-THUNDER_WORLD.revealStart)/2100);
    if(storm<150&&!this.reducedMotion)for(let i=0;i<3;i++) {
      const x=(.1+hash(cycle*31+i*11)*.8)*this.width;
      this.fracture(air,{x,y:0},{x:x+(hash(i+cycle)-.5)*180*unit,y:this.floor*.86},cycle*19+i,progress*(1-storm/150)*.4,1.6*unit);
    }
    for(let i=0;i<(this.reducedMotion?8:24);i++) {
      const t=((now-this.born)/7000+i*.137)%1;
      const x=(hash(i+8)*this.width+Math.sin(t*5+i)*18*unit),y=this.floor-20*unit-t*(this.floor-80*unit);
      const size=(1+i%3)*unit;
      air.fillStyle(i%4?0x1b202a:0xc3c8d2,Math.sin(t*Math.PI)*progress*.35).fillTriangle(x,y-size*2,x+size,y,x-size,y+size);
    }
    if(!this.shader)for(let i=0;i<6;i++) {
      const x=i*this.width/5,y=this.floor+(25+i%3*13)*unit;
      air.lineStyle(unit,0xb5bdca,progress*.2).lineBetween(x,y,x+120*unit,y+8*unit);
    }
  }
}
