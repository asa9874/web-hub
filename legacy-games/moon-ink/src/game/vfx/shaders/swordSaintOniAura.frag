precision highp float;
varying vec2 outTexCoord;
uniform vec2 uSize;
uniform float uTime;
uniform float uStrength;
uniform float uDirection;
uniform float uPulse;
/* FLOW_NOISE */
void main() {
    vec2 p=(vec2(outTexCoord.x,1.0-outTexCoord.y)-.5)*uSize;
    float time=uTime;
    vec2 flow=p*.022+vec2(time*.25,time*.9);
    vec2 warp=vec2(fbm(flow),fbm(flow+vec2(17.0,31.0)))-.5;
    float density=0.0;
    for(int i=0;i<5;i++) {
        float f=float(i),side=(f-2.0)*.5;
        float reach=192.0+sin(time*1.1+f*1.9)*24.0+uPulse*18.0;
        float h=(88.0-p.y)/reach;
        float v=clamp(h,0.0,1.0);
        float center=side*38.0*(1.0-v*.3)+sin(v*7.0-time*1.8+f*2.1)*12.0-uDirection*v*13.0;
        float width=6.0+sin(v*3.14159)*17.0+uPulse*9.0;
        float plume=1.0-smoothstep(width-5.0,width+8.0,abs(p.x-center+warp.x*22.0));
        plume*=smoothstep(0.0,.07,h)*(1.0-smoothstep(.86,1.0,h));
        density+=plume*(.45+warp.y*.25);
    }
    for(int i=0;i<5;i++) {
        float f=float(i),t=fract(time*.38+f*.213);
        vec2 center=vec2(sin(f*2.7+t*4.0)*34.0-uDirection*t*18.0,65.0-t*250.0);
        vec2 q=(p-center+warp*17.0)/vec2(13.0+t*10.0,17.0+t*12.0);
        density+=exp(-dot(q,q)*2.0)*sin(t*3.14159)*.3;
    }
    float smoke=fbm(flow*1.6+vec2(0.0,time*.7));
    float alpha=smoothstep(.06,.9,density)*(.68+smoke*.25)*uStrength;
    vec3 ink=mix(vec3(.075,.072,.08),vec3(.012,.013,.017),smoothstep(.12,.8,density));
    float clip=(1.0-smoothstep(.43,.5,abs(p.x)/uSize.x))*(1.0-smoothstep(.44,.5,abs(p.y)/uSize.y));
    clip*=1.0-smoothstep(86.0,92.0,p.y);
    gl_FragColor=vec4(ink*alpha,alpha)*clip;
}
