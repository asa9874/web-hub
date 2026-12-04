import Phaser from 'phaser';
import type { Actor } from './Arena';
import type { SwordSaintPlatforms, SwordSurface } from './SwordSaintPlatforms';

const PATROL=[3,2,1,0,1,2,3,0] as const;

/** Kinematic jump/drop navigation, using the same ledge landing planes as the player. */
export class SwordSaintMotion {
  velocityY=0;
  grounded=true;
  moving=false;
  landedAt=-Infinity;
  private goal?:SwordSurface;
  private goalX=0;
  private nextChoice=0;
  private skip=-1;
  private choices=0;
  private route=0;
  constructor(private readonly platforms:SwordSaintPlatforms,private readonly width:number){}
  stop(){this.velocityY=0;this.goal=undefined;this.skip=-1;this.moving=false;}
  private choose(actor:Actor,player:Actor,current:SwordSurface,tactical:boolean){
    const surfaces=this.platforms.surfaces,playerSurface=this.platforms.standing(player.x,player.y);
    if(tactical){
      const under=surfaces.filter(p=>player.x>=p.left&&player.x<=p.right&&p.y>=player.y-2).sort((a,b)=>a.y-b.y)[0];
      this.goal=playerSurface??under??surfaces[0];
      const side=actor.x<player.x?-1:1;
      this.goalX=Phaser.Math.Clamp(player.x+side*210,Math.max(170,this.goal.left+60),Math.min(this.width-170,this.goal.right-60));
      return;
    }
    this.choices++;
    let id:number=PATROL[this.route++%PATROL.length];
    if(id===current.id)id=PATROL[this.route++%PATROL.length];
    if(this.choices%4===0&&playerSurface&&playerSurface.id!==current.id)id=playerSurface.id;
    this.goal=surfaces.find(p=>p.id===id)!;
    this.goalX=id===0?Phaser.Math.Clamp(actor.x+(actor.x>player.x?-200:200),170,this.width-170)
      :Phaser.Math.Clamp(actor.x,this.goal.left+75,this.goal.right-75);
  }
  update(now:number,delta:number,actor:Actor,player:Actor,roam:boolean,speed:number,tactical=false){
    const dt=delta/1000;let oldY=actor.y;
    const contact=this.platforms.standing(actor.x,actor.y);
    const standing=contact?.id===this.skip?undefined:contact;
    const wasGrounded=this.grounded;
    this.grounded=!!standing&&this.velocityY>=0;this.moving=false;
    if(this.grounded){
      if(!wasGrounded)this.landedAt=now;
      oldY=standing!.y;this.place(actor,actor.x,oldY);
      this.velocityY=0;this.skip=-1;
      if(!roam){this.place(actor,actor.x,standing!.y);return;}
      if(this.goal?.id===standing!.id&&(!tactical||Math.abs(this.goalX-actor.x)<18)){this.goal=undefined;this.nextChoice=now+180;}
      if(!this.goal&&now>=this.nextChoice)this.choose(actor,player,standing!,tactical);
      if(!this.goal)return;
      const dx=this.goalX-actor.x;
      if(tactical&&this.goal.id===standing!.id){
        this.place(actor,actor.x+Math.sign(dx)*Math.min(Math.abs(dx),speed*dt),oldY);
        actor.direction=Math.sign(dx)||actor.direction;this.moving=Math.abs(dx)>18;return;
      }
      if(this.goal.y>oldY+1){
        this.skip=standing!.id;this.velocityY=100;this.grounded=false;
      }else if(Math.abs(dx)<=420){this.velocityY=-1120;this.grounded=false;}
      else{
        const x=actor.x+Math.sign(dx)*Math.min(Math.abs(dx),speed*dt);
        this.place(actor,x,oldY);actor.direction=Math.sign(dx)||actor.direction;this.moving=true;return;
      }
    }
    if(!this.grounded){
      const dx=this.goal?this.goalX-actor.x:0;
      const x=Phaser.Math.Clamp(actor.x+(roam?Math.sign(dx)*Math.min(Math.abs(dx),speed*dt):0),170,this.width-170);
      const y=oldY+this.velocityY*dt+1150*dt*dt;this.velocityY=Math.min(1400,this.velocityY+2300*dt);
      const landed=this.velocityY>=0?this.platforms.landing(x,oldY,y,this.skip):undefined;
      this.place(actor,x,landed?landed.y:Math.min(y,this.platforms.floor));
      if(landed){this.velocityY=0;this.grounded=true;this.landedAt=now;this.skip=-1;this.nextChoice=now+180;}
      if(Math.abs(dx)>2&&roam)actor.direction=Math.sign(dx);
      this.moving=roam&&Math.abs(dx)>2;
    }
  }
  private place(actor:Actor,x:number,y:number){
    actor.body.reset(x,y-actor.body.halfHeight);actor.body.stop();actor.x=x;actor.y=y;
  }
}
