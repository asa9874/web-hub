import {hex,Rng} from '../../vendor/pixelfx/src/core/index.js';
export function arena(p,{round=3}={}){
 const H=(s)=>hex(s),rng=new Rng(24071);
 p.rect(0,0,640,360,H('#080f20'));
 for(let y=54;y<319;y++){const band=y<145?'#101c34':y<220?'#14243c':'#192d42';p.line(11,y,629,y,H(band));if(y%11===0)p.line(11,y,629,y,H('#17263b'),.25);}
 for(let i=0;i<105;i++){const x=rng.range(20,620),y=rng.range(65,235);p.px(x,y,H(i%7?'#395068':'#afc2bd'));if(i%13===0){p.line(x-1,y,x+1,y,H('#658a93'));p.line(x,y-1,x,y+1,H('#658a93'));}}
 // An eclipsed moon: explicit palette bands and angular erosion, no illustration/gradient.
 p.circle(449,123,49,H('#243955'));p.circle(449,123,43,H('#3c5570'));p.circle(447,122,40,H('#6c858f'));p.circle(446,120,36,H('#a8b7aa'));p.circle(459,115,33,H('#14223b'));p.circle(438,137,3,H('#677e83'));p.circle(424,121,5,H('#849b96'));p.circle(439,150,4,H('#859a91'));
 for(let y=170;y<283;y+=4){const w=94+(y-170)*1.2;p.line(449-w/2,y,449+w/2,y,H('#34495b'),y%8?.25:.45);}
 // Distant ruined towers; restrained contrast in the dangerous play area.
 for(let i=0;i<13;i++){const x=i*55-20,h=27+(i*17%60);p.rect(x,286-h,26,h,H('#14263a'));p.poly([[x-3,286-h],[x+13,271-h],[x+30,286-h]],H('#172d42'));for(let k=0;k<3;k++)p.rect(x+6+k*7,292-h,2,8,H('#37535e'));}
 p.poly([[11,284],[65,255],[132,278],[208,260],[286,282],[360,271],[430,285],[510,268],[629,288],[629,319],[11,319]],H('#102238'));
 for(let i=0;i<22;i++){const x=16+i*29;p.rect(x,298-(i%3)*5,20,21+(i%3)*5,H('#1c3145'));p.line(x,298-(i%3)*5,x+19,298-(i%3)*5,H('#294154'));}
 // Broken architectural frame at the edges rather than false collision platforms.
 for(const side of [0,1]){const x=side?600:18;p.rect(x+3,106,15,213,H('#0a162a'));p.rect(x+5,111,4,204,H('#273c4f'));p.rect(x+13,111,3,204,H('#172b40'));for(let y=121;y<315;y+=28)p.line(x+4,y,x+17,y,H('#344d5a'));p.rect(x-4,101,29,9,H('#324554'));p.rect(x-1,98,22,4,H('#495e68'));p.rect(x-3,310,27,9,H('#344957'));p.rect(x+9,180,4,39,H('#102139'));p.rect(x+9,182,2,12,H('#71a995'));}
 p.poly([[11,77],[165,55],[322,65],[458,54],[629,78],[629,84],[457,62],[322,74],[164,63],[11,85]],H('#14273d'));
 // Existing collision floor is exactly y=638 => row319, x22..1258.
 p.rect(11,319,618,18,H('#142033'));p.rect(11,319,618,2,H('#78918d'));p.rect(11,321,618,2,H('#3f6268'));p.line(11,319,629,319,H('#bfd1b4'));
 for(let y=324;y<337;y+=6){p.line(11,y,629,y,H('#0a1426'));for(let x=11+(y%12?0:12);x<629;x+=24){p.line(x,y,x,y+5,H('#091321'));p.line(x+2,y+1,x+21,y+1,H('#263a4a'));}}
 for(let x=25;x<620;x+=48){p.rect(x,322,8,2,H('#345861'));p.rect(x+1,322,4,1,H('#80b8a6'));}
 p.rect(11,337,618,2,H('#070c18'));p.line(11,54,629,54,H('#2f4359'));p.line(11,54,11,338,H('#2f4359'));p.line(629,54,629,338,H('#2f4359'));
 if(round<2){p.rect(200,110,190,90,H('#31445a'),.2);}
}
