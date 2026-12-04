precision highp float;
uniform sampler2D uMainSampler;
uniform vec2 uResolution;
uniform vec2 uPoint;
uniform vec2 uOwner;
uniform vec2 uTangent;
uniform float uSlip;
uniform float uCharge;
uniform float uTime;
uniform float uFlash;
uniform float uSeam;
uniform float uReveal;
uniform float uScale;
varying vec2 outTexCoord;
#pragma phaserTemplate(fragmentHeader)
void main(){
  vec2 pixel=vec2(outTexCoord.x,1.-outTexCoord.y)*uResolution;
  vec2 normal=vec2(-uTangent.y,uTangent.x);
  float d=dot(pixel-uPoint,normal),side=sign(d);
  // Pure shear: the two images slide along one hairline; there is no opened gap or zoom.
  vec2 source=pixel-side*uTangent*uSlip;
  vec2 local=(pixel-uOwner)/max(uScale,.01);
  float air=exp(-dot(local,local)/18500.)*uCharge;
  source+=vec2(sin(local.y*.18+uTime*53.),sin(local.x*.12-uTime*47.))*air*2.7*uScale;
  vec2 uv=vec2(source.x/uResolution.x,1.-source.y/uResolution.y);
  uv=1.-abs(mod(uv,2.)-1.);
  uv=clamp(uv,.5/uResolution,1.-.5/uResolution);
  vec4 color=boundedSampler(uMainSampler,uv);
  float revealed=step(dot(pixel-uPoint,uTangent),length(uResolution)*(uReveal*2.-1.));
  float glint=(1.-smoothstep(.18,.8,abs(d)/max(uScale,.01)))*uSeam*revealed;
  float halo=exp(-abs(d)/(1.7*uScale))*uSeam*revealed*.09;
  color.rgb=mix(color.rgb,vec3(.93,.9,.99),clamp(glint*(.78+uFlash*.22)+halo,0.,1.));
  gl_FragColor=color;
}
