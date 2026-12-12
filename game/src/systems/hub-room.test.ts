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
  heroBox,
  charArt,
  objArt,
  artPt,
  boxOverlap,
  bubbleLanes,
  placeBubble,
  PANO_SLOT,
  PANO_SLOTS,
  roomForm,
  roomEvent,
  roomLayout,
  ROOM_FIT,
  roomOn,
  shiftNext,
  shopClose,
  tagBox,
  type Box,
  type RoomData,
} from './hub-room';
import { HUB_LAYOUT, hubRoomPixels } from '../art/hub-room-art';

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

describe('yerleşim (T32c, B panorama camı): tam sayı ölçek, ofs + p·k, hedef ≥ 44 pt', () => {
  const artBox = (L: { art: Box; k: number }, r: [number, number, number, number]): Box => ({
    x: L.art.x + r[0] * L.k,
    y: L.art.y + r[1] * L.k,
    w: r[2] * L.k,
    h: r[3] * L.k,
  });
  const inside = (b: Box, W: number, H: number) => b.x >= 0 && b.y >= 0 && b.x + b.w <= W && b.y + b.h <= H;
  const inSafe = (b: Box, L: { safe: Box }) =>
    b.x >= L.safe.x &&
    b.y >= L.safe.y &&
    b.x + b.w <= L.safe.x + L.safe.w &&
    b.y + b.h <= L.safe.y + L.safe.h;
  // mantıksal piksel: telefon (CSS; çentikli ve çentiksiz), iPhone SE, tablet, PC 1280×720, 1366, 1080p (s 2 → 960×540)
  const PROFILES: [string, number, number, number, number, 'pc' | 'phone', number | null][] = [
    ['iphone-402', 402, 874, 0, 0, 'phone', 3],
    ['iphone-402-notch', 402, 874, 59, 34, 'phone', 3],
    ['iphone-390', 390, 844, 47, 34, 'phone', 3],
    ['iphone-se', 375, 667, 20, 0, 'phone', 2],
    ['tablet', 768, 1024, 24, 20, 'phone', 4],
    ['iphone-mini', 375, 812, 44, 34, 'phone', 2],
    ['iphone-max', 430, 932, 59, 34, 'phone', 3],
    ['pc-720', 1280, 720, 0, 0, 'pc', 4],
    ['1366', 1366, 768, 0, 0, 'pc', 4],
    ['1080p', 960, 540, 0, 0, 'pc', 3],
    ['phone-landscape', 844, 390, 0, 21, 'pc', 2],
  ];
  for (const [id, W, H, top, bottom, form, k] of PROFILES)
    it(id, () => {
      const L = roomLayout(W, H, { top, bottom, left: 0, right: 0 }),
        A = HUB_LAYOUT[form];
      expect(L.form).toBe(form);
      expect(Number.isInteger(L.k) && L.k >= 1, `${id} k=${L.k}`).toBe(true);
      if (k) expect(L.k, `${id} ölçek`).toBe(k);
      expect(Number.isInteger(L.art.x) && Number.isInteger(L.art.y)).toBe(true);
      expect([L.art.w, L.art.h]).toEqual([A.size[0] * L.k, A.size[1] * L.k]);
      // ofs + p·k
      expect(artPt(L, [10, 20])).toEqual({ x: L.art.x + 10 * L.k, y: L.art.y + 20 * L.k });
      const keepBot = L.art.y + (A.size[1] - (form === 'phone' ? ROOM_FIT.PHONE_FLOOR_CROP : 0)) * L.k;
      for (const b of [L.btn, L.menu]) expect(inSafe(b, L), `${id} ${JSON.stringify(b)}`).toBe(true);
      expect(L.btn.h).toBeGreaterThanOrEqual(44);
      expect(L.menu.h).toBeGreaterThanOrEqual(44);
      // T31 Geri (sol üst, "‹ Ana menü") Devam'ı ve hiçbir nesneyi örtmez
      expect(boxOverlap(L.menu, L.btn), `${id} Geri × Devam`).toBe(false);
      for (const o of ROOM.objects)
        expect(boxOverlap(L.menu, objHit(o, L)), `${id} Geri × ${o.id}`).toBe(false);
      const door = ROOM.objects.find((o) => o.act === 'leave')!,
        eh = objHit(door, L);
      if (form === 'phone') {
        // başparmak bölgesi: Devam altta, güvenli alanın üstünde, tam genişliğe yakın, ≥ 52 pt
        const P = L.panel!,
          sb = L.safe.y + L.safe.h;
        expect(L.btn.h).toBeGreaterThanOrEqual(52);
        expect(L.btn.y + L.btn.h).toBeLessThanOrEqual(sb - 4);
        expect(L.btn.y + L.btn.h).toBeGreaterThanOrEqual(sb - 16);
        expect(L.btn.w).toBeGreaterThanOrEqual(Math.min(L.safe.w * 0.85, 480));
        // diyalog paneli Devam'ın hemen üstünde, güvenli alanda; sahne (zemin kırpığı hariç) panelin üstünde biter
        expect(inSafe(P, L)).toBe(true);
        expect(P.y + P.h).toBeLessThanOrEqual(L.btn.y);
        expect(L.btn.y - (P.y + P.h)).toBeLessThanOrEqual(12);
        expect(keepBot).toBeLessThanOrEqual(P.y);
        // ölçek küçülmez, tavan kırpılır: en çok PHONE_CEIL_MAX
        expect(L.art.y + ROOM_FIT.PHONE_CEIL_MAX * L.k).toBeGreaterThanOrEqual(top);
        // panel kafaları, Murat'ın tezgâhını, Timur'u, Bedo'yu örtmez; asansör (Devam) görünür, ≥ 44 pt
        const F = HUB_LAYOUT.phone,
          bodies = [
            charArt(F.hero).box,
            charArt(F.visitor).box,
            F.stations.murat.box,
            F.stations.timur.box,
            F.stations.bedo.box,
            [0, F.stations.murat.at[1], 58, 58] as [number, number, number, number],
          ];
        for (const r of bodies) expect(boxOverlap(P, artBox(L, r)), `${id} panel × ${r}`).toBe(false);
        expect(Math.min(eh.w, eh.h)).toBeGreaterThanOrEqual(ROOM_FIT.MIN_PT);
        for (const o of ROOM.objects) {
          expect(boxOverlap(objHit(o, L), P), `${id} ${o.id} × panel`).toBe(false);
          expect(boxOverlap(objHit(o, L), L.btn), `${id} ${o.id} × Devam`).toBe(false);
          expect(boxOverlap(tagBox(o, L, 72, 22), P), `${id} ${o.id} etiketi × panel`).toBe(false);
        }
      } else {
        expect(L.panel).toBeNull();
        // sahne şeridi (tavan şeridi hariç) güvenli alanın içinde
        expect(L.art.y + A.safeTop * L.k).toBeGreaterThanOrEqual(top);
        expect(keepBot).toBeLessThanOrEqual(H - bottom);
        // Devam = asansörün etiketi: düğmenin üst kenarı asansörün tag noktasında
        const tag = artPt(L, HUB_LAYOUT[form].stations.elevator.tag);
        expect(Math.abs(L.btn.y - tag.y)).toBeLessThanOrEqual(1);
        expect(L.btn.x < eh.x + eh.w && eh.x < L.btn.x + L.btn.w, `${id} düğme asansörün altında`).toBe(true);
        for (const o of ROOM.objects.filter((q) => q.act !== 'leave'))
          expect(boxOverlap(objHit(o, L), L.btn), `${id} ${o.id} × Devam`).toBe(false);
      }
      for (const o of ROOM.objects) {
        const h = objHit(o, L);
        expect(Math.min(h.w, h.h), `${id} ${o.id} ≥ 44`).toBeGreaterThanOrEqual(ROOM_FIT.MIN_PT);
        expect(inside(h, W, H), `${id} ${o.id} ekranda`).toBe(true);
        expect(inSafe(h, L), `${id} ${o.id} güvenli alanda`).toBe(true);
        const t = tagBox(o, L, 72, 22);
        expect(inSafe(t, L), `${id} ${o.id} etiketi güvenli alanda`).toBe(true);
        if (o.act !== 'leave') {
          expect(boxOverlap(t, L.btn), `${id} ${o.id} etiketi × Devam`).toBe(false);
          expect(boxOverlap(t, heroBox(L)), `${id} ${o.id} etiketi × kahraman`).toBe(false);
        }
      }
      // ayrı hedefler: dokunma kutuları birbirini örtmez (öndeki üstte olsa da)
      const hits = ROOM.objects.map((o) => [o.id, objHit(o, L)] as const);
      for (let i = 0; i < hits.length; i++)
        for (let j = i + 1; j < hits.length; j++)
          expect(boxOverlap(hits[i][1], hits[j][1]), `${id} ${hits[i][0]} × ${hits[j][0]}`).toBe(false);
    });

  it('form: geniş ekran pc, dikey ekran phone', () => {
    expect(roomForm(1280, 720)).toBe('pc');
    expect(roomForm(390, 844)).toBe('phone');
    expect(roomForm(800, 800)).toBe('phone');
  });
});

describe('nesne → istasyon (T32b sanatı)', () => {
  it('her nesne bir istasyona bağlı; ziyaretçi ayak noktasında, Timur ziyaretçiyse kanepedeki Timur', () => {
    expect(Object.fromEntries(ROOM.objects.map((o) => [o.id, o.station]))).toEqual({
      murat: 'murat',
      pano: 'pano',
      ozluk: 'ozluk',
      sicil: 'sicil',
      devam: 'elevator',
      visitor: 'visitor',
      bedo: 'bedo',
    });
    const vis = ROOM.objects.find((o) => o.act === 'visit')!;
    for (const form of ['pc', 'phone'] as const) {
      const A = HUB_LAYOUT[form];
      expect(objArt(vis, form, 'timur').box).toEqual(A.stations.timur.box);
      const c = objArt(vis, form, 'serkan');
      // ayak noktası kutunun alt ortası
      expect(c.box[0] + c.box[2] / 2).toBe(A.visitor[0]);
      expect(c.box[1] + c.box[3]).toBe(A.visitor[1]);
      expect(c.bubble[1]).toBeLessThan(c.box[1]);
    }
  });
});

describe('balon yerleşimi', () => {
  const area: Box = { x: 10, y: 70, w: 370, h: 700 };
  it('başın üstüne, uca ortalı, alana kıstırılı; üstte yer yoksa altına (kuyruk yukarı)', () => {
    const up = placeBubble({ x: 200, y: 400 }, 120, 60, area, 12);
    expect(up).toEqual({ x: 140, y: 328, w: 120, h: 60, down: true });
    const edge = placeBubble({ x: 20, y: 400 }, 120, 60, area, 12);
    expect(edge.x).toBe(area.x);
    const low = placeBubble({ x: 200, y: 100 }, 120, 60, area, 12);
    expect(low.down).toBe(false);
    expect(low.y).toBe(112);
  });
  it('Devam düğmesini örtmez: önce düğmenin üstüne çıkar, yer yoksa ucun altına', () => {
    const btn: Box = { x: 115, y: 368, w: 172, h: 48 };
    // telefon: Murat'ın başı düğmenin hemen altında; balon başın üstüne konunca düğmeyi örterdi
    const b = placeBubble({ x: 84, y: 393 }, 258, 57, area, 12, [btn]);
    expect(boxOverlap(b, btn)).toBe(false);
    expect(b.y + b.h).toBeLessThanOrEqual(btn.y);
    expect(b.down).toBe(true);
    // engel yoksa bugünkü kural
    expect(placeBubble({ x: 84, y: 393 }, 258, 57, area, 12)).toEqual(
      placeBubble({ x: 84, y: 393 }, 258, 57, area, 12, []),
    );
  });
  it('engelin üstü başa uzaksa seçilmez: ayağın altına iner (kuyruk yukarı)', () => {
    const first: Box = { x: 60, y: 430, w: 320, h: 80 }; // önceki balon (başın hemen üstünde)
    const b = placeBubble({ x: 138, y: 552 }, 260, 57, area, 12, [first], 648);
    expect(b.down).toBe(false);
    expect(b.y).toBe(660);
    expect(boxOverlap(b, first)).toBe(false);
  });
  it('iki balon şeride bölünür: soldaki uç sol şerit, şeritler örtüşmez ve alanda', () => {
    const [a, b] = bubbleLanes({ x: 300 }, { x: 60 }, area, 8);
    expect(a.x).toBeGreaterThan(b.x);
    expect(boxOverlap(a, b)).toBe(false);
    for (const l of [a, b]) {
      expect(l.x).toBeGreaterThanOrEqual(area.x);
      expect(l.x + l.w).toBeLessThanOrEqual(area.x + area.w);
      expect(l.w).toBeGreaterThanOrEqual(area.w * 0.3 - 8);
    }
  });
});

describe('pano yuvaları sanattakiyle aynı (5 gün = 5 yuva)', () => {
  it('her yuvanın dış çerçevesi koyu, içi kart rengi (sarı ya da lami)', () => {
    const f = hubRoomPixels(HUB_LAYOUT.pc.stations.pano.idle.frames[0]);
    expect(f).toBeTruthy();
    const px = (x: number, y: number) => f!.px[y * f!.w + x];
    const out = px(PANO_SLOTS[0][0], PANO_SLOTS[0][1]);
    for (const [x, y] of PANO_SLOTS) {
      expect(px(x, y), `${x},${y} köşe`).toBe(out);
      expect(px(x + PANO_SLOT - 1, y + PANO_SLOT - 1)).toBe(out);
      const mid = px(x + 3, y + 3);
      expect(mid).not.toBe(out);
    }
  });
});

describe('etiket metni', () => {
  it('düz işlev adı ("Pano", yeni mizah yok)', () => {
    expect(ROOM_LABEL.clues).toBe('Pano');
    expect(ROOM_LABEL.leave).toBe('Devam');
  });
});
