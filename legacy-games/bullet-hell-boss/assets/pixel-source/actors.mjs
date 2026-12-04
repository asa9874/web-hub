// Original actors, drawn with PixelFX's native painter. One pixel = two world units.
import {hex} from '../../vendor/pixelfx/src/core/index.js';
const colors={ink:'#0a1022',edge:'#273449',skin:'#e7b88f',skinLight:'#ffe8bf',hair:'#e2eedc',eye:'#2b5360',gold:'#e3b866',goldLight:'#ffe8a3'};
export function mage(p,frame,{boss=false,variant=0,round=3}={}){
 const c=Object.fromEntries(Object.entries(colors).map(([k,v])=>[k,hex(v)]));
 const coat=(boss?['#2a2042','#4b316b','#86578c','#c38cb0']:variant===1?['#172c43','#315a70','#7aa7b2','#b5d8ce']:variant===2?['#343046','#7e4658','#d58383','#ffcf9b']:['#133939','#23585a','#3b8c83','#8cddbb']).map(hex);
 const run=frame>=4&&frame<=7,air=frame>=8&&frame<=13,dash=frame===14||frame===15,shoot=frame>=16&&frame<=19&&!boss,hurt=frame===20||frame===21,dead=frame>=22;
 const prepare=boss&&(frame===8||frame===9||frame===12||frame===13),release=boss&&(frame===10||frame===11||frame===14||frame===15),phase=boss&&(frame===18||frame===19),defeated=boss&&frame>=20;
 if(dead&&!boss || defeated&&frame>=22){const fade=frame%2?1:.82;p.fade=fade;p.poly([[-17,-4],[-13,-11],[-3,-16],[6,-12],[13,-6],[18,-3]],c.ink);p.poly([[-15,-4],[-10,-9],[-2,-13],[6,-10],[14,-4]],coat[1]);p.rect(-5,-15,10,8,c.hair);p.rect(0,-10,8,3,c.skin);p.line(-8,-4,11,-4,c.gold);p.fade=1;return;}
 const t=frame%4,bob=run?(t%2?-1:0):frame%2?-1:0,lean=dash?6:hurt?-3:release?3:0;
 p.place(p.tx+lean,p.ty+bob,boss?false:false);
 const flutter=run||dash?(t%2?4:-1):frame%2?2:0,spread=phase?10:prepare?4:0;
 // Cape behind the body, light from top-left. Independent fringe motion.
 p.poly([[-6,-29],[-13-spread,-24],[-15-spread-flutter,-6],[-8,-8],[-3,-3],[5,-7],[9+spread,-5],[9+spread,-24]],c.ink);
 p.poly([[-6,-28],[-11-spread,-23],[-13-spread-flutter,-8],[-7,-10],[-2,-5],[5,-10],[7+spread,-7],[7+spread,-23]],coat[1]);
 p.poly([[-6,-27],[-10-spread,-22],[-12-spread-flutter,-9],[-8,-12],[-5,-22]],coat[2]);
 p.line(-12-spread-flutter,-8,-7,-10,c.gold);p.line(1,-7,6,-10,coat[3]);
 if(boss){for(const side of [-1,1]){p.poly([[side*11,-31],[side*(22+spread),-23],[side*15,-21],[side*(24+spread),-9],[side*10,-16]],coat[0]);p.line(side*12,-29,side*(20+spread),-23,coat[2]);p.line(side*13,-19,side*20,-12,c.gold);}}
 // Boots and stride do not move the common foot pivot.
 for(const side of [-1,1]){const stride=run?Math.round(Math.sin(t*Math.PI/2+side)*5):air?side*2:0,x=side*3+stride,y=air?(side>0?-5:-1):run&&((t+side+4)%2)?-2:0;p.rect(x-3,-12+y,5,11,c.ink);p.rect(x-2,-11+y,3,7,coat[0]);p.rect(x-2,-4+y,5,3,c.edge);p.rect(x-2,-4+y,2,1,c.gold);}
 p.poly([[-7,-27],[4,-29],[8,-14],[5,-9],[-7,-11]],c.ink);p.poly([[-5,-26],[3,-27],[6,-14],[3,-11],[-5,-13]],coat[1]);p.rect(-5,-24,3,10,coat[2]);p.line(-5,-14,6,-14,c.gold);p.rect(0,-24,2,2,c.goldLight);
 // Near arm performs wind-up / release; wand follows that hand.
 const hx=prepare?-9:release?15:shoot?13:dash?13:8,hy=prepare?-36:release?-23:shoot?-23:dash?-19:-20;
 p.beam(4,-25,hx,hy,5,c.ink);p.beam(4,-25,hx,hy,3,coat[2]);p.rect(hx-1,hy-2,3,4,c.skinLight);
 p.beam(-5,-25,prepare?8:-7,prepare?-37:-17,4,c.ink);p.beam(-5,-25,prepare?8:-7,prepare?-37:-17,2,coat[2]);
 // Hood, silver fringe, face and distinctive head silhouette.
 const headX=round===1?1:0,headY=-33+(dash?3:0);
 p.poly([[headX-9,headY-5],[headX-5,headY-12],[headX+5,headY-11],[headX+10,headY-4],[headX+8,headY+5],[headX-8,headY+4]],c.ink);
 p.poly([[headX-8,headY-4],[headX-5,headY-10],[headX+5,headY-9],[headX+8,headY-3],[headX+6,headY+4],[headX-7,headY+3]],coat[2]);
 p.poly([[headX-7,headY-3],[headX-4,headY-9],[headX+3,headY-8],[headX-1,headY-3]],coat[3]);
 p.rect(headX-5,headY-3,12,8,c.ink);p.rect(headX-4,headY-2,10,7,c.skin);p.rect(headX-4,headY-2,10,4,c.skinLight);if(round>=2){p.px(headX+5,headY-2,c.hair);p.px(headX-4,headY+2,c.hair);}
 p.poly([[headX-5,headY-4],[headX+7,headY-4],[headX+6,headY-1],[headX+3,headY-2],[headX+1,headY+1],[headX-1,headY-1],[headX-4,headY+1]],c.hair);
 if(hurt||defeated||frame===3){p.line(headX+2,headY+2,headX+4,headY+2,c.eye);}else{p.rect(headX+3,headY+1,2,3,c.eye);p.px(headX+3,headY+1,hex('#eafff3'));p.px(headX-2,headY+2,c.eye);}
 p.px(headX+5,headY+4,hex('#cb827d'));if(round>=2){p.px(headX+2,headY+4,hex('#d69682'));p.line(-4,-23,-4,-18,coat[3]);}p.line(-4,-27,4,-26,c.gold);
 if(variant===1&&!boss){p.rect(-7,headY-5,16,2,c.edge);p.rect(-4,headY-8,10,3,c.hair);}else if(variant===2&&!boss){p.line(-8,headY+1,-16-flutter,headY+4,coat[3]);p.rect(-6,headY-8,14,3,coat[1]);}else{p.poly([[-5,headY-9],[-9,headY-15],[-1,headY-11]],coat[1]);p.px(-6,headY-10,c.goldLight);}
 if(boss){const crown=prepare&&frame>=12||release&&frame>=14||phase?c.goldLight:coat[3];p.poly([[-11,headY-7],[-14,headY-17],[-8,headY-12],[-2,headY-17],[3,headY-13],[10,headY-17],[9,headY-7]],c.ink);p.line(-11,headY-12,-8,headY-8,crown);p.line(-2,headY-15,1,headY-9,crown);p.line(9,headY-13,8,headY-9,crown);p.rect(-5,headY-8,12,2,c.gold);}
 const wx=hx+2,wy=hy-10;p.line(hx,hy+6,wx,wy,c.ink);p.line(hx+1,hy+5,wx+1,wy,c.gold);p.poly([[wx+1,wy-5],[wx+5,wy],[wx+1,wy+4],[wx-3,wy]],c.ink);p.poly([[wx+1,wy-3],[wx+3,wy],[wx+1,wy+2],[wx-1,wy]],boss?hex('#f3a0d4'):coat[3]);p.px(wx+1,wy-1,c.goldLight);
}
