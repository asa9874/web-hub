precision highp float;
varying vec2 outTexCoord;
uniform vec2 uSize;
uniform vec2 uCenter;
uniform float uFloor;
uniform float uTime;
uniform float uRadius;
uniform float uEdge;
uniform float uReveal;
uniform float uMotion;
/* FLOW_NOISE */
void main() {
    vec2 p=vec2(outTexCoord.x,1.0-outTexCoord.y)*uSize;
    float unit=uSize.x/1280.0;
    if(uEdge<.001&&p.y<uFloor)discard;
    float front=0.0,halo=0.0,edgeInk=0.0;
    if(uEdge>.001) {
        vec2 q=(p-uCenter)/vec2(1.18,1.0);
        float n=fbm(p/(30.0*unit)+vec2(uTime*.8,-uTime));
        float distance=length(q)+sin(atan(q.y,q.x)*17.0)*8.0*unit+n*18.0*unit;
        front=exp(-pow((distance-uRadius)/(5.0*unit),2.0))*uEdge;
        halo=exp(-pow((distance-uRadius)/(25.0*unit),2.0))*uEdge*.14;
        edgeInk=exp(-pow((distance-uRadius-7.0*unit)/(3.0*unit),2.0))*uEdge*.65;
    }
    float ground=p.y-uFloor;
    float stepNoise=noise2(vec2(floor(p.x/(24.0*unit)),7.0));
    float channel=22.0*unit+stepNoise*14.0*unit+sin(p.x/(67.0*unit))*7.0*unit;
    float vein=exp(-pow((ground-channel)/(1.3*unit),2.0));
    vein+=exp(-pow((ground-channel-45.0*unit)/(1.0*unit),2.0))*.6;
    float beat=.24+.19*pow(max(0.0,sin(uTime*1.7-p.x/(180.0*unit))),6.0)*uMotion;
    float veins=vein*beat*uReveal*smoothstep(0.0,5.0*unit,ground);
    float alpha=clamp(front*.85+halo+veins+edgeInk,0.0,.94);
    vec3 silver=vec3(.81,.84,.88),ink=vec3(.025,.029,.04);
    vec3 color=mix(silver,ink,edgeInk/(front+edgeInk+.001));
    gl_FragColor=vec4(color*alpha,alpha);
}
