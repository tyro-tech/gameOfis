/**
 * Hayatta kalma aracı (FS1/FS2, docs/design/character-kits.md §10): imza silahı dışında, personaya özgü sürdürme.
 * Üstteki dört personanın kendi aracı vardı (Mahmut dirilme, İbrahim geri alma, Mehmet kopyalar, Murat çay);
 * Pınar, Nuri ve Hüseyin'e eklenir. Veri `data/survival.json`; `on: 0` → kapalı.
 *
 * - shield (Pınar): azami canın `cap` kadarı kalkan; hasar önce ondan düşer; `delay` sn hasarsız kalınca saniyede
 *   azami canın `regen` kadarı dolar.
 * - leech (Nuri): her devirme `per` can, saniyede en çok `capPs`; HUD saniyede bir "+N" gösterir (`pop`).
 * - ward (Hüseyin): hazırken ilk darbe işlemez + `inv` sn bağışıklık (Rollback'in `invulnT`'si), `cd` sn bekler.
 *
 * Gelen hasar `p.dtk` çarpanından SONRA araçtan geçer (`survAbsorb`). Süreler gerçek sn (`step` dt).
 * Metin (ad, kart satırı, kırılma/engel yazısı, replik) `approved` kapısının arkasında: kapalıyken yalnız ışık, halka,
 * HUD şeridi/ikonu ve sayı. Saf çekirdek (Vitest): sahne yalnız `SurvHost` üzerinden.
 */
import SURV_ from '../data/survival.json';

export type SurvKind = 'shield' | 'leech' | 'ward';
export interface SurvCfg {
  k: SurvKind;
  cap?: number;
  delay?: number;
  regen?: number;
  per?: number;
  capPs?: number;
  cd?: number;
  inv?: number;
  /** ışık / HUD rengi (#rrggbb) */
  c: string;
  /** onaylı metin (`approved`): ad, kart satırı, kalkan kırılınca / darbe engellenince kısa yazı */
  name?: string;
  desc?: string;
  brk?: string;
  hit?: string;
}
export interface SurvData {
  on: number;
  approved: boolean;
  /** replik olasılığı (kalkan kırılınca `brk`, tutanak işleyince `ward`); genel replik beklemesine bağlı */
  quip: number;
  p: Record<string, SurvCfg>;
}
export const SURV = SURV_ as unknown as SurvData;

export interface SurvState {
  /** kalkan (can birimi) */
  sh: number;
  /** kalkan ilk adımda dolduruldu mu (azami can `recompute`'tan sonra belli) */
  primed: boolean;
  /** son hasardan beri geçen sn */
  calm: number;
  /** ward bekleme (sn) */
  cd: number;
  /** leech: bu 1 sn penceresinde iyileşen ve pencerenin kalan süresi */
  win: number;
  winT: number;
  /** leech HUD: son pencerede iyileşen (gösterilecek) ve gösterim süresi (sn) */
  pop: number;
  popT: number;
  /** mesai boyunca araçla emilen hasar (can; playtest/bot ölçüsü) */
  abs: number;
}
export const survInit = (): SurvState => ({
  sh: 0,
  primed: false,
  calm: 0,
  cd: 0,
  win: 0,
  winT: 1,
  pop: 0,
  popT: 0,
  abs: 0,
});

/** HUD'da "+N" kaç sn görünür (son 0,3 sn'de söner) */
export const POP_T = 1.2;

/** Sahnenin araca açtığı yüz (GameScene bunu sağlar; testte sahte nesne). */
export interface SurvHost {
  persona: string;
  surv: SurvState;
  invulnT: number;
  p: { x: number; y: number; hp: number; maxHp: number };
  addFx(f: { k: 'ring'; x: number; y: number; R: number; T: number; c: number }): void;
  floatText(x: number, y: number, t: string, c: string): void;
  /** kahraman repliği (`Speech.quipC`: başka replik beklerken ya da soğurken susar) */
  survQuip(kind: string, chance: number): void;
}

export const survOf = (persona: string | undefined, d: SurvData = SURV): SurvCfg | undefined =>
  d.on && persona ? d.p[persona] : undefined;
const hex = (c: string) => parseInt(c.slice(1), 16);
const shieldCap = (c: SurvCfg, maxHp: number) => (c.cap ?? 0) * maxHp;

/** Kalkan kırıldı / darbe engellendi: halka; onaylıysa kısa yazı + replik. */
function burst(s: SurvHost, c: SurvCfg, R: number, label: string | undefined, kind: string, d: SurvData) {
  s.addFx({ k: 'ring', x: s.p.x, y: s.p.y - 8, R, T: 0.45, c: hex(c.c) });
  if (!d.approved) return;
  if (label) s.floatText(s.p.x, s.p.y - 26, label, c.c);
  s.survQuip(kind, d.quip);
}

/** Gelen hasarı (dtk sonrası) araçtan geçir; kalan hasar döner. */
export function survAbsorb(s: SurvHost, dmg: number, d: SurvData = SURV): number {
  const c = survOf(s.persona, d);
  if (!c || !(dmg > 0)) return dmg;
  const st = s.surv;
  if (c.k === 'shield') {
    st.calm = 0;
    if (st.sh <= 0) return dmg;
    const a = Math.min(st.sh, dmg);
    st.sh -= a;
    st.abs += a;
    if (st.sh <= 0) burst(s, c, 22, c.brk, 'brk', d);
    return dmg - a;
  }
  if (c.k === 'ward' && st.cd <= 0) {
    st.cd = c.cd ?? 0;
    st.abs += dmg;
    s.invulnT = Math.max(s.invulnT, c.inv ?? 0);
    burst(s, c, 26, c.hit, 'ward', d);
    return 0;
  }
  return dmg;
}

/** Adım (gerçek sn): kalkan dolumu, ward beklemesi, leech penceresi ve HUD sayısı. */
export function survStep(s: SurvHost, dt: number, d: SurvData = SURV) {
  const c = survOf(s.persona, d);
  if (!c) return;
  const st = s.surv;
  if (c.k === 'shield') {
    const cap = shieldCap(c, s.p.maxHp);
    if (!st.primed) {
      st.primed = true;
      st.sh = cap;
    }
    st.calm += dt;
    if (st.calm >= (c.delay ?? 0) && st.sh < cap)
      st.sh = Math.min(cap, st.sh + (c.regen ?? 0) * s.p.maxHp * dt);
  } else if (c.k === 'ward') {
    if (st.cd > 0) st.cd = Math.max(0, st.cd - dt);
  } else {
    if (st.popT > 0) st.popT = Math.max(0, st.popT - dt);
    st.winT -= dt;
    if (st.winT <= 0) {
      st.winT = 1;
      if (st.win >= 1) {
        st.pop = Math.round(st.win);
        st.popT = POP_T;
      }
      st.win = 0;
    }
  }
}

/** Devirme anı: leech iyileşmesi (saniye tavanlı; ölüyü diriltmez, azami canı aşmaz). */
export function survKill(s: SurvHost, d: SurvData = SURV) {
  const c = survOf(s.persona, d);
  if (!c || c.k !== 'leech') return;
  const st = s.surv,
    p = s.p,
    h = Math.min(c.per ?? 0, (c.capPs ?? 0) - st.win, p.maxHp - p.hp);
  if (!(h > 0) || p.hp <= 0) return;
  p.hp += h;
  st.win += h;
}

/**
 * Işık (kahramanın arkasında, GlowPool `gu`): kalkan doluluğu, ward hazır, leech o saniye iyileşiyorsa.
 * Döner: [yarıçap, renk, alfa] ya da null.
 */
export function survGlow(s: SurvHost, d: SurvData = SURV): [number, number, number] | null {
  const v = survView(s, d);
  if (!v) return null;
  if (v.k === 'shield') return v.f > 0 ? [30 + 10 * v.f, v.c, 0.15 + 0.3 * v.f] : null;
  if (v.k === 'ward') return v.ready ? [32, v.c, 0.35] : null;
  return s.surv.win > 0 ? [30, v.c, 0.3] : null;
}

/** HUD görünümü (ui/survival-hud.ts): kalkan doluluğu, tutanak dolumu, iyileşme sayısı. */
export type SurvView =
  | { k: 'shield'; f: number; c: number }
  | { k: 'ward'; f: number; ready: boolean; c: number }
  | { k: 'leech'; n: number; a: number; c: number };
const clamp01 = (x: number) => (x > 0 ? (x < 1 ? x : 1) : 0);
export function survView(s: SurvHost, d: SurvData = SURV): SurvView | null {
  const c = survOf(s.persona, d);
  if (!c) return null;
  const st = s.surv,
    col = hex(c.c);
  if (c.k === 'shield') {
    const cap = shieldCap(c, s.p.maxHp);
    return { k: 'shield', f: cap > 0 ? clamp01(st.sh / cap) : 0, c: col };
  }
  if (c.k === 'ward') {
    const cd = c.cd ?? 0;
    return { k: 'ward', f: cd > 0 ? clamp01(1 - st.cd / cd) : 1, ready: st.cd <= 0, c: col };
  }
  return { k: 'leech', n: st.popT > 0 ? st.pop : 0, a: clamp01(st.popT / 0.3), c: col };
}

/** Kartta gösterilecek araç satırı: onaylı ad + kart satırı; onaysız ya da kapalıyken null. */
export function survCard(
  persona: string,
  d: SurvData = SURV,
): { name: string; desc: string; c: string } | null {
  const c = survOf(persona, d);
  return c && d.approved && c.name && c.desc ? { name: c.name, desc: c.desc, c: c.c } : null;
}
