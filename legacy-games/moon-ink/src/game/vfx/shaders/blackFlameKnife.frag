precision highp float;
varying vec2 outTexCoord;
uniform vec2 uSize;
uniform float uTime;
uniform float uAge;
uniform float uMode;
uniform float uStrength;
uniform float uFloor;
uniform float uBlastRadius;
uniform float uGrow;
uniform float uLife;
/* FLOW_NOISE */
void main() {
    vec2 p = (vec2(outTexCoord.x, 1.0 - outTexCoord.y) - .5) * uSize;
    float time = uTime;
    vec2 flow = p * .025 + vec2(time * 2.2, -time * 1.4);
    vec2 warp = vec2(noise2(flow + 11.0), noise2(flow + 23.7)) - .5;
    float noise = fbm(flow * 1.7 + warp * 2.1);
    float density = 0.0, glow = 0.0, flash = 0.0;
    if (uMode < 1.5) {
        vec2 blade = (p + vec2(77.0, 0.0) + warp * vec2(9.0, 17.0)) / vec2(95.0, 15.0);
        density = exp(-dot(blade, blade) * 2.4) * .9;
        for (int i = 0; i < 8; i++) {
            float f = fract(time * 2.3 + float(i) * .127);
            vec2 center = vec2(-30.0 - f * 160.0, -f * f * 47.0 + sin(float(i) * 2.4) * 13.0);
            vec2 q = (p - center + warp * 25.0) / vec2(14.0 + f * 26.0, 10.0 + f * 24.0);
            density += exp(-dot(q,q) * 1.9) * (1.0 - f) * .85;
        }
        density *= .45 + noise * 1.5;
        glow = density * .14;
    } else {
        float t = uAge;
        float radius = 12.0 + (uBlastRadius - 12.0) * (1.0 - pow(1.0 - clamp(t / uGrow,0.0,1.0),3.0));
        vec2 center = vec2(0.0, -t * 85.0);
        vec2 q = (p - center + warp * (20.0 + t * 40.0)) / vec2(radius, radius * (.9 + t * .12));
        float d = length(q), angle = atan(q.y, q.x);
        float lobe = .87 + sin(angle * 7.0 + noise * 5.0 - time * 2.0) * .12;
        float life = 1.0 - smoothstep(.18, uLife, t);
        density = (1.0 - smoothstep(lobe * .55, lobe * 1.12, d)) * life * (.5 + noise * 1.4);
        float ring = exp(-pow((d - (1.0 + t * .45)) / .045,2.0)) * max(0.0,1.0-t/.3);
        glow = density * .17 + ring * .75;
        flash = exp(-dot(p,p) / pow(15.0 + radius * .25,2.0)) * max(0.0,1.0-t/.095);
    }
    float alpha = smoothstep(.07,.70,density) * uStrength;
    vec3 black = vec3(.026,.020,.043), violet = vec3(.29,.12,.43), ember = vec3(.68,.37,.80);
    vec3 color = mix(violet,black,smoothstep(.18,.85,density));
    float edge = smoothstep(.13,.38,density) * (1.0-smoothstep(.4,.86,density));
    color = mix(color,ember,edge * (.3 + noise * .6));
    vec3 rgb = color * alpha + vec3(.45,.20,.67) * glow * uStrength;
    rgb = mix(rgb,vec3(.96,.84,1.0),flash);
    alpha = max(alpha,min(1.0,glow + flash));
    float clip = (1.0 - smoothstep(uSize.y * .44,uSize.y * .5,abs(p.y)));
    if (uMode > 1.5) clip *= 1.0 - smoothstep(uFloor - 2.0,uFloor + 4.0,p.y);
    gl_FragColor = vec4(rgb,alpha) * clip;
}
