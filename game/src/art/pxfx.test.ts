import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import {
  BULLET_PX,
  bulletPx,
  hitPxOf,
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

  it('yerleşim: çakışma yok, tuval içinde, en çok 1024 geniş', () => {
    const L = pxLayout();
    expect(L.W).toBeLessThanOrEqual(1024);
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
