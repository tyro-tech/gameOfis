import { describe, expect, it } from 'vitest';
import { OFFER, type OfferData } from '../data';
import {
  ackMigrated,
  offerView,
  buyOffer,
  feeOf,
  isOff,
  NEUTRAL,
  notePaid,
  OFFER_IDS,
  offerOf,
  offerRun,
  ot,
  priceOf,
  ranksOf,
  refundAll,
  thousands,
  toggleOffer,
} from './offer';

const sv = (gold = 10000, up: Record<string, number> = {}) =>
  ({ gold, up }) as Parameters<typeof buyOffer>[0];
const ALL = ['a04', 'a14'];

describe('Teklif Paketi fiyatı (survivor-mode §7.2)', () => {
  it('işlem ücreti ⌊10 × 1,08^N⌋', () => {
    expect(feeOf(0)).toBe(10);
    expect(feeOf(10)).toBe(21);
    expect(feeOf(20)).toBe(46);
    expect(feeOf(38)).toBe(186);
  });
  it('fiyat = taban × r + ücret(N)', () => {
    expect(priceOf('sigorta', {})).toBe(40 + 10);
    expect(priceOf('sigorta', { sigorta: 2 })).toBe(40 * 3 + feeOf(2));
    expect(priceOf('rapor', { rapor: 1 })).toBeNull();
    expect(priceOf('yok', {})).toBeNull();
  });
  it('N tavan üstü rütbeyi saymaz, bilinmeyen id saymaz', () => {
    expect(ranksOf({ sigorta: 9, hiz: 4, premium: 3 })).toBe(5);
  });
  it('tüm paket toplamı sonlu ve sıralı alımla aynı', () => {
    const s = sv(1e6);
    let paid = 0;
    for (const id of OFFER_IDS())
      for (let i = 0; i < OFFER.items[id].max; i++) {
        const r = buyOffer(s, id, ALL);
        expect(r.ok).toBe(true);
        if (r.ok) paid += r.price;
      }
    expect(offerOf(s).paid).toBe(paid);
    expect(s.gold).toBe(1e6 - paid);
    expect(buyOffer(s, 'sigorta', ALL)).toEqual({ ok: false, why: 'max' });
  });
});

describe('alım, kilit, iade, askı', () => {
  it('başarım kilidi: a04 yoksa Yeniden Değerlendir alınamaz', () => {
    expect(buyOffer(sv(), 'reroll', [])).toEqual({ ok: false, why: 'locked' });
    expect(buyOffer(sv(), 'reroll', ['a04']).ok).toBe(true);
  });
  it('yetersiz ₺', () => {
    const s = sv(49);
    expect(buyOffer(s, 'sigorta', [])).toEqual({ ok: false, why: 'gold' });
    expect(s.gold).toBe(49);
    expect(s.up).toEqual({});
  });
  it('tek dokunuş iade kuruşu kuruşuna döner, tekrar alınabilir', () => {
    const s = sv(1000);
    buyOffer(s, 'sigorta', []);
    buyOffer(s, 'prim', []);
    notePaid(s, 60); // Hikâye Özlük alımı
    s.up.premium = 1;
    s.gold -= 60;
    const back = refundAll(s);
    expect(back).toBe(50 + 80 + 60); // prim: 70 + ⌊10 × 1,08⌋
    expect(s.gold).toBe(1000);
    expect(s.up).toEqual({});
    expect(refundAll(s)).toBe(0);
    expect(buyOffer(s, 'sigorta', []).ok).toBe(true);
  });
  it('iade Esnek ikizini Kıdem’e döndürür', () => {
    const s = { ...sv(), twin: { kidem: 'esnek' as const } };
    refundAll(s);
    expect(s.twin).toEqual({ kidem: 'kidem' });
  });
  it('aç/kapa yalnız tam rütbede', () => {
    const s = sv();
    buyOffer(s, 'yol', []);
    expect(toggleOffer(s, 'yol')).toBeNull();
    buyOffer(s, 'yol', []);
    buyOffer(s, 'yol', []);
    expect(toggleOffer(s, 'yol')).toBe(true);
    expect(isOff(s, 'yol')).toBe(true);
    expect(offerRun(s, true).lv.yol).toBe(0);
    expect(toggleOffer(s, 'yol')).toBe(false);
    expect(offerRun(s, true).lv.yol).toBe(3);
  });
  it('bozuk offer bloğu onarılır', () => {
    const s = { offer: { paid: NaN, off: [3, 'yol', 'yol'], refund: -4 } } as never;
    expect(offerOf(s)).toEqual({ paid: 0, off: ['yol'] });
  });
});

describe('run etkisi: Survivor ile Hikâye ayrı', () => {
  it('Survivor: tavanlar (§7.2) ve kilitli kalem 0', () => {
    const up = { prim: 5, sigorta: 5, yol: 3, kidem: 3, reroll: 3, kapsam: 3 };
    const r = offerRun({ up }, true, { done: ['a04'] });
    expect(r.fx.dmg).toBe(0.4);
    expect(r.fx.hpPct).toBe(0.5);
    expect(r.fx.spd).toBe(0.09);
    expect(r.fx.dtk).toBe(0.09);
    expect(r.fx.hp).toBe(0);
    expect(r.lv.reroll).toBe(3);
    expect(r.lv.kapsam).toBe(0);
    expect(r.fx.reroll).toBe(3);
  });
  it('Survivor: eski rütbe yeni tavanla sınırlanır (yol 5 → 3)', () => {
    expect(offerRun({ up: { yol: 5 } }, true).lv.yol).toBe(3);
  });
  it('Hikâye: bugünkü Özlük formülleri (upg.json fx) birebir', () => {
    const up = {
      sigorta: 2,
      yol: 3,
      yemek: 1,
      prim: 4,
      kidem: 5,
      premium: 2,
      rapor: 1,
      reroll: 2,
      kapsam: 1,
      atla: 1,
    };
    const r = offerRun({ up }, false, { kidemLv: 5 });
    expect(r.fx.hp).toBe(20); // P.hp + 10 × sigorta
    expect(r.fx.spd).toBe(0.15); // 1 + 0,05 × yol
    expect(r.fx.regen).toBe(0.1); // 0,1 × yemek
    expect(r.fx.dmg).toBe(0.24); // 1 + 0,06 × prim
    expect(r.fx.dtk).toBe(0.2); // 1 − 0,04 × kidemLv
    expect(r.fx.magnet).toBe(0.24); // 1 + 0,12 × premium
    expect(r.fx.revive).toBe(1);
    expect(r.fx.reroll).toBe(2);
    expect(r.fx.kapsam).toBe(1);
    expect(r.fx.atla).toBe(1);
    // Teklif Paketi'nin yeni kalemleri Hikâye'de etkisiz
    expect(offerRun({ up: { esenlik: 3, kahve: 3, egitim: 3, hisse: 3 } }, false).fx).toMatchObject({
      ulti: 0,
      xp: 0,
      pay: 0,
      regen: 0,
    });
  });
  it('Hikâye: Esnek yürürlükteyse kidemLv 0, askı işlemez', () => {
    const s = sv(0, { kidem: 5 });
    offerOf(s).off.push('kidem');
    expect(offerRun(s, false, { kidemLv: 0 }).fx.dtk).toBe(0);
    expect(offerRun(s, false).fx.dtk).toBe(0.2);
  });
});

describe('metin kapısı', () => {
  const shut: OfferData = { ...OFFER, approved: false };
  it('approved false → nötr sistem metni', () => {
    for (const k of Object.keys(OFFER.text))
      expect(ot(k, 1234, shut)).toBe(NEUTRAL[k].replace('{n}', '1.234'));
  });
  it('onaylı metin kelimesi kelimesine, {n} binlik ayraçla', () => {
    expect(ot('buy')).toBe('Kabul Et');
    expect(ot('migrate', 8679)).toContain('₺8.679 eksiksiz');
    expect(thousands(1234567)).toBe('1.234.567');
    expect(thousands(NaN)).toBe('0');
  });
  it('her onaylı anahtarın nötr karşılığı var', () => {
    for (const k of Object.keys(OFFER.text)) expect(NEUTRAL[k], k).toBeTypeOf('string');
    for (const id of OFFER_IDS()) expect(OFFER.text[`${id}.desc`], id).toBeTruthy();
  });
  it('uzunluk sınırları: açıklama ≤ 40, göç bandı ≤ 90 (₺ 6 hane)', () => {
    for (const id of OFFER_IDS()) expect(ot(`${id}.desc`).length, id).toBeLessThanOrEqual(40);
    expect(ot('migrate', 999999).length).toBeLessThanOrEqual(90);
    for (const id of OFFER_IDS()) expect(OFFER.items[id].name.length, id).toBeLessThanOrEqual(24);
  });
  it('marka adı yok', () => {
    const brands =
      /linkedin|whatsapp|starbucks|google|apple|microsoft|sgk|multinet|sodexo|ticket|edenred|setcard/i;
    for (const s of [...Object.values(OFFER.text), ...Object.values(OFFER.items).map((i) => i.name)])
      expect(s).not.toMatch(brands);
  });
});

describe('offerView (Teklif Paketi ekran modeli)', () => {
  it('boş: 10 kalem al/yetersiz, 3 kalem kilitli; tavan ve askı', () => {
    const sv = { gold: 100, up: {} as Record<string, number> };
    const v = offerView(sv, []);
    expect(v.rows.map((r) => r.id)).toEqual(OFFER_IDS());
    expect(v.rows.filter((r) => r.state === 'locked').map((r) => r.id)).toEqual(['reroll', 'kapsam', 'atla']);
    expect(v.rows.find((r) => r.id === 'sigorta')).toMatchObject({
      state: 'buy',
      price: 50,
      rank: 0,
      per: '+%10',
    });
    expect(v.rows.find((r) => r.id === 'rapor')).toMatchObject({ state: 'poor', price: 410 });
    expect(v.migrated).toBeNull();
    const full = { gold: 0, up: { yol: 3 }, offer: { paid: 200, off: ['yol'], refund: 900 } };
    const w = offerView(full, ['a04']);
    expect(w.rows.find((r) => r.id === 'yol')).toMatchObject({
      state: 'full',
      off: true,
      price: null,
      rank: 3,
    });
    expect(w.rows.find((r) => r.id === 'reroll')?.state).toBe('poor');
    expect(w).toMatchObject({ paid: 200, migrated: 900 });
    ackMigrated(full);
    expect(offerView(full, []).migrated).toBeNull();
  });
});
