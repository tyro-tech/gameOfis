import { describe, expect, it } from 'vitest';
import { HUB_ROOM_FRAMES, hubRoomPixels } from '../art/hub-room-art';
import { hubRoomAtlas } from './hub-art';

describe('hubRoomAtlas (T32c: tek tampon, piksel başına fillRect yok)', () => {
  const a = hubRoomAtlas();

  it('bütün kareler atlasta, üst üste binmeden, 512 px genişlikte', () => {
    expect(a.frames.map((f) => f.n)).toEqual([...HUB_ROOM_FRAMES]);
    expect(a.w).toBeLessThanOrEqual(512);
    expect(a.rgba.length).toBe(a.w * a.h * 4);
    for (const f of a.frames) {
      expect(f.x + f.w).toBeLessThanOrEqual(a.w);
      expect(f.y + f.h).toBeLessThanOrEqual(a.h);
    }
    for (let i = 0; i < a.frames.length; i++)
      for (let j = i + 1; j < a.frames.length; j++) {
        const p = a.frames[i],
          q = a.frames[j],
          hit = p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h;
        expect(hit, `${p.n} × ${q.n}`).toBe(false);
      }
  });

  it('her piksel sanatın rengi; boş piksel saydam', () => {
    const hex = (o: number) =>
      '#' + [a.rgba[o], a.rgba[o + 1], a.rgba[o + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
    let bad = 0;
    for (const f of a.frames) {
      const g = hubRoomPixels(f.n)!;
      for (let j = 0; j < g.h; j++)
        for (let i = 0; i < g.w; i++) {
          const col = g.px[j * g.w + i],
            o = ((f.y + j) * a.w + f.x + i) * 4;
          if (col ? a.rgba[o + 3] !== 255 || hex(o) !== col.toLowerCase() : a.rgba[o + 3] !== 0) bad++;
        }
    }
    expect(bad).toBe(0);
  });
});
