precision highp float;
varying vec2 outTexCoord;
uniform vec2 uSize;
uniform float uTime;
uniform float uAge;
uniform float uLife;
uniform float uMode;
uniform float uProgress;
uniform float uPower;
uniform float uSeed;
uniform float uFloor;
uniform float uPass;
uniform float uMotion;
/* FLOW_NOISE */
float ring(float d, float r, float w) { return exp(-pow((d-r)/w, 2.0)); }
void main() {
    vec2 p = (vec2(outTexCoord.x,1.0-outTexCoord.y)-.5)*uSize;
    float time=uTime*uMotion, age=uAge, life=clamp(age/max(.001,uLife),0.0,1.0);
    float noise=fbm(p*.037+vec2(-time*4.0,uSeed));
    vec3 ink=vec3(.095,.11,.115), gold=vec3(.88,.64,.30), ivory=vec3(1.0,.96,.79);
    float alpha=0.0, glow=0.0;
    vec3 color=ink;
    if(uMode<.5) {
        float radius=7.0+uProgress*24.0;
        float d=length(p), a=atan(p.y,p.x);
        float arcs=ring(d,radius,1.5)*smoothstep(-.25,.25,sin(a*3.0-time*7.0));
        float core=exp(-dot(p,p)/(10.0+uProgress*180.0));
        alpha=clamp(arcs+core,0.0,1.0)*(.35+uProgress*.65);
        color=mix(gold,ivory,core);glow=arcs*.3+core*.75;
    } else if(uMode<1.5) {
        float decay=pow(1.0-life,2.0), radius=10.0+65.0*(1.0-pow(1.0-life,3.0));
        vec2 q=p/vec2(1.0,.65);
        float ripple=ring(length(q),radius,2.0)*decay;
        float flash=exp(-pow((p.x-20.0)/65.0,2.0)-pow(p.y/9.0,2.0))*max(0.0,1.0-life*2.5);
        alpha=clamp(ripple+flash,0.0,1.0); color=mix(gold,ivory,flash);glow=ripple*.4+flash;
    } else if(uMode<2.5) {
        float along=clamp((p.x+110.0)/113.0,0.0,1.0);
        float wobble=sin(p.x*.08-time*28.0+uSeed)*1.6;
        float d=abs(p.y+wobble);
        float ends=smoothstep(-115.0,-98.0,p.x)*(1.0-smoothstep(-3.0,3.0,p.x));
        float shard=abs((p.x+55.0)/55.0)+d/11.0;
        float rim=1.0-smoothstep(.98,1.08,shard);
        float body=1.0-smoothstep(.76,.96,shard);
        float core=exp(-pow(d/3.3,2.0))*ends;
        color=mix(ink,mix(gold,ivory,.55+core*.45),body*.98);alpha=rim;
        float ribbon=sin(p.x*.044-time*24.0+uSeed)*12.0*(1.0-along);
        float tail=exp(-pow((p.y-ribbon)/3.0,2.0))*smoothstep(-165.0,-115.0,p.x)*(1.0-smoothstep(-24.0,-8.0,p.x));
        float crescent=ring(length((p+vec2(48.0,0.0))/vec2(32.0,22.0)),1.0,.065)
            *smoothstep(-.1,.6,sin(atan(p.y,p.x+48.0)*2.0-time*9.0));
        alpha=max(alpha,(tail+crescent)*.83);
        color=mix(color,ivory,clamp((tail+crescent)*.8,0.0,1.0));
        glow=core*.45+tail*.2+crescent*.33;
    } else {
        float expand=1.0-pow(1.0-clamp(life/.6,0.0,1.0),3.0);
        float r=12.0+88.0*expand, d=length(p), a=atan(p.y,p.x);
        float arcs=smoothstep(-.45,.1,sin(a*4.0+uSeed+life*2.0));
        float seal=ring(d+noise*3.0,r,1.5+1.5*(1.0-life))*arcs;
        float inner=ring(d,r*.64,1.1)*smoothstep(-.2,.2,cos(a*3.0-life*4.0));
        float rays=pow(abs(cos(a*3.0+uSeed)),36.0)*exp(-d/(18.0+r*.45))*smoothstep(8.0,25.0,d);
        float core=exp(-dot(p,p)/pow(13.0+(1.0-life)*17.0,2.0))*max(0.0,1.0-life*3.2);
        float decay=pow(1.0-life,1.4);
        alpha=clamp((seal+inner*.6+rays*.8)*decay+core,0.0,1.0);
        color=mix(gold,ivory,clamp(core+rays,0.0,1.0));
        glow=(seal*.3+inner*.15+rays*.65)*decay+core;
        // An ink edge makes the bright seal legible over the ivory scenery.
        float edge=ring(d,r+3.0,2.3)*arcs*decay*.75;
        if(edge>alpha){color=ink;alpha=edge;}
    }
    alpha*=uPower;glow*=uPower;
    float clip=1.0-smoothstep(.44,.5,max(abs(p.x)/uSize.x,abs(p.y)/uSize.y));
    if(uMode>2.5)clip*=1.0-smoothstep(uFloor-2.0,uFloor+3.0,p.y);
    if(uPass>.5) {
        gl_FragColor=vec4(vec3(.72,.59,.35)*glow*.38,glow*.35)*clip;
    } else {
        gl_FragColor=vec4(color*alpha,alpha)*clip;
    }
}
