export type SwordPoint={x:number;y:number};
export type SwordBounds={left:number;right:number;top:number;bottom:number};

/** Continuous blade rectangle vs AABB, using all four SAT axes (no diagonal corner hits). */
export function sweptSwordHits(a:SwordPoint,b:SwordPoint,u:SwordPoint,body:SwordBounds,reach=148,width=42,back=14){
  const n={x:-u.y,y:u.x},project=(p:SwordPoint)=>({u:(p.x-a.x)*u.x+(p.y-a.y+60)*u.y,n:(p.x-a.x)*n.x+(p.y-a.y+60)*n.y});
  const corners=[{x:body.left,y:body.top},{x:body.right,y:body.top},{x:body.right,y:body.bottom},{x:body.left,y:body.bottom}].map(project);
  const travel=(b.x-a.x)*u.x+(b.y-a.y)*u.y;
  if(Math.max(...corners.map(p=>p.u))< -back||Math.min(...corners.map(p=>p.u))>travel+reach
    ||Math.max(...corners.map(p=>p.n))< -width||Math.min(...corners.map(p=>p.n))>width)return false;
  const points=[{x:a.x-u.x*back+n.x*width,y:a.y-60-u.y*back+n.y*width},
    {x:a.x-u.x*back-n.x*width,y:a.y-60-u.y*back-n.y*width},
    {x:b.x+u.x*reach+n.x*width,y:b.y-60+u.y*reach+n.y*width},
    {x:b.x+u.x*reach-n.x*width,y:b.y-60+u.y*reach-n.y*width}];
  return Math.max(...points.map(p=>p.x))>=body.left&&Math.min(...points.map(p=>p.x))<=body.right
    &&Math.max(...points.map(p=>p.y))>=body.top&&Math.min(...points.map(p=>p.y))<=body.bottom;
}
