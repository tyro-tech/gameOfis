import { WD } from '../data';
import type { GameScene } from '../scenes/GameScene';

/**
 * Silah davranışları. Her fonksiyon her karede çağrılır: (sahne, silah id, seviye indeksi, dt).
 * Sayısal değerler src/data/wd.json'dan gelir (dmg/cd/n/r... seviye başına diziler).
 *
 * PORT DURUMU — prototipte olup burada henüz olmayanlar:
 *   kart (Yaka Kartı Kırbacı), kartvizit, excel, lazer, post + evrimleri (vipkart, altinkv, pivot, projeksiyon, viral, semaver)
 *   → davranışları prototype-v2/src/v2-game.js içindeki updWeapons() 'kind' dallarında. Aynı imzayla buraya eklenip IMPLEMENTED'a yazılmalı.
 */
type WeaponFn = (s: GameScene, id: string, i: number, dt: number) => void;
const num = (v: unknown, i: number) => (v as number[])[Math.min(i, (v as number[]).length - 1)];

export const WEAPONS: Record<string, WeaponFn> = {
  // Ice Latte: en yakın düşmana kavisli bardak, inişte sıçrama hasarı
  latte(s, id, i) {
    const W = WD[id],
      p = s.p;
    if (s.wt[id] > 0) return;
    const ts = s.nearest(p.x, p.y, num(W.n, i), 140);
    if (!ts.length) {
      s.wt[id] = 0.15;
      return;
    }
    for (const t of ts) {
      const cup = s.add.sprite(p.x, p.y - 14, 'sp', 'latte_0').setDepth(1e5);
      const tx = t.x,
        ty = t.y - 8,
        R = num(W.r, i) * p.areaMul,
        dmg = num(W.dmg, i);
      const T = Math.max(250, (Math.hypot(tx - p.x, ty - p.y) / 130) * 1000);
      s.tweens.addCounter({
        from: 0,
        to: 1,
        duration: T,
        onUpdate: (tw) => {
          const u = tw.getValue() ?? 0;
          cup
            .setPosition(p.x + (tx - p.x) * u, p.y - 14 + (ty - p.y + 14) * u - Math.sin(u * Math.PI) * 18)
            .setAngle(u * 720);
        },
        onComplete: () => {
          cup.destroy();
          s.query(tx, ty, R, (e) => s.hit(e, dmg, e.x - tx, e.y - ty));
          s.fx.push({ k: 'ring', x: tx, y: ty, R, t: 0, T: 0.25 });
        },
      });
    }
    s.ps.play(`${s.ps.anims.currentAnim?.key.split('_')[0]}_attack`, true);
    s.wt[id] = num(W.cd, i) * p.cdMul;
  },
  // Katlanmış Gazete: önüne (lv4+ arkaya da) geniş yay
  gazete(s, id, i) {
    const W = WD[id],
      p = s.p;
    if (s.wt[id] > 0) return;
    const R = num(W.r, i) * p.areaMul,
      dirs = [p.face];
    if (num(W.back, i)) dirs.push(-p.face);
    for (const dir of dirs) {
      s.query(p.x + dir * R * 0.45, p.y - 8, R * 0.75, (e) => {
        if (Math.sign(e.x - p.x) === dir || Math.abs(e.x - p.x) < 6) s.hit(e, num(W.dmg, i), dir, 0);
      });
      s.fx.push({ k: 'arc', x: p.x, y: p.y - 12, R, t: 0, T: 0.25, dir });
    }
    s.ps.play(`${s.ps.anims.currentAnim?.key.split('_')[0]}_attack`, true);
    s.wt[id] = num(W.cd, i) * p.cdMul;
  },
  // Ataş Tabancası: yelpaze ataş, delme
  atas(s, id, i) {
    const W = WD[id],
      p = s.p;
    if (s.wt[id] > 0) return;
    const t = s.nearest(p.x, p.y, 1, 150)[0];
    if (!t) {
      s.wt[id] = 0.12;
      return;
    }
    const base = Math.atan2(t.y - 8 - (p.y - 12), t.x - p.x),
      n = num(W.n, i);
    for (let k = 0; k < n; k++) {
      const a = base + (k - (n - 1) / 2) * 0.18;
      let pierce = num(W.pierce, i);
      const hitSet = new Set<object>();
      const b = s.add
        .sprite(p.x, p.y - 12, 'sp', 'atas_0')
        .setRotation(a)
        .setDepth(1e5);
      s.tweens.add({
        targets: b,
        x: p.x + Math.cos(a) * 187,
        y: p.y - 12 + Math.sin(a) * 187,
        duration: 1100,
        onUpdate: () => {
          s.query(b.x, b.y, 3, (e) => {
            if (pierce <= 0 || hitSet.has(e)) return;
            hitSet.add(e);
            s.hit(e, num(W.dmg, i), Math.cos(a), Math.sin(a));
            if (--pierce <= 0) {
              b.destroy();
            }
          });
        },
        onComplete: () => b.destroy(),
      });
    }
    s.wt[id] = num(W.cd, i) * p.cdMul;
  },
  // İnce Belli Çay: etrafında sürekli haşlama alanı
  cay(s, id, i) {
    const W = WD[id],
      p = s.p,
      R = num(W.r, i) * p.areaMul;
    s.fx.push({ k: 'aura', x: p.x, y: p.y - 8, R, t: 0, T: 0.02 });
    if (s.wt[id] > 0) return;
    s.query(p.x, p.y - 8, R, (e) => s.hit(e, num(W.dmg, i), e.x - p.x, e.y - p.y));
    s.wt[id] = 0.5;
  },
  // Kaşe Damgası: ekrandaki rastgele düşmana RED damgası + sersemletme
  kase(s, id, i) {
    const W = WD[id],
      p = s.p;
    if (s.wt[id] > 0) return;
    const view = s.cameras.main.worldView,
      c = s.en.filter((e) => !e.dead && view.contains(e.x, e.y));
    if (!c.length) {
      s.wt[id] = 0.3;
      return;
    }
    for (let k = 0; k < num(W.n, i); k++) {
      const e = c[Math.floor(Math.random() * c.length)],
        R = num(W.r, i) * p.areaMul;
      s.fx.push({ k: 'stamp', x: e.x, y: e.y - 8, R, t: 0, T: 0.5 });
      s.query(e.x, e.y - 8, R, (o) => {
        s.hit(o, num(W.dmg, i), 0, 0);
        o.stun = num(W.stun, i);
      });
    }
    s.wt[id] = num(W.cd, i) * p.cdMul;
  },
};
export const IMPLEMENTED = new Set(Object.keys(WEAPONS));
