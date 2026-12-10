import { describe, expect, it } from 'vitest';
import {
  CHAT_STRIP,
  CHAT_TAIL,
  chatMask,
  chatRuns,
  chatTagInk,
  chatTailAt,
  type ChatCard,
} from './chat-bubble';

const card = (o: Partial<ChatCard> = {}): ChatCard => ({
  w: 40,
  h: 12,
  tail: 'down',
  at: 10,
  strip: true,
  ...o,
});
const paintMap = (c: ChatCard) => {
  const m = new Map<string, string>();
  for (const r of chatRuns(c)) for (let i = 0; i < r.w; i++) m.set(`${r.x + i},${r.y}`, r.paint);
  return m;
};

describe('chat-bubble (F6P varyant B)', () => {
  it('kırık köşe: dört köşe pikseli boş, kenar konturu ink, şerit solda, içi kâğıt', () => {
    const c = card({ tail: null }),
      m = chatMask(c),
      p = paintMap(c);
    for (const [x, y] of [
      [0, 0],
      [c.w - 1, 0],
      [0, c.h - 1],
      [c.w - 1, c.h - 1],
    ])
      expect(m(x, y)).toBe(false);
    expect(p.get('1,0')).toBe('ink');
    expect(p.get('0,5')).toBe('ink');
    for (let i = 0; i < CHAT_STRIP; i++) expect(p.get(`${1 + i},5`)).toBe('strip');
    expect(p.get(`${1 + CHAT_STRIP},5`)).toBe('fill');
    expect(p.get('20,6')).toBe('fill');
  });

  it('gölge 1 px sağ-altta, şeklin üstüne binmez', () => {
    const c = card({ tail: null }),
      p = paintMap(c);
    expect(p.get(`${c.w},${5}`)).toBe('shadow');
    expect(p.get(`5,${c.h}`)).toBe('shadow');
    const runs = chatRuns(c),
      firstShape = runs.findIndex((r) => r.paint !== 'shadow');
    expect(runs.slice(firstShape).every((r) => r.paint !== 'shadow')).toBe(true);
  });

  it('kuyruk: her yönde kenardan CHAT_TAIL piksel çıkan basamaklı üçgen', () => {
    for (const tail of ['up', 'down', 'left', 'right'] as const) {
      const c = card({ tail, h: 20, at: 8 }),
        m = chatMask(c);
      const out =
        tail === 'down'
          ? (k: number) => m(c.at, c.h - 1 + k)
          : tail === 'up'
            ? (k: number) => m(c.at, -k)
            : tail === 'right'
              ? (k: number) => m(c.w - 1 + k, c.at)
              : (k: number) => m(-k, c.at);
      for (let k = 1; k <= CHAT_TAIL; k++) expect(out(k)).toBe(true);
      expect(out(CHAT_TAIL + 1)).toBe(false);
    }
  });

  it('kuyruk konumu köşelerden uzak; NaN güvenli', () => {
    const c = card();
    expect(chatTailAt(c, { x: -50, y: 0 })).toBe(3);
    expect(chatTailAt(c, { x: 999, y: 0 })).toBe(c.w - CHAT_TAIL - 3);
    expect(chatTailAt(c, { x: Number.NaN, y: 0 })).toBe(3);
    expect(chatTailAt({ w: 4, h: 4, tail: 'down' }, { x: 2, y: 0 })).toBe(3);
  });

  it('diziler satır içinde örtüşmez, genişlik ≥ 1', () => {
    const runs = chatRuns(card({ tail: 'up', at: 20 })).filter((r) => r.paint !== 'shadow');
    const seen = new Set<string>();
    for (const r of runs) {
      expect(r.w).toBeGreaterThanOrEqual(1);
      for (let i = 0; i < r.w; i++) {
        const k = `${r.x + i},${r.y}`;
        expect(seen.has(k)).toBe(false);
        seen.add(k);
      }
    }
  });

  it('etiket yazısı: açık renkte koyu, koyu renkte beyaz', () => {
    expect(chatTagInk(0xffd84d)).toBe(true); // Hayro sarısı
    expect(chatTagInk(0xff8fb1)).toBe(true); // Pınar pembesi
    expect(chatTagInk(0x15171c)).toBe(false);
  });
});
