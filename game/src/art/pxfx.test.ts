import { BRUSH } from './brush-table';
import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { WD } from '../data';
import {
  BULLET_PX,
  bulletPx,
  faksRingPx,
  gustPose,
  gustPoseCone,
  gustPx,
  gustTip,
  GUST_OVER,
  GUST_HITS,
  HERO_HIT,
  heroHit,
  hitPxOf,
  KV_TRAIL_DT,
  poolIdx,
  POOL_END,
  poolPx,
  PX_SHEET_W,
  PXFX,
  PXFX_FRAMES,
  PXFX_NAMES,
  pxAt,
  pxDef,
  pxDur,
  pxIndex,
  pxLayout,
  pxOrigin,
  type PxfxName,
} from './pxfx';

/** T3 PixelLab efektleri: dosya ↔ tablo tutarlılığı, kare adları, yerleşim, kare/ölçek kuralları. */
const DIR = new URL('../assets/vfx/', import.meta.url);

/** PNG başlığı (IHDR): genişlik, yükseklik, bit derinliği, renk tipi */
function ihdr(file: string) {
  const b = readFileSync(new URL(file, DIR));
  expect(b.subarray(1, 4).toString('latin1'), file).toBe('PNG');
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), depth: b[24], type: b[25] };
}

/** RGBA 8 bit, taramasız PNG'yi çöz (yalnız bu klasörün şeritleri; renk tipi 6). */
function rgba(file: string) {
  const b = readFileSync(new URL(file, DIR)),
    { w, h, type } = ihdr(file);
  expect(type, file).toBe(6);
  const idat: Buffer[] = [];
  for (let i = 8; i < b.length;) {
    const len = b.readUInt32BE(i),
      tag = b.subarray(i + 4, i + 8).toString('latin1');
    if (tag === 'IDAT') idat.push(b.subarray(i + 8, i + 8 + len));
    i += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)),
    st = w * 4,
    out = Buffer.alloc(st * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (st + 1)];
    for (let x = 0; x < st; x++) {
      const v = raw[y * (st + 1) + 1 + x],
        a = x >= 4 ? out[y * st + x - 4] : 0,
        u = y > 0 ? out[(y - 1) * st + x] : 0,
        c = x >= 4 && y > 0 ? out[(y - 1) * st + x - 4] : 0,
        pa = Math.abs(u - c),
        pb = Math.abs(a - c),
        pc = Math.abs(a + u - 2 * c),
        pr = pa <= pb && pa <= pc ? a : pb <= pc ? u : c;
      out[y * st + x] = (v + [0, a, u, (a + u) >> 1, pr][f]) & 255;
    }
  }
  return { w, h, px: (x: number, y: number) => out.readUInt32BE((y * w + x) * 4) };
}

describe('pxfx dokusu (T3)', () => {
  it('klasördeki her PNG tabloda, tablodaki her dosya klasörde', () => {
    const files = readdirSync(DIR).filter((f) => f.endsWith('.png'));
    expect(files.sort()).toEqual(PXFX_NAMES.map((n) => PXFX[n].file).sort());
  });

  it('şerit genişliği = kare × sayı, yükseklik = kare; çapa karenin içinde', () => {
    for (const n of PXFX_NAMES) {
      const d = pxDef(n),
        h = ihdr(d.file);
      expect([h.w, h.h], n).toEqual([d.w * d.frames, d.h]);
      expect(h.depth, n).toBe(8);
      expect(d.ax >= 0 && d.ax <= d.w && d.ay >= 0 && d.ay <= d.h, n).toBe(true);
      expect(d.fps > 0 && d.frames > 0, n).toBe(true);
    }
  });

  it('kare adları: <efekt>_<i>, tekrar yok', () => {
    const want = PXFX_NAMES.reduce((a, n) => a + PXFX[n].frames, 0);
    expect(PXFX_FRAMES.length).toBe(want);
    expect(new Set(PXFX_FRAMES).size).toBe(want);
    for (const n of ['latte_proj', 'venti_proj', 'latte_hit', 'venti_hit', 'post_proj', 'post_hit'] as const)
      expect(PXFX_FRAMES, n).toContain(`${n}_0`);
    for (const n of [
      'viral_split',
      'viral_card_mini',
      'death_poof',
      'death_pixels',
      'gm_mail_proj',
      'gm_tell',
    ])
      expect(PXFX_FRAMES, n).toContain(`${n}_0`);
  });

  it('yerleşim: çakışma yok, tuval içinde, en çok PX_SHEET_W (2048) geniş', () => {
    const L = pxLayout();
    expect(PX_SHEET_W).toBe(2048); // T9b rüzgâr şeritleri 1360/1720; iPhone WebGL doku sınırı ≥ 4096
    expect(L.W).toBeLessThanOrEqual(PX_SHEET_W);
    const box = PXFX_NAMES.map((n) => ({
      n,
      x0: L.at[n].x,
      y0: L.at[n].y,
      x1: L.at[n].x + PXFX[n].w * PXFX[n].frames,
      y1: L.at[n].y + PXFX[n].h,
    }));
    for (const a of box) {
      expect(a.x1 <= L.W && a.y1 <= L.H, a.n).toBe(true);
      for (const b of box)
        if (a !== b)
          expect(a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0, `${a.n}×${b.n}`).toBe(true);
    }
  });

  it('kare indeksi: döngü sarar, tek seferlik son karede kalır, NaN/negatif 0', () => {
    expect(pxIndex('latte_proj', 0)).toBe(0);
    expect(pxIndex('latte_proj', 4 / 12)).toBe(0); // 4 kare @12 fps → başa döner
    expect(pxIndex('latte_proj', 5 / 12 + 1e-6)).toBe(1);
    expect(pxIndex('death_poof', 10)).toBe(PXFX.death_poof.frames - 1);
    expect(pxIndex('death_poof', NaN)).toBe(0);
    expect(pxIndex('death_poof', -1)).toBe(0);
    expect(pxAt('gm_mail_proj', 0)).toBe('gm_mail_proj_0');
    expect(pxDur('death_poof')).toBeCloseTo(0.375); // 6 kare @16 fps (manifest)
    expect(pxOrigin('post_proj')).toEqual([0.5, 1]); // lipost_0 ile aynı origin
  });

  it('GM maili PixelLab zarfı (boss mermisi weekend)', () => {
    expect(BULLET_PX.weekend).toBe('gm_mail_proj');
    expect(PXFX.gm_mail_proj.loop).toBe(true);
  });
});

describe('pxfx rötuşu (CEO 2026-12-13: halka ince ve kısa, ölüm blokları net)', () => {
  const WHITE = 0xffffffff;
  it('latte/Venti isabeti: beyaz halka 1 px (2×2 beyaz blok yok), 4. kareden sonra beyaz yok', () => {
    for (const n of ['latte_hit', 'venti_hit'] as const) {
      const d = pxDef(n),
        im = rgba(d.file);
      for (let f = 1; f < d.frames; f++) {
        let white = 0,
          blocks = 0;
        for (let y = 0; y < d.h; y++)
          for (let x = 0; x < d.w; x++) {
            const X = f * d.w + x;
            if (im.px(X, y) !== WHITE) continue;
            white++;
            if (
              x + 1 < d.w &&
              y + 1 < d.h &&
              [im.px(X + 1, y), im.px(X, y + 1), im.px(X + 1, y + 1)].every((v) => v === WHITE)
            )
              blocks++;
          }
        expect(blocks, `${n} kare ${f}: kalın beyaz bant`).toBeLessThanOrEqual(2); // buz parıltısı; eski bant onlarca
        if (f >= 3) expect(white, `${n} kare ${f}: halka bitti`).toBe(0);
      }
    }
  });
  it('ölüm pikselleri: kare 2+ takım grisi (#5c6270, mor zeminle aynı parlaklık) yok; yarı saydam piksel yok', () => {
    const d = pxDef('death_pixels'),
      im = rgba(d.file);
    for (let y = 0; y < d.h; y++)
      for (let X = 0; X < d.w * d.frames; X++) {
        const v = im.px(X, y),
          a = v & 255;
        expect(a === 0 || a === 255, `alfa ${a}`).toBe(true);
        if (X >= 2 * d.w && a) expect(v >>> 8, `kare ${Math.floor(X / d.w)} gri`).not.toBe(0x5c6270);
      }
  });
});

describe('T8b boss şeritleri (PixelLab dalga 2)', () => {
  const OL = 0x15171c;
  /** kare içi 4-komşu: saydam olmayan, çizgi olmayan pikselin saydam komşusu (kare kenarı da dış sayılır) yok */
  function bareEdges(n: PxfxName) {
    const d = pxDef(n),
      im = rgba(d.file);
    let bare = 0;
    for (let f = 0; f < d.frames; f++)
      for (let y = 0; y < d.h; y++)
        for (let x = 0; x < d.w; x++) {
          const v = im.px(f * d.w + x, y);
          if ((v & 255) === 0 || v >>> 8 === OL) continue;
          for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            const X = x + dx,
              Y = y + dy;
            if (X < 0 || X >= d.w || Y < 0 || Y >= d.h) continue; // kare kenarı: çizgi eklenemez
            if ((im.px(f * d.w + X, Y) & 255) === 0) {
              bare++;
              break;
            }
          }
        }
    return bare;
  }
  const PARTICLES: PxfxName[] = [
    'boss_hit',
    'can_grade_hit',
    'can_band_hit',
    'summon_mark_gold',
    'summon_mark_orange',
    'summon_mark_cyan',
    'm55_rush_hit',
    'kuyruk_portion_hit',
    'kuyruk_ladle_swing',
    'kuyruk_tray_hit',
    'kuyruk_tray_proj',
    'bedo_prompt_hit',
    'gm_dash_hit',
  ];
  it('PixelLab parçacıkları 1 px #15171c dış çizgili (çıplak kenar yok)', () => {
    for (const n of PARTICLES) expect(bareEdges(n), n).toBe(0);
  });
  const T3 = /^(latte|venti|post|viral|death|gm_mail|gm_tell$)/;
  it('yarı saydam piksel yok (bütün T8b şeritleri)', () => {
    for (const n of PXFX_NAMES.filter((k) => !T3.test(k))) {
      const d = pxDef(n),
        im = rgba(d.file);
      let semi = 0;
      for (let y = 0; y < d.h; y++)
        for (let X = 0; X < d.w * d.frames; X++) {
          const a = im.px(X, y) & 255;
          if (a !== 0 && a !== 255) semi++;
        }
      expect(semi, n).toBe(0);
    }
  });
  it('Çan bandı vuruşu beyaz çekirdeksiz (tam ekran flaş gibi okunmaz)', () => {
    const d = pxDef('can_band_hit'),
      im = rgba(d.file);
    let white = 0;
    for (let y = 0; y < d.h; y++)
      for (let X = 0; X < d.w * d.frames; X++) if (im.px(X, y) >>> 8 === 0xffffff) white++;
    expect(white).toBe(0);
  });
  it('Hayro öncü uyarısı zemin halkasından ayrı: kesikler beyaz, koyu altın kesik yok', () => {
    const d = pxDef('lead_tell_kuyruk'),
      im = rgba(d.file);
    let white = 0;
    for (let y = 0; y < d.h; y++)
      for (let X = 0; X < d.w * d.frames; X++) {
        const c = im.px(X, y) >>> 8;
        if ((im.px(X, y) & 255) === 0) continue;
        expect(c).not.toBe(0x8a6d00);
        if (c === 0xffffff) white++;
      }
    expect(white).toBeGreaterThan(100);
  });
  it('boss mermileri PixelLab karesine, isabetleri kendi şeridine bağlı', () => {
    expect(bulletPx('tray', 'kuyruk', 'tray')).toBe('kuyruk_tray_proj');
    expect(bulletPx('gradeD')).toBe('can_grade_proj');
    expect(bulletPx('gradeC')).toBe('can_grade_proj');
    expect(bulletPx('prompt', 'bedo', 'ring')).toBe('bedo_prompt_proj');
    expect(bulletPx('weekend', 'gm', 'mail')).toBe('gm_mail_proj');
    expect(bulletPx('weekend', 'gm', 'ring')).toBe('gm_ring_proj');
    expect(bulletPx('nope')).toBeUndefined();
    expect(hitPxOf('kuyruk_tray_proj')).toBe('kuyruk_tray_hit');
    expect(hitPxOf('gm_mail_proj')).toBe('boss_hit');
    expect(hitPxOf(undefined)).toBe('boss_hit');
  });
  it('uyarı şeritleri uyarı süresi kadar (tele ms = kare / fps)', () => {
    expect(pxDur('lead_tell')).toBeCloseTo(0.6);
    expect(pxDur('kuyruk_portion_tell')).toBeCloseTo(0.8);
    expect(pxDur('m55_rush_tell')).toBeCloseTo(0.9);
    expect(pxDef('can_grades_tell').boss).toBe(true);
    expect(pxDef('gm_dash_ghost').boss).toBe(true);
    expect(pxDef('boss_hit').boss).toBeUndefined();
  });
});

describe('T9b kahraman silah şeritleri (PixelLab dalga 2 + el çizimi)', () => {
  const OL = 0x15171c;
  const HERO: PxfxName[] = [
    'faks_ring_l1',
    'faks_ring_l2',
    'faks_ring_l3',
    'telgraf_ring',
    'faks_hit',
    'telgraf_hit',
    'legacy_pool',
    'monolit_pool',
    'legacy_hit',
    'kv_proj',
    'altinkv_proj',
    'altinkv_spark',
    'kv_hit',
    'altinkv_hit',
    'hbub_proj',
    'hallettik_proj',
    'hbub_pop',
    'hallettik_pop',
    'tepsi_cay',
    'cayocagi_tray',
    'tepsi_trail',
    'lodos_gust',
    'poyraz_gust',
    'lodos_hit',
    'poyraz_hit',
    'cay_splash',
  ];
  /** kare içi 4-komşu çıplak kenar (T8b ile aynı ölçüt) */
  function bare(n: PxfxName) {
    const d = pxDef(n),
      im = rgba(d.file);
    let k = 0;
    for (let f = 0; f < d.frames; f++)
      for (let y = 0; y < d.h; y++)
        for (let x = 0; x < d.w; x++) {
          const v = im.px(f * d.w + x, y);
          if ((v & 255) === 0 || v >>> 8 === OL) continue;
          const open = [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ].some(([dx, dy]) => {
            const X = x + dx,
              Y = y + dy;
            return X >= 0 && X < d.w && Y >= 0 && Y < d.h && (im.px(f * d.w + X, Y) & 255) === 0;
          });
          if (open) k++;
        }
    return k;
  }
  it('26 şerit tabloda; dünya ölçeği (boss bayrağı yok), kare sayısı ve fps manifestle', () => {
    for (const n of HERO) expect(PXFX[n], n).toBeDefined();
    for (const n of HERO) expect(pxDef(n).boss, n).toBeUndefined();
    // örnekler (manifest): halka 7@24, birikinti 8@8, rüzgâr 10@24, mermiler döngü
    expect([PXFX.faks_ring_l1.frames, PXFX.faks_ring_l1.fps]).toEqual([7, 24]);
    expect([PXFX.legacy_pool.frames, PXFX.legacy_pool.fps]).toEqual([8, 8]);
    expect([PXFX.lodos_gust.frames, PXFX.lodos_gust.fps]).toEqual([10, 24]);
    for (const n of [
      'kv_proj',
      'altinkv_proj',
      'hbub_proj',
      'hallettik_proj',
      'tepsi_cay',
      'cayocagi_tray',
    ] as const)
      expect(PXFX[n].loop, n).toBe(true);
    for (const n of HERO.filter((k) => !/_proj$|tepsi_cay|cayocagi_tray/.test(k)))
      expect(pxDef(n).loop, n).toBe(false);
  });
  it('her şerit 1 px #15171c dış çizgili (PixelLab rüzgâr/isabet/çay dahil, prep aracı ekler)', () => {
    for (const n of HERO) expect(bare(n), n).toBe(0);
  });
  it('halka şeritleri verideki alanla aynı boy (hasar alanı değişmez, efekt ×1)', () => {
    const r = (id: string, i: number) => (WD[id].r as number[])[i];
    expect(pxDef('faks_ring_l1').ring).toBe(r('faks', 0));
    expect(pxDef('faks_ring_l2').ring).toBe(r('faks', 1));
    expect(pxDef('faks_ring_l3').ring).toBe(r('faks', 2));
    expect(pxDef('telgraf_ring').ring).toBe(r('telgraf', 0));
    expect(pxDef('legacy_pool').ring).toBe(r('legacy', 2));
    expect(pxDef('monolit_pool').ring).toBe(r('monolit', 0));
    expect(pxDef('hbub_pop').ring).toBe(r('hallederiz', 2));
    expect(pxDef('hallettik_pop').ring).toBe(r('hallettik', 0));
    // halka karenin içine sığar (yatay yarıçap ≤ çapadan kenara)
    for (const n of ['faks_ring_l1', 'faks_ring_l2', 'faks_ring_l3', 'telgraf_ring'] as const) {
      const d = pxDef(n);
      expect(d.ring! <= Math.min(d.ax, d.w - d.ax), n).toBe(true);
    }
  });
  it('faks halkası: seviyenin yarıçapına göre şerit, Telgraf altın halka', () => {
    const r = WD.faks.r as number[];
    expect(faksRingPx('faks', r[0])).toBe('faks_ring_l1');
    expect(faksRingPx('faks', r[1])).toBe('faks_ring_l2');
    expect(faksRingPx('faks', r[2])).toBe('faks_ring_l3');
    expect(faksRingPx('faks', r[0] * 0.6)).toBe('faks_ring_l1'); // Tadil B küçük halkalar
    expect(faksRingPx('telgraf', 74)).toBe('telgraf_ring');
  });
  it('şekil süresi: halka eski 0,3 sn halka kadar, rüzgâr menzili şerit boyunda (uç en çok ~20 px taşar)', () => {
    for (const n of ['faks_ring_l1', 'faks_ring_l2', 'faks_ring_l3', 'telgraf_ring'] as const)
      expect(Math.abs(pxDur(n) - 0.3), n).toBeLessThan(0.02);
    // çizimin ucu hasar alanında biter: her kademede en çok GUST_OVER taşar, geride de kalmaz
    for (const id of ['lodos', 'poyraz'] as const) {
      for (const L of WD[id].len as number[]) {
        const d = gustTip(gustPx(id, L)) - L;
        expect(d, `${id} ${L}`).toBeLessThanOrEqual(GUST_OVER);
        expect(d, `${id} ${L}`).toBeGreaterThanOrEqual(0);
      }
      // alan çarpanı (0,7 lanet … büyük alan): hiç taşmaz, büyüdükçe kısalmaz
      let prev = 0;
      for (let k = 0.7; k <= 2.5; k += 0.05) {
        const L = (WD[id].len as number[])[0] * k,
          tip = gustTip(gustPx(id, L));
        expect(tip - L, `${id} ×${k.toFixed(2)}`).toBeLessThanOrEqual(GUST_OVER);
        expect(tip).toBeGreaterThanOrEqual(prev);
        prev = tip;
      }
    }
    const reach = (n: 'lodos_gust' | 'poyraz_gust') => pxDef(n).w - pxDef(n).ax;
    const len = WD.lodos.len as number[],
      plen = (WD.poyraz.len as number[])[0];
    expect(reach('lodos_gust')).toBeGreaterThanOrEqual(len[2]);
    expect(reach('lodos_gust') - len[0]).toBeLessThanOrEqual(50); // l1 80: uç 48 px öne (manifest: kabul)
    expect(reach('poyraz_gust')).toBeGreaterThanOrEqual(plen);
    expect(reach('poyraz_gust') - plen).toBeLessThanOrEqual(20);
    // rüzgâr eni şeridin yüksekliğine sığar
    expect(pxDef('lodos_gust').h).toBeGreaterThanOrEqual((WD.lodos.w as number[])[2]);
    expect(pxDef('poyraz_gust').h).toBeGreaterThanOrEqual((WD.poyraz.w as number[])[0]);
  });
  it('rüzgâr yönü (Survivor dışı, T9b): sağ/sol aynalı, aşağı/yukarı ±90°, çapraz en yakın ana yön, NaN güvenli', () => {
    expect(gustPose(1, 0)).toEqual({ flip: false, rot: 0 });
    expect(gustPose(-1, 0)).toEqual({ flip: true, rot: 0 });
    expect(gustPose(0, 1)).toEqual({ flip: false, rot: Math.PI / 2 });
    expect(gustPose(0, -1)).toEqual({ flip: false, rot: -Math.PI / 2 });
    expect(gustPose(-0.8, 0.6)).toEqual({ flip: true, rot: 0 });
    expect(gustPose(0.3, -0.95).rot).toBe(-Math.PI / 2);
    expect(gustPose(NaN, NaN)).toEqual({ flip: false, rot: 0 });
  });
  it('rüzgâr yönü (Survivor koni, T26 tur 2): hedef açısına döner; sol yarı aynalı + açı − π, hiç baş aşağı değil, NaN güvenli', () => {
    expect(gustPoseCone(1, 0)).toEqual({ flip: false, rot: 0 });
    expect(gustPoseCone(-1, 0)).toEqual({ flip: true, rot: 0 });
    expect(gustPoseCone(-1, -0)).toEqual({ flip: true, rot: 0 });
    expect(gustPoseCone(0, 1)).toEqual({ flip: false, rot: Math.PI / 2 });
    expect(gustPoseCone(0, -1)).toEqual({ flip: false, rot: -Math.PI / 2 });
    expect(gustPoseCone(NaN, NaN)).toEqual({ flip: false, rot: 0 });
    expect(gustPoseCone(0, 0)).toEqual({ flip: false, rot: 0 });
    // her yön: aynalı şerit (−1, 0) yönünü gösterir, döndürülünce hedefle aynı; rot (−π/2, π/2]
    for (let k = 0; k < 64; k++) {
      const a = (k / 64) * 2 * Math.PI - Math.PI,
        ux = Math.cos(a),
        uy = Math.sin(a),
        { flip, rot } = gustPoseCone(ux, uy),
        bx = flip ? -1 : 1;
      expect(rot, `a=${a}`).toBeGreaterThan(-Math.PI / 2 - 1e-9);
      expect(rot, `a=${a}`).toBeLessThanOrEqual(Math.PI / 2 + 1e-9);
      expect(bx * Math.cos(rot), `a=${a}`).toBeCloseTo(ux, 9);
      expect(bx * Math.sin(rot), `a=${a}`).toBeCloseTo(uy, 9);
    }
    expect(GUST_HITS).toBe(3);
  });
  it('birikinti kareleri: doğuş 0–1 bir kez, döngü 2–5, son 0,25 sn 6–7; en kısa ömre sığar', () => {
    expect(poolIdx('legacy_pool', 0, 3)).toBe(0);
    expect(poolIdx('legacy_pool', 0.13, 3)).toBe(1);
    expect(poolIdx('legacy_pool', 0.25, 3)).toBe(2);
    expect(poolIdx('legacy_pool', 0.75, 3)).toBe(2 + (4 % 4)); // 6. kare sayımı → döngü başa
    for (let t = 0.25; t < 3 - POOL_END; t += 0.05) {
      const k = poolIdx('legacy_pool', t, 3);
      expect(k >= 2 && k <= 5, `t ${t}`).toBe(true);
    }
    expect(poolIdx('legacy_pool', 3 - 0.2, 3)).toBe(6);
    expect(poolIdx('legacy_pool', 3 - 0.05, 3)).toBe(7);
    expect(poolIdx('monolit_pool', 10, 7)).toBe(7);
    expect(poolIdx('legacy_pool', NaN, NaN)).toBe(0);
    // en kısa Legacy ömrü (3 sn) doğuş + sönüşten uzun
    const min = Math.min(...(WD.legacy.life as number[]));
    expect(2 / PXFX.legacy_pool.fps + POOL_END).toBeLessThan(min);
    expect(poolPx(false)).toBe('legacy_pool');
    expect(poolPx(true)).toBe('monolit_pool');
  });
  it('isabet eşlemesi: evrim kendi şeridi, fırça vuruşu kendisi çizer, diğer silahlar eski kıvılcım', () => {
    expect(heroHit('faks')?.px).toBe('faks_hit');
    expect(heroHit('telgraf')?.px).toBe('telgraf_hit');
    expect(heroHit('monolit')?.px).toBe('legacy_hit');
    expect(heroHit('cayocagi')?.px).toBe('cay_splash');
    // fırça efektinin (brush-table.ts) kendi yıldızı var: ikinci kıvılcım binmez
    for (const id of Object.keys(BRUSH)) expect(heroHit(id), id).toBeNull();
    expect(heroHit('kase')).toBeUndefined();
    expect(heroHit(undefined)).toBeUndefined();
    // her evrim tabloda, temeliyle aynı kahramanın şeridinde
    for (const id of Object.keys(HERO_HIT)) {
      const b = WD[id]?.base;
      expect(WD[id], id).toBeDefined();
      if (b) expect(b in HERO_HIT, `${id} → ${b}`).toBe(true);
    }
  });
  it('Altın Kartvizit izi: 2 karede bir, ömrü kısa → kart başına en çok 3 canlı', () => {
    expect(KV_TRAIL_DT).toBeCloseTo(2 / 16);
    expect(Math.ceil(pxDur('altinkv_spark') / KV_TRAIL_DT)).toBeLessThanOrEqual(3);
  });
});
