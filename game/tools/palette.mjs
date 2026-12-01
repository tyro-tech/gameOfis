// OF!İŞ paleti aracı (src/art/palette.ts, docs/art/graphics-roadmap.md G1). Sessiz Chromium'da çalışır.
//   node tools/palette.mjs giriş.png [çıkış.png]   → görseli palete indirir (paket, AI taslağı, yeni çizim)
//                                                     COMPARE=dosya.png → önce/sonra yan yana (×3)
//   node tools/palette.mjs --make [K=48]            → `derived` paleti atlastan yeniden çıkarır (vurgular korunur)
// Kendi atlasımız (public/assets/sprites.png) palete indirilmez: zaten tek stil, indirmek detay kaybettirir.
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const make = process.argv[2] === '--make';
const b = await chromium.launch({ args: ['--mute-audio'] });
const pg = await b.newPage();

if (make) {
  const K = +(process.env.K || 48);
  const derived = await pg.evaluate(
    async ([png, K]) => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + png;
      await img.decode();
      const cv = document.createElement('canvas');
      cv.width = img.width;
      cv.height = img.height;
      const g = cv.getContext('2d');
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, cv.width, cv.height).data;
      const lin = (c) => {
        const v = c / 255;
        return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      };
      const lab = (r, gg, bb) => {
        const R = lin(r),
          G = lin(gg),
          B = lin(bb);
        const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B),
          m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B),
          s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
        return [
          0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
          1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
          0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
        ];
      };
      const cnt = new Map();
      for (let i = 0; i < d.length; i += 4)
        if (d[i + 3] > 0) {
          const k = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
          cnt.set(k, (cnt.get(k) || 0) + 1);
        }
      const cols = [...cnt]
        .map(([k, n]) => ({ k, n, l: lab(k >> 16, (k >> 8) & 255, k & 255) }))
        .sort((a, b) => b.n - a.n);
      const dist = (a, c) => 1.4 * (a[0] - c[0]) ** 2 + (a[1] - c[1]) ** 2 + (a[2] - c[2]) ** 2;
      let seed = 7;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      // k-means++ (kullanım sayısının kökü ağırlık, deterministik tohum)
      const C = [cols[0].l.slice()];
      while (C.length < K) {
        let tot = 0;
        const w = cols.map((c) => {
          const m = Math.min(...C.map((x) => dist(c.l, x))) * Math.sqrt(c.n);
          tot += m;
          return m;
        });
        let r = rnd() * tot,
          i = 0;
        for (; i < w.length - 1; i++) if ((r -= w[i]) <= 0) break;
        C.push(cols[i].l.slice());
      }
      let asg = [];
      for (let it = 0; it < 30; it++) {
        asg = cols.map((c) => {
          let bi = 0,
            bd = Infinity;
          C.forEach((x, j) => {
            const dd = dist(c.l, x);
            if (dd < bd) [bd, bi] = [dd, j];
          });
          return bi;
        });
        for (let j = 0; j < K; j++) {
          const s = [0, 0, 0];
          let n = 0;
          cols.forEach((c, i) => {
            if (asg[i] !== j) return;
            const w = Math.sqrt(c.n);
            s[0] += c.l[0] * w;
            s[1] += c.l[1] * w;
            s[2] += c.l[2] * w;
            n += w;
          });
          if (n) C[j] = s.map((v) => v / n);
        }
      }
      // küme temsilcisi: kümedeki en çok kullanılan gerçek renk (yeni renk uydurulmaz)
      const out = [];
      for (let j = 0; j < K; j++) {
        let best = null;
        cols.forEach((c, i) => {
          if (asg[i] === j && (!best || c.n > best.n)) best = c;
        });
        if (best) out.push(best.k.toString(16).padStart(6, '0'));
      }
      return [...new Set(out)];
    },
    [readFileSync(resolve('public/assets/sprites.png')).toString('base64'), K],
  );
  const path = resolve('src/art/palette.json'),
    pal = JSON.parse(readFileSync(path, 'utf8'));
  pal.derived = derived;
  pal.accents = pal.accents.filter((a) => !derived.includes(a));
  writeFileSync(path, JSON.stringify(pal, null, 2) + '\n');
  console.log(`palet: ${derived.length} türetilmiş + ${pal.accents.length} vurgu → src/art/palette.json`);
} else {
  // yollar komutun çalıştırıldığı klasöre göre (npm workspace script'i game/'de koşar; INIT_CWD asıl klasör)
  const here = (f) => resolve(process.env.INIT_CWD || process.cwd(), f);
  if (!process.argv[2]) {
    console.error(
      'Kullanım: npm run game:palette -- <görsel.png> [çıkış.png]   (çıkış yoksa görselin üstüne yazar)',
    );
    process.exit(1);
  }
  const src = here(process.argv[2]),
    dst = here(process.argv[3] || process.argv[2]);
  if (!existsSync(src)) {
    console.error(
      `Dosya yok: ${src}\nÖrnek: npm run game:palette -- ~/OFIS-assets/panel.png ~/OFIS-assets/panel_ofis.png`,
    );
    process.exit(1);
  }
  const { outputFiles } = await build({
    entryPoints: [resolve('src/art/palette.ts')],
    bundle: true,
    format: 'iife',
    globalName: 'PAL',
    write: false,
  });
  await pg.addScriptTag({ content: outputFiles[0].text });
  const res = await pg.evaluate(
    async ([png, compare]) => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + png;
      await img.decode();
      const cv = document.createElement('canvas');
      cv.width = img.width;
      cv.height = img.height;
      const g = cv.getContext('2d');
      g.drawImage(img, 0, 0);
      const count = (data) => {
        const s = new Set();
        for (let i = 0; i < data.length; i += 4)
          if (data[i + 3]) s.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
        return s.size;
      };
      const d = g.getImageData(0, 0, cv.width, cv.height),
        before = count(d.data);
      window.PAL.quantize(d.data);
      g.putImageData(d, 0, 0);
      let cmp = null;
      if (compare) {
        const K = 3,
          c2 = document.createElement('canvas');
        c2.width = img.width * K;
        c2.height = img.height * 2 * K;
        const h = c2.getContext('2d');
        h.imageSmoothingEnabled = false;
        h.fillStyle = '#29233a';
        h.fillRect(0, 0, c2.width, c2.height);
        h.drawImage(img, 0, 0, img.width * K, img.height * K);
        h.drawImage(cv, 0, img.height * K, img.width * K, img.height * K);
        cmp = c2.toDataURL('image/png').split(',')[1];
      }
      return { out: cv.toDataURL('image/png').split(',')[1], before, after: count(d.data), cmp };
    },
    [readFileSync(src).toString('base64'), !!process.env.COMPARE],
  );
  writeFileSync(dst, Buffer.from(res.out, 'base64'));
  if (res.cmp) writeFileSync(resolve(process.env.COMPARE), Buffer.from(res.cmp, 'base64'));
  console.log(`palet: ${res.before} renk → ${res.after} renk (OF!İŞ paleti) → ${dst}`);
}
await b.close();
