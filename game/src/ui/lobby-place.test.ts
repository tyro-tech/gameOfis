// T15c lobi v2 yerleşimi (saf): tam sayı cihaz ölçeği, yatayda ortalı, dokunma ≥ 44 pt, ekranda, çakışmasız.
import { describe, expect, it } from 'vitest';
import { LOBBY_V2_LAYOUT, SPRITE_FOOT, SPRITE_H, lobbyV2Art } from '../art/lobby-v2-art';
import { skyAt } from './menu-art';
import { MIN_TAP } from '../systems/mode-menu';
import {
  CARD_FLOOR_GAP,
  CARD_FLOOR_MIN,
  PLATE_PAD,
  laneCast,
  lobbyFill,
  lobbyFits,
  lobbyPersonas,
  lobbyPlace,
  PHONE_CARD_NEED,
  plateFit,
  plateLabel,
  plateSplit,
} from './lobby-place';
import type { Box } from '../art/lobby-v2-art';
import type { Insets } from './menu-place';

const NO: Insets = { top: 0, bottom: 0, left: 0, right: 0 };
const cases: [string, number, number, number, Insets][] = [
  ['iPhone 402×874', 402, 874, 3, { top: 62, bottom: 34, left: 0, right: 0 }],
  ['iPhone 390×844 çentik', 390, 844, 3, { top: 59, bottom: 34, left: 0, right: 0 }],
  ['iPhone 430×932', 430, 932, 3, { top: 59, bottom: 34, left: 0, right: 0 }],
  ['iPhone SE 375×667', 375, 667, 2, { top: 20, bottom: 0, left: 0, right: 0 }],
  ['iPhone SE güvenli alansız', 375, 667, 2, NO],
  ['Android 412×915 DPR 2,625', 412, 915, 2.625, NO],
  ['Android 412×892', 412, 892, 2.625, { top: 24, bottom: 16, left: 0, right: 0 }],
  ['PC 1280×800', 1280, 800, 1, NO],
  ['iPhone SE1 320×568', 320, 568, 2, NO],
  ['PC 1280×720', 1280, 720, 1, NO],
  ['PC 960×540 (s = 2)', 960, 540, 2, NO],
  ['PC 1366×768', 1366, 768, 1, NO],
  ['PC 1920×1080', 1920, 1080, 1, NO],
  ['PC 1024×600', 1024, 600, 1, NO],
  ['yatay telefon 844×390', 844, 390, 3, { top: 0, bottom: 21, left: 47, right: 47 }],
  ['tablet 768×1024', 768, 1024, 2, { top: 24, bottom: 20, left: 0, right: 0 }],
];

describe('lobbyPlace', () => {
  for (const [name, W, H, k, sa] of cases)
    it(name, () => {
      const p = lobbyPlace(W, H, k, sa);
      // sanatın cihaz pikseli ölçeği tam sayı
      expect(Math.abs(p.u * k - Math.round(p.u * k))).toBeLessThan(1e-6);
      // yatayda ortalı (412 sola kayma hatası): iki yandaki pay eşit (±1 cihaz px)
      const left = p.art.x,
        right = W - p.art.x - p.art.w;
      expect(Math.abs(left - right)).toBeLessThanOrEqual(1 / k + 1e-6);
      expect(lobbyFits(p, W, H)).toEqual([]);
      for (const l of p.lanes) expect(Math.min(l.tap.w, l.tap.h)).toBeGreaterThanOrEqual(MIN_TAP);
      expect(p.cta.h).toBeGreaterThanOrEqual(MIN_TAP);
      // kart ve CTA personaların ayaklarının altında, ekran (güvenli alan) içinde
      const feetBot = Math.max(...p.lanes.map((l) => l.feet.y)) + (SPRITE_H - SPRITE_FOOT.y) * p.u;
      expect(p.card.y).toBeGreaterThanOrEqual(feetBot - 1e-6);
      expect(p.cta.y + p.cta.h).toBeLessThanOrEqual(H + 0.5);
      // telefon: üst küme çentiğin altında, sanat bandının içinde
      if (p.kind === 'phone') {
        expect(p.top.badge.box.y).toBeGreaterThanOrEqual(sa.top - 1e-6);
        expect(p.band).not.toBeNull();
        expect(p.artH).toBeGreaterThanOrEqual(LOBBY_V2_LAYOUT.phone.h);
        // tuval ekrandan uzunsa yalnız alttaki zemin kırpılır; CTA ev çubuğunun üstünde kalır
        expect(p.cta.y + p.cta.h).toBeLessThanOrEqual(H - sa.bottom + 0.5);
      }
    });

  it('telefon tuvali ekran boyunca uzar (SE: alt uzatma yok, 402: uzatma var)', () => {
    const se = lobbyPlace(375, 667, 2, { top: 20, bottom: 0, left: 0, right: 0 });
    expect(se.kind).toBe('phone');
    const ph = lobbyPlace(402, 874, 3, { top: 62, bottom: 34, left: 0, right: 0 });
    expect(ph.artH).toBeGreaterThanOrEqual(282);
  });

  it('PC: üst küme sanatın sağ üstünde, kart ve CTA aynı satırda', () => {
    const p = lobbyPlace(1280, 800, 1, NO);
    expect(p.kind).toBe('pc');
    expect(p.band).toBeNull();
    expect(Math.abs(p.card.y - p.cta.y)).toBeLessThan(1e-6);
    expect(p.gearHit.x + p.gearHit.w).toBeLessThanOrEqual(p.art.x + p.art.w + 1e-6);
  });
});

// T17: kart içeriğe göre boylanır. `need` ModeScene'in gerçek yazıyla ölçtüğü değerler (üç modun en büyüğü, 2026-12-14
// derlemesi; 320'de yazı 12 px alt sınırda, çipler iki satır).
describe('kart içeriğe göre (T17)', () => {
  const T17: [string, number, number, number, Insets, number][] = [
    ['320×568', 320, 568, 2, NO, 80],
    ['375×667', 375, 667, 2, { top: 20, bottom: 0, left: 0, right: 0 }, 80],
    ['402×874', 402, 874, 3, { top: 62, bottom: 34, left: 0, right: 0 }, 71],
    ['412×915', 412, 915, 2.625, NO, 64],
    ['412×892', 412, 892, 2.625, { top: 24, bottom: 16, left: 0, right: 0 }, 64],
    ['1280×800', 1280, 800, 1, NO, 64],
  ];
  const hit = (A: Box, C: Box) => A.x < C.x + C.w && C.x < A.x + A.w && A.y < C.y + C.h && C.y < A.y + A.h;
  for (const [name, W, H, k, sa, need] of T17)
    it(`${name}: metin kartın içinde, kart CTA'ya ve ayaklara binmez`, () => {
      const p = lobbyPlace(W, H, k, sa, { cardNeed: need });
      expect(lobbyFits(p, W, H)).toEqual([]);
      expect(p.card.h).toBeGreaterThanOrEqual(need - 1e-6);
      expect(hit(p.card, p.cta)).toBe(false);
      expect(p.card.y).toBeGreaterThanOrEqual(p.feetBot - 1e-6);
      expect(p.card.y + p.card.h).toBeLessThanOrEqual(p.cta.y + 1e-6 + (p.kind === 'pc' ? p.cta.h : 0));
      expect(p.cta.y + p.cta.h).toBeLessThanOrEqual(H - sa.bottom + 0.5);
      expect(p.card.x).toBeGreaterThanOrEqual(-0.5);
      expect(p.card.x + p.card.w).toBeLessThanOrEqual(W + 0.5);
      expect(Math.abs(p.u * k - Math.round(p.u * k))).toBeLessThan(1e-6);
      if (p.kind === 'phone') {
        // kart içerik kadar (cihaz pikseline yuvarlı), sanat kutusu kadar değil
        expect(p.card.h).toBeLessThan(need + 1 / k + 1e-6);
        expect(p.card.y - p.feetBot).toBeGreaterThanOrEqual(CARD_FLOOR_MIN - 1e-6);
      }
    });

  it('Android 412: kısalan kartın artan alanı ayak–kart arası ile sahne arasında paylaşılır', () => {
    for (const [W, H, sa] of [
      [412, 915, NO],
      [412, 892, { top: 24, bottom: 16, left: 0, right: 0 }],
    ] as const) {
      const before = lobbyPlace(W, H, 2.625, sa),
        p = lobbyPlace(W, H, 2.625, sa, { cardNeed: 64 });
      expect(p.card.h).toBeLessThan(before.card.h - 40); // 115–123 → 64
      expect(p.art.y).toBeGreaterThan(before.art.y); // sahne aşağı
      expect(p.card.y - p.feetBot).toBeGreaterThanOrEqual(CARD_FLOOR_GAP); // zemin payı kalır
      expect(Math.abs(p.cta.y - before.cta.y)).toBeLessThan(1e-6); // CTA başparmak yerinde
    }
  });

  it('320: sığmayan içerik önce sahneyi yukarı alır; o da yetmezse kart kalan yere kısalır', () => {
    const base = lobbyPlace(320, 568, 2, NO),
      p = lobbyPlace(320, 568, 2, NO, { cardNeed: 80 });
    expect(p.art.y).toBeLessThan(base.art.y);
    expect(p.top.badge.box.y).toBeGreaterThanOrEqual(0);
    const q = lobbyPlace(320, 568, 2, NO, { cardNeed: 400 });
    expect(lobbyFits(q, 320, 568)).toEqual([]);
    expect(q.card.h).toBeLessThan(400);
    expect(q.card.y - q.feetBot).toBeGreaterThanOrEqual(CARD_FLOOR_MIN - 1e-6);
  });

  it('PC ve bozuk değer: kart sanat kutusunda', () => {
    const a = lobbyPlace(1280, 800, 1, NO);
    expect(lobbyPlace(1280, 800, 1, NO, { cardNeed: 30 }).card).toEqual(a.card);
    const b = lobbyPlace(412, 915, 2.625, NO);
    for (const bad of [NaN, -5, 0, Infinity])
      expect(lobbyPlace(412, 915, 2.625, NO, { cardNeed: bad }).card).toEqual(b.card);
  });
});

describe('lobbyPersonas', () => {
  it('Hikâye Pınar; Survivor ve Fazla Mesai seçili persona', () => {
    expect(lobbyPersonas('timur', ['pinar', 'serkan', 'timur'])).toEqual({
      story: 'pinar',
      survivor: 'timur',
      overtime: 'timur',
    });
  });
  it('kilitli ya da boş seçim ilk açık personaya düşer', () => {
    expect(lobbyPersonas('nuri', ['pinar', 'serkan']).survivor).toBe('pinar');
    expect(lobbyPersonas(null, ['serkan']).overtime).toBe('serkan');
    expect(lobbyPersonas(undefined, []).survivor).toBe('pinar');
  });
});

describe('plaka yazısı', () => {
  it('her cihazda plaka iki satır 8 px yazıyı alır (alt renk şeridi hariç)', () => {
    for (const [name, W, H, k, sa] of cases) {
      const p = lobbyPlace(W, H, k, sa);
      for (const l of p.lanes) expect(l.plate.h - p.u, name).toBeGreaterThanOrEqual(16);
    }
  });
  it('Survivor noktasız I ile; Türkçe adlar tr-TR büyük harf', () => {
    expect(plateLabel('survivor', 'Survivor')).toBe('SURVIVOR');
    expect(plateLabel('story', 'Hikâye')).toBe('HİKÂYE');
    expect(plateLabel('overtime', 'Fazla Mesai')).toBe('FAZLA MESAİ');
  });
  it('iki satıra ortadaki boşluktan bölünür; tek kelime bölünmez', () => {
    expect(plateSplit('FAZLA MESAİ')).toEqual(['FAZLA', 'MESAİ']);
    expect(plateSplit('A B C D')).toEqual(['A B', 'C D']);
    expect(plateSplit('SURVIVOR')).toBeNull();
    expect(plateSplit(' X')).toBeNull();
  });
  // eş genişlikli sahte ölçü: harf başına 0,6 × boy, satır yüksekliği = boy
  const mono = (lines: string[], px: number) => ({
    w: Math.max(...lines.map((l) => l.length)) * px * 0.6,
    h: lines.length * px,
  });
  const labels = ['HİKÂYE', 'SURVIVOR', 'FAZLA MESAİ'];
  it('üçü aynı boyda, her biri kendi plakasına sığar; önce tek satır, sığmayan iki satır', () => {
    const f = plateFit(
      labels,
      [0, 1, 2].map(() => ({ w: 60, room: 24 })),
      mono,
    )!;
    expect(f.size).toBe(12);
    expect(f.lines).toEqual([['HİKÂYE'], ['SURVIVOR'], ['FAZLA', 'MESAİ']]);
    for (const [i, l] of f.lines.entries()) {
      const m = mono(l, f.size);
      expect(m.w).toBeLessThanOrEqual(60 - 2 * PLATE_PAD);
      expect(m.h).toBeLessThanOrEqual(24);
      expect(l.join(' ')).toBe(labels[i]);
    }
  });
  it('geniş plakada büyük boy tek satır', () => {
    expect(
      plateFit(
        labels,
        [0, 1, 2].map(() => ({ w: 200, room: 20 })),
        mono,
      ),
    ).toEqual({
      size: 16,
      lines: labels.map((l) => [l]),
    });
  });
  it('8 px altına inmez: sığmıyorsa null; bozuk girdi null', () => {
    expect(
      plateFit(
        labels,
        [0, 1, 2].map(() => ({ w: 30, room: 8 })),
        mono,
      ),
    ).toBeNull();
    expect(plateFit([], [], mono)).toBeNull();
    expect(plateFit(labels, [{ w: 60, room: 24 }], mono)).toBeNull();
    expect(plateFit(['X'], [{ w: 60, room: 24 }], () => ({ w: NaN, h: 1 }))).toBeNull();
  });
});

describe('laneCast (klon persona yok)', () => {
  const persona = (w: unknown) => (w as { persona?: string }).persona;
  const crowd = (w: unknown) => (w as { crowd?: string }).crowd;
  const all = ['story', 'survivor', 'overtime'] as const;
  it('Hikâye sırasında Pınar (seçili persona başkasıyken)', () => {
    for (const sel of all) expect(persona(laneCast(sel, 'ibo').story)).toBe('pinar');
  });
  it('seçili persona tek sırada; öteki sırada figüran', () => {
    const s = laneCast('survivor', 'ibo');
    expect(persona(s.survivor)).toBe('ibo');
    expect(crowd(s.overtime)).toBe('lobby_crowd_a_0');
    const o = laneCast('overtime', 'ibo');
    expect(persona(o.overtime)).toBe('ibo');
    expect(crowd(o.survivor)).toBe('lobby_crowd_a_0');
    const h = laneCast('story', 'serkan');
    expect(persona(h.survivor)).toBe('serkan');
    expect(crowd(h.overtime)).toBeDefined();
  });
  it('hiçbir seçimde aynı persona iki sırada durmaz (Pınar seçiliyken de)', () => {
    for (const p of ['ibo', 'pinar'] as const)
      for (const sel of all) {
        const c = laneCast(sel, p),
          ids = all.map((m) => persona(c[m])).filter(Boolean);
        expect(new Set(ids).size).toBe(ids.length);
        expect(persona(c[sel === 'story' && p !== 'pinar' ? 'survivor' : sel])).toBe(p);
      }
  });
  it('iki figüran farklı', () => {
    const c = laneCast('survivor', 'pinar');
    expect(crowd(c.story)).toBe('lobby_crowd_a_0');
    expect(crowd(c.overtime)).toBe('lobby_crowd_b_0');
  });
});

// T28 (Cenk 2026-12-18 "mod seçim ana ekranı küçülmüş, etrafı siyah"): telefonda ölçek boydan değil genişlikten; Safari
// sekmesinde (araç çubuklu, H < 844) iPhone 3× kalır, sanat ekran genişliğini doldurur (iki yanda ~70 px siyah yok).
describe('telefon ölçeği genişlikten (T28)', () => {
  const SAFARI: [string, number, number][] = [
    ['iPhone 17 Safari 402×800', 402, 800],
    ['iPhone 17 Safari 402×760', 402, 760],
    ['iPhone 16 Safari 393×759', 393, 759],
    ['iPhone 14 Safari 390×780', 390, 780],
  ];
  for (const [name, W, H] of SAFARI)
    it(`${name}: 3×, sanat genişliği doldurur, yerleşim tutar`, () => {
      for (const need of [undefined, 64, 71, PHONE_CARD_NEED]) {
        const p = lobbyPlace(W, H, 3, NO, need === undefined ? {} : { cardNeed: need });
        expect(p.u, `need ${need}`).toBe(3);
        expect(W - p.art.w).toBeLessThanOrEqual(12 + 1e-6);
        if (need !== undefined) {
          expect(lobbyFits(p, W, H)).toEqual([]);
          expect(p.card.h).toBeGreaterThanOrEqual(need - 1e-6);
        }
      }
    });
  it('sığmayan boyda eski ölçek (çerçeve kalır ama yerleşim tutar); bugünkü cihazlar değişmez', () => {
    const short = lobbyPlace(390, 664, 3, NO, { cardNeed: PHONE_CARD_NEED });
    expect(short.u).toBe(2);
    expect(lobbyFits(short, 390, 664)).toEqual([]);
    expect(lobbyPlace(402, 874, 3, { top: 62, bottom: 34, left: 0, right: 0 }).u).toBe(3);
    expect(lobbyPlace(375, 667, 2, NO).u).toBe(2);
    expect(lobbyPlace(320, 568, 2, NO).u).toBe(2);
    expect(lobbyPlace(1280, 800, 1, NO).u).toBe(lobbyPlace(1280, 800, 1, NO, { cardNeed: 64 }).u);
  });
});

describe('kenar dolgusu (T28b): sanatın çevresi sahneyle dolar, siyah bant yok', () => {
  // Cenk 2026-12-18: "çevresi siyah ekran kalın pencere gibi". Ölçek tam sayı kalır; arka katman ekranı kaplar.
  const SIZES: [string, number, number, number, Insets][] = [
    ['390×664 Safari araç çubuğu', 390, 664, 3, NO],
    ['390×844', 390, 844, 3, { top: 59, bottom: 34, left: 0, right: 0 }],
    ['402×874', 402, 874, 3, { top: 62, bottom: 34, left: 0, right: 0 }],
    ['SE 375×667', 375, 667, 2, NO],
    ['430×932', 430, 932, 3, { top: 59, bottom: 34, left: 0, right: 0 }],
    ['PWA 402×874 tam boy', 402, 874, 3, { top: 62, bottom: 34, left: 0, right: 0 }],
    ['PC 1280×800', 1280, 800, 1, NO],
    ['PC 1920×1080', 1920, 1080, 1, NO],
    ['PC 1366×768', 1366, 768, 1, NO],
    ['yatay telefon 844×390', 844, 390, 3, { top: 0, bottom: 21, left: 47, right: 47 }],
  ];
  const BLACK = new Set(['0,0,0', '14,15,22', '41,35,58']); // #000, sahne BG, gövde
  for (const [name, W, H, k, sa] of SIZES)
    it(name, () => {
      const p = lobbyPlace(W, H, k, sa),
        f = lobbyFill(p, W, H),
        x0 = p.art.x - f.l * p.u,
        y0 = p.art.y - f.t * p.u;
      // yerleşim aynı: ölçek tam sayı, dolgu tam sayı sanat pikseli
      expect(Math.abs(p.u * k - Math.round(p.u * k))).toBeLessThan(1e-6);
      for (const v of Object.values(f)) expect(Number.isInteger(v) && v >= 0).toBe(true);
      // arka katman ekranı kaplar (≤ 2 px boşluk kuralı; burada 0)
      expect(x0).toBeLessThanOrEqual(1e-6);
      expect(y0).toBeLessThanOrEqual(1e-6);
      expect(p.art.x + p.art.w + f.r * p.u).toBeGreaterThanOrEqual(W - 1e-6);
      expect(p.art.y + p.art.h + f.b * p.u).toBeGreaterThanOrEqual(H - 1e-6);
      // dolgulu kare: tamponun hiçbir pikseli saydam, siyah ya da sahne zemini değil; ekranın kenar satır/sütunları dahil
      const fr = lobbyV2Art(
        p.kind,
        { sel: 'survivor', sky: skyAt('survivor', 'survivor', 9), t: 1 },
        p.artH,
        f,
      );
      expect(fr.backW).toBe(fr.w + f.l + f.r);
      expect(fr.backH).toBe(fr.h + f.t + f.b);
      const bad = (x: number, y: number) => {
        const i = (y * fr.backW + x) * 4,
          d = fr.back;
        return d[i + 3] !== 255 || BLACK.has(`${d[i]},${d[i + 1]},${d[i + 2]}`);
      };
      // ekranın kenarına düşen sanat pikselleri (sol/sağ sütun, üst/alt satır)
      const cols = [Math.floor(-x0 / p.u), Math.min(fr.backW - 1, Math.floor((W - 1e-6 - x0) / p.u))],
        rows = [Math.floor(-y0 / p.u), Math.min(fr.backH - 1, Math.floor((H - 1e-6 - y0) / p.u))];
      let edge = 0;
      for (const x of cols) for (let y = rows[0]; y <= rows[1]; y++) if (bad(x, y)) edge++;
      for (const y of rows) for (let x = cols[0]; x <= cols[1]; x++) if (bad(x, y)) edge++;
      // tek tük koyu derz pikseli olabilir (asma tavan derzi #0e0f16); bant değil: kenarın %20'sinden az
      const n = 2 * (rows[1] - rows[0] + 1) + 2 * (cols[1] - cols[0] + 1);
      expect(edge / n).toBeLessThan(0.2);
      // saydam piksel hiç yok
      for (let i = 3; i < fr.back.length; i += 4)
        if (fr.back[i] !== 255) throw new Error(`saydam piksel ${i >> 2}`);
    });
  it('dolgusuz çağrı eskisiyle aynı boy (önizleme ve testler)', () => {
    const fr = lobbyV2Art('pc', { sel: 'story', sky: skyAt('story', 'story', 9), t: 0 });
    expect([fr.backW, fr.backH, fr.pad]).toEqual([320, 180, { l: 0, r: 0, t: 0, b: 0 }]);
  });
});
