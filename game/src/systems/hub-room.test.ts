// Çay ocağı sahnesi F3A (ADR 0019 adım 3): bayrak kapalı eşlik, nesne → ekran eşlemesi, atlanabilirlik, yerleşim.
import { describe, expect, it } from 'vitest';
import { next, type HubEntry } from './flow-machine';
import {
  HUB_ARM_MS,
  HUB_HOOK,
  HUB_MAX_MS,
  ROOM,
  ROOM_ACTS,
  ROOM_LABEL,
  TUTANAK_LABEL,
  hubAfter,
  leaveLabel,
  muratHere,
  objHit,
  roomEvent,
  roomLayout,
  ROOM_FIT,
  roomOn,
  shiftNext,
  shopClose,
  tagBox,
  type RoomData,
} from './hub-room';
import { HUB_ART_H, HUB_ART_W } from '../ui/hub-art';

const ON: RoomData = { ...ROOM, on: true };
const OFF: RoomData = { ...ROOM, on: false };
const entry: HubEntry = { persona: 'pinar', weekEnd: false, win: true, mode: 'survivor' };

describe('bayrak', () => {
  it('varsayılan AÇIK (F5F); `?ocak=0` kapatır, `?ocak` kapalı veride açar', () => {
    expect(ROOM.on).toBe(true);
    expect(roomOn('')).toBe(true);
    expect(roomOn('?test')).toBe(true);
    expect(roomOn('?test&ocak=0')).toBe(false);
    expect(roomOn('?ocak=0&test')).toBe(false);
    expect(roomOn('?test', OFF)).toBe(false);
    expect(roomOn('?test&ocak', OFF)).toBe(true);
    expect(roomOn('?ocak=1', OFF)).toBe(true);
    expect(HUB_HOOK('?ocakx')).toBeNull();
    expect(HUB_HOOK('?test')).toBeNull();
    expect(roomOn('', ON)).toBe(true);
  });
  it('kapalıyken tutanak olayı bugünküyle birebir aynı, etiket bugünkü (null)', () => {
    for (const mode of ['survivor', 'tutorial', 'overtime', 'daily', undefined] as const)
      for (const weekEnd of [false, true])
        for (const win of [false, true]) {
          const n = shiftNext({ persona: 'ibo', weekEnd, win, mode }, '?test&ocak=0');
          expect(n.label).toBeNull();
          expect(n.ev).toEqual({ type: 'next', persona: 'ibo', weekEnd, mode });
          expect(Object.keys(n.ev).sort()).toEqual(['mode', 'persona', 'type', 'weekEnd']);
        }
  });
  it('kapalıyken akış makinesi bugünkü yolu verir (sabah / hafta sonu Özlük)', () => {
    const off = (weekEnd: boolean, win: boolean) =>
      next('result', shiftNext({ persona: 'pinar', weekEnd, win, mode: 'survivor' }, '?ocak=0').ev);
    expect(off(false, true)).toEqual({ state: 'prep', steps: [{ op: 'morning', persona: 'pinar' }] });
    expect(off(false, false)).toEqual({ state: 'prep', steps: [{ op: 'morning', persona: 'pinar' }] });
    expect(off(true, true)).toEqual({
      state: 'shop',
      steps: [
        { op: 'stop', scene: 'Game' },
        { op: 'start', scene: 'Shop', data: { weekend: true, persona: 'pinar' } },
      ],
    });
  });
  it('açıkken yalnız takvimli modlar (Survivor, Hikâye) ocağa uğrar; Fazla Mesai, Vaka, eğitim uğramaz', () => {
    expect(hubAfter('survivor', '', ON)).toBe(true);
    expect(hubAfter('story', '', ROOM)).toBe(true); // Hikâye `hub: true` (bayraktan bağımsız; mod kapalı)
    for (const m of ['overtime', 'daily', 'tutorial'] as const) expect(hubAfter(m, '', ON)).toBe(false);
    expect(hubAfter(undefined, '', ON)).toBe(false);
    expect(
      shiftNext({ persona: 'pinar', weekEnd: false, win: true, mode: 'tutorial' }, '?ocak').label,
    ).toBeNull();
  });
});

describe('açıkken akış: her mesai sonu tek tıkla ocağa', () => {
  const at = (weekEnd: boolean, win: boolean) => {
    const n = shiftNext({ persona: 'pinar', weekEnd, win, mode: 'survivor' }, '?ocak');
    expect(n.label).toBe(TUTANAK_LABEL);
    return next('result', n.ev);
  };
  it('kazanç, kayıp ve hafta sonu: tutanak → ocak (tek olay), giriş verisi ocağa geçer', () => {
    for (const [weekEnd, win] of [
      [false, true],
      [false, false],
      [true, true],
    ] as const) {
      const o = at(weekEnd, win);
      expect(o.state).toBe('hub');
      expect(o.steps).toEqual([
        { op: 'stopRun' },
        { op: 'start', scene: 'Hub', data: { persona: 'pinar', weekEnd, win, mode: 'survivor' } },
      ]);
    }
  });
});

describe('nesne → ekran eşlemesi', () => {
  it('nesneler: eylem kapalı kümede, her eylem bir kez (Murat, Özlük, Sicil, Devam + F4B pano, ziyaretçi, Bedo)', () => {
    expect(ROOM.objects.map((o) => o.act).sort()).toEqual([...ROOM_ACTS].sort());
    expect(
      ROOM.objects
        .filter((o) => ['talk', 'shop', 'record', 'leave'].includes(o.act))
        .map((o) => ROOM_LABEL[o.act]),
    ).toEqual(['Murat Bey', 'Özlük', 'Sicil', 'Devam']);
  });
  it('Özlük → ShopScene (menü kipi), Sicil → ServiceRecordScene; ikisi de "Kapat" ile ocağa döner', () => {
    const shop = next('hub', roomEvent('shop', entry)!);
    expect(shop).toEqual({
      state: 'shop',
      steps: [{ op: 'start', scene: 'Shop', data: { weekend: false, persona: 'pinar', hub: entry } }],
    });
    expect(next('shop', { type: 'back', hub: entry })).toEqual({
      state: 'hub',
      steps: [{ op: 'start', scene: 'Hub', data: entry }],
    });
    const rec = next('hub', roomEvent('record', entry)!);
    expect(rec).toEqual({ state: 'record', steps: [{ op: 'start', scene: 'Sicil', data: { hub: entry } }] });
    expect(next('record', { type: 'back', hub: entry }).state).toBe('hub');
  });
  it('menüden açılan Özlük/Sicil bugünkü gibi menüye döner (veri yok)', () => {
    expect(next('menu', { type: 'open', screen: 'shop', persona: 'pinar' }).steps).toEqual([
      { op: 'start', scene: 'Shop', data: { weekend: false, persona: 'pinar' } },
    ]);
    expect(next('menu', { type: 'open', screen: 'record', persona: 'pinar' }).steps).toEqual([
      { op: 'start', scene: 'Sicil' },
    ]);
    expect(next('record', { type: 'back' })).toEqual({
      state: 'menu',
      steps: [{ op: 'start', scene: 'Title' }],
    });
    // ocaktayken verisiz `open` geçersiz (ocağa dönüş yolu kaybolmasın)
    expect(next('hub', { type: 'open', screen: 'shop', persona: 'pinar' }).invalid).toBe(true);
  });
  it("Devam: kısa sabah (F3C); hafta sonunda Hafta sonu (Özlük, Pazartesi'ye kısa sabah); Murat sahnede kalır", () => {
    expect(roomEvent('talk', entry)).toBeNull();
    expect(next('hub', roomEvent('leave', entry)!)).toEqual({
      state: 'prep',
      steps: [{ op: 'morning', persona: 'pinar', short: true }],
    });
    const we = next('hub', roomEvent('leave', { ...entry, weekEnd: true })!);
    expect(we).toEqual({
      state: 'shop',
      steps: [{ op: 'start', scene: 'Shop', data: { weekend: true, persona: 'pinar', short: true } }],
    });
    // Özlük (hafta sonu) Kapat → Pazartesi sabahı da kısa
    const close = shopClose({ weekend: true, persona: 'pinar', hub: null, short: true });
    expect(next('shop', close)).toEqual({
      state: 'prep',
      steps: [{ op: 'morning', persona: 'pinar', short: true }],
    });
  });
  it('Özlük Kapat: bayrak kapalıyken olay bugünküyle birebir (short alanı yok)', () => {
    expect(shopClose({ weekend: true, persona: 'ibo', hub: null })).toEqual({
      type: 'morning',
      persona: 'ibo',
    });
    expect(shopClose({ weekend: false, persona: 'ibo', hub: null })).toEqual({ type: 'back' }); // T31: Özlük de Sicil gibi Personel Dosyası'na döner
    expect(shopClose({ weekend: false, persona: 'ibo', hub: entry })).toEqual({ type: 'back', hub: entry });
    expect(next('shop', { type: 'morning', persona: 'ibo' }).steps).toEqual([
      { op: 'morning', persona: 'ibo' },
    ]);
  });
  it('Devam etiketi tutanaktaki hedef: ertesi sabah / aynı gün tekrar / hafta sonu', () => {
    expect(leaveLabel(entry, 'Aynı Gün Tekrar')).toBe('ERTESİ SABAH');
    expect(leaveLabel({ ...entry, win: false }, 'Aynı Gün Tekrar')).toBe('AYNI GÜN TEKRAR');
    expect(leaveLabel({ ...entry, weekEnd: true }, 'x')).toBe('HAFTA SONU');
  });
  it('oyuncu Murat Bey ise tezgâh boş (kendine çay vermez)', () => {
    expect(muratHere('murat')).toBe(false);
    expect(muratHere('pinar')).toBe(true);
  });
});

describe('atlanabilirlik (≤ 10 sn)', () => {
  it('Devam açılıştan en geç HUB_ARM_MS sonra dokunuşa açık; tavanın çok altında', () => {
    expect(HUB_ARM_MS).toBeGreaterThan(0);
    expect(HUB_ARM_MS).toBeLessThanOrEqual(1000);
    expect(HUB_ARM_MS).toBeLessThan(HUB_MAX_MS);
  });
  it('ocaktan sabaha tek dokunuş; Esc/Ana menü her zaman', () => {
    expect(next('hub', { type: 'leaveHub', persona: 'pinar' }).invalid).toBeUndefined();
    expect(next('hub', { type: 'quit' }).state).toBe('menu');
  });
});

describe('yerleşim: tam sayı ölçek, kaydırma yok, hedef ≥ 44 pt', () => {
  const inside = (b: { x: number; y: number; w: number; h: number }, W: number, H: number) =>
    b.x >= 0 && b.y >= 0 && b.x + b.w <= W + 1e-6 && b.y + b.h <= H + 1e-6;
  const overlap = (a: { x: number; y: number; w: number; h: number }, b: typeof a) =>
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  // mantıksal piksel: telefon (CSS), iPhone SE, tablet, 1366, 1080p (s 2 → 960×540), 4K (s 4)
  const PROFILES: [string, number, number, number, number][] = [
    ['iphone-402', 402, 874, 59, 34],
    ['iphone-se', 375, 667, 20, 0],
    ['tablet', 768, 1024, 24, 20],
    ['1366', 1366, 768, 0, 0],
    ['1080p', 960, 540, 0, 0],
    ['4k', 960, 540, 0, 0],
  ];
  it('sanat tuvali veriyle aynı', () => expect(ROOM.art).toEqual([HUB_ART_W, HUB_ART_H]));
  for (const [id, W, H, top, bottom] of PROFILES)
    it(id, () => {
      const L = roomLayout(W, H, { top, bottom, left: 0, right: 0 });
      expect(Number.isInteger(L.k) && L.k >= 2, `${id} k=${L.k}`).toBe(true);
      if (id === 'iphone-402') expect(L.k, 'telefon ×3').toBe(3); // dikey tuval ekranı doldurur
      for (const b of [L.art, L.cap, L.btn, L.menu])
        expect(inside(b, W, H), `${id} ${JSON.stringify(b)}`).toBe(true);
      expect(Number.isInteger(L.art.x) && Number.isInteger(L.art.y)).toBe(true);
      expect(overlap(L.art, L.cap) || overlap(L.cap, L.btn)).toBe(false);
      // Devam = kapının etiketi: sanatın içinde, kapının altında; başka nesnenin kutusunu örtmez (tek birincil eylem)
      const art = L.art,
        bt = L.btn;
      expect(
        bt.x >= art.x && bt.y >= art.y && bt.x + bt.w <= art.x + art.w && bt.y + bt.h <= art.y + art.h,
      ).toBe(true);
      const door = ROOM.objects.find((o) => o.act === 'leave')!;
      expect(bt.y).toBeGreaterThanOrEqual(art.y + (door.rect[1] + door.rect[3]) * L.k);
      for (const o of ROOM.objects.filter((q) => q.act !== 'leave'))
        expect(overlap(objHit(o, L), bt), `${id} ${o.id} × Devam`).toBe(false);
      expect(overlap(L.menu, L.art)).toBe(false);
      expect(L.btn.h).toBeGreaterThanOrEqual(44);
      expect(L.menu.h).toBeGreaterThanOrEqual(44);
      expect(L.btn.y + L.btn.h).toBeLessThanOrEqual(H - bottom); // alt başparmak bölgesi, güvenli alan içinde
      for (const o of ROOM.objects) {
        const h = objHit(o, L);
        expect(h.w, `${id} ${o.id}`).toBeGreaterThanOrEqual(44);
        expect(h.h).toBeGreaterThanOrEqual(44);
      }
      // Devam'a giden nesne kutuları birbirinin çoğunu örtmez (ayrı hedefler)
      const hits = ROOM.objects.filter((o) => o.act !== 'talk').map((o) => objHit(o, L));
      for (let i = 0; i < hits.length; i++)
        for (let j = i + 1; j < hits.length; j++) expect(overlap(hits[i], hits[j])).toBe(false);
    });
});

describe('çay ocağı telefonda dikey alanı doldurur (F3D)', () => {
  // 402×874 dikey: güvenli alan 0 (tarayıcı) ve iPhone çentik payı (59 üst / 34 alt)
  for (const [id, top, bottom] of [
    ['safe-0', 0, 0],
    ['iphone-notch', 59, 34],
  ] as const)
    it(id, () => {
      const W = 402,
        H = 874,
        L = roomLayout(W, H, { top, bottom, left: 0, right: 0 }),
        t = top + ROOM_FIT.GAP,
        b = H - bottom - ROOM_FIT.GAP;
      expect(L.k).toBe(3); // tam sayı ölçek
      expect(L.art.y - (t + ROOM_FIT.TOP), 'başlık–sahne boşluğu yok').toBe(0);
      expect(L.cap.y, 'söz sahneye bitişik').toBe(L.art.y + L.art.h + ROOM_FIT.GAP);
      const below = b - (L.cap.y + L.cap.h);
      expect(below, `söz altı ${below}`).toBeGreaterThanOrEqual(0);
      expect(below).toBeLessThanOrEqual(ROOM_FIT.LINE);
      expect(L.cap.h).toBeGreaterThanOrEqual(ROOM_FIT.CAP_H);
      expect(L.cap.h).toBeLessThanOrEqual(ROOM_FIT.CAP_MAX);
      // Devam: ≥ 44 pt, güvenli alan içinde, ekranın alt yarısında (başparmak bölgesi)
      expect(L.btn.h).toBeGreaterThanOrEqual(44);
      expect(L.btn.y + L.btn.h / 2).toBeGreaterThan(H / 2);
      expect(L.btn.y + L.btn.h).toBeLessThanOrEqual(H - bottom);
    });
});

describe('etiket yerleşimi (F4C okunurluk)', () => {
  const visitor = ROOM.objects.find((o) => o.act === 'visit')!,
    pano = ROOM.objects.find((o) => o.act === 'clues')!;
  const overlap = (a: { x: number; y: number; w: number; h: number }, b: typeof a) =>
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  // telefon 402×874 (çentik + ev çubuğu), PC 1920×1080 → mantıksal 960×540, küçük telefon 375×667
  it.each([
    [402, 874, 59, 34],
    [960, 540, 0, 0],
    [375, 667, 20, 0],
  ])("%i×%i: ziyaretçi etiketi bacakları, Devam'ı ve söz kutusunu örtmez, ekranda", (W, H, top, bottom) => {
    const L = roomLayout(W, H, { top, bottom, left: 0, right: 0 }),
      [rx, ry, rw, rh] = visitor.rect,
      legs = { x: L.art.x + rx * L.k, y: L.art.y + (ry + rh / 2) * L.k, w: rw * L.k, h: (rh / 2) * L.k },
      b = tagBox(visitor, L, 72, 22, H - bottom);
    expect(overlap(b, legs)).toBe(false);
    expect(overlap(b, L.btn)).toBe(false);
    expect(overlap(b, L.cap)).toBe(false);
    expect(b.y).toBeGreaterThanOrEqual(top);
    expect(b.y + b.h).toBeLessThanOrEqual(H - bottom);
  });
  it('pano şeridinin düz işlev etiketi var ("Pano", yeni mizah yok), dokunma hedefi ≥ 44 pt', () => {
    expect(pano.tag).not.toBe('none');
    expect(ROOM_LABEL.clues).toBe('Pano');
    for (const [W, H] of [
      [402, 874],
      [960, 540],
    ]) {
      const L = roomLayout(W, H),
        hb = objHit(pano, L),
        b = tagBox(pano, L, 48, 22, H);
      expect(Math.min(hb.w, hb.h)).toBeGreaterThanOrEqual(44);
      expect(overlap(b, L.btn)).toBe(false);
      expect(b.y).toBeGreaterThanOrEqual(L.art.y);
    }
  });
});
