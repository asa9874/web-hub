precision highp float;
uniform sampler2D uMainSampler;
uniform vec2 uResolution;
uniform vec2 uMouth;
uniform float uZoom;
uniform float uDirection;
uniform float uReach;
uniform float uStart;
uniform float uLift;
uniform float uTime;
uniform float uStrength;
varying vec2 outTexCoord;
#pragma phaserTemplate(fragmentHeader)
/* FLOW_NOISE */
void main() {
    vec2 pixel = vec2(outTexCoord.x, 1.0 - outTexCoord.y) * uResolution;
    vec2 p = (pixel - uMouth) / uZoom;
    p.x *= uDirection;
    float reach = smoothstep(uStart - 15.0, uStart + 25.0, p.x) * (1.0 - smoothstep(uReach - 15.0, uReach + 50.0, p.x));
    float t = clamp(p.x / max(uReach, 1.0), 0.0, 1.0);
    float heat = exp(-pow((p.y + uLift * t * t + 15.0) / (45.0 + t * 55.0), 2.0)) * reach;
    vec2 field = vec2(p.x * 0.022 - uTime * 5.0, p.y * 0.028 + uTime * 2.0);
    vec2 wobble = vec2(noise2(field), noise2(field + vec2(21.7, 6.3))) - 0.5;
    vec2 offset = wobble * heat * uStrength * uZoom / uResolution;
    gl_FragColor = boundedSampler(uMainSampler, outTexCoord + offset);
}
