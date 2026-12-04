import{_ as y}from"./phaser.esm-BfrqUybL.js";const J=`// Original, deterministic value noise. Simulation time is supplied by the game, never wall time.\r
float hash21(vec2 p) {\r
    p = fract(p * vec2(123.34, 456.21));\r
    p += dot(p, p + 45.32);\r
    return fract(p.x * p.y);\r
}\r
float noise2(vec2 p) {\r
    vec2 i = floor(p), f = fract(p);\r
    f = f * f * (3.0 - 2.0 * f);\r
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),\r
               mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);\r
}\r
float fbm(vec2 p) {\r
    float f = 0.0, amplitude = 0.55;\r
    mat2 turn = mat2(0.8, 0.6, -0.6, 0.8);\r
    for (int i = 0; i < 4; i++) {\r
        f += amplitude * noise2(p);\r
        p = turn * p * 2.03 + vec2(13.2, 5.1);\r
        amplitude *= 0.47;\r
    }\r
    return f;\r
}\r
`,N="sword-saint-motion",z="sword-saint-idle",A="sword-saint-oni-motion",V="sword-saint-oni-idle",U="sword-saint-iai",H={width:288,height:192,foot:185},B="sword-saint-rush",q={width:288,height:192,foot:185},F="sword-saint-kenjutsu",X={width:288,height:240,foot:217},D={width:192,height:156,foot:151,scale:1.17},Q={idle:0,blink:1,walkA:2,walkB:3,walkC:4,walkD:5,runA:6,runB:7,runC:8,runD:9,jumpWind:10,rise:11,apex:12,fall:13,land:14,settle:15},Z={idle:"sword-saint/idle",walk:"sword-saint/walk",run:"sword-saint/run",jumpWind:"sword-saint/jump-wind",rise:"sword-saint/rise",apex:"sword-saint/apex",fall:"sword-saint/fall",land:"sword-saint/land"},Y=Object.fromEntries(Object.entries(Z).map(([p,e])=>[p,e.replace("sword-saint/","sword-saint-oni/")]));function at(p){const e="/web-hub/games/moon-ink/art/";p.textures.exists(F)||p.load.spritesheet(F,e+F+".png",{frameWidth:X.width,frameHeight:X.height}),p.textures.exists(B)||p.load.spritesheet(B,e+B+".png",{frameWidth:q.width,frameHeight:q.height}),p.textures.exists(U)||p.load.spritesheet(U,e+U+".png",{frameWidth:H.width,frameHeight:H.height}),p.textures.exists(z)||p.load.image(z,e+z+".png"),p.textures.exists(N)||p.load.spritesheet(N,e+N+".png",{frameWidth:D.width,frameHeight:D.height}),p.textures.exists(V)||p.load.image(V,e+V+".png"),p.textures.exists(A)||p.load.spritesheet(A,e+A+".png",{frameWidth:D.width,frameHeight:D.height})}function nt(p){for(const[e,t]of[[N,Z],[A,Y]]){const n=(r,d)=>({key:e,frame:r,duration:d}),i=Q,s=[{key:t.idle,frames:[n(i.idle,650),n(i.blink,95),n(i.idle,1950)],repeat:-1},{key:t.walk,frames:[i.walkA,i.walkB,i.walkC,i.walkD].map(r=>n(r,145)),repeat:-1},{key:t.run,frames:[i.runA,i.runB,i.runC,i.runD].map(r=>n(r,85)),repeat:-1},{key:t.jumpWind,frames:[n(i.jumpWind,120)],repeat:0},{key:t.rise,frames:[n(i.rise,150)],repeat:0},{key:t.apex,frames:[n(i.apex,120)],repeat:0},{key:t.fall,frames:[n(i.fall,150)],repeat:0},{key:t.land,frames:[n(i.land,90),n(i.settle,110),n(i.idle,100)],repeat:0}];for(const r of s)p.anims.exists(r.key)||p.anims.create({...r,frameRate:1e3})}}const tt=`precision highp float;\r
varying vec2 outTexCoord;\r
uniform vec2 uSize;\r
uniform vec2 uCenter;\r
uniform float uFloor;\r
uniform float uTime;\r
uniform float uRadius;\r
uniform float uEdge;\r
uniform float uReveal;\r
uniform float uMotion;\r
/* FLOW_NOISE */\r
void main() {\r
    vec2 p=vec2(outTexCoord.x,1.0-outTexCoord.y)*uSize;\r
    float unit=uSize.x/1280.0;\r
    if(uEdge<.001&&p.y<uFloor)discard;\r
    float front=0.0,halo=0.0,edgeInk=0.0;\r
    if(uEdge>.001) {\r
        vec2 q=(p-uCenter)/vec2(1.18,1.0);\r
        float n=fbm(p/(30.0*unit)+vec2(uTime*.8,-uTime));\r
        float distance=length(q)+sin(atan(q.y,q.x)*17.0)*8.0*unit+n*18.0*unit;\r
        front=exp(-pow((distance-uRadius)/(5.0*unit),2.0))*uEdge;\r
        halo=exp(-pow((distance-uRadius)/(25.0*unit),2.0))*uEdge*.14;\r
        edgeInk=exp(-pow((distance-uRadius-7.0*unit)/(3.0*unit),2.0))*uEdge*.65;\r
    }\r
    float ground=p.y-uFloor;\r
    float stepNoise=noise2(vec2(floor(p.x/(24.0*unit)),7.0));\r
    float channel=22.0*unit+stepNoise*14.0*unit+sin(p.x/(67.0*unit))*7.0*unit;\r
    float vein=exp(-pow((ground-channel)/(1.3*unit),2.0));\r
    vein+=exp(-pow((ground-channel-45.0*unit)/(1.0*unit),2.0))*.6;\r
    float beat=.24+.19*pow(max(0.0,sin(uTime*1.7-p.x/(180.0*unit))),6.0)*uMotion;\r
    float veins=vein*beat*uReveal*smoothstep(0.0,5.0*unit,ground);\r
    float alpha=clamp(front*.85+halo+veins+edgeInk,0.0,.94);\r
    vec3 silver=vec3(.81,.84,.88),ink=vec3(.025,.029,.04);\r
    vec3 color=mix(silver,ink,edgeInk/(front+edgeInk+.001));\r
    gl_FragColor=vec4(color*alpha,alpha);\r
}\r
`,O="sword-saint-thunder-world",W="sword-saint-thunder-ground",S={impact:360,revealStart:380,revealEnd:1420,hold:920,duration:1800},M=p=>y.Math.Clamp(p,0,1),v=p=>{const e=Math.sin(p*127.1+39.7)*43758.5453;return e-Math.floor(e)};class ot{constructor(e,t,n,i,s,r=1.2){this.scene=e,this.width=t,this.height=n,this.floor=i,this.reducedMotion=s,this.maskShape=e.make.graphics({x:0,y:0},!1),this.mask=this.maskShape.createGeometryMask(),this.backdrop=e.add.image(0,0,O).setOrigin(0).setDepth(.6).setVisible(!1),this.ground=e.add.tileSprite(0,i,t,n-i+2,W).setOrigin(0).setDepth(1.2).setVisible(!1),this.layer=e.add.container(0,0,[this.backdrop,this.ground]).setDepth(r).setVisible(!1),e.game.renderer.type===y.WEBGL?(this.layer.enableFilters(),this.webMask=this.layer.filters.external.addMask(this.maskShape,!1,e.cameras.main)):(this.backdrop.setMask(this.mask),this.ground.setMask(this.mask)),this.air=e.add.graphics().setDepth(r+.4),this.front=e.add.graphics().setDepth(12),e.game.renderer.type===y.WEBGL&&(this.shader=e.add.shader({name:"MoonInkSwordSaintThunderWorld",shaderName:"MoonInkSwordSaintThunderWorldV1",fragmentSource:tt.replace("/* FLOW_NOISE */",J),setupUniforms:d=>{d("uSize",[this.width,this.height]),d("uCenter",[this.center.x,this.center.y]),d("uFloor",this.floor),d("uTime",(this.now-this.born)/1e3*(this.reducedMotion?.3:1)),d("uRadius",this.radius),d("uEdge",this.edge),d("uReveal",this.reveal),d("uMotion",this.reducedMotion?.2:1)}},0,0,t,n).setOrigin(0).setDepth(r+.3).setVisible(!1)),this.resize(t,n,i),e.events.once(y.Scenes.Events.SHUTDOWN,()=>{this.mask.destroy(),this.maskShape.destroy()})}scene;width;height;floor;reducedMotion;backdrop;ground;layer;webMask;air;front;maskShape;mask;shader;active=!1;born=0;now=0;impactShown=!1;center={x:0,y:0};centerRatio={x:0,y:0};radius=0;edge=0;reveal=0;maxRadius=1;static preload(e){const t="/web-hub/games/moon-ink/art/";e.textures.exists(O)||e.load.image(O,t+O+".webp"),e.textures.exists(W)||e.load.image(W,t+W+".webp")}get holding(){return this.active&&!this.reducedMotion&&this.now-this.born<S.hold}get transitioning(){return this.active&&this.now-this.born<S.duration}get revealed(){return this.reveal}resize(e,t,n){this.width=e,this.height=t,this.floor=n;const i=this.backdrop.texture.getSourceImage(),s=Math.max(e/i.width,t/i.height);this.backdrop.setDisplaySize(i.width*s,i.height*s).setPosition((e-i.width*s)/2,(t-i.height*s)/2),this.ground.setPosition(0,n).setSize(e,t-n+2),this.ground.setTileScale((t-n+12)/this.ground.texture.getSourceImage().height),this.shader?.setSize(e,t).setOrigin(0),this.center={x:this.centerRatio.x*e,y:this.centerRatio.y*t},this.maxRadius=Math.hypot(Math.max(this.center.x,e-this.center.x)/1.18,Math.max(this.center.y,t-this.center.y))+50}clear(){this.active=!1,this.reveal=0,this.edge=0,this.radius=0,this.impactShown=!1,this.backdrop.setVisible(!1),this.ground.setVisible(!1),this.shader?.setVisible(!1),this.layer.setVisible(!1),this.webMask&&(this.webMask.active=!1),this.air.clear(),this.front.clear(),this.maskShape.clear(),this.scene.cameras.main.shakeEffect.reset(),this.scene.cameras.main.flashEffect.reset()}fracture(e,t,n,i,s,r){const d=n.x-t.x,f=n.y-t.y,m=Math.hypot(d,f)||1,l=Math.max(3,Math.ceil(m/(54*this.width/1280))),u=[t];for(let a=1;a<l;a++){const c=a/l,o=(v(i+a*2.7)*2-1)*(8+16*Math.sin(c*Math.PI))*this.width/1280;u.push({x:t.x+d*c-f/m*o,y:t.y+f*c+d/m*o})}u.push(n);for(const[a,c,o]of[[13488601,r+2,s*.8],[527378,r,s]])e.lineStyle(c,a,o).beginPath(),u.forEach((h,x)=>x?e.lineTo(h.x,h.y):e.moveTo(h.x,h.y)),e.strokePath()}draw(e,t,n){if(this.now=e,!t){this.active&&this.clear();return}this.active||(this.active=!0,this.born=e,this.impactShown=!1,this.centerRatio={x:M(n.x/this.width),y:M(n.y/this.height)},this.resize(this.width,this.height,this.floor));const i=e-this.born,s=this.width/1280,r=M((i-S.revealStart)/(S.revealEnd-S.revealStart));this.reveal=r,this.radius=this.maxRadius*(1-(1-r)**2),this.edge=r>0&&r<1?this.reducedMotion?.32:1:0;const d=this.maskShape.clear().fillStyle(16777215);if(r>=1)d.fillRect(-5,-5,this.width+10,this.height+10);else if(r>0){const a=[];for(let c=0;c<=80;c++){const o=c/80*Math.PI*2,h=Math.sin(o*17)*9*s+v(c*3.9)*18*s,x=Math.max(0,this.radius+h*Math.sin(r*Math.PI));a.push(new y.Math.Vector2(this.center.x+Math.cos(o)*x*1.18,this.center.y+Math.sin(o)*x))}d.fillPoints(a,!0)}this.backdrop.setVisible(r>0),this.ground.setVisible(r>0),this.layer.setVisible(r>0),this.shader?.setVisible(r>0),this.webMask&&(this.webMask.active=r>0&&r<1);const f=this.air.clear(),m=this.front.clear();if(!this.impactShown&&i>=S.impact&&(this.impactShown=!0,this.reducedMotion||(this.scene.cameras.main.shake(260,.0048,!0),this.scene.cameras.main.flash(55,221,225,234,!0))),i<S.duration){const a=M(i/480)*this.maxRadius,c=i<400?M(i/120):1-M((i-400)/740);for(let h=0;h<(this.reducedMotion?4:11);h++){const x=h*2.399+.3,g={x:this.center.x+Math.cos(x)*a*1.18,y:this.center.y+Math.sin(x)*a};this.fracture(m,this.center,g,93+h*13,c*.85,(this.reducedMotion?1:2.5)*s)}const o=(i-S.impact)/1e3;if(o>=0)for(let h=0;h<(this.reducedMotion?12:64);h++){const x=h*2.399,g=(85+v(h+2)*520)*s,_=this.center.x+Math.cos(x)*g*o,R=this.floor-8*s-(160+v(h+3)*330)*s*o+500*s*o*o,C=(1-M(o/1.35))**1.4,w=(3+v(h+4)*8)*s*(1-M(o/1.5));if(R>this.height+20)continue;const E=x+o*(v(h+5)-.5)*8,k=(b,I)=>new y.Math.Vector2(_+Math.cos(E+b)*I,R+Math.sin(E+b)*I);m.fillStyle(h%5?2369328:13488858,C).fillPoints([k(0,w*1.7),k(2.2,w),k(4.4,w*.7)],!0)}if(o>=0&&o<.75){const h=(35+o*1e3)*s,x=(1-o/.75)*.55;m.lineStyle(4*s,725015,x).strokeEllipse(this.center.x,this.floor,h*2,h*.6),m.lineStyle(1.5*s,14869995,x).strokeEllipse(this.center.x,this.floor-2,h*2,h*.6)}}if(r<=0)return;const l=(i-S.revealStart)%2100,u=Math.floor((i-S.revealStart)/2100);if(l<150&&!this.reducedMotion)for(let a=0;a<3;a++){const c=(.1+v(u*31+a*11)*.8)*this.width;this.fracture(f,{x:c,y:0},{x:c+(v(a+u)-.5)*180*s,y:this.floor*.86},u*19+a,r*(1-l/150)*.4,1.6*s)}for(let a=0;a<(this.reducedMotion?8:24);a++){const c=((e-this.born)/7e3+a*.137)%1,o=v(a+8)*this.width+Math.sin(c*5+a)*18*s,h=this.floor-20*s-c*(this.floor-80*s),x=(1+a%3)*s;f.fillStyle(a%4?1777706:12830930,Math.sin(c*Math.PI)*r*.35).fillTriangle(o,h-x*2,o+x,h,o-x,h+x)}if(!this.shader)for(let a=0;a<6;a++){const c=a*this.width/5,o=this.floor+(25+a%3*13)*s;f.lineStyle(s,11910602,r*.2).lineBetween(c,o,c+120*s,o+8*s)}}}const et=`precision highp float;\r
varying vec2 outTexCoord;\r
uniform vec2 uSize;\r
uniform float uTime;\r
uniform float uStrength;\r
uniform float uDirection;\r
uniform float uPulse;\r
/* FLOW_NOISE */\r
void main() {\r
    vec2 p=(vec2(outTexCoord.x,1.0-outTexCoord.y)-.5)*uSize;\r
    float time=uTime;\r
    vec2 flow=p*.022+vec2(time*.25,time*.9);\r
    vec2 warp=vec2(fbm(flow),fbm(flow+vec2(17.0,31.0)))-.5;\r
    float density=0.0;\r
    for(int i=0;i<5;i++) {\r
        float f=float(i),side=(f-2.0)*.5;\r
        float reach=192.0+sin(time*1.1+f*1.9)*24.0+uPulse*18.0;\r
        float h=(88.0-p.y)/reach;\r
        float v=clamp(h,0.0,1.0);\r
        float center=side*38.0*(1.0-v*.3)+sin(v*7.0-time*1.8+f*2.1)*12.0-uDirection*v*13.0;\r
        float width=6.0+sin(v*3.14159)*17.0+uPulse*9.0;\r
        float plume=1.0-smoothstep(width-5.0,width+8.0,abs(p.x-center+warp.x*22.0));\r
        plume*=smoothstep(0.0,.07,h)*(1.0-smoothstep(.86,1.0,h));\r
        density+=plume*(.45+warp.y*.25);\r
    }\r
    for(int i=0;i<5;i++) {\r
        float f=float(i),t=fract(time*.38+f*.213);\r
        vec2 center=vec2(sin(f*2.7+t*4.0)*34.0-uDirection*t*18.0,65.0-t*250.0);\r
        vec2 q=(p-center+warp*17.0)/vec2(13.0+t*10.0,17.0+t*12.0);\r
        density+=exp(-dot(q,q)*2.0)*sin(t*3.14159)*.3;\r
    }\r
    float smoke=fbm(flow*1.6+vec2(0.0,time*.7));\r
    float alpha=smoothstep(.06,.9,density)*(.68+smoke*.25)*uStrength;\r
    vec3 ink=mix(vec3(.075,.072,.08),vec3(.012,.013,.017),smoothstep(.12,.8,density));\r
    float clip=(1.0-smoothstep(.43,.5,abs(p.x)/uSize.x))*(1.0-smoothstep(.44,.5,abs(p.y)/uSize.y));\r
    clip*=1.0-smoothstep(86.0,92.0,p.y);\r
    gl_FragColor=vec4(ink*alpha,alpha)*clip;\r
}\r
`,G=[300,360];class ht{constructor(e,t,n=4){this.reducedMotion=t,this.flecks=e.add.graphics().setDepth(n),e.game.renderer.type===y.WEBGL&&(this.shader=e.add.shader({name:"MoonInkSwordSaintOniAura",shaderName:"MoonInkSwordSaintOniAuraV1",fragmentSource:et.replace("/* FLOW_NOISE */",J),setupUniforms:i=>{i("uSize",G),i("uTime",this.now/1e3*(this.reducedMotion?.25:1)),i("uStrength",this.strength),i("uDirection",this.direction),i("uPulse",this.pulse)}},0,0,...G).setDepth(n).setVisible(!1))}reducedMotion;shader;flecks;now=0;strength=0;direction=1;pulse=0;clear(){this.strength=0,this.shader?.setVisible(!1),this.flecks.clear()}draw(e,t,n,i=1/0){this.now=e,this.strength=y.Math.Clamp(n,0,1),this.direction=t.direction,this.pulse=this.reducedMotion?0:Math.exp(-i/240);const s=this.flecks.clear();if(this.strength<.001){this.clear();return}const{x:r,y:d,scale:f,direction:m}=t;if(this.shader?.setVisible(!0).setPosition(r-m*5*f,d-92*f).setScale(f),!this.shader)for(let l=0;l<5;l++){const u=(e/1700+l*.213)%1,a=r+(Math.sin(l*2.7+u*4)*26-m*u*18)*f;s.fillStyle(1118743,this.strength*(1-u)*.5).fillEllipse(a,d-(30+u*130)*f,(36-u*16)*f,(100-u*55)*f)}for(let l=0;l<(this.reducedMotion?6:18);l++){const u=(e/(this.reducedMotion?3800:1450)+l*.137)%1,a=r+(Math.sin(l*3.1+u*4)*49-m*u*16)*f,c=d-(13+u*220)*f,o=(1.5+l%3)*f,h=Math.sin(u*Math.PI)*this.strength*.45;s.fillStyle(1250073,h).fillTriangle(a,c-o*2,a+o,c,a-o*.6,c+o*2)}}}const it=`precision highp float;\r
varying vec2 outTexCoord;\r
uniform vec2 uSize;\r
uniform vec4 uSegments[32];\r
uniform vec2 uWidths[32];\r
uniform float uCount;\r
uniform float uDirection;\r
uniform float uStrength;\r
uniform float uCrack;\r
vec2 segmentDistance(vec2 p,vec2 a,vec2 b) {\r
    vec2 v=b-a;\r
    float t=clamp(dot(p-a,v)/max(dot(v,v),.001),0.0,1.0);\r
    return vec2(length(p-a-v*t),t);\r
}\r
void main() {\r
    vec2 p=(vec2(outTexCoord.x,1.0-outTexCoord.y)-.5)*uSize;\r
    p.x*=uDirection;\r
    p.y-=76.0;\r
    float d=1000.0;\r
    for(int i=0;i<32;i++) {\r
        if(float(i)<uCount) {\r
            vec2 hit=segmentDistance(p,uSegments[i].xy,uSegments[i].zw);\r
            float width=mix(uWidths[i].x,uWidths[i].y,hit.y)*(1.0+uCrack*.65);\r
            d=min(d,hit.x-width);\r
        }\r
    }\r
    float core=1.0-smoothstep(-.3,.4,d);\r
    float rim=1.0-smoothstep(.3,1.25,d);\r
    float glow=exp(-pow(max(0.0,d)/(2.5+uCrack*2.0),2.0))*.07*uCrack;\r
    float alpha=max(core*.98,rim*(.65+uCrack*.22))+glow;\r
    vec3 ink=vec3(.009,.011,.016),silver=vec3(.75,.76,.79);\r
    vec3 color=mix(silver,ink,core);\r
    // Only the filaments are opaque; the rest of the quad is fully transparent.\r
    float clip=1.0-smoothstep(.44,.5,max(abs(p.x)/uSize.x,abs(p.y+76.0)/uSize.y));\r
    alpha=min(1.0,alpha)*uStrength*clip;\r
    gl_FragColor=vec4(color*alpha,alpha);\r
}\r
`,$=[260,240],P=527120,L=12764107,st=p=>y.Math.Clamp(p,0,1),T=p=>{const e=Math.sin(p*127.1+37.7)*43758.5453;return e-Math.floor(e)},K=[[94,43,112,40,88,101,90,120,100,132,154,141,86,148,113,148],[94,43,112,40,88,101,90,120,100,132,154,141,86,148,113,148],[96,43,114,40,91,101,94,120,101,132,154,140,78,147,122,149],[96,43,114,40,92,101,95,119,101,132,150,134,96,149,112,143],[96,43,114,40,91,101,94,121,101,132,157,140,72,147,121,149],[96,43,114,40,92,101,95,120,101,132,155,136,98,149,114,143],[105,43,122,40,103,100,107,119,108,133,152,133,58,140,128,149],[107,46,124,43,105,101,109,120,109,134,152,131,99,150,75,127],[105,46,122,43,103,102,107,120,108,133,154,134,58,141,128,149],[107,46,124,43,105,102,109,121,109,134,154,131,99,150,75,128],[105,58,122,56,102,111,108,128,103,137,155,140,83,150,119,150],[105,52,123,50,104,106,108,121,105,136,151,128,95,151,112,147],[105,59,123,57,103,113,105,126,102,137,150,129,88,150,107,149],[104,48,122,46,104,104,108,120,105,135,150,130,94,150,112,148],[105,58,122,56,102,111,108,128,103,137,155,140,83,150,119,150],[96,46,114,43,91,104,94,123,101,134,155,142,86,148,113,148]];class lt{constructor(e,t,n=6){this.reducedMotion=t,this.back=e.add.graphics().setDepth(n-2),this.front=e.add.graphics().setDepth(n+.1),e.game.renderer.type===y.WEBGL&&(this.shader=e.add.shader({name:"MoonInkSwordSaintBlackLightning",shaderName:"MoonInkSwordSaintBlackLightningV1",fragmentSource:it,setupUniforms:i=>{i("uSize",$),i("uSegments[0]",this.segments),i("uWidths[0]",this.widths),i("uCount",this.count),i("uDirection",this.direction),i("uStrength",this.strength),i("uCrack",this.crack)}},0,0,...$).setDepth(n).setVisible(!1))}reducedMotion;shader;front;back;segments=new Float32Array(128);widths=new Float32Array(64);paths=[];echoes=[];count=0;direction=1;strength=0;crack=0;born=-1/0;now=0;lastTick=-1;lastFrame=-1;nextEchoAt=0;previous;clear(){this.shader?.setVisible(!1),this.front.clear(),this.back.clear(),this.strength=0,this.count=0,this.born=-1/0,this.lastTick=this.lastFrame=-1,this.echoes.length=0,this.paths.length=0,this.previous=void 0,this.nextEchoAt=0}arc(e,t,n,i,s=3){const r=[e],d=t.x-e.x,f=t.y-e.y,m=Math.hypot(d,f)||1;for(let l=1;l<s;l++){const u=l/s,a=(l%2?1:-1)*(.35+T(n+l*4.7)*.65)*i;r.push({x:e.x+d*u-f/m*a,y:e.y+f*u+d/m*a})}r.push(t),this.paths.push(r);for(let l=1;l<r.length&&this.count<32;l++)this.segments.set([r[l-1].x,r[l-1].y,r[l].x,r[l].y],this.count*4),this.widths.set([.18+(1-(l-1)/s)*.85,.18+(1-l/s)*.85],this.count*2),this.count++}build(e,t,n){this.paths.length=0,this.count=0;const i=K[y.Math.Clamp(e,0,15)],s=c=>({x:i[c*2]-96,y:i[c*2+1]-151}),r=s(0),d=s(1),f=s(2),m=s(3),l=s(4),u=s(5),a=[[r,{x:r.x-19,y:r.y+49},5.5,5],[d,{x:d.x+19,y:d.y+46},5.5,5],[f,m,4],[{x:f.x+28,y:f.y+2},l,4],[l,s(6),3.5,2],[l,s(7),3.5,2],[m,u,3.5,4]];for(const[c,[o,h,x,g]]of a.entries())!n&&(c+Math.floor(t/3))%3===0||this.arc(o,h,t*3.7+c*19,x,g??3);n&&!this.reducedMotion&&(this.arc({x:r.x-13,y:r.y+25},{x:r.x-48-T(t)*17,y:r.y-10},t+911,7,4),this.arc({x:u.x-12,y:u.y-4},{x:u.x+25+T(t+1)*18,y:u.y-33},t+441,6,4))}stroke(e,t,n,i,s){for(const[r,d,f]of[[L,s+1.8,i*.72],[P,s,i]])for(let m=1;m<t.length;m++){const l=t[m-1],u=t[m],a=.25+.75*(1-(m-1)/(t.length-1));e.lineStyle(d*n.scale*a,r,f).lineBetween(n.x+l.x*n.scale*n.direction,n.y+l.y*n.scale,n.x+u.x*n.scale*n.direction,n.y+u.y*n.scale)}}draw(e,t,n){if(this.now=e,!n){this.clear();return}Number.isFinite(this.born)||(this.born=e);const i=e-this.born,s=i%620,r=s<42?1-s/42:s>=78&&s<146?(1-(s-78)/68)*.85:0;this.crack=this.reducedMotion?r*.25:r,this.strength=(this.reducedMotion?.75:.9)*st(i/95),this.direction=t.direction;const d=Math.floor(i/(this.reducedMotion?150:38)),f=this.reducedMotion?s<140:r>.05;(d!==this.lastTick||t.frame!==this.lastFrame||f!==(this.lastBurst??!1))&&(this.build(t.frame,d,f),this.lastTick=d,this.lastFrame=t.frame,this.lastBurst=f);const m=this.front.clear(),l=this.back.clear();if(this.shader?.setVisible(!0).setPosition(t.x,t.y-76*t.scale).setScale(t.scale),!this.shader)for(const a of this.paths)this.stroke(m,a,t,this.strength,2.1+this.crack);!this.reducedMotion&&this.previous&&Math.hypot(t.x-this.previous.x,t.y-this.previous.y)>2&&e>=this.nextEchoAt&&(this.echoes.unshift({...this.previous,born:e,direction:t.direction,scale:t.scale,seed:d}),this.echoes.length=Math.min(6,this.echoes.length),this.nextEchoAt=e+35),this.previous={x:t.x,y:t.y};for(let a=this.echoes.length-1;a>=0;a--){const c=this.echoes[a],o=(e-c.born)/145;if(o>=1){this.echoes.splice(a,1);continue}const h=-40-T(c.seed)*60,x=[{x:-8,y:h},{x:-28,y:h-7},{x:-20,y:h+2},{x:-52,y:h-10}];this.stroke(l,x,{...c,frame:0},(1-o)**2*.52,1.5)}const u=K[y.Math.Clamp(t.frame,0,15)];for(let a=0;a<(this.reducedMotion?4:14);a++){const c=100+a%3*24,o=(i+a*47)%620/c;if(o>1)continue;const h=(a%4+2)*2,x=Math.floor(i/620)*31+a*7,g=T(x)*Math.PI*2,_=18+T(x+1)*34,R=u[h]-96+Math.cos(g)*_*o,C=u[h+1]-151+Math.sin(g)*_*o,w=(1-o)*(4+a%3*3),E=(1-o)*this.strength,k=t.x+R*t.scale*t.direction,b=t.y+C*t.scale,I=Math.cos(g)*w*t.scale*t.direction,j=Math.sin(g)*w*t.scale;m.lineStyle(3*t.scale,L,E*.7).lineBetween(k,b,k+I,b+j),m.lineStyle(1.5*t.scale,P,E).lineBetween(k,b,k+I,b+j)}if(this.crack>.35&&!this.reducedMotion){const c=u[6]-96,o=u[7]-151,h=t.x+c*t.scale*t.direction,x=t.y+o*t.scale,g=(4+this.crack*7)*t.scale;m.lineStyle(2,L,this.crack*.85).lineBetween(h-g,x,h+g,x),m.lineStyle(3,P,this.crack).lineBetween(h,x-g*.6,h,x+g*.6)}}lastBurst=!1}export{B as S,S as T,q as a,F as b,X as c,ot as d,ht as e,lt as f,Z as g,Y as h,U as i,N as j,A as k,H as l,Q as m,J as n,O as o,at as p,W as q,nt as r,D as s};
