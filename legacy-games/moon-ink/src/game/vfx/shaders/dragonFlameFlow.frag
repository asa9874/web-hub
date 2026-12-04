precision highp float;
varying vec2 outTexCoord;
uniform vec2 uSize;
uniform float uTime;
uniform float uAge;
uniform float uStage;
uniform float uInk;
uniform float uPass;
uniform float uMotion;
uniform float uWind;
uniform float uFloor;
uniform float uEmission;
uniform vec4 uPuffs[28]; // xy = moving centre, z = expansion radius, w = age / lifetime
/* FLOW_NOISE */
vec3 fireColor(float temperature) {
    vec3 red = mix(vec3(.64, .07, .008), vec3(.10, .15, .21), uInk);
    vec3 orange = mix(vec3(1.0, .25, .012), vec3(.42, .44, .36), uInk);
    vec3 gold = mix(vec3(1.0, .72, .17), vec3(.93, .76, .36), uInk);
    vec3 color = mix(red, orange, smoothstep(.12, .55, temperature));
    color = mix(color, gold, smoothstep(.56, .88, temperature));
    return mix(color, vec3(1.0, .96, .70), smoothstep(.94, 1.08, temperature));
}
void main() {
    vec2 p = vec2(outTexCoord.x * uSize.x - 36.0, (.5 - outTexCoord.y) * uSize.y);
    float time = uTime * uMotion;
    float edgeFade = (1.0 - smoothstep(uSize.y * .42, uSize.y * .49, abs(p.y))) *
        (1.0 - smoothstep(uFloor - 4.0, uFloor + 3.0, p.y));
    if (uStage < .5) {
        float charge = clamp(uAge / uWind, 0.0, 1.0);
        float r = length(p / vec2(1.0, .8));
        float a = exp(-r * r / (10.0 + charge * 40.0)) * charge;
        if (uPass > .5) a = exp(-r * r / 280.0) * charge * .18;
        gl_FragColor = vec4(fireColor(.85) * a, a) * edgeFade;
        return;
    }
    vec2 flow = vec2(p.x * .012 - time * 2.8, p.y * .019 + time * .7);
    vec2 curl = vec2(noise2(flow + 8.1), noise2(flow + vec2(3.7, 17.8))) - .5;
    vec2 warped = p + curl * vec2(22.0, 37.0) * smoothstep(0.0, 100.0, p.x);
    float density = 0.0, thermal = 0.0, soot = 0.0;
    for (int i = 0; i < 28; i++) {
        vec4 puff = uPuffs[i];
        if (puff.z < .01) continue;
        float age = puff.w;
        float fade = 1.0 - smoothstep(.46, 1.0, age);
        float rise = smoothstep(.32, 1.0, age);
        float r = puff.z;
        vec2 q = (warped - puff.xy) / vec2(r * (1.16 - age * .23), r * (.67 + age * .30));
        float d = dot(q, q);
        if (uPass > .5) {
            density += exp(-d * .8) * fade * .085;
        } else {
            float flame = exp(-d * 2.6) * fade * (1.0 - smoothstep(2.0, 3.5, d));
            density += flame;
            thermal += flame * (1.02 - age * .67);
            if (age > .35) {
                vec2 smokeQ = (p - puff.xy + vec2(0.0, r * rise * .5)) / vec2(r * 1.25, r);
                soot += exp(-dot(smokeQ, smokeQ) * 2.0) * rise * (1.0 - smoothstep(.76, 1.0, age)) * .075;
            }
        }
    }
    if (uPass > .5) {
        float alpha = min(.36, density) * edgeFade;
        gl_FragColor = vec4(mix(vec3(1.0, .30, .025), vec3(.75, .60, .25), uInk) * alpha, alpha);
        return;
    }
    if (density + soot < .003 && !(uEmission > .0 && p.x > -10.0 && p.x < 120.0 && abs(p.y) < 25.0)) {
        gl_FragColor = vec4(0.0); return;
    }
    float turbulence = fbm(flow * 2.2 + curl * 2.0);
    float fine = noise2(flow * 5.3 + curl * 2.0);
    float brokenDensity = density * mix(.14, 1.45, smoothstep(.23, .67, turbulence));
    float alpha = smoothstep(.08, .85, brokenDensity);
    float temperature = thermal / max(density, .001) - .10 + (turbulence - .4) * 1.25 + (fine - .5) * .16;
    vec3 color = fireColor(temperature);
    float nozzle = smoothstep(-2.0, 4.0, p.x) * (1.0 - smoothstep(65.0, 115.0, p.x)) * uEmission;
    nozzle *= 1.0 - smoothstep(.35, 1.3, abs(p.y + sin(p.x * .075 - time * 18.0) * 2.4) / (4.0 + max(0.0, p.x) * .075));
    color = mix(color, fireColor(.84 + fine * .15), nozzle);
    alpha = max(alpha, nozzle * .9);
    float root = exp(-dot(p / vec2(16.0, 9.0), p / vec2(16.0, 9.0))) * uEmission * .7;
    color = mix(color, vec3(1.0, .96, .72), root);
    alpha = max(alpha, root);
    float smoke = min(.36, soot) * (.6 + turbulence * .6) * (1.0 - alpha);
    vec3 smokeColor = mix(vec3(.23, .16, .12), vec3(.12, .16, .21), uInk);
    gl_FragColor = vec4(color * alpha + smokeColor * smoke, alpha + smoke) * edgeFade;
}
