precision highp float;
varying vec2 outTexCoord;
uniform vec2 uSize;
uniform vec4 uSegments[32];
uniform vec2 uWidths[32];
uniform float uCount;
uniform float uDirection;
uniform float uStrength;
uniform float uCrack;
vec2 segmentDistance(vec2 p,vec2 a,vec2 b) {
    vec2 v=b-a;
    float t=clamp(dot(p-a,v)/max(dot(v,v),.001),0.0,1.0);
    return vec2(length(p-a-v*t),t);
}
void main() {
    vec2 p=(vec2(outTexCoord.x,1.0-outTexCoord.y)-.5)*uSize;
    p.x*=uDirection;
    p.y-=76.0;
    float d=1000.0;
    for(int i=0;i<32;i++) {
        if(float(i)<uCount) {
            vec2 hit=segmentDistance(p,uSegments[i].xy,uSegments[i].zw);
            float width=mix(uWidths[i].x,uWidths[i].y,hit.y)*(1.0+uCrack*.65);
            d=min(d,hit.x-width);
        }
    }
    float core=1.0-smoothstep(-.3,.4,d);
    float rim=1.0-smoothstep(.3,1.25,d);
    float glow=exp(-pow(max(0.0,d)/(2.5+uCrack*2.0),2.0))*.07*uCrack;
    float alpha=max(core*.98,rim*(.65+uCrack*.22))+glow;
    vec3 ink=vec3(.009,.011,.016),silver=vec3(.75,.76,.79);
    vec3 color=mix(silver,ink,core);
    // Only the filaments are opaque; the rest of the quad is fully transparent.
    float clip=1.0-smoothstep(.44,.5,max(abs(p.x)/uSize.x,abs(p.y+76.0)/uSize.y));
    alpha=min(1.0,alpha)*uStrength*clip;
    gl_FragColor=vec4(color*alpha,alpha);
}
