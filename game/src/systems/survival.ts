/**
 * FS1 hayatta kalma aracı (docs/design/character-kits.md §10): imza silahı dışında, personaya özgü sürdürme.
 * Üstteki dört personanın kendi aracı vardı (Mahmut dirilme, İbrahim geri alma, Mehmet kopyalar, Murat çay);
 * Pınar, Nuri ve Hüseyin'e eklenir. Veri `data/survival.json`; `on: 0` → kapalı.
 *
 * - shield (Pınar): azami canın `cap` kadarı kalkan; hasar önce ondan düşer; `delay` sn hasarsız kalınca dolar.
 * - leech (Nuri): her devirme `per` can, saniyede en çok `capPs`.
 * - ward (Hüseyin): hazırken ilk darbe işlemez + `inv` sn bağışıklık (Rollback'in `invulnT`'si), `cd` sn bekler.
 *
 * Saf çekirdek (Vitest): sahne yalnız `SurvHost` üzerinden. Ekranda yalnız sayı ve ışık (metin Narrative'de, onaysız).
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
  /** ışık rengi (#rrggbb) */
  c: string;
}
export interface SurvData {
  on: number;
  approved: boolean;
  p: Record<string, SurvCfg>;
}
export const SURV = SURV_ as unknown as SurvData;

export interface SurvState {
  /** kalkan (can birimi); < 0 → ilk adımda doldur (azami can recompute'tan sonra belli) */
  sh: number;
  /** son hasardan beri geçen sn */
  calm: number;
  /** ward bekleme (sn) */
  cd: number;
  /** leech: bu saniyede iyileşen, gösterilecek toplam, pencere sayacı */
  win: number;
  shown: number;
  winT: number;
}
export const survInit = (): SurvState => ({ sh: -1, calm: 0, cd: 0, win: 0, shown: 0, winT: 1 });

/** Sahnenin araca açtığı yüz (GameScene bunu sağlar; testte sahte nesne). */
export interface SurvHost {
  persona: string;
  surv: SurvState;
  invulnT: number;
  p: { x: number; y: number; hp: number; maxHp: number };
  floatText(x: number, y: number, t: string, c: string): void;
  addFx(f: { k: 'ring'; x: number; y: number; R: number; T: number; c: number }): void;
}

export const survOf = (persona: string | undefined, d: SurvData = SURV): SurvCfg | undefined =>
  d.on && persona ? d.p[persona] : undefined;
const hex = (c: string) => parseInt(c.slice(1), 16);

/** Gelen hasarı (dtk sonrası) araçtan geçir; kalan hasar döner. */
export function survAbsorb(s: SurvHost, dmg: number, d: SurvData = SURV): number {
  const c = survOf(s.persona, d);
  if (!c || dmg <= 0) return dmg;
  const st = s.surv;
  if (c.k === 'shield') {
    st.calm = 0;
    if (st.sh <= 0) return dmg;
    const a = Math.min(st.sh, dmg);
    st.sh -= a;
    if (st.sh <= 0) s.addFx({ k: 'ring', x: s.p.x, y: s.p.y - 8, R: 22, T: 0.4, c: hex(c.c) }); // buz kırıldı
    return dmg - a;
  }
  if (c.k === 'ward' && st.cd <= 0) {
    st.cd = c.cd ?? 10;
    s.invulnT = Math.max(s.invulnT, c.inv ?? 1);
    s.addFx({ k: 'ring', x: s.p.x, y: s.p.y - 8, R: 26, T: 0.5, c: hex(c.c) }); // darbe engellendi
    return 0;
  }
  return dmg;
}

/** Adım: kalkan dolumu, ward beklemesi, leech gösterimi. */
export function survStep(s: SurvHost, dt: number, d: SurvData = SURV) {
  const c = survOf(s.persona, d);
  if (!c) return;
  const st = s.surv,
    p = s.p;
  if (c.k === 'shield') {
    const cap = (c.cap ?? 0) * p.maxHp;
    if (st.sh < 0) st.sh = cap;
    st.calm += dt;
    if (st.calm >= (c.delay ?? 3) && st.sh < cap)
      st.sh = Math.min(cap, st.sh + (c.regen ?? 0) * p.maxHp * dt);
  } else if (c.k === 'ward') {
    if (st.cd > 0) st.cd = Math.max(0, st.cd - dt);
  } else if (c.k === 'leech') {
    st.winT -= dt;
    if (st.winT <= 0) {
      st.winT = 1;
      st.win = 0;
      if (st.shown >= 1) s.floatText(p.x, p.y - 26, `+${Math.round(st.shown)}`, c.c);
      st.shown = 0;
    }
  }
}

/** Devirme anı: leech iyileşmesi (saniye tavanlı). */
export function survKill(s: SurvHost, d: SurvData = SURV) {
  const c = survOf(s.persona, d);
  if (!c || c.k !== 'leech') return;
  const st = s.surv,
    p = s.p,
    h = Math.min(c.per ?? 0, (c.capPs ?? 0) - st.win, p.maxHp - p.hp);
  if (h <= 0 || p.hp <= 0) return;
  p.hp += h;
  st.win += h;
  st.shown += h;
}

/**
 * Işık (kahramanın arkasında, GlowPool `gu`): kalkan doluluğu, ward hazır, leech o saniye iyileşiyorsa.
 * Döner: [yarıçap, renk, alfa] ya da null.
 */
export function survGlow(s: SurvHost, d: SurvData = SURV): [number, number, number] | null {
  const c = survOf(s.persona, d);
  if (!c) return null;
  const st = s.surv;
  if (c.k === 'shield') {
    const cap = (c.cap ?? 0) * s.p.maxHp,
      f = cap > 0 && st.sh > 0 ? st.sh / cap : 0;
    return f > 0 ? [30 + 10 * f, hex(c.c), 0.15 + 0.3 * f] : null;
  }
  if (c.k === 'ward') return st.cd <= 0 ? [32, hex(c.c), 0.35] : null;
  return st.win > 0 ? [30, hex(c.c), 0.3] : null;
}
