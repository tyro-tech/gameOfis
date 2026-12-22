// Pınar v2 (Cenk 2026-12-22) sahne çizimleri, tarayıcısız: kovulma anı, sabah/akşam yatağı, açılış parkı.
//   node game/tools/playtests/2026-12-22-pinar-v2-scenes-render.mjs <src klasörü> <çıktı klasörü> [ek]
//   → <çıktı>/<sahne>-<an><ek>.png (1×). Önce/sonra: eski ağacı `git archive` ile çıkar, iki kez koş.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { decode, encode } from '../png-rgba.mjs';

const game = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'),
  SRC = path.resolve(process.argv[2] ?? path.join(game, 'src')),
  OUT = path.resolve(process.argv[3] ?? path.join(game, '../docs/generated/pinar-v2-scenes')),
  TAG = process.argv[4] ?? '';
mkdirSync(OUT, { recursive: true });

// ---------- küçük 2B tuval (ara sahnelerin kullandığı kadarı; yumuşatma yok) ----------
const rgba = (c) => {
  if (c[0] === '#') {
    const h = c.length === 4 ? [...c.slice(1)].map((q) => q + q).join('') : c.slice(1);
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(1);
  }
  const v = c.match(/[\d.]+/g).map(Number);
  return [v[0], v[1], v[2], v[3] ?? 1];
};
class Ctx {
  constructor(cv) {
    Object.assign(this, {
      cv,
      globalAlpha: 1,
      fillStyle: '#000',
      op: 'source-over',
      m: [1, 0, 1, 0],
      clipM: null,
    });
    this.st = [];
  }
  set globalCompositeOperation(v) {
    this.op = v;
  }
  save() {
    this.st.push([this.globalAlpha, this.fillStyle, this.op, [...this.m], this.clipM]);
  }
  restore() {
    [this.globalAlpha, this.fillStyle, this.op, this.m, this.clipM] = this.st.pop();
  }
  translate(x, y) {
    this.m[1] += this.m[0] * x;
    this.m[3] += this.m[2] * y;
  }
  scale(x, y) {
    this.m[0] *= x;
    this.m[2] *= y;
  }
  put(x, y, r, g, b, a) {
    const { width: w, height: h, d } = this.cv;
    if (x < 0 || y < 0 || x >= w || y >= h || (this.clipM && !this.clipM[y * w + x])) return;
    a *= this.globalAlpha;
    const i = (y * w + x) * 4,
      A = d[i + 3] / 255;
    if (this.op === 'source-atop') a *= A ? 1 : 0;
    if (a <= 0) return;
    const o = this.op === 'source-atop' ? A : a + A * (1 - a),
      k = o ? a / (this.op === 'source-atop' ? 1 : o) : 0;
    d[i] = r * k + d[i] * (1 - k);
    d[i + 1] = g * k + d[i + 1] * (1 - k);
    d[i + 2] = b * k + d[i + 2] * (1 - k);
    d[i + 3] = o * 255;
  }
  color(x, y) {
    const s = this.fillStyle;
    return typeof s === 'string'
      ? this.memo?.[0] === s
        ? this.memo[1]
        : (this.memo = [s, rgba(s)])[1]
      : s.at(x, y);
  }
  fillRect(x, y, w, h) {
    const [sx, tx, sy, ty] = this.m;
    let X0 = Math.round(tx + sx * x),
      X1 = Math.round(tx + sx * (x + w)),
      Y0 = Math.round(ty + sy * y),
      Y1 = Math.round(ty + sy * (y + h));
    if (X0 > X1) [X0, X1] = [X1, X0];
    if (Y0 > Y1) [Y0, Y1] = [Y1, Y0];
    for (let Y = Math.max(0, Y0); Y < Math.min(this.cv.height, Y1); Y++)
      for (let X = Math.max(0, X0); X < Math.min(this.cv.width, X1); X++) this.put(X, Y, ...this.color(X, Y));
  }
  beginPath() {
    this.path = [];
  }
  moveTo(x, y) {
    this.path.push([[x, y]]);
  }
  lineTo(x, y) {
    this.path[this.path.length - 1].push([x, y]);
  }
  rect(x, y, w, h) {
    this.path.push([
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ]);
  }
  closePath() {}
  inside(X, Y) {
    const [sx, tx, sy, ty] = this.m,
      x = (X + 0.5 - tx) / sx,
      y = (Y + 0.5 - ty) / sy;
    let n = 0;
    for (const P of this.path)
      for (let i = 0, j = P.length - 1; i < P.length; j = i++)
        if (
          P[i][1] > y !== P[j][1] > y &&
          x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]
        )
          n++;
    return n & 1;
  }
  fill() {
    for (let y = 0; y < this.cv.height; y++)
      for (let x = 0; x < this.cv.width; x++) if (this.inside(x, y)) this.put(x, y, ...this.color(x, y));
  }
  clip() {
    const { width: w, height: h } = this.cv,
      m = new Uint8Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        m[y * w + x] = (!this.clipM || this.clipM[y * w + x]) && this.inside(x, y) ? 1 : 0;
    this.clipM = m;
  }
  drawImage(im, ...a) {
    const [sx, sy, sw, sh, dx, dy, dw, dh] =
        a.length === 8 ? a : [0, 0, im.width, im.height, a[0], a[1], a[2] ?? im.width, a[3] ?? im.height],
      [kx, tx, ky, ty] = this.m,
      X0 = Math.round(Math.min(tx + kx * dx, tx + kx * (dx + dw))),
      Y0 = Math.round(Math.min(ty + ky * dy, ty + ky * (dy + dh)));
    for (let Y = Y0; Y < Y0 + dh; Y++)
      for (let X = X0; X < X0 + dw; X++) {
        const u = Math.floor(sx + (((X + 0.5 - tx) / kx - dx) * sw) / dw),
          v = Math.floor(sy + (((Y + 0.5 - ty) / ky - dy) * sh) / dh);
        if (u < 0 || v < 0 || u >= im.width || v >= im.height) continue;
        const i = (v * im.width + u) * 4;
        if (im.d[i + 3]) this.put(X, Y, im.d[i], im.d[i + 1], im.d[i + 2], im.d[i + 3] / 255);
      }
  }
  createImageData(w, h) {
    return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
  }
  getImageData(x, y, w, h) {
    const o = this.createImageData(w, h);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++)
        for (let k = 0; k < 4; k++)
          if (x + i >= 0 && y + j >= 0 && x + i < this.cv.width && y + j < this.cv.height)
            o.data[(j * w + i) * 4 + k] = this.cv.d[((y + j) * this.cv.width + x + i) * 4 + k];
    return o;
  }
  putImageData(im, x, y) {
    for (let j = 0; j < im.height; j++)
      for (let i = 0; i < im.width; i++)
        if (x + i >= 0 && y + j >= 0 && x + i < this.cv.width && y + j < this.cv.height)
          for (let k = 0; k < 4; k++)
            this.cv.d[((y + j) * this.cv.width + x + i) * 4 + k] = im.data[(j * im.width + i) * 4 + k];
  }
  grad(f) {
    const s = [];
    return {
      addColorStop: (k, c) => s.push([k, rgba(c)]),
      at: (x, y) => {
        const u = Math.max(0, Math.min(1, f(x + 0.5, y + 0.5)));
        for (let i = 1; i < s.length; i++)
          if (u <= s[i][0]) {
            const q = (u - s[i - 1][0]) / (s[i][0] - s[i - 1][0]);
            return s[i][1].map((v, k) => s[i - 1][1][k] + (v - s[i - 1][1][k]) * q);
          }
        return s[s.length - 1][1];
      },
    };
  }
  createLinearGradient(x0, y0, x1, y1) {
    const L = (x1 - x0) ** 2 + (y1 - y0) ** 2;
    return this.grad((x, y) => ((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / L);
  }
  createRadialGradient(x0, y0, r0, x1, y1, r1) {
    return this.grad((x, y) => (Math.hypot(x - x1, y - y1) - r0) / (r1 - r0));
  }
}
class Canvas {
  constructor(w = 300, h = 150) {
    this.w = w;
    this.h = h;
    this.d = new Uint8ClampedArray(w * h * 4);
  }
  get width() {
    return this.w;
  }
  set width(v) {
    this.w = v;
    this.d = new Uint8ClampedArray(this.w * this.h * 4);
  }
  get height() {
    return this.h;
  }
  set height(v) {
    this.h = v;
    this.d = new Uint8ClampedArray(this.w * this.h * 4);
  }
  getContext() {
    return (this.c ??= new Ctx(this));
  }
}
globalThis.document = { createElement: () => new Canvas() };

const load = async (f) => {
  const r = await build({
    entryPoints: [path.join(SRC, f)],
    bundle: true,
    write: false,
    format: 'esm',
    logLevel: 'error',
  });
  return import(`data:text/javascript;base64,${Buffer.from(r.outputFiles[0].text).toString('base64')}`);
};
const save = (name, cv) =>
  writeFileSync(
    path.join(OUT, `${name}${TAG}.png`),
    encode({ w: cv.width, h: cv.height, px: Buffer.from(cv.d.buffer, cv.d.byteOffset, cv.d.length) }),
  );

// ---------- atlas (kovan, eski Pınar karesi) ----------
const sheet = decode(path.join(game, 'public/assets/sprites.png')),
  atlas = JSON.parse(readFileSync(path.join(game, 'public/assets/sprites.json'), 'utf8')).frames;
const spr = (n) => {
  const { x, y, w, h } = atlas[n].frame,
    c = new Canvas(w, h);
  for (let j = 0; j < h; j++)
    c.d.set(sheet.px.subarray(((y + j) * sheet.w + x) * 4, ((y + j) * sheet.w + x + w) * 4), j * w * 4);
  return c;
};
const frames = (p) =>
  Object.keys(atlas)
    .filter((k) => k.startsWith(p))
    .map(spr);

const want = (process.env.ONLY ?? 'fired,home,park').split(',');
if (want.includes('fired')) {
  const m = await load('art/fired-scene.ts'),
    env = {
      killer: frames('zombie_idle_'),
      hero: { idle: frames('pinar_idle_'), walk: frames('pinar_walk_') },
      heroId: 'pinar',
      hour: 17,
    };
  const T = process.env.FRAMES
    ? Array.from({ length: 48 }, (_, i) => i / 24)
    : [0.3, 0.5, 0.7, 0.8, 0.95, 1.3];
  T.forEach((t, i) => {
    const c = new Canvas(m.SLAM_W, m.SLAM_H);
    m.firedSlam(c.getContext(), t, env);
    save(process.env.FRAMES ? `f${String(i).padStart(2, '0')}` : `fired-${t}`, c);
  });
}
if (want.includes('home')) {
  const m = await load('art/story-scenes.ts'),
    idle = frames('pinar_idle_'),
    sc = m.storyScenes({ SP: {}, FR: {}, personaFr: () => idle[0], persona: 'pinar' });
  for (const [n, t, o] of [
    ['uyku', 0.9, {}],
    ['alarm', 2.6, {}],
    ['goz', 3.7, {}],
    ['kalkis', 4.5, {}],
    ['aksam', 1.2, { ev: true }],
  ]) {
    const c = new Canvas(160, 90);
    sc.home(c.getContext(), t, o);
    save(`home-${n}`, c);
  }
}
if (want.includes('park')) {
  const m = await load('art/opening-v3.ts'),
    p = new m.OpeningV3(201, 437);
  for (const ms of [200, 1400, 2700, 3400, 3560, 3800, 3900, 4000, 4120, 4220, 4320, 5000, 5800]) {
    const o = p.compose({ t: 500, ...m.openingTimeline(ms) }, 2),
      c = new Canvas(o.w, o.h);
    c.d = o.d;
    save(`park-${ms}`, c);
  }
}
