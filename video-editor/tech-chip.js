// Work with pictures on the graphics chip: how things move between two pictures, a picture in between that never was filmed, and a larger, clearer picture.
const HEAD = '#version 300 es\nprecision highp float; precision highp sampler2D; in vec2 v; out vec4 o;';
const VERTEX = '#version 300 es\nin vec2 p; out vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
const SHADERS = {
  copy: `${HEAD} uniform sampler2D a; void main(){ o = texture(a, v); }`,
  grey: `${HEAD} uniform sampler2D a; uniform vec2 px; void main(){ vec3 c = vec3(0.); for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) c += texture(a, v + (vec2(x, y) - 1.5) * px * .25).rgb; o = vec4(vec3(dot(c / 16., vec3(.299, .587, .114))), 1.); }`,
  // Looks for the place in b that is like this place in a: around where the coarser picture found it, where the neighbours found theirs, and nowhere at all.
  match: `${HEAD} uniform sampler2D a, b, guess; uniform vec2 px; uniform float wide, first;
    float cost(vec2 f){ float s = 0.; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++){ vec2 q = v + vec2(x, y) * px * 1.5; float d = texture(a, q).r - texture(b, q + f).r; s += min(abs(d), .3); } return s; }
    void main(){ vec2 base = first > .5 ? vec2(0.) : texture(guess, v).xy; vec2 best = base; float low = cost(base);
      if (first < .5) for (int i = 0; i < 5; i++){ vec2 n = i == 4 ? vec2(0.) : texture(guess, v + vec2(i == 0 ? -1. : i == 1 ? 1. : 0., i == 2 ? -1. : i == 3 ? 1. : 0.) * px * 4.).xy; float c = cost(n) + .05; if (c < low){ low = c; best = n; } }
      vec2 mid = best; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++){ vec2 f = mid + vec2(x, y) * px * wide; float c = cost(f) + length(vec2(x, y)) * .035; if (c < low){ low = c; best = f; } }
      o = vec4(best, low / 25., 1.); }`,
  // One movement for what looks like one thing: neighbours with the same light count, wild ones do not.
  calm: `${HEAD} uniform sampler2D a, guess; uniform vec2 px; void main(){ float g = texture(a, v).r; vec4 sum = vec4(0.); float all = 0.; vec2 mean = vec2(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) mean += texture(guess, v + vec2(x, y) * px * 2.).xy / 9.;
      for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++){ vec2 q = v + vec2(x, y) * px; vec4 f = texture(guess, q); float w = exp(-abs(texture(a, q).r - g) * 14. - f.z * 22. - length((f.xy - mean) / px) * .12 - float(x * x + y * y) * .12) + 1e-5; sum += f * w; all += w; } o = sum / all; }`,
  between: `${HEAD} uniform sampler2D a, b, go, back; uniform float t; void main(){ vec2 f = texture(go, v).xy, g = texture(back, v).xy;
      vec2 fa = -(1. - t) * t * f + t * t * g, fb = (1. - t) * (1. - t) * f - t * (1. - t) * g;
      vec2 pa = v + fa, pb = v + fb; vec3 ca = texture(a, pa).rgb, cb = texture(b, pb).rgb;
      vec2 ga = texture(go, pa).xy, gb = texture(back, pb).xy; float ea = length(ga + texture(back, pa + ga).xy) * 90., eb = length(gb + texture(go, pb + gb).xy) * 90.;
      float wa = (1. - t) * exp(-ea) + 1e-4, wb = t * exp(-eb) + 1e-4;
      if (pa.x < 0. || pa.y < 0. || pa.x > 1. || pa.y > 1.) wa *= .01; if (pb.x < 0. || pb.y < 0. || pb.x > 1. || pb.y > 1.) wb *= .01;
      o = vec4((ca * wa + cb * wb) / (wa + wb), 1.); }`,
  // Takes the grain out of flat places first; edges stay.
  clean: `${HEAD} uniform sampler2D a; uniform vec2 px; uniform float grain; void main(){ vec3 c = texture(a, v).rgb; vec3 s = c; float all = 1.; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++){ if (x == 0 && y == 0) continue; vec3 n = texture(a, v + vec2(x, y) * px).rgb; vec3 d = n - c; float w = exp(-dot(d, d) / (.0006 + grain * grain * .11) - float(x * x + y * y) * .16); s += n * w; all += w; } o = vec4(mix(c, s / all, min(1., grain * 1.6)), 1.); }`,
  // Enlarges along the edges and not across them, so that slanted lines have no steps.
  larger: `${HEAD} uniform sampler2D a; uniform vec2 px; float l(vec2 q){ return dot(texture(a, q).rgb, vec3(.299, .587, .114)); }
    vec4 w4(float x){ float x2 = x * x, x3 = x2 * x; return vec4(-.5 * x3 + x2 - .5 * x, 1.5 * x3 - 2.5 * x2 + 1., -1.5 * x3 + 2. * x2 + .5 * x, .5 * x3 - .5 * x2); }
    vec3 cubic(vec2 q){ vec2 s = q / px - .5; vec2 f = fract(s); vec2 at = (floor(s) + .5) * px; vec4 wx = w4(f.x), wy = w4(f.y); vec3 c = vec3(0.), lo = vec3(1.), hi = vec3(0.); for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++){ vec3 n = texture(a, at + vec2(x - 1, y - 1) * px).rgb; c += n * wx[x] * wy[y]; if (x > 0 && x < 3 && y > 0 && y < 3){ lo = min(lo, n); hi = max(hi, n); } } return clamp(c, lo - .03, hi + .03); }
    void main(){ vec2 g = vec2(l(v + vec2(px.x, 0.)) - l(v - vec2(px.x, 0.)), l(v + vec2(0., px.y)) - l(v - vec2(0., px.y))); vec2 d1 = vec2(l(v + px) - l(v - px), l(v + vec2(-px.x, px.y)) - l(v + vec2(px.x, -px.y))); g += vec2(d1.x - d1.y, d1.x + d1.y) * .5;
      float e = length(g); vec3 c = cubic(v); if (e > .06){ vec2 along = normalize(vec2(-g.y, g.x)) * px; vec3 s = c * .4 + (cubic(v + along * .5) + cubic(v - along * .5)) * .22 + (texture(a, v + along).rgb + texture(a, v - along).rgb) * .08; c = mix(c, s, smoothstep(.06, .3, e)); } o = vec4(c, 1.); }`,
  // Sharper, but never brighter or darker than what is around, so there are no white rings.
  sharp: `${HEAD} uniform sampler2D a; uniform vec2 px; uniform float power, grain; void main(){ vec3 e = texture(a, v).rgb, n = texture(a, v - vec2(0., px.y)).rgb, s = texture(a, v + vec2(0., px.y)).rgb, w = texture(a, v - vec2(px.x, 0.)).rgb, r = texture(a, v + vec2(px.x, 0.)).rgb;
      vec3 lo = min(e, min(min(n, s), min(w, r))), hi = max(e, max(max(n, s), max(w, r))); vec3 amp = sqrt(clamp(min(lo, 1. - hi) / max(hi, .001), 0., 1.)); vec3 k = -amp * mix(.06, .2, power); vec3 c = (e + (n + s + w + r) * k) / (1. + 4. * k);
      vec3 wide = vec3(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) wide += texture(a, v + vec2(x, y) * px * 5.).rgb / 9.; vec3 more = c + (e - wide) * power * .22 - e; float edge = smoothstep(0., .02 + .16 * grain, dot(hi - lo, vec3(.333))); c = e + more * mix(1., edge, min(1., grain * 2.5)); o = vec4(clamp(c, lo - .06 * power, hi + .06 * power), 1.); }`,
};
export class Chip {
  constructor() {
    this.canvas = document.createElement('canvas');
    const gl = this.gl = this.canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('Walang graphics (WebGL 2) ang browser na ito, kaya hindi ito magagawa rito.');
    this.fine = Boolean(gl.getExtension('EXT_color_buffer_float')) || Boolean(gl.getExtension('EXT_color_buffer_half_float'));
    this.programs = {}; this.shapes = new Map();
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  }

  program(name) {
    if (this.programs[name]) return this.programs[name];
    const { gl } = this; const p = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, SHADERS[name]]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`${name}: ${gl.getShaderInfoLog(s)}`); gl.attachShader(p, s); }
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
    return (this.programs[name] = p);
  }

  texture(width, height, exact = false) {
    const { gl } = this; const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    if (exact) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const frame = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, frame, width, height };
  }

  // The same place is used again for the same purpose and size.
  place(name, width, height, exact) { const key = `${name} ${width} ${height}`; if (!this.shapes.has(key)) this.shapes.set(key, this.texture(width, height, exact)); return this.shapes.get(key); }

  put(name, picture, width, height) { const { gl } = this; const at = this.place(name, width, height); gl.bindTexture(gl.TEXTURE_2D, at.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture); return at; }

  // Draws with a program into `to`, or on the canvas when there is none.
  run(name, inputs, numbers, to) {
    const { gl } = this; const p = this.program(name); gl.useProgram(p);
    Object.entries(inputs).forEach(([key, from], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, from.t); gl.uniform1i(gl.getUniformLocation(p, key), i); });
    for (const [key, v] of Object.entries(numbers)) { const at = gl.getUniformLocation(p, key); if (Array.isArray(v)) gl.uniform2f(at, ...v); else gl.uniform1f(at, v); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.frame || null); gl.viewport(0, 0, to?.width || this.canvas.width, to?.height || this.canvas.height);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.activeTexture(gl.TEXTURE0);
    return to;
  }

  close() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}

const LEVELS = 5;
// How everything moves from a to b and back. Later in between(t) pictures at any moment between the two.
export class Mover {
  constructor(width, height) {
    this.chip = new Chip();
    if (!this.chip.fine) throw new Error('Hindi kaya ng graphics ng device na ito ang sukatin ang galaw.');
    Object.assign(this.chip.canvas, { width, height });
    Object.assign(this, { width, height });
    this.measure(224);
  }

  measure(side) {
    const { width, height } = this; const scale = Math.min(1, side / Math.min(width, height));
    this.sizes = Array.from({ length: LEVELS }, (_, i) => [width, height].map((n) => Math.max(8, Math.round((n * scale) / 2 ** i))));
  }

  // Without a good graphics chip the movement is measured in a smaller picture; the film itself keeps its size.
  pace(a, b) { this.look(a, b); const began = performance.now(); this.look(a, b); const { gl } = this.chip; this.between(0.5); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); if (performance.now() - began > 350) this.measure(150); }

  look(a, b) {
    const { chip, width, height, sizes } = this;
    this.a = chip.put('a', a, width, height); this.b = chip.put('b', b, width, height);
    const steps = (from, name) => { let last = from; return sizes.map(([w, h], i) => { last = chip.run('grey', { a: last }, { px: [1 / w, 1 / h] }, chip.place(`${name}${i}`, w, h)); return last; }); };
    const [ga, gb] = [steps(this.a, 'ga'), steps(this.b, 'gb')];
    const find = (from, to, name) => {
      let guess = null;
      for (let i = LEVELS - 1; i >= 0; i--) {
        const [w, h] = sizes[i]; const px = [1 / w, 1 / h];
        guess = chip.run('match', { a: from[i], b: to[i], ...(guess && { guess }) }, { px, wide: 1, first: guess ? 0 : 1 }, chip.place(`${name}m${i}`, w, h, true));
        if (i < 1 || i > 2) guess = chip.run('match', { a: from[i], b: to[i], guess }, { px, wide: i ? 1 : 0.4, first: 0 }, chip.place(`${name}n${i}`, w, h, true));
        guess = chip.run('calm', { a: from[i], guess }, { px }, chip.place(`${name}c${i}`, w, h, true));
      }
      return chip.run('calm', { a: from[0], guess }, { px: [1.6 / sizes[0][0], 1.6 / sizes[0][1]] }, chip.place(`${name}s`, ...sizes[0], true));
    };
    this.go = find(ga, gb, 'go'); this.back = find(gb, ga, 'back');
  }

  between(t) { this.chip.run('between', { a: this.a, b: this.b, go: this.go, back: this.back }, { t }); return this.chip.canvas; }

  close() { this.chip.close(); }
}
// Whether two pictures are of different scenes: then nothing lies between them.
const tiny = new Map();
export function apart(a, b) {
  const read = (el, key) => { if (!tiny.has(key)) tiny.set(key, Object.assign(document.createElement('canvas'), { width: 24, height: 24 }).getContext('2d', { willReadFrequently: true })); const c = tiny.get(key); c.drawImage(el, 0, 0, 24, 24); return c.getImageData(0, 0, 24, 24).data; };
  const [p, q] = [read(a, 'a'), read(b, 'b')]; let n = 0; for (let i = 0; i < p.length; i += 4) n += Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]);
  return n / (24 * 24 * 3) > 38;
}
export class Clearer {
  constructor(width, height, outWidth, outHeight, { grain = 0.4, power = 0.6 } = {}) { this.chip = new Chip(); Object.assign(this.chip.canvas, { width: outWidth, height: outHeight }); Object.assign(this, { width, height, outWidth, outHeight, grain, power }); }

  draw(picture) {
    const { chip, width, height, outWidth, outHeight } = this;
    let at = chip.put('in', picture, width, height);
    at = chip.run('clean', { a: at }, { px: [1 / width, 1 / height], grain: this.grain }, chip.place('clean', width, height));
    at = chip.run('larger', { a: at }, { px: [1 / width, 1 / height] }, chip.place('big', outWidth, outHeight));
    chip.run('sharp', { a: at }, { px: [1 / outWidth, 1 / outHeight], power: this.power, grain: this.grain });
    return chip.canvas;
  }

  close() { this.chip.close(); }
}
