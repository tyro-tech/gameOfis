// ALTERNATİF karakter seçim ekranı taslağı (Cenk 2026-12-23: boydan karakter + kendi sahnesi + koyu panel). Oyuna bağlı
// değil: kareleri üretir, Cenk seçer. Figür `src/art/stage-pinar.ts` / `stage-timur.ts`, sahne `src/art/stage-scenes.ts`,
// panel burada HTML (oyunun fontları, renkleri, düğme parçaları ve onaylı verisi). Ses yok.
//   node game/tools/playtests/2026-12-23-select-stage.mjs [klasör] [--only=ad,ad] [--gif]
//   → telefon-{a,b}-{pinar,timur}.png, pc-{pinar,timur}.png, kilitli.png, ozet.png; --gif: pinar-bekleyis-<n>.png
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import zlib from 'node:zlib';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const game = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'),
  args = process.argv.slice(2),
  OUT = path.resolve(
    args.find((a) => !a.startsWith('--')) ?? path.join(game, '../docs/generated/karakter-sahnesi'),
  ),
  only = args
    .find((a) => a.startsWith('--only='))
    ?.slice(7)
    .split(',');
mkdirSync(OUT, { recursive: true });

// ---------- PNG yaz (paletsiz, tek IDAT)
const T = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  }),
  crc = (b) => {
    let c = ~0;
    for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8);
    return ~c >>> 0;
  },
  chunk = (t, d) => {
    const o = Buffer.alloc(12 + d.length);
    o.writeUInt32BE(d.length);
    o.write(t, 4, 'latin1');
    d.copy(o, 8);
    o.writeUInt32BE(crc(o.subarray(4, 8 + d.length)), 8 + d.length);
    return o;
  };
function png({ w, h, px }) {
  const raw = Buffer.alloc((w * 4 + 1) * h),
    head = Buffer.alloc(13);
  for (let y = 0; y < h; y++) raw.set(px.subarray(y * w * 4, (y + 1) * w * 4), y * (w * 4 + 1) + 1);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head[8] = 8;
  head[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
const url = (f) => `data:image/png;base64,${png(f).toString('base64')}`,
  img = (f) => ({ w: f.w, h: f.h, px: f.pixels() });

// ---------- çizimler (Node'da, bir kez)
const IDS = [
    'pinar',
    'serkan',
    'mahmut',
    'ibo',
    'hale',
    'huseyin',
    'erhan',
    'mehmet',
    'timur',
    'nuri',
    'murat',
  ],
  tmp = path.join(tmpdir(), `select-stage-${process.pid}.mjs`);
await build({
  stdin: {
    resolveDir: path.join(game, 'src/art'),
    loader: 'ts',
    contents: `
      export * from './stage-pinar'; export * from './stage-timur'; export * from './stage-scenes';
      ${IDS.map((id) => `import { ${id.toUpperCase()}_INK_AVATAR as A_${id} } from './${id}-ink-avatar';`).join('\n')}
      export const AVATARS = { ${IDS.map((id) => `${id}: A_${id}.${id}_avatar`).join(', ')} };`,
  },
  bundle: true,
  format: 'esm',
  outfile: tmp,
  logLevel: 'error',
});
const A = await import(pathToFileURL(tmp).href);
console.time('figürler');
const FIG = {
  pinar: {
    frames: [A.stagePinar(0)].map(img),
    sole: A.PINAR_SOLE,
    feet: A.PINAR_FEET,
    scene: A.pinarStage,
    rim: '#ff7fa8',
    shade: '#1d1433',
  },
  timur: {
    frames: [A.stageTimur(0)].map(img),
    sole: A.TIMUR_SOLE,
    feet: A.TIMUR_FEET,
    scene: A.timurStage,
    rim: '#ffc94d',
    shade: '#071a22',
  },
};
console.timeEnd('figürler');
for (const [id, f] of Object.entries(FIG)) console.log(id, 'figür PNG', png(f.frames[0]).length, 'bayt');
/** kilitli: gövde koyu, yalnız arka ışık kalır */
const hex = (c) => [1, 3, 5].map((q) => parseInt(c.slice(q, q + 2), 16));
function sil(f, rim, body, k = 0.6) {
  const px = f.px.slice(),
    R = hex(rim),
    B = hex(body);
  for (let i = 0; i < px.length; i += 4)
    if (px[i + 3]) {
      const on = px[i] === R[0] && px[i + 1] === R[1] && px[i + 2] === R[2];
      for (let q = 0; q < 3; q++) px[i + q] = on ? B[q] + (R[q] - B[q]) * k : B[q];
    }
  return { ...f, px };
}
const AV = Object.fromEntries(
  IDS.map((id) => {
    const f = img(A.AVATARS[id]());
    return [id, { w: f.w, h: f.h, on: url(f), off: url(sil(f, '#000001', '#171429')) }];
  }),
);

// ---------- sayfa: veri ve parçalar oyundan
const page = await build({
  stdin: {
    resolveDir: path.join(game, 'src'),
    loader: 'ts',
    contents: `
      import '@fontsource/pixelify-sans/400.css'; import '@fontsource/pixelify-sans/700.css';
      import '@fontsource/rubik/400.css'; import '@fontsource/rubik/600.css'; import '@fontsource/rubik/800.css';
      import pix from '@fontsource/pixelify-sans/files/pixelify-sans-latin-400-normal.woff2';
      import { buildDigitFont } from './ui/digit-font';
      import { PERSONA, WD, OPENING } from './data';
      import { ultiDesc } from './systems/ulti';
      import { UNLOCK } from './systems/unlocks';
      import { motto } from './systems/intro-line';
      import { bars, roleLine } from './ui/persona-info';
      import { KIT, KIT_ART, GLYPH } from './ui/kit-ink';
      import { iconCanvases } from './ui/icons';
      const f = [new FontFace('OF Rakam', buildDigitFont().buffer, { unicodeRange: 'U+0030-003A', weight: '400 700' }),
        new FontFace('OF Rakam', 'url(' + pix + ')', { unicodeRange: 'U+0043, U+00C7', weight: '700' })];
      window.G = { KIT, KIT_ART, GLYPH, OPENING, icons: Object.fromEntries(Object.entries(iconCanvases()).map(([k, c]) => [k, c.toDataURL()])),
        fonts: Promise.all(f.map((q) => q.load().then((r) => document.fonts.add(r)))),
        who: (id) => { const P = PERSONA[id], b = bars(P); return { id, lakap: P.lakap, role: roleLine(P), q: motto(id), tool: P.start,
          toolName: WD[P.start].name, ulti: ultiDesc(id), hp: b.hp, spd: b.spd, hint: UNLOCK[id]?.hint, need: UNLOCK[id]?.need }; } };`,
  },
  bundle: true,
  format: 'iife',
  outdir: 'out',
  write: false,
  define: { 'import.meta.env': '{}' },
  loader: { '.woff2': 'dataurl', '.woff': 'empty', '.ttf': 'dataurl' },
  logLevel: 'error',
});
const js = page.outputFiles.find((f) => f.path.endsWith('.js')).text,
  css = page.outputFiles.find((f) => f.path.endsWith('.css')).text;

const STYLE = `
*{box-sizing:border-box;margin:0;padding:0}
body{background:#15171c;font-family:Rubik,system-ui,sans-serif;color:#fbf3df;-webkit-font-smoothing:antialiased}
#root{position:relative;overflow:hidden}
#root>*{position:absolute}
img,canvas,[data-k],.px{image-rendering:pixelated}
[data-k]{background-size:100% 100%;background-repeat:no-repeat}
.pix{font-family:"OF Rakam","Pixelify Sans",monospace;font-weight:700}
.name{color:#ffd23f;line-height:.94;text-shadow:2px 2px 0 #15171c}
.role{font-weight:800;color:#cfc8de}
.quote{font-weight:600;color:#fbf3df}
.rule{height:1px;background:#5a5484}
.row{display:flex;align-items:center;gap:8px}
.row b{font-weight:800}
.tag{display:inline-flex;align-items:center;justify-content:center;background:#ffd23f;color:#15171c;font-weight:800;border:2px solid #15171c;border-radius:4px;font-size:12px;height:20px;width:44px;flex:none}
.desc{font-weight:600;color:#cfc8de}
.stat{display:flex;align-items:center;gap:8px;font-weight:800}
.stat i{display:flex;gap:0}
.stat i u+u{margin-left:-2px}
.stat i u{display:block;background:#15171c;padding:2px}
.stat i u s{display:block;height:100%}
.faces{display:grid}
.face{position:relative;background:#46416e;border:2px solid #15171c;overflow:hidden}
.face.open{background:#fbf3df}
.face.sel{border:3px solid #ffd23f;box-shadow:0 0 0 2px #15171c}
.face img{position:absolute}
.btn{display:flex;align-items:center;justify-content:center;gap:6px;font-weight:800;color:#15171c;white-space:nowrap}
.dim{color:#fbf3df}
`;

/** sayfada koşar: bir kareyi kurar */
function mount(o) {
  const { KIT, KIT_ART, GLYPH, OPENING, icons, who } = window.G,
    P = who(o.id),
    root = document.getElementById('root'),
    { W, H, z } = o;
  root.innerHTML = '';
  root.style.cssText = `width:${W}px;height:${H}px`;
  const el = (css, html = '', at = {}) => {
    const d = document.createElement('div');
    d.style.cssText = css;
    d.innerHTML = html;
    for (const [k, v] of Object.entries(at)) d.setAttribute(k, v);
    root.append(d);
    return d;
  };
  const pic = (src, w, h, css = '') => `<img src="${src}" width="${w}" height="${h}" style="${css}">`;
  el(`left:0;top:0`, pic(o.scene, o.sw * z, o.sh * z, 'display:block'));
  const locked = !!o.locked,
    parts = {
      name: (px, sep = ' ') => {
        // iki satırda lakap üstte, ad altta
        const w = P.lakap.split(' '),
          n = w.pop();
        return `<div class="pix name" style="font-size:${px}px;${locked ? 'color:#cfc8de' : ''}">${w.join(' ')}${sep}${n}</div>`;
      },
      role: (px = 13) => `<div class="role" style="font-size:${px}px">${P.role}</div>`,
      quote: (px = 13) => `<div class="quote" style="font-size:${px}px;line-height:1.32">"${P.q}"</div>`,
      tool: (px = 14, ic = 27) =>
        `<div class="row" style="font-size:${px}px"><span style="width:44px;display:flex;justify-content:center;flex:none">${pic(icons[P.tool], ic, ic)}</span><b>${P.toolName}</b></div>`,
      ulti: (px = 14, d = 12, wrap = true) =>
        `<div class="row" style="font-size:${px}px"><span class="tag">ULTİ</span><b>${P.ulti.name}</b>${wrap ? '' : `<span class="desc" style="font-size:${d}px">${P.ulti.desc}</span>`}</div>` +
        (wrap
          ? `<div class="desc" style="font-size:${d}px;line-height:1.3;margin-top:4px">${P.ulti.desc}</div>`
          : ''),
      stat: (lb, n, c, bw, px = 13, lw = 28) =>
        `<div class="stat" style="font-size:${px}px"><span style="width:${lw}px">${lb}</span><i>${[
          0, 1, 2, 3, 4,
        ]
          .map(
            (i) =>
              `<u style="width:${bw}px;height:14px"><s style="background:${i < n ? c : '#4a4570'}"></s></u>`,
          )
          .join('')}</i></div>`,
      /** oyundaki söz balonu: beyaz, mürekkep kontur, sert gölge; kuyruk sağda, ağza doğru */
      bubble: (add, x, y, w) => {
        const d = add(
          `left:${x}px;top:${y}px;width:${w}px;padding:8px 9px;background:#fff;color:#15171c;border:2px solid #15171c;border-radius:4px;box-shadow:3px 3px 0 #15171c;font-size:13px;font-weight:800;line-height:1.25`,
          `"${P.q}"`,
        );
        const h = d.offsetHeight;
        add(
          `left:${x + w - 2}px;top:${y + h - 26}px;width:14px;height:14px;background:#15171c;clip-path:polygon(0 0,100% 30%,0 100%)`,
        );
        add(
          `left:${x + w - 3}px;top:${y + h - 23}px;width:10px;height:8px;background:#fff;clip-path:polygon(0 0,100% 30%,0 100%)`,
        );
      },
      hint: (px = 14) =>
        `<div class="row" style="font-size:${px}px;align-items:flex-start">${pic(o.lock, 20, 20, 'flex:none')}<b style="line-height:1.3">${P.hint}</b></div>` +
        `<div class="row" style="margin-top:10px;font-size:12px"><span style="flex:1;height:14px;background:#15171c;padding:2px"><s style="display:block;height:100%;width:${(o.have / P.need) * 100}%;background:#ffd23f"></s></span><b class="pix" style="font-size:16px;font-weight:400">${o.have}/${P.need}</b></div>`,
      faces: (cols, s, t, gap, only) =>
        only
          .map((list) => {
            return `<div class="faces" style="grid-template-columns:repeat(${Math.min(cols, list.length)},${s}px);gap:${gap}px;justify-content:center">${list
              .map((id) => {
                const a = o.av[id],
                  open = o.open.includes(id),
                  k = o.fk,
                  sel = id === o.id;
                return `<div class="face ${open ? 'open' : ''} ${sel ? 'sel' : ''}" style="width:${s}px;height:${t}px">${pic(open ? a.on : a.off, a.w * k, a.h * k, `left:${Math.round((s - 4 - a.w * k) / 2)}px;top:${o.ft ?? 0}px`)}</div>`;
              })
              .join('')}</div>`;
          })
          .join(`<div style="height:${gap}px"></div>`),
      start: (px = 18) =>
        `<div class="btn" data-k="${locked ? 'btn_off' : 'btn'}" style="width:100%;height:100%;font-size:${locked ? px - 3 : px}px;padding-bottom:4px">${locked ? OPENING.lockedBtn : 'MESAİYE BAŞLA'}</div>`,
      small: (ic, lb, px = 14, k = 'cream', s = 18) =>
        `<div class="btn ${k === 'dark' ? 'dim' : ''}" data-k="${k}" style="width:100%;height:100%;font-size:${px}px;padding-bottom:3px">${ic ? pic(icons[ic], s, s) : ''}${lb}</div>`,
    };
  new Function('el', 'p', 'P', 'o', 'KIT', o.body)(el, parts, P, o, KIT);
  // panel yüzleri: dokuz dilim, 1 px = 1 mantıksal px
  const art = (k) => {
    if (k !== 'glass') return KIT_ART[k]();
    // koyu, hafif saydam pano: mürekkep kontur, içte ince mor çizgi, üstte sarı kesik
    const w = 40,
      px = new Uint8ClampedArray(w * w * 4),
      r = 5;
    for (let y = 0; y < w; y++)
      for (let x = 0; x < w; x++) {
        const e = Math.min(x, y, w - 1 - x, w - 1 - y),
          cx = Math.min(x, w - 1 - x),
          cy = Math.min(y, w - 1 - y),
          cut = cx + cy < r;
        if (cut) continue;
        const ink = e < 3 || cx + cy < r + 3,
          line = !ink && (e < 4 || cx + cy < r + 4);
        px.set(ink ? [21, 23, 28, 255] : line ? [106, 98, 152, 235] : [27, 23, 46, 226], (y * w + x) * 4);
      }
    return { w, h: w, px, cut: [12, 12, 12, 12] };
  };
  const cache = {};
  for (const d of root.querySelectorAll('[data-k]')) {
    const k = d.dataset.k,
      a = (cache[k] ??= (() => {
        const q = art(k),
          c = document.createElement('canvas');
        c.width = q.w;
        c.height = q.h;
        c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(q.px), q.w, q.h), 0, 0);
        return { c, q };
      })()),
      w = d.offsetWidth,
      h = d.offsetHeight,
      c = document.createElement('canvas'),
      [l, r, t, b] = a.q.cut,
      g = c.getContext('2d');
    c.width = w;
    c.height = h;
    g.imageSmoothingEnabled = false;
    const xs = [
        [0, l, 0, l],
        [l, a.q.w - l - r, l, w - l - r],
        [a.q.w - r, r, w - r, r],
      ],
      ys = [
        [0, t, 0, t],
        [t, a.q.h - t - b, t, h - t - b],
        [a.q.h - b, b, h - b, b],
      ];
    for (const [sx, sw, dx, dw] of xs)
      for (const [sy, sh, dy, dh] of ys) g.drawImage(a.c, sx, sy, sw, sh, dx, dy, dw, dh);
    d.style.backgroundImage = `url(${c.toDataURL()})`;
  }
  return (
    GLYPH &&
    [...root.querySelectorAll('*')]
      .filter(
        (e) =>
          e.scrollWidth > e.clientWidth + 1 &&
          e.clientWidth &&
          e.className !== 'faces' &&
          !e.classList.contains('face'),
      )
      .map((e) => e.className + ':' + e.textContent.slice(0, 30))
  );
}

// ---------- yerleşimler (gövde sayfada koşar: el = parça ekle, p = hazır parçalar)
const ROWS = [IDS.slice(0, 6), IDS.slice(6)],
  FIGURE = `el('left:'+o.fx+'px;top:'+o.fy+'px', '<img src="'+o.fig+'" width="'+o.fw+'" height="'+o.fh+'" style="display:block">');`,
  BODY = {
    /** A: solda dar panel, sağda karakter */
    a: `
      el('left:10px;top:118px;width:182px;height:596px', '', {'data-k':'glass'});
      ${FIGURE}
      el('left:22px;top:134px;width:158px', p.name(32,'<br>') + '<div style="height:7px"></div>' + p.role() + '<div style="height:7px"></div>' + p.quote(13));
      el('left:22px;top:272px;width:158px', '<div class="rule"></div><div style="height:11px"></div>' + (o.locked ? p.hint() : p.tool() + '<div style="height:8px"></div>' + p.ulti()));
      if (!o.locked) el('left:22px;top:408px;width:158px', p.stat('Can',P.hp,KIT.red,22) + '<div style="height:9px"></div>' + p.stat('Hız',P.spd,KIT.blue,22));
      el('left:22px;top:463px;width:158px', '<div class="rule"></div><div style="height:14px"></div>' + p.faces(3,50,50,4,[o.ids]));
      el('left:12px;top:62px;width:100px;height:44px', p.small('','‹ Modlar',15));
      el('left:346px;top:62px;width:44px;height:44px', p.small('gear',''));
      el('left:10px;top:726px;width:384px;height:58px', p.start(20));
      [['takvim','Vaka'],['kidem','Özlük'],['folder','Sicil']].forEach(([i,l],k) => el('left:'+(10+k*130)+'px;top:793px;width:124px;height:46px', p.small(i,l,14,'dark')));
    `,
    /** B: karakter ortada, bilgi altta alçak panelde; silah ve sayılar bacakların iki yanında, söz balonda */
    b: `
      ${FIGURE}
      el('left:0;top:628px;width:402px;height:260px', '', {'data-k':'glass'});
      el('left:16px;top:638px;width:370px;display:flex;align-items:baseline;justify-content:space-between', p.name(32) + p.role(13));
      el('left:0;top:677px;width:402px', p.faces(6,56,46,5,o.rows));
      el('left:12px;top:784px;width:380px;height:56px', p.start(20));
      el('left:12px;top:62px;width:100px;height:44px', p.small('','‹ Modlar',15));
      p.bubble(el, 12, 124, 112);
      [['gear',''],['takvim','Vaka'],['kidem','Özlük'],['folder','Sicil']].forEach(([i,l],k) => el('left:346px;top:'+(62+k*52)+'px;width:44px;height:44px', p.small(i,'')));
      el('left:8px;top:490px;width:138px;height:126px', '', {'data-k':'glass'});
      el('left:18px;top:500px;width:122px', p.tool(13) + '<div style="height:3px"></div>' + p.ulti(13,12));
      el('left:286px;top:550px;width:108px;height:66px', '', {'data-k':'glass'});
      el('left:296px;top:561px;width:92px', p.stat('Can',P.hp,KIT.red,10,13,26) + '<div style="height:9px"></div>' + p.stat('Hız',P.spd,KIT.blue,10,13,26));
    `,
    pc: `
      el('left:40px;top:92px;width:440px;height:660px', '', {'data-k':'glass'});
      ${FIGURE}
      el('left:70px;top:118px;width:380px', p.name(48) + '<div style="height:12px"></div>' + p.role(17) + '<div style="height:10px"></div>' + p.quote(19));
      el('left:70px;top:262px;width:380px', '<div class="rule"></div><div style="height:20px"></div>' + (o.locked ? p.hint(17) : p.tool(19,36) + '<div style="height:12px"></div>' + p.ulti(19,16)));
      if (!o.locked) el('left:70px;top:418px;width:380px;display:flex;justify-content:space-between', p.stat('Can',P.hp,KIT.red,24,17,34) + p.stat('Hız',P.spd,KIT.blue,24,17,34));
      el('left:70px;top:466px;width:380px', '<div class="rule"></div><div style="height:26px"></div>' + p.faces(6,58,58,6,o.rows));
      el('left:66px;top:648px;width:390px;height:74px', p.start(26));
      el('left:40px;top:28px;width:120px;height:48px', p.small('','‹ Modlar',17));
      [['takvim','Vaka'],['kidem','Özlük'],['folder','Sicil']].forEach(([i,l],k) => el('left:'+(1012+k*113)+'px;top:28px;width:107px;height:48px', p.small(i,l,16,'dark')));
      el('left:1352px;top:28px;width:48px;height:48px', p.small('gear',''));
    `,
  },
  PHONE = { W: 402, H: 874, z: 1, dpr: 2, sw: 402, sh: 874, fk: 1 },
  VIEW = {
    a: { ...PHONE, cx: 284, floor: 702, ft: -2 },
    b: { ...PHONE, cx: 201, floor: 619, ft: -3 },
    // 1440×900 @2: 1 çizim pikseli = 3 cihaz pikseli
    pc: { W: 1440, H: 900, z: 1.5, dpr: 2, sw: 960, sh: 600, fk: 1, cx: 604, floor: 583, ft: 1 },
  },
  EARLY = ['pinar', 'serkan'],
  LATE = ['pinar', 'serkan', 'mahmut', 'ibo', 'hale', 'timur'],
  SHOTS = [
    ['telefon-a-pinar', 'a', 'pinar', EARLY],
    ['telefon-b-pinar', 'b', 'pinar', EARLY],
    ['telefon-a-timur', 'a', 'timur', LATE],
    ['telefon-b-timur', 'b', 'timur', LATE],
    ['pc-pinar', 'pc', 'pinar', EARLY],
    ['pc-timur', 'pc', 'timur', LATE],
    ['kilitli', 'a', 'timur', EARLY, 1],
  ].filter(([n]) => !only || only.includes(n));
const LOCK = (() => {
  const m = [
      '..####..',
      '.#....#.',
      '.#....#.',
      '########',
      '########',
      '###..###',
      '###..###',
      '########',
      '########',
    ],
    w = 10,
    px = new Uint8ClampedArray(w * w * 4);
  m.forEach((r, y) =>
    [...r].forEach((c, x) => c === '#' && px.set([255, 210, 63, 255], (y * w + x + 1) * 4)),
  );
  return url({ w, h: w, px });
})();

const b = await chromium.launch({ args: ['--mute-audio'] });
let bad = 0;
for (const [name, lay, id, open, locked] of SHOTS) {
  const v = VIEW[lay],
    F = FIG[id],
    cx = v.cx + (id === 'timur' && lay === 'a' ? -5 : 0), // fincan sağ kenara değmesin
    bg = F.scene({ w: v.sw, h: v.sh, cx, floor: v.floor });
  if (locked) bg.rect(0, 0, v.sw, v.sh, '#0e0c16', 0.36);
  A.ground(
    bg,
    F.feet.map(([x, y, r]) => [cx + x, v.floor + y, r]),
    F.shade,
  );
  const raw = png({ w: bg.w, h: bg.h, px: bg.d }).length,
    f = locked ? sil(F.frames[0], F.rim, '#14112a', 0.95) : F.frames[0],
    ctx = await b.newContext({ viewport: { width: v.W, height: v.H }, deviceScaleFactor: v.dpr }),
    pg = await ctx.newPage();
  pg.on('pageerror', (e) => (bad++, console.error(name, e.message)));
  await pg.setContent(`<meta charset="utf-8"><style>${css}${STYLE}</style><div id="root"></div>`);
  await pg.addScriptTag({ content: js });
  await pg.evaluate(async () => {
    await window.G.fonts;
    await Promise.all(
      ['700 20px "Pixelify Sans"', '400 20px "Pixelify Sans"', '600 14px Rubik', '800 14px Rubik'].map((q) =>
        document.fonts.load(q, 'Iığüşöç ab'),
      ),
    );
  });
  const over = await pg.evaluate(
    mount.toString().replace(/^/, '(') +
      `)(${JSON.stringify({
        ...v,
        id,
        open,
        locked,
        have: 1,
        ids: IDS,
        rows: ROWS,
        av: AV,
        lock: LOCK,
        body: BODY[lay],
        scene: url({ w: bg.w, h: bg.h, px: bg.d }),
        fig: url(f),
        fw: f.w * v.z,
        fh: f.h * v.z,
        fx: (cx - 146) * v.z,
        fy: (v.floor - F.sole) * v.z,
      })})`,
  );
  if (over?.length) console.log(name, 'taşan:', over);
  await pg.waitForTimeout(80);
  await pg.screenshot({ path: path.join(OUT, `${name}.png`) });
  console.log(name, 'sahne PNG', raw, 'bayt');
  await ctx.close();
}
// özet: iki telefon düzeni ve PC yan yana, 1:1
if (!only) {
  const pg = await b.newPage({ viewport: { width: 4660, height: 1920 } }),
    pic = (n, t) =>
      `<figure><figcaption>${t}</figcaption><img src="data:image/png;base64,${readFileSync(path.join(OUT, `${n}.png`)).toString('base64')}"></figure>`;
  await pg.setContent(
    `<meta charset="utf-8"><style>${css}body{margin:0;background:#f4f1ea;font:800 44px Rubik;color:#15171c}main{display:flex;gap:40px;padding:30px 40px}figcaption{height:70px}figure{margin:0}img{display:block}</style><main>${pic('telefon-a-pinar', 'Telefon A')}${pic('telefon-b-pinar', 'Telefon B')}${pic('pc-pinar', 'PC')}</main>`,
  );
  await pg.evaluate(() => document.fonts.load('800 44px Rubik'));
  await pg.waitForTimeout(150);
  await pg.screenshot({ path: path.join(OUT, 'ozet.png') });
}
// bekleyiş kareleri: nefes, saç ucu, göz kırpma (sahne içinde, 2×); GIF'e dışarıda çevrilir
if (args.includes('--gif')) {
  const v = { w: 300, h: 640, cx: 150, floor: 598 };
  [[0], [0, false, 9], [1, false, 12], [1, false, 4], [0, true]].forEach((a, i) => {
    const bg = A.pinarStage(v),
      f = A.stagePinar(...a),
      px = f.pixels();
    A.ground(
      bg,
      A.PINAR_FEET.map(([x, y, r]) => [v.cx + x, v.floor + y, r]),
      FIG.pinar.shade,
    );
    for (let y = 0; y < f.h; y++)
      for (let x = 0; x < f.w; x++) {
        const q = (y * f.w + x) * 4,
          u = v.cx - 146 + x,
          w = v.floor - A.PINAR_SOLE + y;
        if (px[q + 3] && u >= 0 && u < v.w && w >= 0 && w < v.h)
          bg.d.set(px.subarray(q, q + 4), (w * v.w + u) * 4);
      }
    writeFileSync(path.join(OUT, `pinar-bekleyis-${i}.png`), png({ w: v.w, h: v.h, px: bg.d }));
  });
}
await b.close();
process.exit(bad ? 1 : 0);
