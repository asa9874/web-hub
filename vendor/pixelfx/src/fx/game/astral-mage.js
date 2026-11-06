// Original game character drawn with PixelFX. Preview wrapper; game states are driven by Phaser.
import {mage} from '../../../../../assets/pixel-source/actors.mjs';
export const meta={name:'Astral mage',desc:'The selected original hooded star mage: idle, run, rise, dash, cast, hurt and collapse.',tags:['game','character','original'],size:[80,80],origin:[40,65],duration:2.1,fps:12,loop:false,bg:'dark',options:{seed:1,boss:false}};
export function draw(p,t,o){if(t>=meta.duration)return;mage(p,Math.min(23,Math.floor(t/meta.duration*24)),{boss:o.boss,round:3});}
