/**
 * Sayılı terfi kartı (R2, docs/ux/faz1-cards-hints-retry.md R2.1): kartta sayı hep yazılı.
 * Saf: sahne, RNG ya da kayıt bilmez. Pasif sayıları `pd.json` `num`'dan (GameScene.recompute de `pasMul` ile
 * aynı sayıyı okur: tek kaynak), silah sayıları `wd.json` `dmg[]` / `r[]`'den.
 */
import { EVOS, PD, WD } from '../data';
import type { Option } from './progression';

/** pasifin SV'deki çarpanı (recompute): çarpımsal `(1+per/100)^sv`, değilse `1 + per/100 × sv` */
export function pasMul(id: string, sv: number) {
  const n = PD[id]?.num;
  if (!n || sv <= 0) return 1;
  return n.mul ? Math.pow(1 + n.per / 100, sv) : 1 + (n.per / 100) * sv;
}

/** 0,3 · 12 · −8 (Türkçe ondalık virgül, eksi işareti U+2212); yüzde tam sayı, /sn bir ondalık */
function fmt(v: number, dec = 0) {
  const k = Math.pow(10, dec),
    r = Math.round(v * k) / k,
    s = Math.abs(r).toLocaleString('tr-TR', { maximumFractionDigits: 1 });
  return { sign: r < 0 ? '−' : '+', s };
}
function pasPart(id: string, sv: number) {
  const n = PD[id].num;
  if (n.unit === '') return `+${Math.round(n.per * sv * 10) / 10}`;
  if (n.unit === '/sn') {
    const { sign, s } = fmt(n.per * sv, 1);
    return `${sign}${s}/sn`;
  }
  const { sign, s } = fmt(n.mul ? (Math.pow(1 + n.per / 100, sv) - 1) * 100 : n.per * sv);
  return `${sign}%${s}`;
}

/**
 * Kart sayı çipinin parçaları; önemlisi önde (yer yetmezse sondan düşer, ilki kalır). Sayı yoksa [] (özel hak,
 * iyileştirme). `w` = şu anki silahlar (evrimde temel silahın seviyesi için).
 * - Pasif: `+%12` (SV1), `+%12 → toplam +%36`; Çift Espresso `−%8 → toplam −%22`; Tepsi `+0,3/sn → toplam 0,9/sn`.
 * - Silah: `Hasar 6 → 8 (+%33)`, `Alan 24 → 28`; yeni silah `Hasar 12`.
 * - Evrim: `Hasar 10 → 14`.
 */
export function numParts(o: Option, w: Record<string, number> = {}): string[] {
  if (o.kind === 'p') {
    if (!PD[o.id]?.num) return [];
    const one = pasPart(o.id, 1);
    if (o.lv <= 0) return [one];
    const tot = pasPart(o.id, o.lv + 1);
    return [`${one} → toplam ${PD[o.id].num.unit === '/sn' ? tot.replace(/^\+/, '') : tot}`];
  }
  if (o.kind === 'w') {
    const d = WD[o.id];
    if (!d) return [];
    if (o.lv <= 0) return [`Hasar ${d.dmg[0]}`];
    const a = d.dmg[o.lv - 1],
      b = d.dmg[Math.min(o.lv, d.dmg.length - 1)];
    const out = [`Hasar ${a} → ${b}${a > 0 && b !== a ? ` (+%${Math.round(((b - a) / a) * 100)})` : ''}`];
    const r = d.r;
    if (r && r[o.lv] !== undefined && r[o.lv] !== r[o.lv - 1]) out.push(`Alan ${r[o.lv - 1]} → ${r[o.lv]}`);
    return out;
  }
  if (o.kind === 'evo') {
    const v = EVOS.find((x) => x.to === o.id),
      to = WD[o.id];
    if (!v || !to) return [];
    const base = WD[v.w],
      lv = Math.max(1, Math.min(w[v.w] ?? base.dmg.length, base.dmg.length));
    return [`Hasar ${base.dmg[lv - 1]} → ${to.dmg[0]}`];
  }
  return [];
}
