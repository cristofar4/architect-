/* GLSL for the model. Light = baked skylight + baked lamps + a live sun with real shadows. */
const NOISE = /* glsl */ `
float h11(float p){ p = fract(p * .1031); p *= p + 33.33; return fract(p * (p + p)); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1)), f.x), f.y); }
`
const TONE = /* glsl */ `
vec3 tone(vec3 v){
  v *= uExpo;
  v = mat3(.842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772, .0784336, .0792237451477643, .0791661274605434, .879142973793104) * v;
  v = (clamp(log2(max(v, 1e-6)), -12.47393, 4.026069) + 12.47393) / 16.5;
  vec3 a = v * v, b = a * a; v = 15.5 * b * a - 40.14 * b * v + 31.96 * b - 6.868 * a * v + .4298 * a + .1191 * v - .00232;
  float l = dot(v, vec3(.2126, .7152, .0722)); v = pow(max(v, 0.), vec3(1.22)); v = l * .0 + mix(vec3(dot(v, vec3(.2126, .7152, .0722))), v, 1.32);
  v = mat3(1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417, -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116) * v;
  return clamp(v, 0., 1.);
}`
const SHADOW = /* glsl */ `
uniform highp sampler2DShadow uShadow; uniform mat4 uSunVP; uniform float uShadowPx, uBias;
float shade(vec3 w, vec3 n, float soft){
  float k = 1. - clamp(dot(n, uSunDir), 0., 1.);
  vec4 q = uSunVP * vec4(w + n * (.035 + .09 * k), 1.); vec3 c = q.xyz * .5 + .5;
  if (c.x < 0. || c.y < 0. || c.x > 1. || c.y > 1.) return 1.; c.z = min(c.z, .99999);
  float a = 6.2831 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), s = 0.;
  for (int i = 0; i < TAPS; i++){ float r = sqrt((float(i) + .5) / float(TAPS)), t = float(i) * 2.39996 + a; s += texture(uShadow, vec3(c.xy + vec2(cos(t), sin(t)) * r * uShadowPx * soft, c.z - uBias)); }
  return s / float(TAPS);
}`
const COMMON = /* glsl */ `
uniform vec3 uSunDir, uSun, uAmb, uTop, uLow; uniform float uLamp, uExpo, uTime, uNight; uniform vec2 uRes;
vec3 lampTint(float l){ return mix(vec3(1., .36, .1), vec3(1., .69, .38), smoothstep(0., 1.6, l)); }
vec3 toLin(vec3 c){ return pow(c, vec3(2.2)); }
`

export const houseVS = /* glsl */ `
in vec4 aPos; in vec4 aNor; in vec2 aUv; in vec4 aLit;
uniform vec3 uLo, uHi; uniform vec4 uPal[PALN];
out vec3 vW, vL, vN; out vec2 vUv; out vec4 vLit; flat out vec4 vPal; flat out float vShell;
void main(){
  vec3 p = mix(uLo, uHi, aPos.xyz); vL = p; vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * aNor.xyz); vUv = aUv; vLit = aLit; vPal = uPal[int(aPos.w * 65535. + .5)]; vShell = aNor.w > .001 ? 1. : 0.;
  gl_Position = projectionMatrix * viewMatrix * w;
}`
export const houseFS = /* glsl */ `
precision highp float;
in vec3 vW, vL, vN; in vec2 vUv; in vec4 vLit; flat in vec4 vPal; flat in float vShell; out vec4 o;
uniform sampler2D uDay, uOpenT, uLampT; uniform float uOpen, uBuild, uClay, uGlow; uniform vec3 uLo, uHi, uMarkSize, uMarkCol; uniform vec4 uLens, uMark; uniform float uMono;
${COMMON}${NOISE}${SHADOW}${TONE}
void main(){
  // rising from the drawing: everything above the build line is still only a line
  float edge = (vL.y - uLo.y) / (uHi.y - uLo.y) + (vn(vL.xz * 1.3 + vL.y) - .5) * .18, cut = uBuild * 1.24 - .1;
  if (uBuild < .999 && edge > cut) discard;
  float lens = 0.;
  if (uLens.w > .001){ float d = distance(gl_FragCoord.xy, uLens.xy) / uLens.z; lens = (1. - smoothstep(.96, 1., d)) * uLens.w; if (vShell > .5 && lens > .5) discard; }
  vec3 n = normalize(vN), alb = vPal.rgb; int id = int(vPal.a + .5);
  float day = vLit.r, opn = vLit.g, lmp = vLit.b;
  if (vLit.a > .5){ day = texture(uDay, vUv).r; opn = texture(uOpenT, vUv).r; lmp = texture(uLampT, vUv).r; }
  float sky = mix(day * day, opn * opn, max(uOpen, lens * .8)) * 1.15; lmp = lmp * lmp * 6.;
  // surfaces
  if (id == 1){ float up = step(.7, abs(n.y)); vec2 g = up > .5 ? vL.xz : vec2(vL.x + vL.z, vL.y * .16); float b = floor(g.y / (up > .5 ? .2 : 9.)); alb *= .93 + .12 * h11(b + 3.) + .06 * (vn(vec2(g.x * (up > .5 ? .9 : 14.) + b * 7., g.y * (up > .5 ? 26. : 1.))) - .5); }
  else if (id == 2) alb *= .95 + .08 * vn(vL.xz * 3. + vL.y * 5.);
  else if (id == 3) alb *= .975 + .04 * vn(vL.xz * 1.7);
  else if (id == 8){ vec2 q = vL.xz - vec2(3.2, 3.2); float r = length(q), i = floor(r / .235), a = atan(q.y, q.x), f = fract(r / .235); float seg = floor((a + h11(i) * 6.28) * (r * .42)), fw = fwidth(r / .235); alb *= (.9 + .16 * h21(vec2(i, seg))) * (1. - .34 * mix(1. - smoothstep(0., .1 + fw, f) * smoothstep(1., .92 - fw, f), .13, smoothstep(.12, .4, fw))); if (abs(vL.y) > 1.) alb = vPal.rgb * (.95 + .06 * h11(floor(vL.x / .16))) * (1. - .25 * (1. - smoothstep(0., .1, fract(vL.x / .16)))); }
  else if (id == 10) alb *= .75 + .5 * vn(vL.xz * 9.);
  alb = mix(alb, vec3(.86, .85, .9), uClay * (id == 6 || id == 7 ? .5 : 1.));
  float sh = uSun.r + uSun.g > .001 ? shade(vW, n, 1.) : 0., ndl = max(dot(n, uSunDir), 0.);
  vec3 amb = uAmb * sky * mix(vec3(.74, .69, 1.04), vec3(1.), smoothstep(.0, .75, sky));
  vec3 lig = amb + uSun * ndl * sh + uSun * sky * .085 * vec3(1., .86, .8);
  lig += lampTint(lmp) * lmp * uLamp * uGlow * (1. + lens * .4);
  vec3 c = alb * lig; vec3 V = normalize(cameraPosition - vW);
  if (id == 6) c = mix(alb * lig, vec3(1., .66, .32) * 5.5, uLamp * uGlow);
  else if (id == 7){
    vec2 q = vL.xz * 1.6; float t = uTime * .5; vec3 wn = normalize(vec3(vn(q + t) - vn(q + vec2(.35, 0.) + t), 3.2, vn(q - t * .8) - vn(q + vec2(0., .35) - t * .8)));
    float fr = .05 + .95 * pow(1. - max(dot(wn, V), 0.), 5.); vec3 r = reflect(-V, wn); vec3 sk = toLin(mix(uLow, uTop, clamp(r.y * 1.4, 0., 1.)));
    c = alb * (amb * .9 + uSun * sh * .25) * (.8 + .5 * vn(q * .7 + t)) + sk * fr * (.35 + .65 * sky) * 1.4 + uSun * sh * pow(max(dot(r, uSunDir), 0.), 420.) * 14.;
    float glow = lmp * uLamp * uGlow; c += (vec3(.20, .26, 1.) * .55 + vec3(.6, .5, 1.) * .2 * vn(q * 2. + t * 2.)) * glow * .9 + sk * fr * uNight * .3;
  } else if (id == 13){ float fr = .04 + .6 * pow(1. - max(dot(n, V), 0.), 4.); c += toLin(uTop) * fr * sky; }
  else if (id == 9) c = mix(c, vPal.rgb * (.55 + .7 * sky), .55);
  if (uBuild < .999) c = mix(c, vec3(1., .34, .14) * 1.6, smoothstep(.035, .0, cut - edge));
  if (uMono > .002) c = mix(c, vec3(dot(c, vec3(.3, .55, .15))) * (id == 6 ? vec3(1.5, 1.1, .7) : vec3(1., 1.02, 1.07)), uMono * (id == 6 ? .3 : 1.));
  if (uMark.w > .002){ vec3 q = abs(vL - uMark.xyz) - uMarkSize; float m = smoothstep(.10, -.02, max(q.x, max(q.y, q.z))) * uMark.w; float l = dot(c, vec3(.3, .6, .1)); c = mix(c, uMarkCol * (.42 + 1.5 * l) , m * .93); }
  o = vec4(tone(c), 1.);
}`
export const depthVS = /* glsl */ `
in vec4 aPos; uniform vec3 uLo, uHi; out vec3 vL; void main(){ vL = mix(uLo, uHi, aPos.xyz); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(vL, 1.); }`
export const depthFS = /* glsl */ `
precision highp float; in vec3 vL; uniform float uBuild; uniform vec3 uLo, uHi; out vec4 o; ${NOISE}
void main(){ float e = (vL.y - uLo.y) / (uHi.y - uLo.y) + (vn(vL.xz * 1.3 + vL.y) - .5) * .18; if (uBuild < .999 && e > uBuild * 1.24 - .1) discard; o = vec4(1.); }`

export const glassVS = /* glsl */ `
in vec3 aPos, aNor; uniform vec3 uLo, uHi; out vec3 vW, vL, vN; void main(){ vL = mix(uLo, uHi, aPos); vec4 w = modelMatrix * vec4(vL, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * aNor); gl_Position = projectionMatrix * viewMatrix * w; }`
export const glassFS = /* glsl */ `
precision highp float; in vec3 vW, vL, vN; out vec4 o; uniform float uBuild, uGlow; uniform vec3 uLo, uHi; uniform vec4 uLens;
${COMMON}${TONE}
void main(){
  if (uBuild < .999 && (vL.y - uLo.y) / (uHi.y - uLo.y) > uBuild * 1.24 - .1) discard;
  if (uLens.w > .5 && distance(gl_FragCoord.xy, uLens.xy) < uLens.z) discard;
  vec3 V = normalize(cameraPosition - vW), n = normalize(vN); if (dot(n, V) < 0.) n = -n;
  float fr = .04 + .96 * pow(1. - max(dot(n, V), 0.), 5.); vec3 r = reflect(-V, n); vec3 sk = mix(uLow, uTop, clamp(r.y * 1.2 + .3, 0., 1.));
  float g = pow(max(dot(r, uSunDir), 0.), 60.); vec3 c = mix(vec3(.56, .5, .92), sk, .55) ; float a = .1 + fr * .62;
  c = mix(c, vec3(1., .72, .42), uLamp * uGlow * .55); a = mix(a, .1 + fr * .35, uLamp * uGlow);
  c += uSun * g * .35; a += g * .5; o = vec4(clamp(c, 0., 1.), clamp(a, 0., .9)) ;
}`

/* drafting lines: thin screen-space quads that are drawn, overshoot the corner and then fade */
export const lineVS = /* glsl */ `
in vec3 position; in vec3 aA, aB; uniform vec3 uLo, uHi; uniform float uDraw, uWide; uniform vec2 uRes; out float vT, vR; out vec3 vW;
float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
void main(){
  vec3 a = mix(uLo, uHi, aA), b = mix(uLo, uHi, aB); float L = length(b - a), r = h(aA + aB); vR = r; vec3 d = (b - a) / max(L, 1e-4), e = d * min(.22, L * .12) * (.4 + r); a -= e; b += e;
  float s = (a.y - uLo.y) / (uHi.y - uLo.y) * .45 + r * .25, k = clamp((uDraw - s) / .3, 0., 1.); k = 1. - pow(1. - k, 3.); b = mix(a, b, k);
  vec4 wa = modelMatrix * vec4(a, 1.), wb = modelMatrix * vec4(b, 1.); vec4 A = projectionMatrix * viewMatrix * wa, B = projectionMatrix * viewMatrix * wb; vec2 q = normalize((B.xy / B.w - A.xy / A.w) * uRes + 1e-5), nn = vec2(-q.y, q.x);
  vec4 c = mix(A, B, position.x); vW = mix(wa.xyz, wb.xyz, position.x); c.xy += nn * position.y * uWide / uRes * c.w * (k > .001 ? 1. : 0.); c.z -= .00035 * c.w; vT = position.x; gl_Position = c;
}`
export const lineFS = /* glsl */ `
precision highp float; in float vT, vR; in vec3 vW; out vec4 o; uniform vec4 uCol; uniform vec4 uLens; uniform float uLensA;
void main(){ float a = uCol.a * (.55 + .45 * vR); if (uLens.w > .001) a = mix(a, max(a, uLensA * (.4 + .6 * vR)), step(distance(gl_FragCoord.xy, uLens.xy), uLens.z) * uLens.w); if (a < .004) discard; o = vec4(uCol.rgb, a); }`

/* leaves: one instanced quad each, they grow, they sway, some let go */
const LEAF = /* glsl */ `
in vec3 position; in vec3 iPos, iNor; in vec4 iMisc; uniform vec3 uLo, uHi; uniform float uTime, uGrow, uWind, uBlow; out float vK, vD, vH; out vec3 vN, vW;
vec3 leaf(out vec3 n){
  vec3 c = mix(uLo, uHi, iPos); n = normalize(iNor); float rot = iMisc.x * 6.2832, s = .15 + .2 * iMisc.y, k = iMisc.z; vK = k; vD = iMisc.w * 1.2; vH = iPos.y;
  float g = clamp(uGrow * 1.7 - k * .45 - iPos.y * .25, 0., 1.); g = 1. - pow(1. - g, 3.) * (1. - 2.2 * g); s *= max(g, 0.);
  float t = uTime * (1.1 + k) + k * 40., w = uWind; vec3 sway = vec3(sin(t + c.y), .4 * sin(t * 1.7 + c.x), cos(t * .8 + c.z)) * .035 * w * (.5 + iPos.y);
  float a = sin(t * 1.6 + c.x * 2.) * .22 * w; rot += a; n = normalize(n + sway * 6.);
  vec3 u = normalize(cross(n, vec3(.3, .93, -.2))), v = cross(n, u); vec3 U = u * cos(rot) + v * sin(rot), W = v * cos(rot) - u * sin(rot);
  float b = clamp(uBlow * 1.9 - (1. - iPos.y) * .5 - k * .4, 0., 1.); c += b * b * vec3(14. + 16. * k, 6. * sin(k * 30.) + 3., 10. + 12. * fract(k * 7.)) + b * vec3(sin(t * 2.), cos(t * 1.6), sin(t * 1.3)) * 1.1; s *= 1. - .15 * b;
  return c + sway + (U * position.x + W * position.y + n * position.z) * s * 1.28;
}`
export const leafVS = LEAF + /* glsl */ `void main(){ vec3 n; vec4 w = modelMatrix * vec4(leaf(n), 1.); vN = n; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`
export const leafDepthFS = `precision highp float; out vec4 o; void main(){ o = vec4(1.); }`
export const leafFS = /* glsl */ `
precision highp float; in float vK, vD, vH; in vec3 vN, vW; out vec4 o; uniform vec3 uLeaf[6]; uniform float uClay, uMono;
${COMMON}${SHADOW}${TONE}
void main(){
  vec3 n = normalize(vN), V = normalize(cameraPosition - vW); if (dot(n, V) < 0.) n = -n; float f = vK * vK * 6.; int i = int(min(f, 5.)); vec3 alb = mix(uLeaf[i], vec3(.86, .85, .9), uClay * .92);
  float s = dot(n, uSunDir), sh = uSun.r > .001 ? shade(vW, uSunDir, 1.6) : 0.; float inside = smoothstep(.25, 1.05, vD);
  vec3 lig = uAmb * mix(.42, 1.02, inside) * (.8 + .2 * n.y) + uSun * sh * (max(s, 0.) * .85 + max(-s, 0.) * .5 + .12);
  lig += vec3(1., .5, .2) * uLamp * mix(1.7, .28, smoothstep(0., .8, vH)) * (.55 + .45 * max(-n.y, 0.)) * mix(1.25, .7, inside);
  vec3 c = alb * lig; c = mix(c, vec3(dot(c, vec3(.3, .55, .15))) * vec3(1., 1.02, 1.07), uMono); o = vec4(tone(c), 1.);
}`

/* the table the model stands on: only shadow, contact and a fine setting-out grid over the backdrop */
export const floorVS = /* glsl */ `in vec3 position; out vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`
export const floorFS = /* glsl */ `
precision highp float; in vec3 vW; out vec4 o; uniform float uGrid, uGlow, uHalo; uniform vec4 uCol, uShade;
${COMMON}${SHADOW}
float line(float x, float w){ float f = abs(fract(x - .5) - .5) / fwidth(x); return 1. - smoothstep(w, w + 1., f); }
void main(){
  vec2 q = vW.xz - vec2(.7, .9); float r = length(q), d = r - 14.5; float sh = uSun.r > .001 ? shade(vW, vec3(0., 1., 0.), 2.2) : 1.; float up = clamp(uSunDir.y * 3., 0., 1.);
  float ao = .42 * exp(-max(d, 0.) * .55) + .16 * exp(-max(d, 0.) * .14); ao *= uHalo; float dark = 1. - (1. - ao) * mix(1., mix(.70, 1., sh), up * uHalo);
  float g = max(line(vW.x / 4., .1), line(vW.z / 4., .1)) * .5 + max(line(vW.x / 20., .3), line(vW.z / 20., .3)) * .5; g *= uGrid * exp(-r * .026) * smoothstep(0., 5., d);
  vec3 tint = mix(vec3(.24, .18, .46), vec3(.05, .03, .13), uNight); tint = mix(tint, uShade.rgb, uShade.w); vec4 c = vec4(tint, dark * .86); c = mix(c, vec4(uCol.rgb, 1.), g * uCol.a);
  float warm = uLamp * uGlow * .5 * exp(-max(d, 0.) * .42); c.rgb = mix(c.rgb, vec3(1., .6, .34), warm * .7); c.a = max(c.a, warm * .4); c.a *= exp(-max(r - 42., 0.) * .05); o = c;
}`

/* plain vertex-coloured things that move: residents, letters */
export const bodyVS = /* glsl */ `
in vec3 position, normal; in vec4 color; out vec3 vN, vW; out vec4 vC; out float vY; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vY = position.y; vN = normalize(mat3(modelMatrix) * normal); vC = color; gl_Position = projectionMatrix * viewMatrix * w; }`
export const bodyFS = /* glsl */ `
precision highp float; in vec3 vN, vW; in vec4 vC; in float vY; out vec4 o; uniform float uGlow, uGround, uTall, uClay, uClip;
${COMMON}${SHADOW}${TONE}
void main(){ if (vW.y < uClip) discard; vec3 n = normalize(vN); vec3 alb = mix(vC.rgb, vec3(.86, .85, .9), uClay); float sh = uSun.r > .001 ? (uGround > .5 ? shade(vW, n, 1.) : 1.) : 0., ao = mix(.45, 1., smoothstep(0., uTall, vY)); vec3 lig = uAmb * ao * (.72 + .28 * n.y) + uSun * max(dot(n, uSunDir), 0.) * sh + uSun * .06;
  lig += vec3(1., .55, .25) * uLamp * uGlow * .55 * (.6 + .4 * n.x); vec3 c = alb * lig; if (vC.a < .5) c = mix(vec3(.02, .015, .05), vec3(1., .62, .26) * 4., uLamp); o = vec4(tone(c), 1.); }`

/* backdrop and final picture */
export const quadVS = /* glsl */ `in vec3 position; out vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }`
export const backFS = /* glsl */ `
precision highp float; in vec2 vUv; out vec4 o; uniform vec3 uTop, uLow; uniform vec4 uHaze, uFoot; uniform float uStars, uTime; ${NOISE}
void main(){ float t = smoothstep(-.05, 1.05, vUv.y); vec3 c = mix(uLow, uTop, t); c = mix(c, uFoot.rgb, uFoot.a * smoothstep(.52, -.02, vUv.y - .10 * (vUv.x - .5))); float d = distance(vUv * vec2(1.5, 1.), uHaze.xy * vec2(1.5, 1.)); c += uHaze.w * vec3(1., .62, .42) * exp(-d * d * 7.) * .34;
  if (uStars > .01){ vec2 g = vUv * vec2(150., 90.), i = floor(g); float r = h21(i); if (r > .986){ vec2 p = fract(g) - .5 - (vec2(h21(i + 7.), h21(i + 3.)) - .5) * .5; c += uStars * smoothstep(.11, .0, length(p)) * (.35 + .4 * sin(uTime * (1. + r * 3.) + r * 90.)) * smoothstep(.35, .8, vUv.y); } }
  o = vec4(c, 1.); }`
export const blurFS = /* glsl */ `
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uDir;
void main(){ vec4 c = texture(uT, vUv) * .1964825501511404; c += (texture(uT, vUv + uDir * 1.411764705882353) + texture(uT, vUv - uDir * 1.411764705882353)) * .2969069646728344; c += (texture(uT, vUv + uDir * 3.2941176470588234) + texture(uT, vUv - uDir * 3.2941176470588234)) * .09447039785044732; c += (texture(uT, vUv + uDir * 5.176470588235294) + texture(uT, vUv - uDir * 5.176470588235294)) * .010381362401148057; o = c; }`
/* The window. A signed-distance shape that can be a peephole, a pane, an arch or a door, with notches that hug whatever sits on its edge. */
export const finalFS = /* glsl */ `
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT, uB; uniform vec2 uRes; uniform vec4 uWin, uRad, uNotch[8], uLens; uniform vec3 uBg; uniform float uFish, uTilt, uFocus, uNotchR, uOut, uTime, uRim, uFade, uDim;
float box(vec2 p, vec2 b, vec4 r){ r.xy = p.x > 0. ? r.yz : r.xw; r.x = p.y > 0. ? r.x : r.y; vec2 q = abs(p) - b + r.x; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r.x; }
float smax(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return max(a, b) + h * h * k * .25; }
vec3 scene(vec2 uv, float bl){ vec3 c = texture(uT, uv).rgb; return bl > .004 ? mix(c, texture(uB, uv).rgb, bl) : c; }
void main(){
  vec2 px = vec2(vUv.x, 1. - vUv.y) * uRes, c = uWin.xy + uWin.zw * .5, h = uWin.zw * .5;
  float d = box((px - c) * vec2(1., -1.), h, uRad);
  for (int i = 0; i < 8; i++){ vec4 n = uNotch[i]; if (n.z > 1.) d = smax(d, -box(px - n.xy - n.zw * .5, n.zw * .5, vec4(uNotchR)), uNotchR * 1.9); }
  float aa = 1. - smoothstep(-.6, .6, d); if (aa <= 0.){ o = vec4(uBg, 1.) * uOut; return; }
  vec2 uv = vUv; float rim = 0.;
  if (uFish > .002){ vec2 q = (px - c) / max(min(h.x, h.y), 1.); float r2 = dot(q, q); vec2 f = q * (1. + uFish * (r2 * .55 + r2 * r2 * .35) - uFish * .32); vec2 s = c + f * min(h.x, h.y); uv = vec2(s.x, uRes.y - s.y) / uRes; rim = uFish * smoothstep(.55, 1.02, sqrt(r2)); }
  if (uLens.w > .001){ vec2 q = gl_FragCoord.xy - uLens.xy; float r = length(q) / uLens.z; if (r < 1.) uv -= q / uRes * (.10 * uLens.w * (1. - r * r)) - q / uRes * smoothstep(.8, 1., r) * .06 * uLens.w; }
  float bl = uTilt * smoothstep(.16, .62, abs(vUv.y - uFocus)); vec3 col;
  if (rim > .01){ vec2 k = (uv - .5) * rim * .014; col = vec3(scene(uv + k, bl).r, scene(uv, bl).g, scene(uv - k, bl).b); col *= 1. - rim * .62; col += vec3(.16, .2, .55) * rim * rim * .22; } else col = scene(uv, bl);
  if (uLens.w > .001){ float r = distance(gl_FragCoord.xy, uLens.xy); float e = smoothstep(2.2, .6, abs(r - uLens.z)); col = mix(col, vec3(1.), e * .9 * uLens.w); }
  float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5; col += g / 255. * 1.6;
  col = mix(col, col * (1. - .16 * uRim), smoothstep(-26., 0., d) * .55 * uRim); col += uRim * .25 * smoothstep(1.4, .2, abs(d + 1.4));
  col = mix(col, vec3(.075, .055, .16) + col * .22, uDim); col = mix(uBg, col, uFade); o = vec4(mix(uBg * uOut, col, aa), mix(uOut, 1., aa));
}`

export const bodyDepthFS = /* glsl */ `
precision highp float; in vec3 vN, vW; in vec4 vC; in float vY; uniform float uClip; out vec4 o; void main(){ if (vW.y < uClip) discard; o = vec4(1.); }`
