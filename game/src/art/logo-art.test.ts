import { describe, expect, it } from 'vitest';
import { signAt } from './lobby-art';
import { LOBBY_CFG } from './lobby-layout';
import { LOGO_H, LOGO_W } from '../ui/openingArt';
import { lobbyPlace } from '../ui/lobby-place';
import { ROLE, logoArt, type LogoSize } from './logo-art';

const SIZES: LogoSize[] = ['sign', 'park'];
/** verilen rollerdeki bağlı parçalar (4 komşu), büyükten küçüğe: [piksel, x0, y0, x1, y1] */
function parts(size: LogoSize, roles: number[], text: 'OF!İŞ' | 'OF!' = 'OF!İŞ') {
  const { w, h, role } = logoArt(size, text),
    seen = new Uint8Array(w * h),
    out: number[][] = [];
  for (let s = 0; s < w * h; s++) {
    if (seen[s] || !roles.includes(role[s])) continue;
    const q = [s],
      b = [0, w, h, 0, 0];
    seen[s] = 1;
    while (q.length) {
      const i = q.pop()!,
        x = i % w,
        y = (i - x) / w;
      b[0]++;
      b[1] = Math.min(b[1], x);
      b[2] = Math.min(b[2], y);
      b[3] = Math.max(b[3], x);
      b[4] = Math.max(b[4], y);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = x + dx,
          ny = y + dy,
          k = ny * w + nx;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || seen[k] || !roles.includes(role[k])) continue;
        seen[k] = 1;
        q.push(k);
      }
    }
    out.push(b);
  }
  return out.sort((a, b) => a[1] - b[1]);
}
const RED = [ROLE.red, ROLE.hi];

describe('balon logosu', () => {
  for (const size of SIZES) {
    it(`${size}: beş kırmızı parça (O, F, İ gövdesi, İ noktası, çengelli Ş) birbirine değmez`, () => {
      const p = parts(size, RED);
      expect(p).toHaveLength(5);
      const [O, F, a, b, S] = p,
        [dot, stem] = a[2] < b[2] ? [a, b] : [b, a];
      expect(O[3]).toBeLessThan(F[1]);
      // nokta gövdenin üstünde, arada en az iki satır boşluk
      expect(stem[2] - dot[4]).toBeGreaterThan(2);
      // çengel yalnız Ş'de ve taban çizgisinin en az 4 satır altına iner
      expect(S[4] - stem[4]).toBeGreaterThanOrEqual(4);
      expect(O[4]).toBe(stem[4]);
    });
    it(`${size}: ünlem iki parça, harflerden uzun ve aşağı doğru incelir`, () => {
      const p = parts(size, [ROLE.bang]).sort((a, b) => a[2] - b[2]),
        { w, role } = logoArt(size),
        row = (y: number) => [...role.slice(y * w, (y + 1) * w)].filter((r) => r === ROLE.bang).length;
      expect(p).toHaveLength(2);
      const cap = parts(size, RED)[0][2];
      expect(p[0][2]).toBeLessThan(cap - 5);
      expect(row(p[0][2] + 1)).toBeGreaterThan(row(p[0][4]) + 2);
    });
    it(`${size}: balon 1 px çizgiyle kapalı (iç, dışarıya hiç değmez)`, () => {
      const { w, h, role } = logoArt(size),
        open = [ROLE.none, ROLE.side] as number[];
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          if (![ROLE.fill, ROLE.rim, ROLE.halo, ROLE.haloRim].includes(role[y * w + x] as 3)) continue;
          expect(x > 0 && y > 0 && x < w - 1 && y < h - 1).toBe(true);
          for (const k of [y * w + x - 1, y * w + x + 1, (y - 1) * w + x, (y + 1) * w + x])
            expect(open).not.toContain(role[k]);
        }
    });
    it(`${size}: "OF!" karesi aynı yerde başlar, balon ünlemden sonra biter`, () => {
      const a = parts(size, RED),
        b = parts(size, RED, 'OF!');
      expect(b).toEqual(a.slice(0, 2));
      expect(parts(size, [ROLE.bang], 'OF!')).toEqual(parts(size, [ROLE.bang]));
      expect(logoArt(size, 'OF!').body.w).toBeLessThan(logoArt(size).body.w - 15);
    });
  }
  it('ölçüler: tabela pano kutusuna, park logosu LOGO_W×LOGO_H tuvaline sığar', () => {
    const s = logoArt('sign'),
      p = logoArt('park');
    expect([p.w, p.h]).toEqual([LOGO_W, LOGO_H]);
    for (const K of Object.values(LOBBY_CFG)) {
      expect(s.w).toBeLessThanOrEqual(K.sign.w);
      expect(s.body.h).toBeLessThanOrEqual(K.sign.h);
      // çatı çıkıntısı tuvalin (telefonda HUD bandının) içinde; kuyruk kat göstergesinin solunda kalır
      const y0 = signAt(K).y;
      expect(y0).toBeGreaterThanOrEqual(Math.min(K.top, 0));
      for (let y = K.lift.y - y0; y < s.h; y++)
        for (let x = K.lift.x - K.sign.x; x < K.lift.x + K.lift.w - K.sign.x; x++)
          expect(s.role[y * s.w + x]).toBe(ROLE.none);
    }
  });
  it('tabela balonu lobinin üst düğmelerine değmez (çentikli telefonlar dahil, en az 3 pt)', () => {
    const none = { top: 0, bottom: 0, left: 0, right: 0 };
    for (const [W, H, k, sa] of [
      [320, 568, 2, none],
      [375, 667, 2, none],
      [375, 667, 2, { ...none, top: 20 }],
      [390, 844, 3, none],
      [390, 844, 3, { ...none, top: 59, bottom: 34 }],
      [402, 874, 3, { ...none, top: 62, bottom: 34 }],
      [412, 915, 2.625, none],
      [430, 932, 3, { ...none, top: 59, bottom: 34 }],
    ] as const) {
      const p = lobbyPlace(W, H, k, sa),
        y = p.art.y + signAt(LOBBY_CFG.phone).y * p.u;
      expect(p.kind).toBe('phone');
      for (const b of [p.top.badge.box, p.quitHit, p.gearHit])
        expect(y - (b.y + b.h), `${W}×${H}`).toBeGreaterThanOrEqual(3);
    }
  });
});
