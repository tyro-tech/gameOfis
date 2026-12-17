import { describe, expect, it } from 'vitest';
import { computeLayout, type InputMode, type Layout, type Rect } from './layout';
import { bandStack } from './hud-v2';
import {
  NOTICE_ANIM_MS,
  NOTICE_FRESH_MS,
  NOTICE_LAYERS,
  NOTICE_PEEK,
  NOTICE_SLIDE,
  NOTICE_STACK_MS,
  noticeStacks,
  stackLook,
  NOTICE_GAP,
  NOTICE_HERO_PORTRAIT,
  NOTICE_MAX_W,
  NOTICE_PAD,
  NOTICE_PLAYER_GAP,
  NOTICE_QUEUE_MAX,
  NOTICE_TOP,
  NoticeQueue,
  passesBoss,
  noticeBox,
  noticeHeroY,
  noticeMs,
  noticeY,
  pickNoticeFont,
  type NoticeFont,
} from './notice-strip';

type Case = [w: number, h: number, dpr: number, input: InputMode, top: number];
// kabul (kart F5G): 402×874, 375×667, 960×540, 1366×768; çentiksiz ve çentikli telefon
const MAIN: Case[] = [
  [402, 874, 3, 'touch', 0],
  [402, 874, 3, 'touch', 59],
  [375, 667, 2, 'touch', 0],
  [960, 540, 1, 'mouse', 0],
  [1366, 768, 1, 'mouse', 0],
  [1366, 768, 1, 'touch', 0],
];
// eski iPhone SE (20 px durum çubuğu): HUD + boss çubuğu ekranın %25'inden aşağı iniyor; en az başlık + 1 satır
const TIGHT: Case[] = [[375, 667, 2, 'touch', 20]];

/** Rubik 12 px satır yüksekliği (Phaser ölçümü ≈ 15) */
const LINE = 15;
/** başlık + 1 satır / başlık + 2 satır, en küçük puntoda */
const ONE = 2 * NOTICE_PAD.y + 2 * LINE + 1,
  TWO = 2 * NOTICE_PAD.y + 3 * LINE + 1;

const lay = ([w, h, dpr, input, t]: Case, hud2: boolean, big: boolean) =>
  computeLayout({ cssW: w, cssH: h, dpr, input, safe: { t, b: 0, l: 0, r: 0 }, hud2, big });
/** UIScene.hudBottom (ultili persona) */
const hudBottom = (L: Layout) => (L.hud.kind === 'strip' ? L.hud.strip!.h + 6 : L.hud.chips.y - 6);
/** HUD öğeleri (boss çubuğu yalnız ayaktayken) */
const hudRects = (L: Layout, bossOn: boolean): Rect[] => {
  const h = L.hud,
    out: Rect[] = [h.identity, h.clock, h.pause, h.ticket];
  if (h.esc) out.push(h.esc);
  // F5J/F5L: dikeyde çip satırı HUD'un parçası; T20: boss çubuğu yığının en altında (çiplerin altı)
  if (h.v2?.chipMode === 'row') out.push(h.chips);
  if (h.v2 && bossOn)
    out.push(h.v2.band ? { ...h.v2.boss, y: bandStack(h, { bossOn, chipsOn: true }).bossY } : h.v2.boss);
  if (h.kind === 'strip') out.push({ x: 0, y: 0, w: L.W, h: h.strip!.h + 2 });
  return out;
};
const xOver = (a: { x: number; w: number }, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w;

function all(cases: Case[], fn: (L: Layout, tag: string, bossOn: boolean, big: boolean) => void) {
  for (const c of cases)
    for (const hud2 of [true, false])
      for (const big of [false, true])
        for (const bossOn of [false, true]) {
          const L = lay(c, hud2, big);
          fn(L, `${c[0]}×${c[1]} t${c[4]} ${c[3]} hud2=${hud2} big=${big} boss=${bossOn}`, bossOn, big);
        }
}
const boxOf = (L: Layout, bossOn: boolean) =>
  noticeBox({ W: L.W, H: L.H, hud: L.hud, bossOn, chipsOn: true, hudBottom: hudBottom(L), playerY: L.H / 2 });

describe('bildirim şeridi yeri (F5G)', () => {
  it("HUD ile çakışmaz, HUD genişliğini aşmaz, HUD'un hemen altında", () => {
    all([...MAIN, ...TIGHT], (L, tag, bossOn) => {
      const b = boxOf(L, bossOn),
        rs = hudRects(L, bossOn).filter((r) => xOver(b, r)),
        low = Math.max(0, ...rs.map((r) => r.y + r.h));
      // HUD öğelerinin hepsi şeridin üstünde biter (yatayda kesişenler)
      expect(b.y, tag).toBeGreaterThanOrEqual(low);
      // aradaki boşluk en çok NOTICE_GAP (ya da HUD satırının kendisi: geniş ekranda boss yuvası)
      expect(b.y, tag).toBeLessThanOrEqual(Math.max(low + NOTICE_GAP, L.hud.identity.y));
      // HUD genişliğinde, tam ekran değil
      expect(b.w, tag).toBeLessThanOrEqual(NOTICE_MAX_W);
      expect(b.x, tag).toBeGreaterThanOrEqual(L.hud.identity.x - 4);
      expect(b.x + b.w, tag).toBeLessThanOrEqual(L.hud.pause.x + L.hud.pause.w + 4);
      // F5L: sabit genişlikli şerit (PC ~520, telefonda ekranın %92'si), ortalı
      if (L.hud.v2) {
        expect({ x: b.x, w: b.w }, tag).toEqual({ x: L.hud.v2.lane.x, w: L.hud.v2.lane.w });
        expect(Math.abs(b.x + b.w / 2 - L.W / 2), tag).toBeLessThanOrEqual(1);
        if (L.hud.v2.band) expect(b.w, tag).toBe(Math.round(L.W * 0.92));
      }
    });
  });
  it('boss yoksa boss yuvasını kullanır (yer tutmaz), varsa çubuğun altına iner', () => {
    for (const c of MAIN) {
      const L = lay(c, true, false),
        v = L.hud.v2!;
      const nb = (bossOn: boolean, chipsOn: boolean) =>
        noticeBox({ W: L.W, H: L.H, hud: L.hud, bossOn, chipsOn, hudBottom: 0, playerY: L.H / 2 }).y;
      if (v.band) {
        // F5L dikey bant: boss ve çip satırı yokken yer tutmaz. T20: hiçbir satır kaymaz; boss çubuğu yığının en
        // altında (çip varsa onların 4 px altı), bildirim boss'un 4 px altında
        expect(nb(false, false)).toBe(L.hud.chips.y);
        expect(nb(true, false)).toBe(L.hud.chips.y + v.chipShift);
        expect(nb(false, true)).toBe(L.hud.chips.y + L.hud.chips.h + NOTICE_GAP);
        expect(nb(true, true)).toBe(L.hud.chips.y + L.hud.chips.h + 4 + v.boss.h + 4);
        continue;
      }
      expect(nb(false, false)).toBe(v.boss.y);
      expect(nb(true, false)).toBe(v.boss.y + v.boss.h + NOTICE_GAP);
    }
  });
  it("ekranın üst %25'i: HUD izin verdikçe başlık + 1 satır %25 içinde", () => {
    all(MAIN, (L, tag, bossOn) => {
      const b = boxOf(L, bossOn),
        q = Math.floor(L.H * NOTICE_TOP);
      // HUD (ve boss çubuğu) zaten %25'e inmiyorsa şerit de inmez
      if (b.y + ONE <= q) expect(b.softH, tag).toBeGreaterThanOrEqual(ONE);
      // şerit en geç HUD'un hemen altında başlar; çentiksiz telefon, boşta: tamamen %25 içinde
      if (!bossOn && c0(L) && L.hud.v2)
        expect(b.y + ONE, tag).toBeLessThanOrEqual(Math.ceil(L.H * NOTICE_TOP));
      // şeridin üst kenarı her durumda %25 içinde ya da HUD + boss çubuğunun hemen altında (önceki test)
      if (!bossOn) expect(b.y, tag).toBeLessThan(q);
    });
  });
  it('oyuncu merkezine en az 80 px: başlık + 2 satıra yer var (SE 20 px çentikte başlık + 1 satır)', () => {
    all(MAIN, (L, tag, bossOn) => {
      const b = boxOf(L, bossOn);
      expect(b.maxH, tag).toBeGreaterThanOrEqual(TWO);
      expect(b.y + b.maxH, tag).toBeLessThanOrEqual(L.H / 2 - NOTICE_PLAYER_GAP);
    });
    all(TIGHT, (L, tag, bossOn) => {
      const b = boxOf(L, bossOn);
      expect(b.maxH, tag).toBeGreaterThanOrEqual(ONE);
      expect(b.y + b.maxH, tag).toBeLessThanOrEqual(L.H / 2 - NOTICE_PLAYER_GAP);
    });
  });
  it("oyuncu ekranın ortasında değilse (kamera sınırı) gerçek y'sine göre", () => {
    const L = lay(MAIN[0], true, false),
      b = noticeBox({ W: L.W, H: L.H, hud: L.hud, bossOn: false, hudBottom: hudBottom(L), playerY: 300 });
    expect(b.y + b.maxH).toBe(300 - NOTICE_PLAYER_GAP);
    const n = noticeBox({ W: L.W, H: L.H, hud: L.hud, bossOn: false, hudBottom: 0, playerY: NaN });
    expect(n.y + n.maxH).toBe(L.H / 2 - NOTICE_PLAYER_GAP);
  });
  it('eski masaüstü köşe düzeninde güvenli oyun bölgesine girmez', () => {
    const L = lay([1366, 768, 1, 'mouse', 0], false, false),
      b = boxOf(L, false);
    expect(L.hud.kind).toBe('corners');
    expect(b.y + b.maxH).toBeLessThanOrEqual(L.hud.safePlay!.y);
    expect(b.x + b.w / 2).toBe(Math.round(L.W / 2));
  });
});
/** çentiksiz mi (identity üst kenarı kenar boşluğu kadar) */
const c0 = (L: Layout) => L.hud.identity.y <= 24;

describe('engeller ve punto', () => {
  it('kesişen engelin altına iner, kesişmeyeni yok sayar', () => {
    const b = { x: 12, y: 124, w: 378 };
    expect(noticeY(b, 40, [])).toBe(124);
    expect(noticeY(b, 40, [{ x: 0, y: 300, w: 400, h: 20 }])).toBe(124);
    // "Eğitimi geç" (sağ, 174–218): şerit 40 px ise üstüne sığar, 60 px ise altına iner
    const skip = { x: 260, y: 174, w: 130, h: 44 };
    expect(noticeY(b, 40, [skip])).toBe(124);
    expect(noticeY(b, 60, [skip])).toBe(222);
    // zincir: ilk engelin altı ikinciye değiyor
    expect(noticeY(b, 60, [skip, { x: 100, y: 230, w: 200, h: 14 }])).toBe(248);
  });
  const meas = (lines: (f: NoticeFont) => number) => (f: NoticeFont) => {
    const n = lines(f);
    return { h: 2 * NOTICE_PAD.y + Math.round(f.title * 1.25) + 1 + n * Math.round(f.sub * 1.25), lines: n };
  };
  it('kısa metin taban puntoda; uzun metin 2 satıra inene dek küçülür; kısaltma yok', () => {
    const roomy = { softH: 200, maxH: 300 };
    expect(
      pickNoticeFont(
        false,
        roomy,
        meas(() => 1),
      ).f,
    ).toEqual({ title: 14, sub: 13 });
    // 13 px'te 3 satır, 12'de 2 satır
    expect(
      pickNoticeFont(
        false,
        roomy,
        meas((f) => (f.sub > 12 ? 3 : 2)),
      ).f,
    ).toEqual({ title: 13, sub: 12 });
    // 12'de bile 3 satır: en küçük (metin aynen, 3 satır)
    const p = pickNoticeFont(
      false,
      roomy,
      meas(() => 3),
    );
    expect(p.f.sub).toBe(12);
    expect(p.lines).toBe(3);
  });
  it('üst paya sığmıyorsa küçülür; Büyük yazıda önce Büyük tabanında kalır', () => {
    // 13 px'te h = 12+18+1+16·2 = 63, 12 px'te 12+16+1+15·2 = 59
    expect(
      pickNoticeFont(
        false,
        { softH: 60, maxH: 200 },
        meas(() => 2),
      ).f.sub,
    ).toBe(12);
    expect(
      pickNoticeFont(
        false,
        { softH: 10, maxH: 200 },
        meas(() => 2),
      ).f.sub,
    ).toBe(13);
    const big = pickNoticeFont(
      true,
      { softH: 10, maxH: 200 },
      meas(() => 2),
    );
    expect(big.f).toEqual({ title: 18, sub: 16 });
    // oyuncuya yer yoksa Büyük yazıda da 12'ye dek iner
    const tight = pickNoticeFont(
      true,
      { softH: 0, maxH: 62 },
      meas(() => 2),
    );
    expect(tight.h).toBeLessThanOrEqual(62);
    expect(tight.f.sub).toBeGreaterThanOrEqual(12);
  });
});

describe('kuyruk', () => {
  const m = (title: string, danger = false) => ({ title, sub: '', danger });
  it('sıra korunur, aynı kart iki kez girmez, ekrandaki kart yeniden girmez', () => {
    const q = new NoticeQueue();
    expect(q.push(m('A'))).toBe(true);
    expect(q.push(m('B'))).toBe(true);
    expect(q.push(m('A'))).toBe(false);
    expect(q.push(m('C'), m('C'))).toBe(false);
    expect([q.next()?.title, q.next()?.title, q.next()]).toEqual(['A', 'B', undefined]);
  });
  it('tehlike kartı öne geçer (tehlikeliler kendi arasında sıralı); dolunca en eski tehlikesiz düşer', () => {
    const q = new NoticeQueue();
    q.push(m('A'));
    q.push(m('B'));
    q.push(m('X', true));
    q.push(m('Y', true));
    expect(q.size).toBe(NOTICE_QUEUE_MAX);
    const out: string[] = [];
    for (let n = q.next(); n; n = q.next()) out.push(n.title);
    expect(out).toEqual(['X', 'Y', 'B']);
  });
  it('T10: boss ayaktayken yalnız tehlike, sistem ve boss akışı kartı geçer; keep bekleyen olay kartlarını düşürür', () => {
    expect(passesBoss({ title: 'DEPARTMAN GRUBU', sub: 'x' })).toBe(false);
    expect(passesBoss({ title: 'TOPLANTI UZADI', sub: '', danger: true })).toBe(true);
    expect(passesBoss({ title: 'BEDO', sub: 'x', sys: true })).toBe(true);
    expect(passesBoss({ title: '', sub: 'Toplantı bitti.', boss: true })).toBe(true);
    const q = new NoticeQueue();
    q.push(m('A'));
    q.push(m('X', true));
    q.keep(passesBoss);
    expect([q.size, q.next()?.title]).toEqual([1, 'X']);
  });
  it('bekleyen varken kart kısa kalır', () => {
    expect(noticeMs(3400, 0)).toBe(3400);
    expect(noticeMs(3400, 2)).toBeLessThan(3400);
    expect(noticeMs(2000, 1)).toBe(2000);
  });
});

describe('F5L bildirim yığını', () => {
  it('katmanlar aşağı kayar, küçülür, solar; en çok NOTICE_LAYERS', () => {
    const a = [0, 1, 2, 3].map(stackLook);
    expect(a[0]).toEqual({ dy: 0, scale: 1, alpha: 1 });
    expect(a[1].dy).toBe(NOTICE_PEEK);
    expect(a[1].dy).toBeGreaterThanOrEqual(4);
    expect(a[1].dy).toBeLessThanOrEqual(6);
    expect(a[2].scale).toBeLessThan(a[1].scale);
    expect(a[2].alpha).toBeLessThan(a[1].alpha);
    expect(a[3]).toEqual(a[NOTICE_LAYERS - 1]);
  });
  it('yeni kart üste biner; önde tehlike varken normal kart bekler', () => {
    const n = { title: 'A', sub: '' },
      d = { title: 'B', sub: '', danger: true };
    expect(noticeStacks(undefined, n)).toBe(true);
    expect(noticeStacks(n, n)).toBe(true);
    expect(noticeStacks(d, n)).toBe(false);
    expect(noticeStacks(d, d)).toBe(true);
    expect(noticeStacks(n, d)).toBe(true);
  });
  it('süreler: ön 4 sn, yığın 8 sn, animasyon ~180 ms, kayma 16–24 px', () => {
    expect(NOTICE_FRESH_MS).toBe(4000);
    expect(NOTICE_STACK_MS).toBe(8000);
    expect(NOTICE_ANIM_MS).toBe(180);
    expect(NOTICE_SLIDE).toBeGreaterThanOrEqual(16);
    expect(NOTICE_SLIDE).toBeLessThanOrEqual(24);
  });
});

describe('F6I bildirimin ilk konumu (noticeHeroY)', () => {
  const base = { slotY: 16, h: 50, H: 768, portrait: false, chipsY: 120, hudBottom: 114, playerY: 384 };
  it('PC: etki çiplerinin hizasında; çip yoksa kimliğin altında', () => {
    expect(noticeHeroY(base)).toBe(120);
    expect(noticeHeroY({ ...base, chipsY: null })).toBe(114 + NOTICE_GAP);
  });
  it('dikey: ekranın oranında', () => {
    expect(noticeHeroY({ ...base, portrait: true, H: 874, playerY: 437 })).toBe(
      Math.round(874 * NOTICE_HERO_PORTRAIT),
    );
  });
  it('oyuncuya ≥ 80 px, boss çubuğunu örtmez, yuvanın üstüne çıkmaz', () => {
    expect(noticeHeroY({ ...base, playerY: 200 }) + base.h).toBeLessThanOrEqual(200 - NOTICE_PLAYER_GAP);
    expect(noticeHeroY({ ...base, bossBarY: 150 }) + base.h).toBeLessThanOrEqual(150 - NOTICE_GAP);
    expect(noticeHeroY({ ...base, playerY: 60 })).toBe(base.slotY);
    expect(noticeHeroY({ ...base, playerY: NaN })).toBe(120);
  });
});
