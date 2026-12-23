import { contentPersonas } from './self-murat';
import { describe, expect, it } from 'vitest';
import { DOSSIER, ED, OPENING, PERSONA, QUIP } from '../data';
import { dossierOf, pickMood, replyChance } from './dossier';
import { pickType } from './spawner';
import { Rng } from './rng';
import { ORDER } from './unlocks';

const personas = contentPersonas(Object.keys(PERSONA)); // Murat: ruh hali satırları genel (FK2)
const WAVE = [
  'zombie',
  'yalaka',
  'wa',
  'mail',
  'cal',
  'dakika',
  'bot',
  'fikir',
  'torpilli',
  'kidemli',
  'kene',
  'fitne',
  'hamam',
];

describe('karakter dosyası', () => {
  it('her karakterin dosyası tam: konuşkanlık, dalgada çıkan baş belası, geçerli zaaf, 3 ruh hali', () => {
    for (const p of personas) {
      const d = dossierOf(p);
      expect(d, p).toBe(dossierOf(p));
      expect(d.talk, p).toBeGreaterThan(0);
      expect(d.talk, p).toBeLessThan(0.5);
      expect(WAVE, p).toContain(d.nemesis);
      expect(ED[d.weak], p).toBeTruthy();
      expect(d.mood.length, p).toBeGreaterThanOrEqual(3);
    }
  });
  it('ruh hali etkileri küçük (±%15), her ruh halinin kendi açılış repliği var', () => {
    for (const p of personas)
      for (const m of dossierOf(p).mood) {
        for (const [k, v] of Object.entries(m.fx))
          if (k === 'regen') expect(v).toBeLessThanOrEqual(0.3);
          else {
            expect(v, `${p}/${m.id}/${k}`).toBeGreaterThanOrEqual(0.85);
            expect(v, `${p}/${m.id}/${k}`).toBeLessThanOrEqual(1.3);
          }
        expect(QUIP[p as keyof typeof QUIP][`start@${m.id}`]?.length, `${p}/${m.id}`).toBeGreaterThan(0);
      }
  });
  it('ruh hali her gün tohumlu; dünkü üst üste gelmez; bütün ruh halleri görülür; ağırlık sırası tutar', () => {
    for (const p of personas) {
      let last: string | null = null;
      const seen: Record<string, number> = {};
      for (let d = 0; d < 300; d++) {
        const m = pickMood(p, d, d, last);
        expect(m.id, `${p} gün ${d}`).not.toBe(last);
        seen[m.id] = (seen[m.id] ?? 0) + 1;
        last = m.id;
      }
      const L = dossierOf(p).mood;
      for (const m of L) expect(seen[m.id], `${p}/${m.id}`).toBeGreaterThan(0);
      expect(pickMood(p, 4, 9, null)).toEqual(pickMood(p, 4, 9, null));
    }
  });
  it("baş belasına iki kat cevap; Serkan Hale'den konuşkan", () => {
    expect(replyChance('serkan', dossierOf('serkan').nemesis)).toBeCloseTo(0.8);
    expect(replyChance('serkan', 'zombie')).toBeGreaterThan(replyChance('hale', 'zombie'));
    expect(replyChance('hale', dossierOf('hale').nemesis)).toBeCloseTo(0.2);
  });
  it('baş belası dalgalarda daha sık gelir', () => {
    const count = (nem?: string) => {
      const r = new Rng(3);
      let n = 0;
      for (let i = 0; i < 4000; i++) if (pickType(600, 'sal', r, null, 1, nem) === 'cal') n++;
      return n;
    };
    expect(count('cal')).toBeGreaterThan(count() * 1.3);
  });
});

describe('açılış metinleri (Personel Dosyası, yükleme ekranı)', () => {
  it('her personanın dosya satırı var ve kısa; yükleme satırları tekrarsız ve kısa', () => {
    for (const id of contentPersonas(ORDER)) {
      expect(DOSSIER[id]?.file, id).toBeTruthy();
      expect(DOSSIER[id].file.length, id).toBeLessThanOrEqual(42);
    }
    expect(new Set(OPENING.boot).size).toBe(OPENING.boot.length);
    for (const l of OPENING.boot) expect(l.length, l).toBeLessThanOrEqual(42);
  });
});
