import Phaser from 'phaser';

export type SwordSurface={id:number;left:number;right:number;y:number};

/** Shared ledge geometry: Arcade one-way collision for the fox, landing planes for the boss. */
export class SwordSaintPlatforms {
  readonly ledges:SwordSurface[];
  readonly surfaces:SwordSurface[];
  readonly zones:Phaser.GameObjects.Zone[]=[];
  private ignored?:Phaser.Physics.Arcade.StaticBody;
  constructor(scene:Phaser.Scene,width:number,readonly floor:number,player:Phaser.GameObjects.Zone){
    this.ledges=[{id:1,left:width*.254-290,right:width*.254+290,y:floor-120},
      {id:2,left:width*.5-280,right:width*.5+280,y:floor-220},
      {id:3,left:width*.746-290,right:width*.746+290,y:floor-120}];
    this.surfaces=[{id:0,left:0,right:width,y:floor},...this.ledges];
    const art=scene.add.graphics().setDepth(3);
    for(const p of this.ledges){
      const zone=scene.add.zone((p.left+p.right)/2,p.y+8,p.right-p.left,16);
      scene.physics.add.existing(zone,true);
      const b=zone.body as Phaser.Physics.Arcade.StaticBody;
      b.checkCollision.down=b.checkCollision.left=b.checkCollision.right=false;this.zones.push(zone);
      // Thin suspended stone shelves, with an uneven ink edge and no rectangular frame.
      art.fillStyle(0xd5cfc3).fillPoints([
        new Phaser.Math.Vector2(p.left,p.y+2),new Phaser.Math.Vector2(p.right,p.y+2),
        new Phaser.Math.Vector2(p.right-22,p.y+14),new Phaser.Math.Vector2(p.right-96,p.y+19),
        new Phaser.Math.Vector2(p.left+78,p.y+16),new Phaser.Math.Vector2(p.left+13,p.y+12)],true);
      art.lineStyle(3,0x403830,.95).lineBetween(p.left-3,p.y,p.right+3,p.y);
      art.lineStyle(2,0xfffaeb,.9).lineBetween(p.left+5,p.y+3,p.right-10,p.y+3);
      for(let i=0;i<5;i++){
        const x=p.left+28+i*(p.right-p.left-56)/5;
        art.lineStyle(1,0x756b5d,.55).lineBetween(x,p.y+9,x+32,p.y+11);
      }
    }
    scene.physics.add.collider(player,this.zones,undefined,(_actor,ledge)=>{
      const b=(ledge as Phaser.GameObjects.Zone).body as Phaser.Physics.Arcade.StaticBody;
      if(b!==this.ignored)return true;
      const pb=player.body as Phaser.Physics.Arcade.Body;
      if(pb.top>b.bottom+2){this.ignored=undefined;return true;}
      return false;
    });
  }
  standing(x:number,feet:number){return this.surfaces.find(p=>x>=p.left&&x<=p.right&&Math.abs(feet-p.y)<2);}
  surfaceY(x:number,feet:number){return this.surfaces.reduce((y,p)=>x>=p.left&&x<=p.right&&p.y>=feet-2?Math.min(y,p.y):y,this.floor);}
  update(body:Phaser.Physics.Arcade.Body){
    // Once separated, Arcade no longer calls the collider's process callback.
    if(this.ignored&&body.top>this.ignored.bottom+2)this.ignored=undefined;
  }
  drop(body:Phaser.Physics.Arcade.Body){
    const i=this.ledges.findIndex(p=>body.right>p.left&&body.left<p.right&&Math.abs(body.bottom-p.y)<3);
    if(i<0||body.velocity.y<0)return false;
    this.ignored=this.zones[i].body as Phaser.Physics.Arcade.StaticBody;
    body.reset(body.center.x,body.center.y+5);body.setVelocityY(180);return true;
  }
  landing(x:number,from:number,to:number,skip=-1){
    return this.surfaces.filter(p=>p.id!==skip&&x>=p.left&&x<=p.right&&from<=p.y+.5&&to>=p.y)
      .sort((a,b)=>a.y-b.y)[0];
  }
}
