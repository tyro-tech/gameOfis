// T15a lobi v2 önizlemesi: game/src/art/lobby-v2-art.ts sahnesini atlas persona sprite'larıyla birleştirir.
// HUD / kart / BAŞLA wireframe yerlerinde düz renk yer tutucu (sahne bağlanınca Engineer çizer).
//   node game/tools/playtests/2026-12-14-lobby-v2-mock.mjs [çıkış klasörü]   (varsayılan docs/generated/lobby-v2/)
//   → art-pc.png (1280×800), art-phone.png (402×874), art-se.png (375×667), art-sky-modes.png, art-parts.png
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const GAME = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const ROOT = resolve(GAME, '..');
const OUT = resolve(ROOT, process.argv[2] ?? 'docs/generated/lobby-v2');
mkdirSync(OUT, { recursive: true });

const { outputFiles } = await build({
  stdin: {
    contents: `export { lobbyV2Art, lobbyV2Sprite, LOBBY_V2_LAYOUT, SPRITE_FOOT } from './src/art/lobby-v2-art.ts';
export { skyAt } from './src/ui/menu-art.ts';`,
    resolveDir: GAME,
    loader: 'ts',
  },
  bundle: true,
  format: 'iife',
  globalName: 'LV2',
  write: false,
});
const atlasPng =
  'data:image/png;base64,' + readFileSync(resolve(GAME, 'public/assets/sprites.png')).toString('base64');
const atlas = JSON.parse(readFileSync(resolve(GAME, 'public/assets/sprites.json'), 'utf8'));

const b = await chromium.launch({ args: ['--mute-audio'] });
const pg = await b.newPage();
await pg.addScriptTag({ content: outputFiles[0].text });
const shots = await pg.evaluate(
  async ({ atlasPng, atlas }) => {
    const { lobbyV2Art, lobbyV2Sprite, SPRITE_FOOT, skyAt } = window.LV2;
    const img = new Image();
    img.src = atlasPng;
    await img.decode();
    const fr = Array.isArray(atlas.frames)
      ? Object.fromEntries(atlas.frames.map((f) => [f.filename, f.frame]))
      : Object.fromEntries(Object.entries(atlas.frames).map(([k, v]) => [k, v.frame]));
    const toCanvas = (w, h, px) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const d = new ImageData(new Uint8ClampedArray(px), w, h);
      c.getContext('2d').putImageData(d, 0, 0);
      return c;
    };
    const crowd = { a: lobbyV2Sprite('lobby_crowd_a_0'), b: lobbyV2Sprite('lobby_crowd_b_0') };
    const crowdC = { a: toCanvas(40, 34, crowd.a.px), b: toCanvas(40, 34, crowd.b.px) };
    // persona: atlas karesi sağa bakar → kuyruk sola baksın diye çevrilir; ayak (20,31)
    const putAtlas = (g, key, fx, fy, flip = true) => {
      const f = fr[key];
      if (!f) throw new Error('kare yok: ' + key);
      g.save();
      const x = fx - SPRITE_FOOT.x,
        y = fy - SPRITE_FOOT.y;
      if (flip) {
        g.translate(x + f.w, y);
        g.scale(-1, 1);
        g.drawImage(img, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
      } else g.drawImage(img, f.x, f.y, f.w, f.h, x, y, f.w, f.h);
      g.restore();
    };
    const putCrowd = (g, v, fx, fy) => g.drawImage(crowdC[v], fx - SPRITE_FOOT.x, fy - SPRITE_FOOT.y);

    // Sıra doluluğu (Cenk: Hikâye Pınar başta; Survivor 2–3 açık persona + silüet; Fazla Mesai yalnız seçili persona)
    const QUEUE = {
      pc: {
        story: ['pinar_idle_0', 'a', 'b', 'a'],
        survivor: ['erhan_idle_0', 'mahmut_idle_1', 'serkan_idle_2', 'b', 'a'],
        overtime: ['timur_idle_0'],
      },
      phone: {
        story: ['pinar_idle_0', 'a'],
        survivor: ['erhan_idle_0', 'mahmut_idle_1'],
        overtime: ['timur_idle_0'],
      },
    };
    const MORE = { story: '+3', survivor: '+5', overtime: '' };

    /** sanat karesi: arka → sıra personaları (y sırasıyla) → ön katman */
    function scene(kind, sel, h) {
      const fr0 = lobbyV2Art(kind, { sel, sky: skyAt(sel, sel, 9), t: 1.2 }, h);
      const c = document.createElement('canvas');
      c.width = fr0.w;
      c.height = fr0.h;
      const g = c.getContext('2d');
      g.putImageData(new ImageData(new Uint8ClampedArray(fr0.back), fr0.w, fr0.h), 0, 0);
      for (const lane of fr0.layout.lanes) {
        const q = QUEUE[kind][lane.mode];
        // arkadakiler önce (sağdan sola), baştaki en son
        for (let i = q.length - 1; i >= 0; i--) {
          const p = lane.feet[i];
          if (!p) continue;
          if (q[i].length === 1) putCrowd(g, q[i], p.x, p.y);
          else putAtlas(g, q[i], p.x, p.y);
        }
      }
      const fc = toCanvas(fr0.w, fr0.h, fr0.front);
      g.drawImage(fc, 0, 0);
      return { c, L: fr0.layout };
    }

    /** ekran: sanatı tam sayı ölçekle yerleştir, HUD yer tutucuları + mod plakası adları */
    function screen(kind, W, H, k, ox, oy, sel, artH) {
      const { c, L } = scene(kind, sel, artH);
      const cv = document.createElement('canvas');
      cv.width = W;
      cv.height = H;
      const g = cv.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.fillStyle = '#0e0f16';
      g.fillRect(0, 0, W, H);
      g.drawImage(c, 0, 0, c.width, c.height, ox, oy, c.width * k, c.height * k);
      const R = (bx, col, a = 0.85) => {
        g.globalAlpha = a;
        g.fillStyle = col;
        g.fillRect(ox + bx.x * k, oy + bx.y * k, bx.w * k, bx.h * k);
        g.globalAlpha = 1;
      };
      const label = (bx, t, col, px) => {
        g.fillStyle = col;
        g.font = `bold ${px}px monospace`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(t, ox + (bx.x + bx.w / 2) * k, oy + (bx.y + bx.h / 2) * k + 1);
      };
      const NAME = { story: 'HİKÂYE', survivor: 'SURVIVOR', overtime: 'FAZLA MESAİ' };
      const COL = { story: '#ffc45c', survivor: '#f0d640', overtime: '#e85468' };
      for (const l of L.lanes)
        label(l.plate, NAME[l.mode], l.mode === sel ? COL[l.mode] : '#8a8698', kind === 'pc' ? 12 : 9);
      // HUD / kart / CTA yer tutucuları (düz renk)
      R(L.hud.badge, '#3a3550');
      R(L.hud.quit, '#3a3550');
      R(L.hud.gear, '#3a3550');
      R(L.hud.card, '#262338', 0.9);
      R(L.hud.cta, '#e0bc2a', 0.95);
      if (kind === 'phone')
        for (let i = 0; i < L.lanes.length; i++) {
          const m = MORE[L.lanes[i].mode],
            p = L.more[i];
          if (!m) continue;
          R({ x: p.x - 7, y: p.y - 4, w: 14, h: 8 }, '#1c2040', 0.9);
          label({ x: p.x - 7, y: p.y - 4, w: 14, h: 8 }, m, '#dce2ec', 11);
        }
      return cv.toDataURL('image/png');
    }

    const out = {};
    out['art-pc.png'] = screen('pc', 1280, 800, 4, 0, 40, 'story');
    out['art-phone.png'] = screen('phone', 402, 874, 3, 6, 0, 'story');
    out['art-se.png'] = screen('phone', 375, 667, 2, 57, 0, 'survivor', 333);

    // üç mod: PC sahnesi ×2 yan yana (cam + ışık lekesi + seçili sıra)
    {
      const k = 2,
        W = 320 * k,
        H = 180 * k,
        cv = document.createElement('canvas');
      cv.width = W * 3 + 16;
      cv.height = H;
      const g = cv.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.fillStyle = '#0e0f16';
      g.fillRect(0, 0, cv.width, cv.height);
      ['story', 'survivor', 'overtime'].forEach((m, i) => {
        const { c } = scene('pc', m);
        g.drawImage(c, 0, 0, 320, 180, i * (W + 8), 0, W, H);
      });
      out['art-sky-modes.png'] = cv.toDataURL('image/png');
    }

    // parçalar ×4: turnike (seçili + sönük), danışma, cam, figüran, danışman
    {
      const k = 4,
        { c } = scene('pc', 'story'),
        { c: cOff } = scene('pc', 'overtime');
      const crops = [
        ['turnike seçili', c, 44, 62, 100, 40],
        ['turnike sönük', cOff, 44, 62, 100, 40],
        ['danışma', c, 0, 112, 66, 66],
        ['cam', c, 252, 0, 68, 180],
        ['koridor', c, 0, 80, 20, 64],
        ['asansör+tabela', c, 0, 0, 250, 62],
      ];
      const spr = [
        ['danışman', toCanvas(40, 34, lobbyV2Sprite('lobby_clerk_0').px)],
        ['figüran a', crowdC.a],
        ['figüran b', crowdC.b],
        ['Pınar (ölçek)', null],
      ];
      const cv = document.createElement('canvas');
      cv.width = 1420;
      cv.height = 900;
      const g = cv.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.fillStyle = '#20222e';
      g.fillRect(0, 0, cv.width, cv.height);
      g.font = 'bold 14px monospace';
      let x = 10,
        y = 24,
        rowH = 0;
      const place = (name, w, h, draw) => {
        if (x + w > cv.width - 10) {
          x = 10;
          y += rowH + 30;
          rowH = 0;
        }
        g.fillStyle = '#dce2ec';
        g.fillText(name, x, y - 6);
        draw(x, y);
        x += w + 16;
        rowH = Math.max(rowH, h);
      };
      for (const [n, src, sx, sy, w, h] of crops)
        if (n !== 'cam')
          place(n, w * k, h * k, (px, py) => g.drawImage(src, sx, sy, w, h, px, py, w * k, h * k));
      for (const [n, s] of spr)
        place(n, 40 * k, 34 * k, (px, py) => {
          g.fillStyle = '#3e4358';
          g.fillRect(px, py, 40 * k, 34 * k);
          if (s) g.drawImage(s, 0, 0, 40, 34, px, py, 40 * k, 34 * k);
          else {
            const f = fr['pinar_idle_0'];
            g.drawImage(img, f.x, f.y, f.w, f.h, px, py, f.w * k, f.h * k);
          }
        });
      const cam = crops.find((q) => q[0] === 'cam');
      place('cam ×2', 68 * 2, 180 * 2, (px, py) => g.drawImage(c, 252, 0, 68, 180, px, py, 136, 360));
      void cam;
      out['art-parts.png'] = cv.toDataURL('image/png');
    }
    return out;
  },
  { atlasPng, atlas },
);
await b.close();
for (const [n, url] of Object.entries(shots)) {
  writeFileSync(resolve(OUT, n), Buffer.from(url.split(',')[1], 'base64'));
  console.log('→', resolve(OUT, n));
}
