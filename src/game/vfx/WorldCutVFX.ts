import Phaser from 'phaser';
import fragment from './shaders/swordSaintWorldCut.frag?raw';

const NODE='MoonInkWorldCut';
type Point={x:number;y:number};
export type CutView={owner:Point;point:Point;tangent:Point;charge:number;age:number;locked:boolean};
const clamp=(v:number)=>Phaser.Math.Clamp(v,0,1);
const smooth=(t:number)=>{t=clamp(t);return t*t*(3-2*t);};
export function cutSeparation(age:number){return age<36?0:age<126?1-(1-(age-36)/90)**3:age<420?1:1-smooth((age-420)/720);}

class CutFilter extends Phaser.Filters.Controller {
  view?:CutView;
  unit=1;
  time=0;
  constructor(camera:Phaser.Cameras.Scene2D.Camera,readonly reduced:boolean){
    super(camera,NODE);this.ignoreDestroy=true;this.setPaddingOverride(0,0,0,0);
  }
}
function screenState(c:CutFilter){
  const v=c.view!,camera=c.camera;
  const owner=camera.matrixCombined.transformPoint(v.owner.x,v.owner.y);
  const point=camera.matrixCombined.transformPoint(v.point.x,v.point.y);
  const end=camera.matrixCombined.transformPoint(v.point.x+v.tangent.x,v.point.y+v.tangent.y);
  const length=Math.hypot(end.x-point.x,end.y-point.y)||1;
  const tangent={x:(end.x-point.x)/length,y:(end.y-point.y)/length};
  const separation=cutSeparation(v.age),scale=c.unit*camera.zoom;
  return {owner,point,tangent,slip:separation*(c.reduced?10:36)*scale,
    charge:v.age<0?v.charge*(c.reduced?.25:1):0,flash:v.age>=0&&v.age<65?(1-v.age/65)*(c.reduced?.12:.7):0,
    seam:v.age>=0?1-smooth((v.age-850)/500):0,reveal:clamp(v.age/32),scale};
}
class CutNode extends Phaser.Renderer.WebGL.RenderNodes.BaseFilterShader {
  constructor(manager:Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager){super(NODE,manager,undefined,fragment);}
  setupUniforms(controller:Phaser.Filters.Controller,context:Phaser.Renderer.WebGL.DrawingContext){
    const c=controller as CutFilter,s=screenState(c),u=this.programManager;
    u.setUniform('uResolution',[context.width,context.height]);u.setUniform('uPoint',[s.point.x,s.point.y]);
    u.setUniform('uOwner',[s.owner.x,s.owner.y]);u.setUniform('uTangent',[s.tangent.x,s.tangent.y]);
    u.setUniform('uSlip',s.slip);u.setUniform('uCharge',s.charge);
    u.setUniform('uTime',c.time);u.setUniform('uFlash',s.flash);u.setUniform('uSeam',s.seam);u.setUniform('uReveal',s.reveal);u.setUniform('uScale',s.scale);
  }
}

/** Actual camera framebuffer displacement, with a native-canvas two-half compositor fallback. */
export class WorldCutVFX {
  private readonly filter:CutFilter;
  private readonly front:Phaser.GameObjects.Graphics;
  private readonly back:Phaser.GameObjects.Graphics;
  private attached=false;
  private snapshot?:HTMLCanvasElement;
  private readonly canvasMode:boolean;
  constructor(private readonly scene:Phaser.Scene,private readonly width:number,private readonly reduced:boolean){
    this.filter=new CutFilter(scene.cameras.main,reduced);this.filter.unit=width/1280;
    this.front=scene.add.graphics().setDepth(15);this.back=scene.add.graphics().setDepth(4.5);
    this.canvasMode=scene.game.renderer.type!==Phaser.WEBGL;
    if(!this.canvasMode){
      const renderer=scene.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
      if(!renderer.renderNodes.hasNode(NODE))renderer.renderNodes.addNodeConstructor(NODE,CutNode);
    } else {
      this.snapshot=document.createElement('canvas');
      scene.game.events.on(Phaser.Core.Events.POST_RENDER,this.compositeCanvas,this);
    }
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>{
      this.clear();scene.game.events.off(Phaser.Core.Events.POST_RENDER,this.compositeCanvas,this);this.filter.destroy();
    });
  }
  get separation(){return this.filter.view?cutSeparation(this.filter.view.age):0;}
  private projection(){
    if(!this.filter.view||this.filter.view.age<0||!this.filter.camera)return;
    const s=screenState(this.filter),n={x:-s.tangent.y,y:s.tangent.x};
    return {s,n};
  }
  project(point:Point):Point{
    const f=this.projection();if(!f)return point;
    const {s,n}=f,side=Math.sign((point.x-s.point.x)*n.x+(point.y-s.point.y)*n.y);
    return {x:point.x+side*s.tangent.x*s.slip,y:point.y+side*s.tangent.y*s.slip};
  }
  unproject(point:Point):Point{
    const f=this.projection();if(!f)return point;
    const {s,n}=f,side=Math.sign((point.x-s.point.x)*n.x+(point.y-s.point.y)*n.y);
    return {x:point.x-side*s.tangent.x*s.slip,y:point.y-side*s.tangent.y*s.slip};
  }
  clear(){
    this.filter.view=undefined;this.front.clear();this.back.clear();
    // Scene shutdown removes cameras before user shutdown listeners run.
    if(this.attached){this.filter.camera?.filters.external.remove(this.filter);this.attached=false;}
  }
  draw(view:CutView|undefined,now:number){
    if(!view){this.clear();return;}
    this.filter.view=view;this.filter.time=now/1000;
    if(!this.canvasMode&&!this.attached){this.scene.cameras.main.filters.external.add(this.filter);this.attached=true;}
    const g=this.front.clear(),b=this.back.clear(),unit=this.width/1280,{owner,point,tangent,charge,age}=view;
    if(age<0){
      for(let i=0;i<(this.reduced?8:24);i++){
        const t=(now/680+i*.173)%1,a=i*2.399,r=(1-t)*(55+charge*55)*unit;
        const x=owner.x+Math.cos(a)*r,y=owner.y+Math.sin(a)*r*.6;
        b.lineStyle((1+charge)*unit,0xcac5d9,t*.7*charge).lineBetween(x,y,x+Math.cos(a)*(3+t*12)*unit,y+Math.sin(a)*(3+t*12)*unit);
      }
      // Faint moving seam becomes a clear, fixed warning only in the final aim lock.
      const reach=this.width*1.8,alpha=view.locked?.65:.08+charge*.08;
      g.lineStyle((view.locked?1.2:.6)*unit,view.locked?0xf39ba5:0xc7bfd5,alpha)
        .lineBetween(point.x-tangent.x*reach,point.y-tangent.y*reach,point.x+tangent.x*reach,point.y+tangent.y*reach);
      const spark=4+charge*8;
      g.lineStyle(unit,0xf0e4ff,.4+charge*.5).lineBetween(owner.x-spark*unit,owner.y,owner.x+spark*unit,owner.y);
    }
  }
  private compositeCanvas(){
    if(!this.filter.view||!this.snapshot)return;
    const canvas=this.scene.game.canvas,ctx=canvas.getContext('2d');if(!ctx)return;
    const s=screenState(this.filter),ratio=canvas.width/this.scene.scale.width;
    const W=canvas.width,H=canvas.height,pad=Math.ceil(96*s.scale*ratio),snapshot=this.snapshot;
    if(snapshot.width!==W+pad*2||snapshot.height!==H+pad*2){snapshot.width=W+pad*2;snapshot.height=H+pad*2;}
    const copy=snapshot.getContext('2d')!;copy.clearRect(0,0,snapshot.width,snapshot.height);
    // Mirrored edge samples fill translated outer edges without zooming the whole world.
    for(const x of [-1,0,1])for(const y of [-1,0,1]){
      copy.save();copy.translate(pad+(x===1?W*2:0),pad+(y===1?H*2:0));copy.scale(x===0?1:-1,y===0?1:-1);
      copy.drawImage(canvas,0,0);copy.restore();
    }
    const n={x:-s.tangent.y,y:s.tangent.x},slip=s.slip*ratio;
    const p={x:s.point.x*ratio,y:s.point.y*ratio};
    ctx.save();ctx.setTransform(1,0,0,1,0,0);
    if(s.charge>0){
      const ox=s.owner.x*ratio,oy=s.owner.y*ratio,r=150*s.scale*ratio;
      for(let y=Math.max(0,oy-r);y<Math.min(H,oy+r);y+=6){
        const shift=Math.sin(y*.13+this.filter.time*48)*s.charge*2*s.scale*ratio;
        ctx.drawImage(snapshot,Math.max(0,ox-r)+pad,y+pad,Math.min(W,ox+r)-Math.max(0,ox-r),6,
          Math.max(0,ox-r)+shift,y,Math.min(W,ox+r)-Math.max(0,ox-r),6);
      }
    }else if(s.seam>0){
      ctx.fillStyle='#04050b';ctx.fillRect(0,0,W,H);
      for(const side of [-1,1]){
        let polygon:Point[]=[{x:0,y:0},{x:W,y:0},{x:W,y:H},{x:0,y:H}],output:Point[]=[];
        for(let i=0;i<polygon.length;i++){
          const a=polygon[i],b=polygon[(i+1)%polygon.length];
          const da=((a.x-p.x)*n.x+(a.y-p.y)*n.y)*side,db=((b.x-p.x)*n.x+(b.y-p.y)*n.y)*side;
          if(da>=0)output.push(a);
          if((da>=0)!==(db>=0)){const t=da/(da-db);output.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});}
        }
        polygon=output;if(!polygon.length)continue;
        ctx.save();ctx.beginPath();polygon.forEach((v,i)=>i?ctx.lineTo(v.x,v.y):ctx.moveTo(v.x,v.y));ctx.closePath();ctx.clip();
        ctx.drawImage(snapshot,-pad+side*s.tangent.x*slip,-pad+side*s.tangent.y*slip);ctx.restore();
      }
      const reach=Math.hypot(W,H),end=reach*(s.reveal*2-1);
      for(const [thickness,alpha] of [[4,.09],[1.1,.78+s.flash*.22]]){
        ctx.strokeStyle=`rgba(237,229,253,${s.seam*alpha})`;ctx.lineWidth=thickness*s.scale*ratio;
        ctx.beginPath();ctx.moveTo(p.x-s.tangent.x*reach,p.y-s.tangent.y*reach);
        ctx.lineTo(p.x+s.tangent.x*end,p.y+s.tangent.y*end);ctx.stroke();
      }
    }
    ctx.restore();
  }
}
