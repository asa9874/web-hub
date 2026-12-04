import {missile} from '../../../../../assets/pixel-source/missiles.mjs';
export const meta={name:'Elemental missile',desc:'Six readable elemental missile silhouettes; solid seven pixel core, decorative wisps.',tags:['game','projectile','loop'],size:[48,48],origin:[24,24],duration:2/3,loop:true,fps:12,bg:'dark',options:{family:2,seed:1}};
export function draw(p,t,o){missile(p,Math.max(0,Math.min(5,o.family)),Math.floor((t%meta.duration)/meta.duration*8),3);}
