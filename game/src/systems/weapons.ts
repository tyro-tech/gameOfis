import { WD, type ModFx } from '../data';
import { reach } from './room-solid';
import { mergedFx } from './kits';
import { NOTIFY } from './notify';
import { Audio } from './audio';
import { Sound } from './sound';
import type Phaser from 'phaser';
import type { GameScene, Enemy } from '../scenes/GameScene';
import { addPost, addPuddle, addShot } from './projectiles';
import { slowBy } from './faz2';
import { heroTex } from '../art/hero-look';
import { S2_TEX } from '../art/s2-weapon-art';
import { aimFire, coneOn } from './aim-fire';
import { bounceFire, charmFire, counterFire, traySwing } from './sig-fire';
import { forkFire, shadowFire, shadowLure, type ShadeLook } from './sig-spread';
import { promiseFire, signFire } from './sig-place';
import {
  brushBolt,
  brushCut,
  brushFan,
  brushGale,
  brushHit,
  brushPop,
  brushRing,
  brushTick,
  MARK_CAP,
} from './brush-view';
import { banRange } from './mode-ban';
import { foldFx } from './tiers';
import type { PxfxName } from '../art/pxfx';
import { coneAim, facingDir } from './aim';

/**
 * Silah davranışları — prototipteki updWeapons() (v2-game.js 413–436) birebir.
 * Dispatch `kind = WD[id].base ?? id`: evrimler temel silahın fonksiyonunu kendi verisiyle kullanır
 * (vipkart→kart, altinkv→kartvizit, pivot→excel, projeksiyon→lazer, viral→post, semaver→cay).
 * Sayılar src/data/wd.json'dan; `s.wt[id]` bekleme süresi sahnede dt kadar azaltılır.
 */
type WeaponFn = (s: GameScene, id: string, i: number, dt: number) => void;

/**
 * Faz 2 R10 Tadil dalı etkisi (docs/design/faz2-systems.md §3): anahtar temel silah, evrim de aynı dalı taşır.
 * Dal yoksa (Faz 2 kapalıyken hep) undefined: fonksiyonlar bugünkü sayılarla çalışır.
 */
export const modFx = (s: GameScene, id: string): ModFx | undefined => {
  const b = WD[id]?.base ?? id,
    ks = s.f2?.kmod?.[b];
  // Faz D imza değiştiricileri: yürürlükteki (en çok 2) dalın birleşik etkisi (systems/kits.ts mergedFx)
  if (ks?.length) return mergedFx(b, ks);
  const br = s.f2?.mod[b];
  if (br) return WD[b]?.mods?.[br]?.fx;
  // S3 (Mülakat): ortak Tadil dalı kartla gelmez, katlanan dal `fold.lv` kademesinde (evrim taşır; imza hariç: onun
  // değiştiricileri kitten). Kural yoksa undefined
  return s.tier && s.kit?.imza !== b ? foldFx(s.tier, b, WD[id]?.base ? Infinity : s.w?.[id]) : undefined;
};

/**
 * Faz D Latte m4 (Etkileşim Odaklı): menzildeki en kalabalık `n` nokta (komşu sayısı `R` px içinde). Aday en yakın 12
 * düşman; eşitlikte yakın olan. Saf seçim (RNG yok).
 */
function crowdTargets(s: GameScene, x: number, y: number, n: number, range: number, R: number): Enemy[] {
  const cand = s.nearest(x, y, 12, range);
  if (cand.length <= n) return cand;
  const score = cand.map((e) => {
    let k = 0;
    for (const o of cand) if (o !== e && (o.x - e.x) ** 2 + (o.y - e.y) ** 2 <= R * R) k++;
    return k;
  });
  return cand
    .map((e, i) => ({ e, k: score[i], i }))
    .sort((a, b) => b.k - a.k || a.i - b.i)
    .slice(0, n)
    .map((q) => q.e);
}

/** Seviye dizisinden değer; dizi kısaysa son eleman. Tekil sayıyı da kabul eder (ör. vipkart.stun). */
/** S3 Adet pasifi (Mülakat): adetli silaha +`p.nAdd`; pasifsiz 0 eklenir (sayı aynı) */
const nOf = (s: GameScene, v: unknown, i: number): number => num(v, i) + (s.p.nAdd ?? 0);
const num = (v: unknown, i: number): number =>
  Array.isArray(v) ? (v as number[])[Math.min(i, v.length - 1)] : ((v as number | undefined) ?? 0);
const TAU = Math.PI * 2;
/** Kartvizit Tadil A: hedef sayısından fazla kartın yelpaze adımı (rad) */
const AIM_FAN = 0.16;
/** Çay Tadil B: alan tiki (0,5 sn) arasında yavaşlatma sürsün diye biraz uzun (sn) */
const CAY_SLOW_T = 0.6;
/** Mehmet'in kopyası: takım ahşap zeminde de siyah okunsun (0,65'te kahverengiye kayıyordu) */
const CLONE_ALPHA = 0.8;

/** Kaşe Tadil B (damga işareti): işaret sürüyorsa hasar çarpanı (1 + oran), yoksa 1. Saf; `GameScene.hit` okur. */
export const inkMul = (e: { ink?: number; inkT?: number }, rt: number) =>
  e.ink && (e.inkT ?? -Infinity) > rt ? 1 + e.ink : 1;

/** Ajan Mehmet'in kopyaları (sahne başına; sahne yeniden başlayınca WeakMap anahtarı değişir). */
/** Faks Tadil B (Hat Meşgul): sırada bekleyen halkalar (sahne başına). */
/** Çay Tadil A (Demlik): sonraki dalganın anı, `s.rt` (sahne başına; tohumlu run'da run başından bağımsız değil, rt ile sıfırlanır). */
const PULSE = new WeakMap<GameScene, number>();
/** Tepsi Turu yörünge açısı (sahne başına; Post-it'in `orbitA`'sından ayrı). */
const TRAY_A = new WeakMap<GameScene, number>();
/** T9b Tepsi Turu izi: bir simülasyon adımı (sn); iz 2 ve 4 adım önceki konumda */
const TRAIL_DT = 1 / 60;
const RINGS = new WeakMap<
  GameScene,
  { t: number; id: string; R: number; dmg: number; push: number; stun: number }[]
>();
const CLONES = new WeakMap<
  GameScene,
  {
    x: number;
    y: number;
    /** doğuş açısı (Yakın Takip: oyuncuya göre bu noktayı izler) */
    ox: number;
    oy: number;
    t: number;
    /** toplam süre; Paravan: ilk `lure` sn boss'u çeker */
    T: number;
    lure: number;
    hit: number;
    img: Phaser.GameObjects.Sprite;
  }[]
>();
/** Faz D Kopyalar m3 Paravan: boss için en yakın yem kopya (doğuştan `lure` sn), yoksa null */
export function kopyaLure(s: GameScene, e: Enemy): { x: number; y: number } | null {
  if (!e.boss) return null;
  const sh = shadowLure(s, e); // imza: Mülakat'ın iz süren dublörleri
  if (sh) return sh;
  let best: { x: number; y: number } | null = null,
    bd = Infinity;
  for (const c of CLONES.get(s) ?? []) {
    if (!(c.lure > 0) || c.T - c.t > c.lure) continue;
    const d = (c.x - e.x) ** 2 + (c.y - e.y) ** 2;
    if (d < bd) {
      bd = d;
      best = c;
    }
  }
  return best;
}
/** Kopya karesi (art/mehmet-art.ts `kopya_*`, fotokopi gibi gri); v2 çizimi yoksa Mehmet'in atlas karesi. */
export const kopyaFrame = (s: GameScene) =>
  heroTex(s, 'mehmet') === 'sp' ? 'mehmet_idle_0' : 'kopya_idle_0';
function playKopya(s: GameScene, img: Phaser.GameObjects.Sprite, a: 'idle' | 'walk' | 'attack') {
  if (s.anims?.exists(`kopya_${a}`)) img.play(`kopya_${a}`, true);
}
/** İz süren dublörün çizimi (`sig-spread.ts`): bugünkü kopyayla aynı kare, renk, saydamlık. */
const SHADE_LOOK: ShadeLook = {
  make: (s, x, y) => s.add.sprite(x, y, heroTex(s, 'mehmet'), kopyaFrame(s)).setAlpha(0).setTint(0x9fb8ff),
  play: playKopya,
  alpha: CLONE_ALPHA,
};
export const WEAPONS: Record<string, WeaponFn> = {
  // Ice Latte: en yakın n düşmana kavisli bardak; inişte sıçrama hasarı
  latte(s, id, i) {
    const W = WD[id],
      p = s.p,
      M = modFx(s, id);
    s.brush?.want(id, num(W.r, i) * p.areaMul);
    if (s.wt[id] > 0 || aimFire(s, id, i, M)) return; // mod nişanı (modes.json aims): yay
    const R = banRange(id, s.ban, 140); // S2 Karar 1: Mülakat'ta menzil tavanı yok (modes.json banRules range)
    const ts = M?.crowd
      ? crowdTargets(s, p.x, p.y, nOf(s, W.n, i), R, M.crowdR ?? 40)
      : s.nearest(p.x, p.y, nOf(s, W.n, i), R);
    if (!ts.length) {
      s.wt[id] = 0.15;
      return;
    }
    const dmg = num(W.dmg, i) * (M?.dmgMul ?? 1);
    for (const t of ts) {
      if (M?.line) {
        // Faz D m3 Sıra Beklemem: bardak inmez, hedefe doğru hat boyunca delerek uçar
        const a = Math.atan2(t.y - 8 - (p.y - 14), t.x - p.x),
          v = M.lineSpd ?? 230,
          life = (M.lineLen ?? 170) / v;
        addShot(s, {
          k: 'latte',
          line: true,
          w: id,
          x: p.x,
          y: p.y - 14,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life,
          L: life,
          dmg,
          pierce: M.linePierce ?? 6,
          hit: new Set(),
          rot: 0,
        });
        continue;
      }
      addShot(s, {
        k: 'latte',
        w: id,
        x: p.x,
        y: p.y - 14,
        sy: p.y - 14,
        tx: t.x,
        ty: t.y - 8,
        t: 0,
        T: Math.max(0.25, Math.hypot(t.x - p.x, t.y - p.y) / 130),
        dmg,
        r: num(W.r, i) * p.areaMul,
        // Tadil A Buzlu Zemin: inişte ıslak zemin · B Zincir Sipariş: bir kez başka hedefe sıçrar
        pud: M?.puddleR
          ? { R: M.puddleR, life: M.puddleLife ?? 2, dmg: M.puddleDmg ?? 0, slow: M.slow ?? 0 }
          : undefined,
        hop: M?.hopR ? { R: M.hopR, dmg: M.hopDmg ?? 1 } : undefined,
      });
    }
    Sound.weapon(id, s.persona);
    s.attackAnim();
    s.wt[id] = num(W.cd, i) * p.cdMul;
  },

  // Faks Makinesi (Mahmut): cızırtılı ses halkası — yakar, geri iter, kısa sersemletir
  // Tadil A Toplu Çekim: itme ters (merkeze toplar), sersemletme yok · B Hat Meşgul: 0,15 sn arayla 3 halka
  faks(s, id, i, dt) {
    const W = WD[id],
      p = s.p,
      M = modFx(s, id),
      q = RINGS.get(s);
    for (const k of M?.rings ?? [1]) s.brush?.want(id, num(W.r, i) * p.areaMul * k);
    if (q?.length) {
      for (const r of q) r.t -= dt;
      for (const r of q.filter((r) => r.t <= 0)) faksRing(s, r.id, r.R, r.dmg, r.push, r.stun);
      RINGS.set(
        s,
        q.filter((r) => r.t > 0),
      );
    }
    if (s.wt[id] > 0) return;
    const R = num(W.r, i) * p.areaMul,
      push = num(W.push, i) * (M?.pushMul ?? 1),
      stun = M?.stun ?? num(W.stun, i),
      dmg = num(W.dmg, i) * (M?.dmgMul ?? 1);
    if (M?.rings?.length) {
      const gap = M.gap ?? 0.15;
      RINGS.set(s, [
        ...(RINGS.get(s) ?? []),
        ...M.rings.slice(1).map((k, j) => ({ t: gap * (j + 1), id, R: R * k, dmg, push, stun })),
      ]);
      faksRing(s, id, R * M.rings[0], dmg, push, stun);
    } else faksRing(s, id, R, dmg, push, stun);
    // Faz D m3 Arşiv Taşması: halkanın alanında hasarsız kâğıt yığını (takılan yavaşlar)
    if (M?.pile)
      addPuddle(s, {
        x: p.x,
        y: p.y,
        R: R * (M.pileR ?? 0.75),
        life: M.pile,
        dmg: 0,
        w: id,
        slow: M.pileSlow ?? 0.6,
        paper: true,
      });
    s.attackAnim();
    s.wt[id] = num(W.cd, i) * p.cdMul;
  },

  // Legacy Kod (İbo): ayak izine spagetti kod birikintisi — basan takılır (yavaşlar), 0,4 sn'de bir hasar alır
  // Faz 3 R18 Tadil A Geçici Çözüm: iz `lifeMul` kat yaşar (birikir), dar ve zayıf · B Gece Yaması: iz yok, `burst` sn'de
  // bir ayak dibinde patlama (geniş, sert, yavaşlatmaz)
  legacy(s, id, i) {
    const W = WD[id],
      p = s.p,
      M = modFx(s, id);
    s.brush?.want(id, num(W.r, i) * p.areaMul * (M?.rMul ?? 1) * (M?.fuse ? 1.3 : 1));
    if (s.wt[id] > 0) return;
    const R = num(W.r, i) * p.areaMul * (M?.rMul ?? 1),
      dmg = num(W.dmg, i) * (M?.dmgMul ?? 1);
    if (M?.burst) {
      legacyBurst(s, id, R, dmg);
      s.wt[id] = M.burst * p.cdMul;
      return;
    }
    for (let k = 0; k < nOf(s, W.n, i); k++) {
      const a = s.rng.next() * TAU,
        off = k ? 10 : 0;
      addPuddle(s, {
        x: p.x + Math.cos(a) * off,
        y: p.y + Math.sin(a) * off * 0.6,
        R,
        life: M?.fuse ? M.fuse + 0.01 : num(W.life, i) * (M?.lifeMul ?? 1),
        dmg,
        w: id,
        // Faz D m3 Her Şey Bağlı (paylaşılan hasar), m4 Şimdilik Çalışıyor (gecikmeli patlama)
        link: M?.link,
        linkCap: M?.linkCap,
        fuse: M?.fuse,
        fuseMul: M?.fuseMul,
      });
    }
    Sound.weapon(id, s.persona);
    s.attackAnim();
    s.wt[id] = num(W.cd, i) * p.cdMul;
  },

  // "Hallederiz" (yalnızca Serkan): en yakınlara söz balonu; isabette patlar, %20 "Sonra bakarız"
  hallederiz(s, id, i, dt) {
    if (promiseFire(s, id, i, dt)) return; // Mülakat (modes.json aims): gecikmeli söz
    const W = WD[id],
      p = s.p;
    s.brush?.want(id, num(W.r, i) * p.areaMul);
    if (s.wt[id] > 0) return;
    // "Müdürüm, hallederiz": menzilde boss varsa ilk balon ona (nearest boss önceliği)
    const ts = s.nearest(p.x, p.y, nOf(s, W.n, i), 160);
    if (!ts.length) {
      s.wt[id] = 0.2;
      return;
    }
    for (const t of ts) {
      const a = Math.atan2(t.y - (t.boss ? 12 : 8) - (p.y - 14), t.x - p.x);
      addShot(s, {
        k: 'hbub',
        w: id,
        x: p.x,
        y: p.y - 14,
        vx: Math.cos(a) * 130,
        vy: Math.sin(a) * 130,
        life: 1.3,
        L: 1.3, // yalnız çizim: balon karesinin yaşı (T9b "yazıyor…" döngüsü)
        dmg: num(W.dmg, i),
        r: num(W.r, i) * p.areaMul,
        pierce: 1,
        hit: new Set(),
        rot: 0,
      });
    }
    Sound.weapon(id, s.persona);
    s.attackAnim();
    s.wt[id] = num(W.cd, i) * p.cdMul;
  },

  // Ataş Tabancası: en yakına yelpaze ataş, delme
  // Tadil A Zımba Modu: tek, ağır, delen ataş · B Sekmeli Ataş: delme yerine sekme (sekme sayısı = delme)
  atas(s, id, i) {
    const W = WD[id],
      p = s.p,
      M = modFx(s, id);
    if (s.wt[id] > 0 || aimFire(s, id, i, M)) return; // mod nişanı: baktığı yöne
    const t = s.nearest(p.x, p.y, 1, 150)[0];
    if (!t) {
      s.wt[id] = 0.12;
      return;
    }
    const base = Math.atan2(t.y - 8 - (p.y - 12), t.x - p.x),
      n = M?.n ?? nOf(s, W.n, i),
      v = M?.spd ?? 170;
    for (let k = 0; k < n; k++) {
      const a = base + (k - (n - 1) / 2) * 0.18;
      addShot(s, {
        k: 'atas',
        w: 'atas',
        x: p.x,
        y: p.y - 12,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 1.1,
        dmg: num(W.dmg, i) * (M?.dmgMul ?? 1),
        pierce: num(W.pierce, i) + (M?.pierceAdd ?? 0),
        hit: new Set(),
        rot: a,
        bounce: M?.bounce,
      });
    }
    Sound.weapon(id, s.persona);
    s.wt[id] = num(W.cd, i) * p.cdMul;
  },

  // İnce Belli Çay ve evrimi SEMAVER: etrafında sürekli haşlama alanı (semaver içindekileri yavaşlatır)
  // Faz 3 R18 Tadil A Demlik: alan zayıf, `pulse` sn'de bir dışa dalga · B Koyu Dem: dar, sert, oranlı yavaşlatır
  cay(s, id, i) {
    const W = WD[id],
      p = s.p,
      M = modFx(s, id);
    const R = num(W.r, i) * p.areaMul * (M?.rMul ?? 1);
    if (M?.pulse) {
      // sonraki dalganın anı (rt); yoksa ya da önceki run'dan kalmışsa (rt sıfırlandı) bir `pulse` sonrası
      let at = PULSE.get(s);
      if (at === undefined || at - s.rt > M.pulse) at = s.rt + M.pulse;
      if (s.rt >= at) {
        cayWave(s, id, R * (M.pulseR ?? 1), num(W.dmg, i) * (M.pulseMul ?? 1));
        at = s.rt + M.pulse;
      }
      PULSE.set(s, at);
    }
    if (s.wt[id] > 0) return;
    const dmg = num(W.dmg, i) * (M?.dmgMul ?? 1);
    let any = false;
    s.query(p.x, p.y - 8, R, (e) => {
      any = true;
      s.hit(e, dmg, e.x - p.x, e.y - p.y, id, true);
      if (id === 'semaver') e.slow = 0.6;
      if (M?.slow) slowBy(e, M.slow, CAY_SLOW_T);
    });
    if (any) Sound.weapon(id, s.persona);
    s.wt[id] = 0.5;
  },

  // Post-it Yörüngesi: etrafında dönen post-it'ler; aynı düşmana en sık 0,4 sn'de bir vurur
  // S2 evrimi POST-IT PANOSU (yalnız Mülakat tarifi): `rings` halka (ikincisi `ringR` kat dışarıda, ters yönde), değen
  // `push` px dışarı savrulur (boss/kuyruk hariç); kare `spr` (art/s2-weapon-art.ts). Temel Post-it'te ikisi de yok.
  postit(s, id, i, dt) {
    const W = WD[id],
      p = s.p;
    s.orbitA += num(W.sp, i) * dt;
    const n = nOf(s, W.n, i),
      rings = Math.max(1, num(W.rings, 0)),
      push = num(W.push, i),
      hid = W.base ? id : 'postit',
      f = W.spr as string | undefined;
    for (let ring = 0; ring < rings; ring++) {
      const R = num(W.r, i) * p.areaMul * (ring ? num(W.ringR, 0) || 1.6 : 1),
        dir = ring % 2 ? -1 : 1;
      for (let k = 0; k < n; k++) {
        const a = dir * s.orbitA + (k * TAU) / n + ring * (Math.PI / n),
          x = p.x + Math.cos(a) * R,
          y = p.y - 10 + Math.sin(a) * R * 0.8;
        s.orbit.push(f ? { x, y, f, tex: S2_TEX } : { x, y });
        s.query(x, y, 5 * p.areaMul, (e) => {
          if ((e.pt ?? 0) <= s.rt) {
            e.pt = s.rt + 0.4;
            Sound.weapon(id, s.persona);
            s.hit(e, num(W.dmg, i), e.x - p.x, e.y - p.y, hid);
            if (push && !e.boss && !e.seg && !e.dead) {
              const dx = e.x - p.x,
                dy = e.y - p.y,
                L = Math.hypot(dx, dy) || 1;
              if (s.room) s.room.push(e, (dx / L) * push, (dy / L) * push);
              else {
                e.x += (dx / L) * push;
                e.y += (dy / L) * push;
              }
            }
          }
        });
      }
    }
  },

  // Murat Bey'in Tepsi Turu (→ ÇAY OCAĞI; FK2): Post-it yörüngesinin varyantı, bardaklar çevresinde döner; değen
  // `push` px savrulur (boss ve kuyruk halkası hariç), aynı düşmana en sık 0,4 sn'de bir. Evrim `rings` halka
  // (ikincisi `ringR` kat dışarıda, ters yönde). Açı kendi sayacında (Post-it'le birlikte alınırsa hızı karışmaz).
  tepsitur(s, id, i, dt) {
    s.brush?.want(id);
    if (bounceFire(s, id, i, dt)) return; // imza: Mülakat'ta seken tepsi (modes.json aims), diğer modlarda yörünge
    const W = WD[id],
      p = s.p,
      a0 = (TRAY_A.get(s) ?? 0) + num(W.sp, i) * dt;
    TRAY_A.set(s, a0);
    const n = nOf(s, W.n, i),
      push = num(W.push, i),
      rings = Math.max(1, num(W.rings, 0)),
      dmg = num(W.dmg, i),
      f = (W.spr as string) || 'cay_0',
      da = num(W.sp, i) * TRAIL_DT; // T9b iz: bir adım önceki açı farkı (yalnız çizim)
    for (let ring = 0; ring < rings; ring++) {
      const R = num(W.r, i) * p.areaMul * (ring ? num(W.ringR, 0) || 1.6 : 1),
        dir = ring % 2 ? -1 : 1,
        px: PxfxName = ring ? 'cayocagi_tray' : 'tepsi_cay'; // T9b: iç halka bardak, Çay Ocağı dış halkası tepsi
      for (let k = 0; k < n; k++) {
        const a = dir * a0 + (k * TAU) / n + ring * (Math.PI / n),
          x = p.x + Math.cos(a) * R,
          y = p.y - 10 + Math.sin(a) * R * 0.8;
        // iz yalnız sayı alanı (yeni dizi yok): çizim 2 ve 4 adım önceki açıyı kendisi hesaplar
        s.orbit.push({ x, y, f, px, tr: { a, R, cx: p.x, cy: p.y - 10, da: dir * da }, w: id });
        s.query(x, y, 6 * p.areaMul, (e) => {
          if (e.dead || (e.pt ?? 0) > s.rt) return;
          e.pt = s.rt + 0.4;
          traySwing(s);
          Sound.weapon(id, s.persona);
          s.hit(e, dmg, e.x - p.x, e.y - p.y, id);
          brushCut(s, id, e.x, e.y - (e.boss ? 16 : 10), e.x - p.x, e.y - p.y, !!e.boss);
          if (push && !e.boss && !e.seg && !e.dead) {
            const dx = e.x - p.x,
              dy = e.y - p.y,
              L = Math.hypot(dx, dy) || 1;
            e.x += (dx / L) * push;
            e.y += (dy / L) * push;
          }
        });
      }
    }
  },

  // Yaka Kartı Kırbacı (→ YÖNETİCİ KARTI): önündeki (sv3+ arkasındaki) hattı vurur; evrim sersemletir
  // Faz 3 R18 Tadil A Döner Kapı: hat yerine 360° savuruş (kısa) · B Turnike: uzun hat, hattaki ilk kişi sersemler
  kart(s, id, i) {
    const W = WD[id],
      p = s.p,
      M = modFx(s, id);
    if (s.wt[id] > 0) return;
    const R = num(W.r, i) * p.areaMul * (M?.rMul ?? 1),
      dmg = num(W.dmg, i) * (M?.dmgMul ?? 1),
      dirs = [p.face],
      stun = typeof W.stun === 'number' ? W.stun : 0;
    if (M?.ring) {
      s.query(p.x, p.y - 8, R, (e) => {
        if (e.dead) return;
        s.hit(e, dmg, e.x - p.x, e.y - p.y, id);
        if (stun) e.stun = Math.max(e.stun || 0, stun);
      });
      for (const dir of [1, -1])
        s.addFx({ k: 'lash', x: p.x, y: p.y - 12, R, T: 0.25, dir, spr: (W.spr as string) || 'yaka' });
      s.addFx({ k: 'ring', x: p.x, y: p.y - 8, R, T: 0.25, c: 0x2f6bff });
    } else {
      if (num(W.back, i)) dirs.push(-p.face);
      for (const dir of dirs) {
        let first: Enemy | null = null,
          fd = Infinity;
        for (const e of s.en) {
          if (e.dead || !reach(s, e)) continue; // oda fiziği: duvar ardına kırbaç (sersem dahil) işlemez
          const dx = (e.x - p.x) * dir;
          if (dx > -4 && dx < R && Math.abs(e.y - p.y) < 14 + (e.r || 6)) {
            s.hit(e, dmg, dir, 0, id);
            if (stun) e.stun = Math.max(e.stun || 0, stun);
            if (dx < fd && !e.dead && !e.boss) {
              first = e;
              fd = dx;
            }
          }
        }
        if (M?.stunFirst && first) first.stun = Math.max(first.stun || 0, M.stunFirst);
        s.addFx({ k: 'lash', x: p.x, y: p.y - 12, R, T: 0.25, dir, spr: (W.spr as string) || 'yaka' });
      }
    }
    Sound.weapon(id, s.persona);
    s.attackAnim();
    s.wt[id] = num(W.cd, i) * p.cdMul * (M?.cdMul ?? 1);
  },

  // Kartvizit (→ ALTIN KARTVİZİT): rastgele yönlere delen kartlar; evrim bumerang gibi döner
  // Faz 3 R18 Tadil A Hedefli Network: bütün kartlar en yakınlara (boss önce), +1 delme · B Toplu Dağıtım: `nMul` kat
  // kart, zayıf, biraz yavaş
  kartvizit(s, id, i) {
    const W = WD[id],
      p = s.p,
      M = modFx(s, id);
    s.brush?.want(id);
    if (s.wt[id] > 0 || aimFire(s, id, i, M)) return; // mod nişanı: bumerang
    const boom = !!W.boom || !!M?.boom, // Faz D m3 Dönüş Yaparız: kart geri döner (Altın Kartvizit gibi)
      n = Math.max(1, Math.round(nOf(s, W.n, i) * (M?.nMul ?? 1)));
    const aim = (e: Enemy) => Math.atan2(e.y - (e.boss ? 12 : 8) - (p.y - 12), e.x - p.x);
    let dir: (k: number) => number;
    if (M?.aim) {
      // hedef yoksa atmaz (rastgele yöne boşa kart yok); hedef karttan azsa fazlası hedefin iki yanına yelpaze
      const ts = s.nearest(p.x, p.y, n, 160);
      if (!ts.length) {
        s.wt[id] = 0.12;
        return;
      }
      dir = (k) => {
        const rep = Math.floor(k / ts.length);
        return aim(ts[k % ts.length]) + (rep % 2 ? 1 : -1) * Math.ceil(rep / 2) * AIM_FAN;
      };
    } else {
      // networking: ilk kart en önemli kişiye (menzilde boss, yoksa en yakın), gerisi rastgele yönlere
      const vip = s.bossNear(p.x, p.y, 200) ?? s.nearest(p.x, p.y, 1, 160)[0];
      dir = (k) => (k === 0 && vip ? aim(vip) : s.rng.next() * TAU);
    }
    for (let k = 0; k < n; k++) {
      const a = dir(k);
      if (!k) brushFan(s, id, a);
      addShot(s, {
        k: W.boom ? 'altinkv' : 'kv',
        w: id,
        x: p.x,
        y: p.y - 12,
        vx: Math.cos(a) * 150,
        vy: Math.sin(a) * 150,
        life: boom ? 1.6 : 1,
        L: 1.6,
        dmg: num(W.dmg, i) * (M?.dmgMul ?? 1),
        pierce: num(W.pierce, i) + (M?.pierceAdd ?? 0),
        hit: new Set(),
        rot: a,
        spin: true,
        boom,
        conv: M?.conv, // Faz D m4 Bağlantı Kuruldu
      });
    }
    Sound.weapon(id, s.persona);
    s.wt[id] = num(W.cd, i) * p.cdMul * (M?.cdMul ?? 1);
  },

  // Excel Makrosu (→ PİVOT TABLO): düşmandan düşmana sıçrayan zincir
  // Tadil A Makro Döngüsü: zincir +3, her sıçramada hasar ×0,85 · B Hücre Kilidi: tek hedef, ağır, sersemletir
  excel(s, id, i) {
    const W = WD[id],
      p = s.p,
      M = modFx(s, id);
    if (s.wt[id] > 0) return;
    let cur: Enemy | null = s.nearest(p.x, p.y, 1, 130)[0] ?? null;
    if (!cur) {
      s.wt[id] = 0.2;
      return;
    }
    const pts: [number, number][] = [[p.x, p.y - 12]],
      seen = new Set<Enemy>(),
      hops = M?.j ?? num(W.j, i) + (M?.jAdd ?? 0);
    let dmg = num(W.dmg, i) * (M?.dmgMul ?? 1);
    for (let j = 0; j < hops && cur; j++) {
      seen.add(cur);
      pts.push([cur.x, cur.y - 8]);
      s.hit(cur, dmg, 0, 0, id);
      if (M?.stun && !cur.boss) cur.stun = Math.max(cur.stun || 0, M.stun);
      if (M?.decay) dmg *= M.decay;
      let nb: Enemy | null = null,
        bd = 75 * 75;
      for (const o of s.en) {
        if (o.dead || seen.has(o) || !reach(s, o, cur)) continue; // oda fiziği: zincir duvardan atlamaz
        const d = (o.x - cur.x) ** 2 + (o.y - cur.y) ** 2;
        if (d < bd) {
          bd = d;
          nb = o;
        }
      }
      cur = nb;
    }
    s.addFx({ k: 'chain', x: p.x, y: p.y, T: 0.25, pts, spr: 'excel' }); // Faz C: hücre blokları
    Sound.weapon(id, s.persona);
    s.wt[id] = num(W.cd, i) * p.cdMul * (M?.cdMul ?? 1);
  },

  // Sunum Lazeri (→ PROJEKSİYON): en yakına doğru ışın(lar), 0,09 sn'de bir hasar
  lazer(s, id, i) {
    const W = WD[id],
      p = s.p;
    if (s.wt[id] > 0) return;
    const t = s.nearest(p.x, p.y, 1, 150)[0];
    if (!t) {
      s.wt[id] = 0.2;
      return;
    }
    const a0 = Math.atan2(t.y - 8 - (p.y - 12), t.x - p.x),
      n = nOf(s, W.n, i);
    for (let k = 0; k < n; k++) {
      const a = a0 + (k - (n - 1) / 2) * (n > 2 ? 0.38 : 0.22);
      s.beams.push({
        a,
        len: num(W.len, i) * p.areaMul,
        w: num(W.w, i) * p.areaMul,
        t: 0,
        T: 0.45,
        tick: 0,
        dmg: num(W.dmg, i),
        id,
        big: n > 2,
      });
    }
    Audio.sfx('laser');
    s.wt[id] = num(W.cd, i) * p.cdMul;
  },

  // Kariyer Postu (→ VİRAL POST): ekrandaki en kalabalık noktaya gecikmeli patlama
  post(s, id, i) {
    const W = WD[id],
      p = s.p;
    if (s.wt[id] > 0) return;
    const c = s.en.filter((e) => !e.dead && s.onScreen(e, -8) && reach(s, e));
    if (!c.length) {
      s.wt[id] = 0.3;
      return;
    }
    for (let k = 0; k < nOf(s, W.n, i); k++) {
      let best = c[0],
        bn = -1;
      for (let q = 0; q < 10; q++) {
        const e = s.rng.pick(c);
        let nb = 0;
        s.query(e.x, e.y, 30, () => nb++);
        if (nb > bn) {
          bn = nb;
          best = e;
        }
      }
      addPost(s, {
        x: best.x + (s.rng.next() - 0.5) * 8,
        y: best.y,
        t: 0,
        T: 0.8,
        R: num(W.r, i) * p.areaMul,
        dmg: num(W.dmg, i),
        viral: !!W.viral,
        id,
      });
    }
    s.wt[id] = num(W.cd, i) * p.cdMul;
  },

  // Sessize Al (yalnızca Neyse Hale): etrafına mor sessize alma dalgası — hasar, yavaşlatma; bildirimlere ×2
  sessiz(s, id, i, dt) {
    const W = WD[id],
      p = s.p,
      M = modFx(s, id);
    if (signFire(s, id, i, dt, M)) return; // Mülakat (modes.json aims): dikilen levha
    const R = num(W.r, i) * p.areaMul * (M?.rMul ?? 1);
    s.brush?.want(id, R);
    if (s.wt[id] > 0) return;
    // Faz D m1 Ruhen Yokum (aura): sık ve zayıf, dar halka (sayılar cdMul/dmgMul/rMul) · m2 bildirimleri dondurur ·
    // m3 değdiği düşman mermisini siler (boss dahil)
    const dmg = num(W.dmg, i) * (M?.dmgMul ?? 1),
      hush: Enemy[] = []; // "susturuldu" işareti (yalnız çizim)
    let any = false;
    s.query(p.x, p.y - 8, R, (e) => {
      any = true;
      if (hush.length < MARK_CAP && !e.boss) hush.push(e);
      s.hit(e, dmg, e.x - p.x, e.y - p.y, id, true);
      if (!e.boss) e.slow = Math.max(e.slow, 1.4);
      if (M?.notifyStun && !e.boss && NOTIFY.has(e.type)) e.stun = Math.max(e.stun || 0, M.notifyStun);
    });
    if (M?.clearBul)
      for (const b of s.ebul)
        if (!b.dead && (b.x - p.x) ** 2 + (b.y - (p.y - 8)) ** 2 <= R * R) b.dead = true;
    // fırça halkası (art/brush-table.ts): dış kenarı hasar yarıçapı; aura kipinde sade, işaretsiz
    brushRing(s, id, p.x, p.y - 8, R, !!M?.aura, M?.aura ? undefined : hush);
    if (any && !M?.aura) Sound.weapon(id, s.persona);
    if (!M?.aura) s.attackAnim();
    s.wt[id] = num(W.cd, i) * p.cdMul * (M?.cdMul ?? 1);
  },

  // Gruba Yaz (yalnızca Kurumsal Hüseyin): mesaj düşmandan düşmana iletilir, her iletilişte hasar %15 büyür
  grup(s, id, i, dt) {
    const W = WD[id],
      p = s.p,
      M = modFx(s, id);
    s.brush?.want(id);
    if (forkFire(s, id, i, dt, M)) return; // imza: Mülakat'ta çatallanan mesaj (modes.json aims), diğer modlarda zincir
    if (s.wt[id] > 0) return;
    let cur: Enemy | null = s.nearest(p.x, p.y, 1, 140)[0] ?? null;
    if (!cur) {
      s.wt[id] = 0.2;
      return;
    }
    const pts: [number, number][] = [[p.x, p.y - 12]],
      seen = new Set<Enemy>(),
      hops = num(W.j, i) + (s.perks.etiketle ?? 0) + (M?.jAdd ?? 0);
    let dmg = num(W.dmg, i) * (M?.dmgMul ?? 1),
      last: Enemy | null = null;
    for (let j = 0; j < hops && cur; j++) {
      seen.add(cur);
      pts.push([cur.x, cur.y - 8]);
      s.hit(cur, dmg, 0, 0, id);
      last = cur;
      // Faz D m3 Bilginize Sunulur: iletilen ve yanındakiler yavaşlar
      if (M?.ccSlow) {
        const c0 = cur;
        s.query(c0.x, c0.y, M.ccR ?? 26, (e) => slowBy(e, M.ccSlow!, M.ccT ?? 2));
      }
      dmg *= M?.grow ?? 1.15; // m1 Geniş Katılımlı: büyüme yok
      let nb: Enemy | null = null,
        bd = 80 * 80;
      for (const o of s.en) {
        if (o.dead || seen.has(o) || !reach(s, o, cur)) continue; // oda fiziği: zincir duvardan atlamaz
        const d = (o.x - cur.x) ** 2 + (o.y - cur.y) ** 2;
        if (d < bd) {
          bd = d;
          nb = o;
        }
      }
      cur = nb;
    }
    // Faz D m2 Son Okuyan Sorumlu: zincirin son halkası patlar
    if (M?.lastBoom && last) {
      const L0 = last,
        R = M.lastBoom * p.areaMul;
      s.query(L0.x, L0.y - 4, R, (e) => s.hit(e, dmg * (M.lastMul ?? 1), e.x - L0.x, e.y - L0.y, id, true));
      s.addFx({ k: 'ring', x: L0.x, y: L0.y - 4, R, T: 0.3, c: 0x8fb8ff });
    }
    brushBolt(s, id, pts); // mesaj şimşeği: her iletilişte kalınlaşır
    Sound.weapon(id, s.persona);
    s.attackAnim();
    s.wt[id] = num(W.cd, i) * p.cdMul;
  },

  // Lodos (yalnızca Lodos Erhan; Poyraz evrimi aynı yol): en yakın düşmana (boss varsa ona) doğru sert rüzgâr — hattı
  // vurur, savurur; hedef yoksa esmez. (İlk sürüm baktığı yöne esiyordu; kaçarken rüzgâr hep boşa gidiyordu.)
  // Survivor (T26d, Cenk 2026-12-18 "alan saldırılar lodos belki yöne doğru olabilir"; nişan profili `modes.json aims`
  // `by: 'cone'`, `coneOn`): baktığı (son hareket ettiği; 8 yön / analog, dururken korunur) yöndeki konide
  // (`wd.json coneDeg`) en yakına (konide boss varsa ona); konide kimse yoksa düz baktığı yöne (etraf bomboşsa hiç: `weapon-hold.ts`),
  // kaçarken arkaya esmez. Saf kural `systems/aim.ts` (`facingDir` + `coneAim`); şerit hedef açısında (`dirOf`).
  lodos(s, id, i) {
    const W = WD[id],
      p = s.p,
      M = modFx(s, id);
    s.brush?.want(id);
    if (s.wt[id] > 0) return;
    const L = num(W.len, i) * p.areaMul,
      Wd = num(W.w, i) * p.areaMul,
      cone = coneOn(s, id);
    let ux: number, uy: number;
    if (cone) {
      const R = L + 20;
      ({ x: ux, y: uy } = coneAim(facingDir(p), p, s.en, num(W.coneDeg, i), {
        maxD: R,
        prefer: s.bossNear(p.x, p.y, R),
      }));
    } else {
      const t = s.nearest(p.x, p.y, 1, L + 20)[0];
      if (!t) {
        s.wt[id] = 0.2;
        return;
      }
      const D = Math.hypot(t.x - p.x, t.y - p.y) || 1;
      ux = (t.x - p.x) / D;
      uy = (t.y - p.y) / D;
    }
    let any = false;
    const inWind = (x: number, y: number, r: number) => {
      const dx = x - p.x,
        dy = y - p.y,
        along = dx * ux + dy * uy,
        side = Math.abs(-dx * uy + dy * ux);
      return along > -4 && along < L && side < Wd / 2 + r;
    };
    const hitList: Enemy[] = [];
    for (const e of s.en) {
      if (e.dead || !inWind(e.x, e.y, e.r) || !reach(s, e)) continue;
      any = true;
      s.hit(e, num(W.dmg, i), ux * 3, uy * 3, id);
      hitList.push(e);
    }
    // Faz D m1 Domino Etkisi: savrulan, rüzgârın önündeki (wallR px) başka düşmana çarpar: ikisi de hasar alır
    if (M?.wall)
      for (const e of hitList) {
        if (e.dead) continue;
        const fx = e.x + ux * (M.wallR ?? 16),
          fy = e.y + uy * (M.wallR ?? 16);
        let o: Enemy | null = null;
        s.query(fx, fy, M.wallR ?? 16, (q) => {
          if (!o && q !== e && !hitList.includes(q)) o = q;
        });
        if (o) {
          const d = num(W.dmg, i) * M.wall;
          s.hit(o, d, ux * 3, uy * 3, id, true);
          s.hit(e, d, 0, 0, id, true);
        }
      }
    // m2 Rüzgâr Koridoru: kısa süre oyuncuya hız · m3 Göndericiye İade: rüzgârdaki düşman mermisi geri savrulur
    if (M?.tail) s.tailWind(M.tail, M.tailT ?? 2);
    if (M?.reflect)
      for (const b of s.ebul)
        if (!b.dead && inWind(b.x, b.y, 4)) {
          b.home = false;
          const sp = Math.hypot(b.vx, b.vy) || 120;
          b.vx = ux * sp * 1.2;
          b.vy = uy * sp * 1.2;
        }
    // rüzgâr kurdelesi (art/brush-line.ts): hasar hattıyla aynı açı, ucu tam `L`, eni tam `Wd`; kahramanın önünden başlar,
    // yukarı eserken arkasında kalır (yüzü örtmez). Savrulanların ilk birkaçında kıvrım.
    brushGale(s, id, [ux, uy], L, Wd, hitList);
    if (any) Sound.weapon(id, s.persona);
    s.attackAnim();
    s.wt[id] = num(W.cd, i) * p.cdMul;
  },

  // Kopyalar (yalnızca Ajan Mehmet): yanında yarı saydam kopyaları belirir (4 sn), etraflarındakilere vurur
  kopya(s, id, i, dt) {
    const W = WD[id],
      p = s.p,
      M = modFx(s, id),
      st = (CLONES.get(s) ?? CLONES.set(s, []).get(s))!;
    s.brush?.want(id, num(W.r, i) * p.areaMul);
    if (shadowFire(s, id, i, dt, M, SHADE_LOOK)) return; // imza: Mülakat'ta iz süren dublör, diğer modlarda eski kopya
    for (const c of st) {
      c.t -= dt;
      c.hit -= dt;
      // Faz D m1 Yakın Takip: kopya yerinde durmaz, oyuncuyu kendi açısıyla izler
      if (M?.follow) {
        c.x += (p.x + c.ox - c.x) * Math.min(1, dt * 6);
        c.y += (p.y + c.oy - c.y) * Math.min(1, dt * 6);
      }
      if (c.hit <= 0) {
        c.hit = 0.45;
        let any = false;
        s.query(c.x, c.y - 8, num(W.r, i) * p.areaMul, (e) => {
          any = true;
          s.hit(e, num(W.dmg, i), e.x - c.x, e.y - c.y, id, true);
        });
        if (any) {
          playKopya(s, c.img, 'attack');
          brushTick(s, id, c.x, c.y - 8, num(W.r, i) * p.areaMul);
        }
      }
      if (!(c.img.anims?.isPlaying && c.img.anims.currentAnim?.key === 'kopya_attack'))
        playKopya(s, c.img, M?.follow && p.moving ? 'walk' : 'idle');
      c.img.setPosition(Math.round(c.x), Math.round(c.y)).setAlpha(Math.min(CLONE_ALPHA, c.t * 2));
    }
    for (const c of st.filter((c) => c.t <= 0)) {
      // Faz D m2 Okuyunca İmha Et: süresi dolan kopya patlar
      if (M?.burnMul) {
        const R = num(W.r, i) * p.areaMul * (M.burnR ?? 1.6);
        s.query(c.x, c.y - 8, R, (e) => s.hit(e, num(W.dmg, i) * M.burnMul!, e.x - c.x, e.y - c.y, id, true));
        brushPop(s, id, c.x, c.y - 8, R);
      }
      c.img.destroy();
    }
    CLONES.set(
      s,
      st.filter((c) => c.t > 0),
    );
    if (s.wt[id] > 0) return;
    // Faz D m4 Çift Ajan: iki kat kopya, yarı süre · m3 Paravan: boss `lure` sn kopyayı hedefler
    const n = Math.max(1, Math.round((nOf(s, W.n, i) + (s.perks.ekip ?? 0)) * (M?.nMul ?? 1))),
      life = 4 * (M?.lifeMul ?? 1);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + s.rng.next(),
        ox = Math.cos(a) * 34,
        oy = Math.sin(a) * 26,
        x = p.x + ox,
        y = p.y + oy,
        img = s.add
          .sprite(x, y, heroTex(s, 'mehmet'), kopyaFrame(s))
          .setAlpha(CLONE_ALPHA)
          .setTint(0x9fb8ff)
          .setDepth(y);
      CLONES.get(s)!.push({ x, y, ox, oy, t: life, T: life, lure: M?.lure ?? 0, hit: 0, img });
    }
    Sound.weapon(id, s.persona);
    s.attackAnim();
    s.wt[id] = num(W.cd, i) * p.cdMul;
  },

  // Avuç İçi (yalnızca Sensei Timur): en yakın hedefe (boss önce) tek, sert darbe; çevresine sıçrar, sersemletir
  avuc(s, id, i, dt) {
    const W = WD[id],
      p = s.p,
      M = modFx(s, id);
    s.brush?.want(id, num(W.r, i) * p.areaMul);
    if (counterFire(s, id, i, dt, M)) return; // imza: Mülakat'ta karşı darbe (modes.json aims), diğer modlarda eski
    if (s.wt[id] > 0) return;
    const ts = s.nearest(p.x, p.y, nOf(s, W.n, i) + (s.perks.ustalik ?? 0), 130);
    if (!ts.length) {
      s.wt[id] = 0.2;
      return;
    }
    const dmg = num(W.dmg, i) * (M?.dmgMul ?? 1);
    for (const t of ts) {
      const R = num(W.r, i) * p.areaMul,
        x = t.x,
        y = t.y - 8;
      if (M?.triple) {
        // Faz D m1 Üç Kere Anlatırım: aynı hedefe n hızlı darbe, sıçrama yok
        for (let k = 0; k < M.triple && !t.dead; k++)
          s.hit(t, dmg * (M.tripleMul ?? 0.45), t.x - p.x, t.y - p.y, id, k > 0);
      } else if (M?.shove) {
        // m2 Bir Adım Geri: sıçrama yok; hedef geri itilir ve sersemler (boss itilmez)
        s.hit(t, dmg, t.x - p.x, t.y - p.y, id);
        if (!t.boss && !t.line && !t.seg) {
          const L = Math.hypot(t.x - p.x, t.y - p.y) || 1;
          t.kbx += ((t.x - p.x) / L) * M.shove;
          t.kby += ((t.y - p.y) / L) * M.shove;
          t.stun = Math.max(t.stun, M.stunT ?? 0.8);
        }
      } else {
        s.hit(t, dmg, t.x - p.x, t.y - p.y, id);
        s.query(x, y, R, (e) => {
          if (e !== t) s.hit(e, dmg * 0.4, e.x - x, e.y - y, id, true);
          if (!e.boss) e.stun = Math.max(e.stun, 0.3);
        });
      }
      // m3 Duran Kazanır: dururken her darbe çevreye şok halkası
      if (M?.stand && !p.moving) {
        const R2 = R * M.stand;
        s.query(x, y, R2, (e) => {
          if (e !== t) s.hit(e, dmg * (M.standMul ?? 0.5), e.x - x, e.y - y, id, true);
        });
        brushRing(s, id, x, y, R2, true);
      }
      brushHit(s, id, x, y, R, t.x - p.x, t.y - p.y, !!t.boss);
    }
    Sound.weapon(id, s.persona);
    s.attackAnim();
    s.wt[id] = num(W.cd, i) * p.cdMul;
  },

  // Gül (yalnızca Don Juan Nuri): en yakınlara dönerek uçan gül; isabet edeni büyüler (perkHit: 0,8 sn sersem)
  gul(s, id, i, dt) {
    const W = WD[id],
      p = s.p,
      M = modFx(s, id),
      C = charmFire(s, id, i, dt); // imza: Mülakat'ta dönüştürme (modes.json aims `charm`); diğer modlarda null
    s.brush?.want(id);
    if (s.wt[id] > 0) return;
    const ts = s.nearest(p.x, p.y, nOf(s, W.n, i) + (s.perks.capkin ?? 0), 150);
    if (!ts.length) {
      s.wt[id] = 0.2;
      return;
    }
    // Faz D m2 Herkese Birer Gül: her hedefe `fan` gül yelpaze (açı `fanArc` rad) · m1 büyülenen taraf değiştirir ·
    // m3 isabette `pull` px içindekiler isabet noktasına çekilir
    const fan = Math.max(1, M?.fan ?? 1),
      arc = M?.fanArc ?? 0;
    for (const t of ts) {
      const a0 = Math.atan2(t.y - 8 - (p.y - 12), t.x - p.x);
      for (let k = 0; k < fan; k++) {
        const a = a0 + (fan > 1 ? (k / (fan - 1) - 0.5) * arc : 0);
        addShot(s, {
          k: 'gul',
          w: id,
          x: p.x,
          y: p.y - 12,
          vx: Math.cos(a) * 160,
          vy: Math.sin(a) * 160,
          life: 1,
          L: 1,
          dmg: num(W.dmg, i) * (M?.dmgMul ?? 1),
          pierce: num(W.pierce, i),
          hit: new Set(),
          rot: 0, // dik doğar (karede gonca yukarıda), döner; yönü hız taşır
          hand: [p.face < 0 ? -16 : 16, -4], // yalnız çizim: öndeki elinden (ayaktan 16 px yukarı)
          spin: true,
          conv: C ? C.sec : M?.conv,
          pull: M?.pull,
        });
      }
    }
    Sound.weapon(id, s.persona);
    s.attackAnim();
    s.wt[id] = num(W.cd, i) * p.cdMul;
  },

  // Kaşe Damgası: ekrandaki rastgele düşmanlara RED damgası + sersemletme
  // Faz 3 R18 Tadil A Toplu Red: tek dev damga, uzun sersemletme (boss'a ek yok) · B Mürekkep İzi: damgalı `markT` sn
  // bütün silahlardan `mark` oranında fazla hasar alır (GameScene.hit, kalkandan önce)
  kase(s, id, i) {
    const W = WD[id],
      p = s.p,
      M = modFx(s, id);
    if (s.wt[id] > 0) return;
    const c = s.en.filter((e) => !e.dead && s.onScreen(e, -10) && reach(s, e));
    if (!c.length) {
      s.wt[id] = 0.3;
      return;
    }
    const R = num(W.r, i) * p.areaMul * (M?.rMul ?? 1),
      dmg = num(W.dmg, i) * (M?.dmgMul ?? 1),
      stun = num(W.stun, i);
    const hid = W.base ? id : 'kase',
      chain = num(W.chain, 0);
    for (let k = 0; k < (M?.n ?? nOf(s, W.n, i)); k++) {
      const e = s.rng.pick(c);
      s.addFx({ k: 'stamp', x: e.x, y: e.y - 8, R, T: 0.5 });
      s.query(e.x, e.y - 8, R, (o) => {
        s.hit(o, dmg, 0, 0, hid);
        o.stun = stun + (o.boss ? 0 : (M?.stunAdd ?? 0));
        if (M?.mark && !o.dead) {
          o.ink = M.mark;
          o.inkT = s.rt + (M.markT ?? 0);
        }
      });
      if (chain > 0) kaseChain(s, id, e, chain, R, dmg, stun);
    }
    Sound.weapon(id, s.persona);
    s.wt[id] = num(W.cd, i) * p.cdMul * (M?.cdMul ?? 1);
  },
};

/**
 * S2 evrimi ZİNCİR KAŞE (yalnız Mülakat tarifi; `wd.json chain/chainR/chainMul`): damga, son damgalanandan `chainR`
 * px içindeki damgasız en yakına sıçrar, `chain` kez; her halkada hasar × `chainMul` ve aynı sersem. RNG yok
 * (sıçrama en yakına). Zincir çizgisi kodla (`ring` + `stamp`), yeni sprite gerekmez.
 */
function kaseChain(
  s: GameScene,
  id: string,
  from: Enemy,
  chain: number,
  R: number,
  dmg: number,
  stun: number,
) {
  const W = WD[id],
    rr = num(W.chainR, 0) * s.p.areaMul,
    mul = num(W.chainMul, 0) || 1,
    got = new Set<Enemy>([from]),
    pts: [number, number][] = [[from.x, from.y - 8]];
  let cur: Enemy = from,
    d = dmg;
  for (let k = 0; k < chain; k++) {
    let best: Enemy | null = null,
      bd = rr * rr;
    for (const o of s.en) {
      if (o.dead || o.ally || got.has(o) || !reach(s, o, cur)) continue;
      const q = (o.x - cur.x) ** 2 + (o.y - cur.y) ** 2;
      if (q < bd) {
        bd = q;
        best = o;
      }
    }
    if (!best) break;
    got.add(best);
    d *= mul;
    pts.push([best.x, best.y - 8]);
    s.addFx({ k: 'stamp', x: best.x, y: best.y - 8, R: R * 0.8, T: 0.45 });
    const at = best;
    s.query(at.x, at.y - 8, R * 0.8, (o) => {
      if (o.dead) return;
      s.hit(o, d, 0, 0, id);
      o.stun = Math.max(o.stun, o.boss ? 0 : stun);
    });
    cur = at;
  }
  if (pts.length > 1) s.addFx({ k: 'chain', x: from.x, y: from.y, T: 0.35, pts, c: 0xe04654 }); // kırmızı mürekkep
}

/** Çay Tadil A (Demlik): dışa dalga; ölüye vurmaz, dışa iter (boss itilmez: `hit` kuralı). */
function cayWave(s: GameScene, id: string, R: number, dmg: number) {
  const p = s.p;
  s.query(p.x, p.y - 8, R, (e) => {
    if (!e.dead) s.hit(e, dmg, e.x - p.x, e.y - p.y, id);
  });
  s.addFx({ k: 'ring', x: p.x, y: p.y - 8, R, T: 0.35, c: 0xff9a7a });
}

/** Legacy Tadil B (Gece Yaması): ayak dibinde tek patlama; iz bırakmaz, yavaşlatmaz (yalnız ölü olmayana vurur). */
function legacyBurst(s: GameScene, id: string, R: number, dmg: number) {
  const p = s.p,
    x = p.x,
    y = p.y - 4;
  s.query(x, y, R, (e) => {
    if (!e.dead) s.hit(e, dmg, e.x - x, e.y - y, id);
  });
  brushPop(s, id, x, y, R);
  Sound.weapon(id, s.persona);
  s.attackAnim();
}

/** Faks halkası: yakar, iter (eksi itme merkeze çeker), kısa sersemletir (boss ve fırtına maili itilmez). */
function faksRing(s: GameScene, id: string, R: number, dmg: number, push: number, stun: number) {
  const p = s.p;
  s.query(p.x, p.y - 8, R, (e) => {
    s.hit(e, dmg, e.x - p.x, e.y - p.y, id);
    if (!e.boss && !e.line) {
      const dx = e.x - p.x,
        dy = e.y - p.y,
        L = Math.hypot(dx, dy) || 1;
      e.kbx += (dx / L) * push;
      e.kby += (dy / L) * push;
      if (stun > 0) e.stun = Math.max(e.stun || 0, stun);
    }
  });
  // çevreye sarılan faks kâğıdı, dış kenarı tam `R` (art/brush-desk.ts `fax`)
  brushPop(s, id, p.x, p.y - 8, R);
  Sound.weapon(id, s.persona);
}

/** Silah kimliği → davranış fonksiyonu (evrimler temelinkini kullanır). */
export const weaponFn = (id: string): WeaponFn | undefined => WEAPONS[WD[id].base ?? id];
/** Terfi havuzuna girebilecek (davranışı yazılmış) silahlar. */
export const IMPLEMENTED = new Set(Object.keys(WD).filter((id) => weaponFn(id)));
