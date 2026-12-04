import './aim-guide.css';
type Point={x:number;y:number};
const NS='http://www.w3.org/2000/svg';
const MARK='M-12-.4L-6 .2M6-.2L12 .5M-.4-12L.2-6M-.2 6L.4 12M-4.4-1.2A4.5 4.5 0 0 1-1.2-4.4M1.2-4.4A4.5 4.5 0 0 1 4.4-1.2M4.4 1.2A4.5 4.5 0 0 1 1.2 4.4M-1.2 4.4A4.5 4.5 0 0 1-4.4 1.2';

/** Screen-space aim UI, independent of world zoom and camera post-processing. */
export class AimGuide {
  private readonly root=document.createElementNS(NS,'svg');
  private readonly ray:SVGPathElement;
  private readonly paper:SVGPathElement;
  private readonly cursor:SVGGElement;
  private visible=false;
  constructor(private readonly parent:HTMLElement){
    this.root.classList.add('aim-guide');this.root.setAttribute('aria-hidden','true');
    this.root.setAttribute('focusable','false');this.root.setAttribute('hidden','');
    this.root.innerHTML=`<path class="aim-ray-paper"/><path class="aim-ray"/>
      <g class="aim-cursor"><g class="aim-mark">
        <path class="aim-mark-paper" d="${MARK}"/><path class="aim-mark-ink" d="${MARK}"/>
        <circle class="aim-center-paper" r="1.8"/><circle class="aim-center" r=".85"/>
      </g></g>`;
    this.ray=this.root.querySelector('.aim-ray')!;this.paper=this.root.querySelector('.aim-ray-paper')!;
    this.cursor=this.root.querySelector('.aim-cursor')!;parent.append(this.root);
  }
  clear(){
    if(!this.visible)return;
    this.visible=false;this.root.setAttribute('hidden','');this.parent.classList.remove('has-aim-guide');
  }
  draw(pointer:Point|undefined,origin:Point|undefined,firing=false){
    const bounds=this.parent.getBoundingClientRect();
    if(!pointer||!origin||bounds.width<=0||bounds.height<=0||pointer.x<bounds.left||pointer.x>=bounds.right||pointer.y<bounds.top||pointer.y>=bounds.bottom){this.clear();return;}
    if(!this.visible){this.visible=true;this.root.removeAttribute('hidden');this.parent.classList.add('has-aim-guide');}
    const end={x:pointer.x-bounds.left,y:pointer.y-bounds.top},start={x:origin.x-bounds.left,y:origin.y-bounds.top};
    const dx=end.x-start.x,dy=end.y-start.y,length=Math.hypot(dx,dy);
    // Leave a small clean opening around the muzzle and the cursor's brush marks.
    const d=length>30?`M${start.x+dx/length*4} ${start.y+dy/length*4}L${end.x-dx/length*15} ${end.y-dy/length*15}`:'';
    this.ray.setAttribute('d',d);this.paper.setAttribute('d',d);
    this.cursor.setAttribute('transform',`translate(${end.x} ${end.y})`);
    this.cursor.classList.toggle('firing',firing);
  }
}
