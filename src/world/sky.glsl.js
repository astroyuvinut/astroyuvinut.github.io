export const quad = `
out vec2 vUv;
void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`

export const sky = `
precision highp float;
precision highp sampler3D;
in vec2 vUv;
out vec4 outColor;
uniform vec2 uTan;
uniform vec2 uShift;
uniform mat3 uCam;
uniform mat3 uSite;
uniform vec3 uSun;
uniform float uH;
uniform float uTime;
uniform float uMaps;
uniform float uCover;
uniform int uSteps;
uniform sampler2D uDay;
uniform sampler2D uMask;
uniform sampler3D uNoise;

const float R = 6371.;
const float TOP = 90.;
const float PI = 3.14159265;
const vec3 BR = vec3(5.8, 13.5, 33.1) * 1e-3;
const vec3 OZ = vec3(1.2, 3.5, .16) * 1e-3;
const float BM = 3.2e-3;
const float LOW = 1.15;
const float HIGH = 2.75;

float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }

float chapman(float x, float c) {
  float k = sqrt(1.5707963 * x);
  if (c >= 0.) return k / ((k - 1.) * c + 1.);
  float x0 = sqrt(max(0., 1. - c * c)) * x;
  return 2. * sqrt(1.5707963 * x0) * exp(min(x - x0, 60.)) - k / ((1. - k) * c + 1.);
}

vec3 sunlight(float a, float c) {
  float r = R + a;
  float dr = 8. * exp(-a / 8.) * chapman(r / 8., c);
  float dm = 1.2 * exp(-a / 1.2) * chapman(r / 1.2, c);
  return exp(-min((BR + OZ) * dr + BM * 1.1 * dm, vec3(80.)));
}

float altitude(float h, float mu, float t) {
  float q = h * (2. * R + h) + 2. * t * (R + h) * mu + t * t;
  return q / (sqrt(max(0., R * R + q)) + R);
}

vec2 shell(float h, vec3 d, float s) {
  float b = (R + h) * d.y;
  float disc;
  if (h < 3000.) disc = b * b - (h - s) * (2. * R + h + s);
  else disc = (R + s) * (R + s) - (R + h) * (R + h) * dot(d.xz, d.xz);
  if (disc < 0.) return vec2(1., -1.);
  float q = sqrt(disc);
  if (h < 3000.) {
    float c = (h - s) * (2. * R + h + s);
    if (b < 0.) return vec2(c / (-b + q), -b + q);
    return vec2(-b - q, c / (-b - q));
  }
  return vec2(-b - q, -b + q);
}

vec3 scatter(float h, vec3 d, float t0, float t1, int n, float jitter, out vec3 trans) {
  float mu = d.y;
  float cosT = dot(d, uSun);
  float pr = .0596831 * (1. + cosT * cosT);
  float g = .78;
  float pm = .1193662 * ((1. - g * g) * (1. + cosT * cosT)) / ((2. + g * g) * pow(max(1e-4, 1. + g * g - 2. * g * cosT), 1.5));
  float bend = mix(2.4, 1., smoothstep(5., 120., h));
  vec3 sum = vec3(0.);
  vec3 depth = vec3(0.);
  float last = 0.;
  for (int i = 0; i < n; i++) {
    float f1 = pow(float(i + 1) / float(n), bend);
    float f0 = pow(float(i) / float(n), bend);
    float t = t0 + (t1 - t0) * mix(f0, f1, jitter);
    float ds = (t1 - t0) * (f1 - f0);
    float a = max(0., altitude(h, mu, t));
    float cs = clamp((dot(uSun, vec3(0., R + h, 0.)) + dot(uSun, d) * t) / (R + a), -1., 1.);
    float dr = exp(-a / 8.) * ds;
    float dm = exp(-a / 1.2) * ds;
    vec3 step = (BR + OZ) * dr + BM * 1.1 * dm;
    vec3 seen = exp(-(depth + step * .5));
    vec3 lit = sunlight(a, cs);
    vec3 fill = vec3(.055, .07, .1) * smoothstep(-.12, .25, cs);
    sum += seen * ((BR * dr * pr + BM * dm * pm) * lit + (BR * dr + BM * dm * .4) * fill * .55);
    depth += step;
  }
  trans = exp(-depth);
  return sum * 22.;
}

float atlas(vec2 m, vec2 tile) { return texture(uMask, (clamp(m, .001, .999) + tile) * .5).r; }

float cloudBase(vec2 p) {
  return textureLod(uNoise, vec3(p * .021, .13), 0.).r * .62 + textureLod(uNoise, vec3(p * .067, .41), 0.).r * .38;
}

float cloud(vec3 p, float a, bool fine) {
  float k = (a - LOW) / (HIGH - LOW);
  if (k < 0. || k > 1.) return 0.;
  float cover = cloudBase(p.xz + vec2(uTime * .006, 0.));
  float body = smoothstep(0., .16, k) * smoothstep(1., .35, k);
  float d = cover - mix(.5, .4, body) + uCover;
  d = d * 3.4 * body - k * .12;
  if (d <= 0.) return 0.;
  if (fine) {
    vec3 q = p * vec3(.62, .8, .62) + vec3(uTime * .004, 0., 0.);
    float e = texture(uNoise, q * .55).g * .6 + texture(uNoise, q * 1.7).g * .4;
    d -= (1. - e) * .42 * (1.2 - body * .5);
  }
  return clamp(d * 2.2, 0., 1.);
}

vec4 clouds(float h, vec3 d, float limit, vec3 back, float jitter) {
  vec2 hi = shell(h, d, HIGH);
  vec2 lo = shell(h, d, LOW);
  float t0, t1;
  if (h > HIGH) {
    if (hi.y < hi.x || hi.x < 0.) return vec4(0.);
    t0 = hi.x;
    t1 = lo.y >= lo.x && lo.x > 0. ? lo.x : hi.y;
  } else if (h < LOW) {
    t0 = lo.y;
    t1 = hi.y;
  } else {
    t0 = 0.;
    t1 = lo.y >= lo.x && lo.x > 0. ? lo.x : hi.y;
  }
  t1 = min(t1, limit);
  if (t0 > 260. || t1 <= t0) return vec4(0.);
  t1 = min(t1, t0 + 70.);
  float cosT = dot(d, uSun);
  float phase = mix(.6, 1., .5 + .5 * cosT) * .2 + .3 * pow(max(0., cosT), 9.) * .5 + .55 * pow(max(0., cosT), 60.) * .4;
  vec3 warm = sunlight(HIGH, uSun.y) * 22.;
  float up = smoothstep(-.06, .4, uSun.y);
  vec3 ambient = mix(vec3(.1, .13, .24), vec3(.62, .8, 1.12), up) * mix(.09, 1., smoothstep(-.12, .03, uSun.y));
  float t = t0;
  float alpha = 1.;
  vec3 col = vec3(0.);
  float near = 0.;
  float weight = 0.;
  for (int i = 0; i < uSteps; i++) {
    float ds = max(.075, t * .021) * (42. / float(uSteps));
    float s = t + ds * jitter;
    if (s > t1 || alpha < .02) break;
    float a = altitude(h, d.y, s);
    vec3 p = vec3(d.x * s, a, d.z * s) ;
    float den = cloud(p, a, s < 60.);
    if (den > .003) {
      float shade = cloud(p + uSun * .16, a + uSun.y * .16 + .02, false) + cloud(p + uSun * .45, a + uSun.y * .45 + .04, false) * 1.8;
      float k = clamp((a - LOW) / (HIGH - LOW), 0., 1.);
      float beer = exp(-shade * 1.05) * .8 + .2 * exp(-shade * .22);
      vec3 lit = warm * phase * beer * (1. - .45 * exp(-den * 5.)) + ambient * (.42 + .85 * k);
      float o = 1. - exp(-den * ds * 9.);
      col += lit * o * alpha;
      near += s * o * alpha;
      weight += o * alpha;
      alpha *= 1. - o;
    }
    t += ds;
  }
  if (weight < .001) return vec4(0.);
  near /= weight;
  float air = exp(-near / 75.);
  float a = 1. - alpha;
  vec3 c = mix(back, col / weight, air);
  return vec4(c, a * smoothstep(300., 90., near));
}

vec4 waves(vec2 p, float t, float tilt) {
  float foot = max(.00012, t * .00095 / sqrt(tilt + .002));
  p += (vec2(textureLod(uNoise, vec3(p * .55, .23), 0.).r, textureLod(uNoise, vec3(p * .55, .71), 0.).r) - .5) * .16;
  vec2 n = vec2(0.);
  float lost = 0.;
  float crest = 0.;
  float total = 0.;
  float k = 62.;
  float turn = .35;
  float steep = .115;
  for (int i = 0; i < 14; i++) {
    float a = turn + sin(float(i) * 2.399) * (.5 + float(i) * .055);
    vec2 dir = vec2(cos(a), sin(a));
    float keep = 1. - smoothstep(.22, 1.15, foot * k);
    if (keep > .01) {
      float x = dot(dir, p) * k + sqrt(.00981 * k) * uTime + float(i) * 1.7;
      float w = exp(sin(x) - 1.);
      float dx = w * cos(x);
      n += dir * dx * steep * keep;
      p -= dir * dx / k * .32;
      crest += (w - .47) * steep * keep;
      total += steep;
    }
    lost += steep * steep * .16 * (1. - keep * keep);
    k *= 1.62;
    steep *= .955;
  }
  float gust = textureLod(uNoise, vec3(p * 1.3 + uTime * .002, .6), 0.).r;
  float calm = .62 + gust * .7;
  return vec4(n * calm, lost, crest / max(total, .001) * calm);
}

void main() {
  vec2 ndc = vUv * 2. - 1.;
  vec3 d = normalize(uCam * vec3((ndc - uShift) * uTan, 1.));
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  vec2 air = shell(uH, d, TOP);
  if (air.y < air.x || air.y < 0.) { outColor = vec4(0., 0., 0., 1.); return; }
  vec2 ground = shell(uH, d, 0.);
  bool hit = ground.y > ground.x && ground.x > 0.;
  float t0 = max(0., air.x);
  float t1 = hit ? ground.x : air.y;
  vec3 trans;
  vec3 col = scatter(uH, d, t0, t1, 15, .5, trans);
  float space = 1.;

  if (hit) {
    space = 0.;
    float t = ground.x;
    vec3 n = normalize(vec3(0., R + uH, 0.) + d * t);
    float day = dot(n, uSun);
    vec3 sunCol = sunlight(0., day) * 22.;
    vec3 surface;
    float water = 1.;
    vec3 land = vec3(0.);
    float glow = 0.;
    float veil = 0.;
    if (uMaps > 0.) {
      vec3 w = uSite * n;
      vec2 m = vec2(atan(w.x, w.z) / PI, asin(clamp(w.y, -1., 1.)) / PI + .5);
      if (m.x < 0. || m.x > 1.) m.x = m.x < 0. ? max(m.x, 0.) : 1.;
      vec3 mask = vec3(atlas(m, vec2(0., 1.)), atlas(m, vec2(1., 1.)), atlas(m, vec2(0.)));
      water = mix(1., smoothstep(.35, .65, mask.b), uMaps);
      land = pow(texture(uDay, m).rgb, vec3(2.1));
      glow = pow(mask.r, 1.35) * uMaps * smoothstep(40., 300., uH);
      veil = mask.g * uMaps * smoothstep(60., 900., uH);
      float grain = texture(uNoise, n * 21.).g * .6 + texture(uNoise, n * 57.).g * .4;
      veil = smoothstep(.1, .85, veil * (.7 + grain * .6));
    }
    float low = 1. - smoothstep(1.2, 9., uH);
    vec4 sl = low > 0. ? waves(d.xz * t, t, abs(d.y)) : vec4(0., 0., .12, 0.);
    vec3 wn = normalize(n + vec3(-sl.x, 0., -sl.y) * low);
    if (dot(wn, -d) < .01) wn = normalize(wn - d * (.01 + dot(wn, d)));
    float rough = sqrt(.0016 + mix(.03, sl.z, low));
    rough = mix(rough, .3, smoothstep(30., 900., uH));
    vec3 half_ = normalize(uSun - d);
    float spec = pow(max(0., dot(wn, half_)), 2. / (rough * rough)) / (rough * rough) * .1 * mix(1., .056, smoothstep(60., 1500., uH));
    float fres = .02 + .98 * pow(1. - max(0., dot(wn, -d)), 5.);
    fres = mix(fres, min(fres, .5), smoothstep(.02, 20., t));
    vec3 deep = mix(vec3(.003, .014, .024), vec3(.006, .034, .046), smoothstep(.0, .35, uSun.y));
    vec3 sea = deep * (.4 + sunCol * max(0., day) * .3);
    if (uH < 60.) {
      float through = max(0., sl.w + .12) * pow(max(0., dot(d.xz, uSun.xz)), 2.);
      sea += vec3(.012, .085, .075) * sunCol * through * .16 * low * smoothstep(-.02, .1, day);
      vec3 r = reflect(d, wn);
      r.y = abs(r.y) + .006;
      r = normalize(r);
      vec2 out_ = shell(.001, r, TOP);
      vec3 ignore;
      vec3 mirror = scatter(.001, r, 0., out_.y, 5, .4, ignore);
      float reach = shell(.001, r, 1.9).y;
      float cover = smoothstep(.47, .66, cloudBase(r.xz * reach + vec2(uTime * .006, 0.)) + uCover) * exp(-reach / 60.);
      vec3 under = sunlight(HIGH, uSun.y) * 22. * (.05 + .2 * pow(max(0., dot(r, uSun)), 6.)) + vec3(.3, .38, .55) * smoothstep(-.12, .2, uSun.y) * .5;
      mirror = mix(mirror, under, cover * .8);
      sea = mix(sea, mirror, fres);
      float lace = texture(uNoise, vec3(d.xz * t * 42., uTime * .05)).g * .6 + texture(uNoise, vec3(d.xz * t * 130., uTime * .09)).g * .4;
      float foam = smoothstep(.2, .42, sl.w + (lace - .5) * .34) * low * smoothstep(1.2, .1, t);
      sea = mix(sea, sunCol * .035 + vec3(.24, .29, .4) * smoothstep(-.14, .2, uSun.y) * 1.5, foam * .55);
    }
    sea += sunCol * spec * max(.05, fres) * smoothstep(-.03, .02, day);
    vec3 ground_ = land * vec3(1.12, 1., .84) * (sunCol * max(0., day) * .62 + vec3(.2, .25, .3) * .2 * smoothstep(-.1, .3, day));
    surface = mix(ground_, sea, water);
    vec3 top = sunlight(6., day) * 22. * max(0., day * .92 + .05) * .15 + vec3(.2, .27, .4) * .3 * smoothstep(-.12, .25, day);
    surface = mix(surface, top, veil * .92);
    surface += vec3(1., .56, .22) * glow * 3.2 * smoothstep(.1, -.08, day) * (1. - veil * .7);
    col += surface * trans;
  } else {
    float c = dot(d, uSun);
    float disc = smoothstep(.99992, .99997, c);
    vec3 halo = vec3(1., .72, .45) * (pow(max(0., c), 1800.) * .9 + pow(max(0., c), 160.) * .07);
    col += (disc * 60. + halo * 5.) * trans * smoothstep(120000., 60000., uH);
    space = clamp(1. - dot(1. - trans, vec3(.5)) * .8, 0., 1.);
  }

  if (uH < 90.) {
    vec4 c = clouds(uH, d, hit ? ground.x : 1e6, col, jitter);
    c.a *= 1. - smoothstep(45., 90., uH);
    col = mix(col, c.rgb, c.a);
    space *= 1. - c.a;
  }
  outColor = vec4(max(col, 0.), space);
}`

export const tone = `
vec3 tone(vec3 x) {
  x = max(vec3(0.), x);
  x = mix(vec3(dot(x, vec3(.2126, .7152, .0722))), x, 1.06);
  x = (x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14);
  return pow(clamp(x, 0., 1.), vec3(1. / 2.2));
}`

export const finish = `
precision highp float;
precision highp sampler3D;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uSky;
uniform sampler3D uNoise;
uniform vec2 uPart;
uniform vec2 uTan;
uniform vec2 uShift;
uniform vec2 uSize;
uniform mat3 uCam;
uniform float uExpo;
uniform float uStars;
uniform float uTime;
uniform float uLimb;
uniform float uLeft;
uniform float uFoot;
uniform float uWide;
uniform float uSoft;
uniform float uHigh;
${tone}
float hash(vec3 p) { p = fract(p * vec3(.1031, .103, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
vec3 stars(vec3 d) {
  vec3 sum = vec3(0.);
  for (int l = 0; l < 2; l++) {
    float s = l == 0 ? 80. : 190.;
    vec3 q = d * s;
    vec3 id = floor(q);
    float h = hash(id + float(l) * 17.);
    if (h > (l == 0 ? .993 : .99)) {
      vec3 at = normalize(id + .5 + (vec3(hash(id + 3.), hash(id + 7.), hash(id + 11.)) - .5) * .5);
      float px = length(cross(d, at)) * uSize.y / (2. * uTan.y);
      float m = fract(h * 713.7);
      float b = pow(m, 6.) * 1.6 + .07;
      sum += mix(vec3(1., .78, .6), vec3(.68, .82, 1.), fract(h * 331.)) * b * smoothstep(.75 + pow(m, 6.) * .8, .0, px * 720. / uSize.y);
    }
  }
  return sum;
}
void main() {
  vec4 s = texture(uSky, vUv * uPart);
  vec2 ndc = vUv * 2. - 1.;
  vec3 d = normalize(uCam * vec3((ndc - uShift) * uTan, 1.));
  if (uSoft > 0. && (d.y > .002 || uHigh > .5)) {
    vec2 px = 1.2 / vec2(textureSize(uSky, 0));
    vec2 top = uPart - px;
    vec2 at = vUv * uPart;
    vec3 blur = texture(uSky, min(at + px * vec2(.9, .4), top)).rgb + texture(uSky, min(at + px * vec2(-.4, .9), top)).rgb + texture(uSky, min(at + px * vec2(-.9, -.4), top)).rgb + texture(uSky, min(at + px * vec2(.4, -.9), top)).rgb;
    s.rgb = mix(s.rgb, (blur + s.rgb) / 5., uSoft);
  }
  vec3 col = s.rgb * uExpo;
  if (uStars > 0. && s.a > .02) col += stars(d) * s.a * uStars * exp(-dot(col, vec3(1.)) * 9.);
  col *= 1. - uLeft * mix(.75, smoothstep(.68, .02, vUv.x), uWide);
  col *= 1. - uFoot * smoothstep(mix(.52, .34, uWide), mix(.4, .19, uWide), vUv.y);
  col = tone(col);
  if (uLimb > 0.) {
    float asp = uSize.x / uSize.y;
    vec2 p = vec2((vUv.x - .5) * asp, vUv.y);
    float rad = 2.6;
    float edge = mix(-.12, 1.75, uLimb);
    vec2 c = vec2(0., edge - rad);
    float r = length(p - c);
    float q = r / rad;
    vec2 g = (p - c) * .8;
    g += (vec2(texture(uNoise, vec3(g * .7, .2)).r, texture(uNoise, vec3(g * .7, .7)).r) - .5) * .5;
    float cell = texture(uNoise, vec3(g * .55, uTime * .006)).r * .6 + texture(uNoise, vec3(g.yx * 1.37 + .3, uTime * .01)).r * .4;
    float fine = texture(uNoise, vec3(mat2(.8, .6, -.6, .8) * g * 4.3, uTime * .02)).g;
    vec3 face = mix(vec3(.98, .335, .085), vec3(1., .44, .14), smoothstep(.25, .8, cell * .7 + fine * .3));
    float mu = sqrt(max(0., 1. - q * q));
    face = mix(vec3(.8, .16, .02), face, smoothstep(0., .34, mu));
    float inside = smoothstep(1.2 / uSize.y, -1.2 / uSize.y, r - rad);
    float ang = atan(p.x - c.x, p.y - c.y);
    float flame = texture(uNoise, vec3(ang * 5., (r - rad) * 1.6 - uTime * .012, .3)).r;
    float cor = exp(-max(0., r - rad) * 5.5) * (.3 + flame * .55);
    col += vec3(1., .36, .1) * cor * smoothstep(0., .1, uLimb);
    col = mix(col, face, inside);
  }
  col += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.;
  outColor = vec4(col, 1.);
}`
