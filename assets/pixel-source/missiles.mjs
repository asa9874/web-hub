import {hex} from '../../vendor/pixelfx/src/core/index.js';
const ramps=[['#172745','#418ac1','#8cdaff','#e6fbff'],['#482035','#b9473a','#ff9867','#fff0b8'],['#242442','#655fc0','#b8c0ff','#f6f4ff'],['#28183d','#69478f','#c593fa','#f6dcff'],['#412b35','#ac7139','#ffdb80','#fff4c7'],['#302936','#736159','#d1b89a','#f4e2be']];

export function missile(p,family,i,round=3){const c=ramps[family].map(hex);const phase=i*Math.PI/4;p.circle(0,0,7,c[0]);
 if(family===3){p.poly([[0,-7],[6,0],[0,7],[-6,0]],c[1]);p.poly([[0,-5],[3,0],[0,5],[-3,0]],c[2]);}
 else{p.circle(0,0,6,c[1]);p.circle(-1,-1,4,c[2]);}
 p.rect(-2,-3,2,2,c[3]);
 if(round>=2){
  if(family===0){p.poly([[0,-8],[3,-3],[6,0],[3,3],[0,8],[-3,3],[-6,0],[-3,-3]],c[2]);p.line(0,-5,0,4,c[3]);}
  if(family===2){p.line(-3,-5,2,-1,c[3]);p.line(2,-1,-2,2,c[3]);p.line(-2,2,2,5,c[3]);}
  if(family===3){const a=phase;const dx=Math.cos(a)*2,dy=Math.sin(a)*2;p.circle(dx,dy,2,c[0]);p.px(dx-1,dy-1,c[3]);}
  if(family===4)for(let k=0;k<4;k++){const a=k*Math.PI/2+phase;p.line(Math.cos(a)*8,Math.sin(a)*8,Math.cos(a)*11,Math.sin(a)*11,c[2],.7);}
  if(family===5){p.poly([[-5,-3],[-1,-6],[5,-4],[6,3],[1,6],[-5,4]],c[1]);p.line(-3,-3,1,-4,c[2]);p.line(0,-3,1,3,c[0]);p.px(i%4-2,-4,c[3]);}
 }

 if(family===1)for(let k=0;k<3;k++)p.line(-4-k*2,Math.sin(phase+k)*3,-9-k*2,Math.sin(phase+k)*5,c[k%2+1],.5);
 if(family===2){p.line(-10,-3,-7,1,c[2]);p.line(7,-1,11,2,c[2]);}
 if(family===4){p.line(-11,0,-8,0,c[2]);p.line(8,0,11,0,c[2]);p.line(0,-11,0,-8,c[2]);p.line(0,8,0,11,c[2]);}
 if(round>=2){p.line(-4,4,1,5,c[0]);p.px(3,3,c[1]);}if(round>=3)p.px(-1,-2,c[3]);
}
