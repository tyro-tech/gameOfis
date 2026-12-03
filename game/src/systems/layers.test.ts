import { contentPersonas } from './self-murat';
import { describe, expect, it } from 'vitest';
import { PERSONA, pickMorning } from '../data';
import { arrivePanel } from './arrive';
import { layerRng, recentOf, remember, type Hist } from './gen';
import { pickTwist } from './meta';

/** Dinamik üretim çekirdeğine bağlı katmanlar (docs/design/dynamic-variety.md): sabah durumu, varış, akşam twist'i. */
const personas = contentPersonas(Object.keys(PERSONA)); // gizli Murat'a özel twist yok (FK2)

describe('çekirdeğe bağlı katmanlar', () => {
  it('sabah durumu: 40 günde üst üste aynısı yok, en az 4 farklı durum', () => {
    for (const p of personas) {
      const h: Hist = {},
        seq: string[] = [];
      for (let d = 1; d <= 40; d++) {
        const m = pickMorning(p, layerRng('morning', p, d, d).next(), recentOf(h, 'morning', p)).id;
        if (seq.length) expect(m, `${p} gün ${d}`).not.toBe(seq[seq.length - 1]);
        seq.push(m);
        remember(h, 'morning', p, m);
      }
      expect(new Set(seq).size, p).toBeGreaterThanOrEqual(4);
    }
  });
  it('varış: tür üst üste gelmez, panel metni son 3 sabahta tekrar etmez', () => {
    for (const p of personas) {
      const h: Hist = {},
        texts: string[] = [];
      let prevKind = '';
      for (let d = 1; d <= 30; d++) {
        const a = arrivePanel(p, d, d, recentOf(h, 'arrive', p), recentOf(h, 'arrive-t', p));
        const t = String(a.panel.t);
        expect(a.kind, `${p} gün ${d}`).not.toBe(prevKind);
        if (a.kind !== 'murat') expect(texts.slice(-1), `${p} gün ${d}`).not.toContain(t);
        prevKind = a.kind;
        texts.push(t);
        remember(h, 'arrive', p, a.kind);
        remember(h, 'arrive-t', p, t);
      }
    }
  });
  it('twist: geçmişle üst üste aynısı yok, karaktere özel pay korunur', () => {
    for (const p of personas) {
      const h: Hist = {};
      let prev = '',
        own = 0;
      for (let d = 1; d <= 200; d++) {
        const t = pickTwist(p, recentOf(h, 'twist', p), layerRng('twist', p, d, d));
        expect(t.id, `${p} gün ${d}`).not.toBe(prev);
        expect(!t.who || t.who === p).toBe(true);
        if (t.who === p) own++;
        prev = t.id;
        remember(h, 'twist', p, t.id);
      }
      // tazelik özel havuzu biraz eritir; yine de çoğunluk karaktere özel
      expect(own / 200, p).toBeGreaterThan(0.45);
    }
  });
});
