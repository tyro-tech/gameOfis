import { ULTI, type PersonaId, type UltiDef } from '../data';
import { NOTIFY, type Enemy, type GameScene } from '../scenes/GameScene';
import { Audio } from './audio';
import { Haptic } from '../platform/haptics';
import type Phaser from 'phaser';
import { heroTex } from '../art/hero-look';
import { kopyaFrame } from './weapons';
import { HERO_COL } from '../ui/heroArt';
import {
  allyPick,
  bossDelay,
  decoyPts,
  nearestFirst,
  nearestPt,
  num,
  pickFresh,
  rollbackHeal,
  timurSlow,
  ultiDef,
  ultiText,
  windFront,
  windTouches,
} from './ulti';
import { readTime } from './speech';
import { camZoom, snapDev } from './pixel-cam';
import { ULTI_BRUSH } from '../art/brush-ulti';
import { Access } from '../ui/access';
import { brushBolt, brushUlti, MARK_CAP, nearPath } from './brush-view';

/**
 * Persona ultilerinin sahnedeki davranışı (tablo docs/design/ulti-and-choices.md §2). A dalgası (Kart T5): Pınar,
 * Mahmut, İbrahim, Serkan; B dalgası (Kart T9): Hale, Hüseyin, Erhan, Mehmet, Timur, Nuri. Davranış persona id'siyle
 * seçilir; tanımı (data/ulti.json) olmayan personada ulti yok. Çubuk, düğme, otomatik kural ve tavanlar ortaktır.
 *
 * Ortak kurallar: sıradan düşmana hasar maxHp oranıyla; boss'a ulti başına toplam en çok maxHp × %8
 * (`UltiBar.bossShare`); kontrol etkisi (sersem, itme, çekme, tarafa geçirme) boss'a işlemez; kuyruk halkası
 * sıradan düşmandır. Ulti başına geçici durum `GameScene.ultiSt` (her patlatmada sıfırlanır).
 */
/** Bir ultinin geçici durumu (B dalgası). `t` = ulti başından beri gerçek sn. */
export interface UltiState {
  t: number;
  /** Erhan: süpürmenin çıkış noktası, yönü, yarıçapı ve değdiği düşmanlar (bir kez itilir/vurulur) */
  wind?: { x: number; y: number; dx: number; dy: number; R: number; hit: Set<Enemy> };
  /** Mehmet: kopyaların yeri (düşmanlar bunlara yönelir) */
  decoys?: { x: number; y: number }[];
  /** Timur: son konum, anlık hız (px/sn), toplam yürüme süresi */
  last?: { x: number; y: number };
  speed?: number;
  moved?: number;
  /** Nuri: tarafa geçenler ve vuruş sayacı */
  allies?: Enemy[];
  hitT?: number;
  /** Murat: süre boyunca iyileşen toplam can (ondalıklı birikir) */
  healed?: number;
}
interface Impl {
  /**
   * Dünya yavaşlaması (Pınar, Timur): düşman ve düşman mermisi ×e, boss ×b; kahraman, silahlar, kendi mermileri
   * tam hız.
   */
  slow?: (u: UltiDef, s: GameScene) => { e: number; b: number };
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
      brushUlti(s, 'pinar', 'spin'); // latte sarmalı: buz havada asılı, halka görüşün kenarına yürür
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
      // çekim alanı: kartlar gerçek yarıçaptan noktaya döner
      brushUlti(s, 'serkan', 'pull', { x: s.ultiPt.x, y: s.ultiPt.y - 6, R: num(u, 'r', 140), T: u.dur });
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
      brushUlti(s, 'serkan', 'blast', { x: q.x, y: q.y - 6, R }); // dış ışınlar tam hasar yarıçapı
      Audio.sfx('boom');
      Haptic.medium();
    },
  },
  // Hale (uçak modu): görüşteki bildirim düşmanlarını siler (en yakından, en çok `max`; xp düşer, çubuk dolmaz),
  // kalan sıradanlar `stun` sn susar; boss'un sıradaki saldırı/çağırma sayaçları `bossDelay` sn ertelenir
  hale: {
    fire(s, u) {
      const p = s.p,
        del: Enemy[] = [],
        rest: Enemy[] = [];
      for (const e of s.en) {
        if (e.dead || !s.onScreen(e)) continue;
        if (e.boss && !e.seg) bossDelay(e, num(u, 'bossDelay', 1));
        else if (NOTIFY.has(e.type)) del.push(e);
        else rest.push(e);
      }
      const gone = nearestFirst(del, p.x, p.y, num(u, 'max', 40));
      for (const e of gone) s.kill(e, false, true);
      const st = num(u, 'stun', 2.5);
      for (const e of del) if (!e.dead) rest.push(e); // tavanı aşan bildirimler de susar
      for (const e of rest) e.stun = Math.max(e.stun || 0, st);
      brushUlti(s, 'hale', 'spin', { marks: nearestFirst(rest, p.x, p.y, MARK_CAP) });
    },
  },
  // Hüseyin (toplu duyuru): görüşteki düşmanlara en yakından zincir (en çok `n`), hedef başı maxHp × `dmg`; boss
  // zincirde tek halka (≤ `boss`). Zincirdekiler süre boyunca işaretli: aldıkları hasar +`mark` (GameScene.hit; boss'ta
  // ek pay %8 tavanına sayılır). Yavaşlatma/dondurma yok.
  huseyin: {
    fire(s, u) {
      const p = s.p,
        vis = s.en.filter((e) => !e.dead && !e.line && !e.ally && s.onScreen(e)),
        ts = nearestFirst(vis, p.x, p.y, num(u, 'n', 25)),
        pts: [number, number][] = [[p.x, p.y - 10]],
        until = s.rt + u.dur;
      for (const e of ts) {
        pts.push([e.x, e.y - (e.boss ? 14 : 8)]);
        s.ultiHit(e, num(u, 'dmg', 0.5), num(u, 'boss', 0.05));
        if (!e.dead) e.mark = until;
      }
      brushUlti(s, 'huseyin', 'spin');
      brushBolt(s, s.w?.herkese ? 'herkese' : 'grup', nearPath(pts)); // yalnız vurulanlara gider
    },
  },
  // Erhan (fırtına uyarısı): bakış yönünde ekranı arkadan öne `dur` sn'de süpüren rüzgâr; değdiği tüm düşman mermileri
  // silinir (boss'unkiler dahil), sıradanlar `push` px itilir ve maxHp × `dmg` yer; boss itilmez, hasar ≤ `boss`
  erhan: {
    fire(s, u) {
      const p = s.p,
        L = Math.hypot(p.dx, p.dy),
        dx = L > 0.01 ? p.dx / L : p.face < 0 ? -1 : 1,
        dy = L > 0.01 ? p.dy / L : 0;
      s.ultiSt.wind = { x: p.x, y: p.y - 8, dx, dy, R: s.viewR(), hit: new Set() };
      brushUlti(s, 'erhan', 'spin');
      brushUlti(s, 'erhan', 'front', { y: p.y - 8, dir: Math.atan2(dy, dx), R: s.viewR(), T: u.dur });
    },
    step(s, u) {
      const w = s.ultiSt.wind;
      if (!w) return;
      const f = windFront(s.ultiSt.t, u.dur, w.R),
        push = num(u, 'push', 120);
      for (const b of s.ebul) if (!b.dead && windTouches(b, w, f)) b.dead = true;
      for (const e of s.en) {
        if (e.dead || e.line || w.hit.has(e) || !windTouches({ x: e.x, y: e.y - 6 }, w, f)) continue;
        w.hit.add(e);
        if (!e.boss && !e.seg) {
          e.x += w.dx * push;
          e.y += w.dy * push;
        }
        s.ultiHit(e, num(u, 'dmg', 0.3), num(u, 'boss', 0.04));
      }
    },
    end(s) {
      s.ultiSt.wind = undefined;
    },
  },
  // Mehmet (gizli görev): başladığı yerde üç kopya (kenar `side` px); sıradanlar en yakın kopyaya, boss ilk `bossDecoy`
  // sn kopyaya yönelir (GameScene.updEnemies); kahramana temas hasarı × `touch`, kahraman yarı saydam. Bitişte
  // kopyalar patlar (R `blastR`, maxHp × `dmg`, boss ≤ `boss`).
  mehmet: {
    fire(s, u) {
      const p = s.p;
      s.ultiSt.decoys = decoyPts(p.x, p.y, num(u, 'side', 60));
      showDecoys(s, s.ultiSt.decoys);
      for (const q of s.ultiSt.decoys) s.addFx({ k: 'pop', x: q.x, y: q.y - 8, R: 14, T: 0.35 });
    },
    end(s, u) {
      const ds = s.ultiSt.decoys;
      s.ultiSt.decoys = undefined;
      showDecoys(s, null);
      if (!ds) return;
      const R = num(u, 'blastR', 50),
        got = new Set<Enemy>();
      for (const q of ds) {
        around(s, q.x, q.y - 6, R, (e) => {
          if (got.has(e)) return;
          got.add(e);
          s.ultiHit(e, num(u, 'dmg', 0.4), num(u, 'boss', 0.03));
        });
        s.addFx({ k: 'burst', x: q.x, y: q.y - 8, R: R * 1.2, T: 0.5, c: 0xc9d1de });
        s.addFx({ k: 'pop', x: q.x, y: q.y - 8, R: 24, T: 0.4 });
      }
      Audio.sfx('boom');
      Haptic.medium();
    },
  },
  // Timur (sükûnet): durduğu sürece dünya × `slow` (boss × `bossSlow`), yürürken × `moveSlow` (boss × `moveBossSlow`);
  // toplam yürüme `moveMax` sn'yi geçerse ulti biter. Pınar'ın `slow` yolu (GameScene.step wdt/bdt).
  timur: {
    slow: (u, s) => timurSlow(s.ultiSt.speed ?? 0, u),
    fire(s) {
      s.ultiSt.last = { x: s.p.x, y: s.p.y };
      s.ultiSt.speed = 0;
      s.ultiSt.moved = 0;
      brushUlti(s, 'timur', 'spin'); // tek hamlede çekilen mürekkep çemberi
    },
    step(s, u, dt) {
      const st = s.ultiSt,
        p = s.p,
        last = (st.last ??= { x: p.x, y: p.y });
      st.speed = dt > 0 ? Math.hypot(p.x - last.x, p.y - last.y) / dt : 0;
      last.x = p.x;
      last.y = p.y;
      if (st.speed >= num(u, 'still', 5)) {
        st.moved = (st.moved ?? 0) + dt;
        if (st.moved > num(u, 'moveMax', 0.5)) s.ultiBar?.cut();
      }
    },
  },
  // Murat Bey (Çay Molası; FK2): Pınar'ın dünya yavaşlatmasıyla aynı yol (düşman ve mermisi ×`slow` ≈ durur, boss
  // ×`bossSlow`), süre boyunca maxHp × `heal` kadar can (eşit dağılır). Kontrol boss'a tam işlemez (ortak kural).
  murat: {
    slow: (u) => ({ e: num(u, 'slow', 0.05), b: num(u, 'bossSlow', 0.5) }),
    fire(s) {
      s.ultiSt.healed = 0;
      s.addFx({ k: 'ring', x: s.p.x, y: s.p.y - 8, R: 80, T: 0.8, c: 0xff9a7a });
    },
    step(s, u, dt) {
      const p = s.p,
        dur = Math.max(0.1, u.dur || 4),
        h = Math.min(p.maxHp - p.hp, (p.maxHp * num(u, 'heal', 0.25) * dt) / dur);
      if (h > 0 && Number.isFinite(h)) {
        p.hp += h;
        s.ultiSt.healed = (s.ultiSt.healed ?? 0) + h;
      }
    },
    end(s) {
      const n = Math.round(s.ultiSt.healed ?? 0);
      if (n > 0) s.floatText(s.p.x, s.p.y - 34, '+' + n, '#5be0a3', 1.3);
    },
  },
  // Nuri (bir kahve içelim): `r` px içindeki en yüksek maxHp'li `n` sıradan düşman taraf değiştirir (boss, kuyruk
  // halkası ve `ban` tipleri geçmez). `hitEvery` sn'de bir dibindeki düşmana kendi dmg'si × `hitMul` vurur; kimse
  // onları hedeflemez, Nuri'ye dokunmazlar. Süre sonunda toplantıdan çıkarlar: yok olur, xp bırakır, çubuk dolmaz.
  nuri: {
    fire(s, u) {
      const p = s.p,
        R = num(u, 'r', 100),
        c: Enemy[] = [];
      around(s, p.x, p.y - 8, R, (e) => {
        if (!e.latched) c.push(e);
      });
      const ban = Array.isArray(u.ban) ? u.ban : [];
      const al = allyPick(c, num(u, 'n', 12), ban);
      for (const e of al) {
        e.ally = true;
        e.allyTo = null;
        e.stun = 0;
        e.kbx = e.kby = 0;
      }
      s.ultiSt.allies = al;
      s.ultiSt.hitT = 0;
      s.addFx({ k: 'ring', x: p.x, y: p.y - 8, R, T: 0.6, c: 0xff5d8f });
    },
    step(s, u, dt) {
      const st = s.ultiSt,
        al = st.allies;
      if (!al?.length) return;
      st.hitT = (st.hitT ?? 0) - dt;
      if (st.hitT > 0) return;
      st.hitT = num(u, 'hitEvery', 0.5);
      const mul = num(u, 'hitMul', 2);
      for (const a of al) {
        if (a.dead) continue;
        // hedef: en yakın sıradan düşman (160 px içinde); dibindeyse vur
        let best: Enemy | null = null,
          bd = 160 * 160;
        for (const e of s.en) {
          if (e.dead || e.ally || e.boss || e.line) continue;
          const d = (e.x - a.x) ** 2 + (e.y - a.y) ** 2;
          if (d < bd) {
            bd = d;
            best = e;
          }
        }
        a.allyTo = best;
        if (best && Math.sqrt(bd) < a.r + best.r + 6)
          s.hit(best, a.dmg * mul, best.x - a.x, best.y - a.y, 'ulti', true);
      }
    },
    end(s) {
      const al = s.ultiSt.allies ?? [];
      s.ultiSt.allies = undefined;
      for (const e of al) {
        if (e.dead) continue;
        e.ally = false;
        s.kill(e, false, true);
      }
    },
  },
};

/** Mehmet'in kopya sprite'ları: sahne başına 3'lük havuz (her ultide yeniden yaratılmaz). */
const DECOY = new WeakMap<GameScene, Phaser.GameObjects.Image[]>();
function showDecoys(s: GameScene, pts: { x: number; y: number }[] | null) {
  let pool = DECOY.get(s);
  // sahne yeniden başlayınca eski sprite'lar yok edilmiştir: havuzu tazele
  if (pool && pool.some((m) => !m.scene)) pool = undefined;
  if (!pool) {
    if (!pts) return;
    pool = [0, 1, 2].map(() =>
      s.add
        .image(0, 0, heroTex(s, 'mehmet'), kopyaFrame(s))
        .setAlpha(0.75)
        .setTint(0x9fb8ff)
        .setVisible(false),
    );
    DECOY.set(s, pool);
  }
  pool.forEach((m, i) => {
    const q = pts?.[i];
    m.setVisible(!!q);
    if (q)
      m.setPosition(snapDev(q.x, camZoom(s)), snapDev(q.y, camZoom(s)))
        .setDepth(q.y)
        .setFlipX(s.p.face < 0);
  });
}

/** Bu personanın ultisinin davranışı var mı (tanım + uygulama). */
export const ultiReady = (id: PersonaId) => !!ultiDef(id) && !!IMPL[id];

/** Ulti açıkken dünya yavaşlaması (yoksa null). */
export function ultiSlow(s: GameScene): { e: number; b: number } | null {
  const u = ultiDef(s.persona),
    f = IMPL[s.persona]?.slow;
  return u && f && s.ultiBar && s.ultiBar.active > 0 ? f(u, s) : null;
}
/** Mehmet'in kopyaları: düşman `e` bu adımda nereye yürüsün (kopya yoksa ya da boss süresi dolduysa null). */
export function decoyTarget(s: GameScene, e: Enemy) {
  const ds = s.ultiSt.decoys;
  if (!ds) return null;
  if (e.boss && s.ultiSt.t >= num(ultiDef('mehmet'), 'bossDecoy', 1.5)) return null;
  return nearestPt(ds, e.x, e.y);
}
/** Mehmet'in ultisi açıkken temas hasarı çarpanı (yoksa 1). */
export const decoyTouch = (s: GameScene) => (s.ultiSt.decoys ? num(ultiDef('mehmet'), 'touch', 0.25) : 1);
/** Serkan'ın toplama sırasında mıknatıs çarpanı. */
export const ultiMagnet = (s: GameScene) =>
  s.persona === 'serkan' && s.ultiBar && s.ultiBar.active > 0 ? num(ultiDef('serkan'), 'magnet', 3) : 1;

/** Ultiyi patlat (çubuk dolu olmalı; kontrolleri çağıran yapar). */
export function fireUlti(s: GameScene): boolean {
  const u = ultiDef(s.persona),
    impl = IMPL[s.persona],
    bar = s.ultiBar;
  if (!u || !impl || !bar || !bar.fire(u.dur)) return false;
  s.ultiSt = { t: 0 };
  const p = s.p,
    col = HERO_COL[s.persona] ?? '#8fb8ff',
    colN = parseInt(col.slice(1), 16);
  impl.fire(s, u);
  // his: kısa vuruş donması (headless'ta yok), persona renginde flaş, ışık patlaması, ağır titreşim
  if (!s.manual) s.hitStop = Math.max(s.hitStop, ULTI.bar.hitStop);
  s.flash(col);
  if (!ULTI_BRUSH[s.persona])
    s.addFx({ k: 'burst', x: p.x, y: p.y - 10, R: 90, T: 0.6, c: colN, under: true }); // kahramanın arkasında
  Haptic.heavy();
  Audio.sfx('evo');
  const T = ultiText(s.persona),
    line = T.approved ? pickFresh(T.say, saidOf(s), s.rng.next()) : null;
  if (line) {
    rememberSaid(s, line);
    s.say(p, line, readTime(line), 'hero');
  } else
    s.floatText(
      p.x,
      p.y - 48, // ~14 px (ekran) yukarı: gün başı dünya etiketiyle çakışmasın
      T.approved ? T.name.toLocaleUpperCase('tr') : ULTI.neutral.fire,
      col,
      1.4,
    );
  s.events.emit('ulti', true);
  return true;
}

/** Ulti repliği hafızası (sahne başına): bir önceki satır art arda gelmez (3 satırlık listede kalan ikisinden rastgele). */
const SAID = new WeakMap<object, string[]>();
const saidOf = (s: object) => SAID.get(s) ?? [];
function rememberSaid(s: object, line: string) {
  const a = [...saidOf(s).filter((l) => l !== line), line];
  SAID.set(s, a.slice(-1));
}

/** Ulti adımı (GameScene.step sonunda): süre, aktif etki, bitiş. `dt` gerçek, `frozen` ağır çekimde. */
export function ultiStep(s: GameScene, dt: number, gdt: number, frozen: boolean) {
  const bar = s.ultiBar;
  if (!bar) return;
  const u = ultiDef(s.persona)!,
    impl = IMPL[s.persona];
  if (bar.active > 0 && !frozen) {
    s.ultiSt.t += dt;
    impl?.step?.(s, u, dt);
  }
  if (s.ultiShield > 0 && !frozen) s.ultiShield = Math.max(0, s.ultiShield - dt);
  if (bar.tick(dt, gdt, frozen)) {
    // bitişteki patlama/çıkışla devrilenler çubuğu doldurmaz (ulti kendi kendini beslemez)
    bar.muted = true;
    try {
      impl?.end?.(s, u);
    } finally {
      bar.muted = false;
    }
    s.events.emit('ulti', false);
  }
  // doldu: bir kez haber ver (balon, ses, ipucu); boşalınca yeniden kurulur
  if (bar.ready && !bar.told) {
    bar.told = true;
    s.onUltiReady();
  } else if (!bar.ready) bar.told = false;
}

/**
 * Ulti çizimi (GameScene.drawFx, tek Graphics; yeni nesne yok): Erhan'ın rüzgâr cephesi, Hüseyin'in işaretleri,
 * Nuri'nin tarafa geçenleri. Aktif değilken hiçbir şey yapmaz.
 */
export function drawUlti(s: GameScene, g: Phaser.GameObjects.Graphics) {
  const bar = s.ultiBar;
  if (!bar || bar.active <= 0) return;
  const st = s.ultiSt,
    w = st.wind;
  // sade kip: rüzgârın ön çizgisi düz tel (yoksa kancalı şeritler: brush-view.ts `front`)
  if (w && Access.calm) {
    const f = windFront(st.t, ultiDef(s.persona)?.dur ?? 1, w.R),
      cx = w.x + w.dx * f,
      cy = w.y + w.dy * f,
      nx = -w.dy,
      ny = w.dx;
    for (let k = 0; k < 3; k++) {
      const back = k * 10;
      g.lineStyle(k ? 1 : 2, 0x4fd3ff, 0.8 - k * 0.25);
      g.lineBetween(
        cx - w.dx * back + nx * w.R,
        cy - w.dy * back + ny * w.R,
        cx - w.dx * back - nx * w.R,
        cy - w.dy * back - ny * w.R,
      );
    }
  }
  const z = camZoom(s); // işaret düşmanla aynı 1 cihaz pikseli ızgarasında (systems/pixel-cam.ts)
  if (s.persona === 'huseyin')
    for (const e of s.en)
      if (!e.dead && (e.mark ?? 0) > s.rt && s.onScreen(e, 10))
        g.fillStyle(0xff9a3c, 1).fillRect(snapDev(e.x, z) - 1, snapDev(e.y, z) - (e.boss ? 44 : 28), 3, 3);
  if (st.allies)
    for (const e of st.allies)
      if (!e.dead) g.fillStyle(0xff5d8f, 1).fillRect(snapDev(e.x, z) - 1, snapDev(e.y, z) - 26, 3, 3);
}
