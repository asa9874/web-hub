precision highp float;
varying vec2 outTexCoord;
uniform vec2 uSize;
uniform vec4 uSegments[64];
uniform vec2 uRadii[64];
uniform float uCount;
uniform float uAge;
uniform float uSeed;
uniform float uUnit;
uniform float uMotion;
float hash(float n){return fract(sin(n*127.1+uSeed*13.7)*43758.5453);}
float torn(float y){float k=floor(y),f=fract(y);return mix(hash(k),hash(k+1.),f);}
void main(){
  vec2 p=vec2(outTexCoord.x,1.-outTexCoord.y)*uSize;
  float travel=clamp(uAge/.012,0.,1.);
  if(p.y>travel*uSize.y)discard;
  float d=1000.,vein=1000.;
  float rough=(torn(p.y/(3.7*uUnit))-.5)*2.8*uUnit;
  // Intersect tapered angular strips by Y, without capsule distance or rounded ends.
  for(int i=0;i<64;i++)if(float(i)<uCount){
    vec4 s=uSegments[i];
    if(p.y>=s.y&&p.y<=s.w){
      float t=(p.y-s.y)/max(s.w-s.y,.001);
      float center=mix(s.x,s.z,t),radius=mix(uRadii[i].x,uRadii[i].y,t);
      float slope=(s.z-s.x)/max(s.w-s.y,.001);
      float distance=(abs(p.x-center)-max(0.,radius+rough*min(1.,radius/(2.*uUnit))))/sqrt(1.+slope*slope);
      d=min(d,distance);
      vein=min(vein,abs(p.x-center-radius*.36+rough*.8));
    }
  }
  float pulse=uAge<.055?1.:uAge<.085?.17:uAge<.14?.96:exp(-(uAge-.14)*24.);
  float core=1.-smoothstep(-.65*uUnit,.25*uUnit,d);
  float edge=1.-smoothstep(.1*uUnit,1.15*uUnit,d);
  float glow=exp(-max(d,0.)/(5.*uUnit))*.15;
  float filament=exp(-vein/(.6*uUnit))*core*(.35+.95*exp(-uAge*30.));
  float sparks=step(.53,torn(p.y/(11.*uUnit)));
  vec3 ink=vec3(.006,.008,.015),silver=vec3(.9,.88,1.);
  vec3 color=mix(silver,ink,core)+silver*.65*filament*sparks;
  float alpha=clamp(max(core,edge*.65)+glow,0.,1.)*pulse*mix(.7,1.,uMotion);
  gl_FragColor=vec4(color*alpha,alpha);
}
