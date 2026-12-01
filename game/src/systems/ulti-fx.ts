import { ULTI, type PersonaId, type UltiDef } from '../data';
import type { Enemy, GameScene } from '../scenes/GameScene';
import { Audio } from './audio';
import { Haptic } from '../platform/haptics';
import { HERO_COL } from '../ui/heroArt';
import { num, rollbackHeal, ultiDef, ultiText } from './ulti';
import { readTime } from './speech';

/**
 * Persona ultilerinin sahnedeki davranışı (A dalgası, Kart T5; tablo docs/design/ulti-and-choices.md §2).
 * Davranış persona id'siyle seçilir; tanımı (data/ulti.json) olmayan personada ulti yok. B dalgası (T9) buraya
 * yeni bir `IMPL` girdisi + ulti.json'a sayıları ekler; çubuk, düğme, otomatik kural ve tavanlar ortaktır.
 *
 * Ortak kurallar: sıradan düşmana hasar maxHp oranıyla; boss'a ulti başına toplam en çok maxHp × %8
 * (`UltiBar.bossShare`); kontrol etkisi (sersem, itme, çekme) boss'a işlemez; kuyruk halkası sıradan düşmandır.
 */
interface Impl {
  /** dünya yavaşlaması (Pınar): düşman ve düşman mermisi ×e, boss ×b; kahraman, silahlar, kendi mermileri tam hız */
  slow?: (u: UltiDef) => { e: number; b: number };
  fire(s: GameScene, u: UltiDef): void;
  /** aktifken her adım (gerçek dt) */
  step?(s: GameScene, u: UltiDef, dt: number): void;
  /** süre bitince */
  end?(s: GameScene, u: UltiDef): void;
}

const live = (e: Enemy) => !e.dead && !e.line;
/**
 * (x, y) çevresindeki canlı düşmanlar (boss dahil). Izgara (`query`) yerine düz döngü: ulti adımlar arasında da
 * basılır ve bu adım doğanlar ızgarada henüz yok; tek seferlik/1,2 sn'lik etki için ≤ 260 düşman ucuz.
 * Gövde merkezi `query` ile aynı: ayaktan 6 px (boss 10 px) yukarıda.
 */
function around(s: GameScene, x: number, y: number, R: number, fn: (e: Enemy) => void) {
  for (const e of s.en) {
    if (!live(e)) continue;
    const q = R + e.r;
    if ((e.x - x) ** 2 + (e.y - (e.boss ? 10 : 6) - y) ** 2 < q * q) fn(e);
  }
}

const IMPL: Partial<Record<PersonaId, Impl>> = {
  // Pınar: zaman yavaşlar, Pınar tam hızda (GameScene.step worldDt)
  pinar: {
    slow: (u) => ({ e: num(u, 'slow', 0.35), b: num(u, 'bossSlow', 0.6) }),
    fire(s) {
      s.addFx({ k: 'ring', x: s.p.x, y: s.p.y - 8, R: 70, T: 0.6, c: 0x8fb8ff });
    },
  },
  // Mahmut: 3 sn dokunulmaz + anlık iten halka (sıradan: itme + sersem + hasar; boss: yalnız hasar)
  mahmut: {
    fire(s, u) {
      const p = s.p,
        R = num(u, 'r', 90),
        push = num(u, 'push', 80);
      s.ultiShield = u.dur;
      around(s, p.x, p.y - 8, R, (e) => {
        if (!e.boss && !e.seg) {
          const dx = e.x - p.x,
            dy = e.y - p.y,
            L = Math.hypot(dx, dy) || 1;
          e.x += (dx / L) * push;
          e.y += (dy / L) * push;
          e.stun = Math.max(e.stun || 0, num(u, 'stun', 1));
        }
        s.ultiHit(e, num(u, 'dmg', 0.4), num(u, 'boss', 0.04));
      });
      s.addFx({ k: 'fring', x: p.x, y: p.y - 8, R, T: 0.45 });
      s.addFx({ k: 'ring', x: p.x, y: p.y - 8, R, T: 0.5, c: 0xffd84d });
    },
  },
  // İbrahim (rollback): son 5 sn'de alınan hasarı geri ver (en az %10, en çok %40 maxHp) + 110 px içini dondur (boss değil)
  ibo: {
    fire(s, u) {
      const p = s.p,
        heal = rollbackHeal(
          s.ultiBar!.loss(num(u, 'window', 5)),
          p.maxHp,
          num(u, 'healMin', 0.1),
          num(u, 'healMax', 0.4),
        ),
        h0 = p.hp;
      p.hp = Math.min(p.maxHp, p.hp + heal);
      if (p.hp > h0) s.floatText(p.x, p.y - 34, '+' + Math.round(p.hp - h0), '#5be0a3', 1.3);
      const fr = num(u, 'freeze', 1.5);
      around(s, p.x, p.y - 8, num(u, 'r', 110), (e) => {
        if (!e.boss) e.stun = Math.max(e.stun || 0, fr);
      });
      s.addFx({ k: 'ring', x: p.x, y: p.y - 8, R: num(u, 'r', 110), T: 0.6, c: 0x4fd3ff });
    },
  },
  // Serkan: önündeki noktaya topla (1,2 sn, mıknatıs ×3), sonra patlat
  serkan: {
    fire(s, u) {
      const p = s.p;
      s.ultiPt = { x: p.x + p.dx * num(u, 'ahead', 60), y: p.y + p.dy * num(u, 'ahead', 60) };
      s.addFx({ k: 'ring', x: s.ultiPt.x, y: s.ultiPt.y, R: num(u, 'r', 140) * 0.5, T: u.dur, c: 0x7fe0ff });
    },
    step(s, u, dt) {
      const q = s.ultiPt;
      if (!q) return;
      const sp = num(u, 'pull', 220) * dt;
      around(s, q.x, q.y - 6, num(u, 'r', 140), (e) => {
        if (e.boss || e.seg) return;
        const dx = q.x - e.x,
          dy = q.y - e.y,
          d = Math.hypot(dx, dy);
        if (d > 1) {
          const k = Math.min(1, sp / d);
          e.x += dx * k;
          e.y += dy * k;
        }
        e.stun = Math.max(e.stun || 0, 0.1); // çekilirken yürümez
      });
    },
    end(s, u) {
      const q = s.ultiPt;
      s.ultiPt = null;
      if (!q) return;
      const R = num(u, 'blastR', 70);
      around(s, q.x, q.y - 6, R, (e) => {
        s.ultiHit(e, num(u, 'dmg', 0.7), num(u, 'boss', 0.05));
      });
      s.addFx({ k: 'burst', x: q.x, y: q.y, R: R * 1.4, T: 0.55, c: 0x7fe0ff });
      s.addFx({ k: 'pop', x: q.x, y: q.y, R: 30, T: 0.4 });
      Audio.sfx('boom');
      Haptic.medium();
    },
  },
};

/** Bu personanın ultisinin davranışı var mı (tanım + uygulama). */
export const ultiReady = (id: PersonaId) => !!ultiDef(id) && !!IMPL[id];

/** Ulti açıkken dünya yavaşlaması (yoksa null). */
export function ultiSlow(s: GameScene): { e: number; b: number } | null {
  const u = ultiDef(s.persona),
    f = IMPL[s.persona]?.slow;
  return u && f && s.ultiBar && s.ultiBar.active > 0 ? f(u) : null;
}
/** Serkan'ın toplama sırasında mıknatıs çarpanı. */
export const ultiMagnet = (s: GameScene) =>
  s.persona === 'serkan' && s.ultiBar && s.ultiBar.active > 0 ? num(ultiDef('serkan'), 'magnet', 3) : 1;

/** Ultiyi patlat (çubuk dolu olmalı; kontrolleri çağıran yapar). */
export function fireUlti(s: GameScene): boolean {
  const u = ultiDef(s.persona),
    impl = IMPL[s.persona],
    bar = s.ultiBar;
  if (!u || !impl || !bar || !bar.fire(u.dur)) return false;
  const p = s.p,
    col = HERO_COL[s.persona] ?? '#8fb8ff',
    colN = parseInt(col.slice(1), 16);
  impl.fire(s, u);
  // his: kısa vuruş donması (headless'ta yok), persona renginde flaş, ışık patlaması, ağır titreşim
  if (!s.manual) s.hitStop = Math.max(s.hitStop, ULTI.bar.hitStop);
  s.flash(col);
  s.addFx({ k: 'burst', x: p.x, y: p.y - 10, R: 90, T: 0.6, c: colN });
  Haptic.heavy();
  Audio.sfx('evo');
  const T = ultiText(s.persona);
  if (T.approved && T.say.length) {
    const line = T.say[Math.floor(s.rng.next() * T.say.length)];
    s.say(p, line, readTime(line), 'hero');
  } else
    s.floatText(p.x, p.y - 40, T.approved ? T.name.toLocaleUpperCase('tr') : ULTI.neutral.fire, col, 1.4);
  s.events.emit('ulti', true);
  return true;
}

/** Ulti adımı (GameScene.step sonunda): süre, aktif etki, bitiş. `dt` gerçek, `frozen` ağır çekimde. */
export function ultiStep(s: GameScene, dt: number, gdt: number, frozen: boolean) {
  const bar = s.ultiBar;
  if (!bar) return;
  const u = ultiDef(s.persona)!,
    impl = IMPL[s.persona];
  if (bar.active > 0 && !frozen) impl?.step?.(s, u, dt);
  if (s.ultiShield > 0 && !frozen) s.ultiShield = Math.max(0, s.ultiShield - dt);
  if (bar.tick(dt, gdt, frozen)) {
    impl?.end?.(s, u);
    s.events.emit('ulti', false);
  }
  // doldu: bir kez haber ver (balon, ses, ipucu); boşalınca yeniden kurulur
  if (bar.ready && !bar.told) {
    bar.told = true;
    s.onUltiReady();
  } else if (!bar.ready) bar.told = false;
}
