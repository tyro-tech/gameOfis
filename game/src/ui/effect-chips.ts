import { MORN, NEXTFX, NEXTFX_SHORT, type AgendaItem, type CurseItem } from '../data';
import { agendaOf, curseOf, effParts } from '../systems/agenda';
import { SCENES, showOf, v2On, type DaySecim } from '../systems/choices';
import type { EffLine, Tone } from './agenda-art';

/**
 * Sol üst etki çipleri (docs/ux/2026-12-01-cenk-feedback.md §a): LANET, GÜNDEM, DÜN (dünkü twist `mod`), SABAH.
 * Metin veriden üretilir, yeni cümle yok: SABAH/DÜN "Ad: etki." metnini böler; GÜNDEM/LANET adı `.t`, etkisi `fx`
 * sayılarından (en çok 2 parça, lanette zarar önce). Düşman ağırlığı (`ew`) olan maddede asıl etki `fx`'te değil:
 * metnin ilk cümlesi. Saf modül (birim testli).
 */
export type ChipTag = 'SEÇİM' | 'LANET' | 'GÜNDEM' | 'DÜN' | 'SABAH';
export interface Chip {
  tag: ChipTag;
  /** ad (kalın, açık) */
  name: string;
  /** F6B telefon adı (≤ SHORT_MAX; adın kısaltması); yoksa ad zaten kısa */
  short?: string;
  /** etki parçaları (ton rengi + işaret) */
  parts: EffLine[];
  /** dokununca bildirimde: başlık + tam açıklama */
  full: string;
}
/** F6B telefon çipinde adın en çok karakteri (PC'de tam ad; telefonda `short ?? name`, kesik yazı yok) */
export const SHORT_MAX = 12;
/** çipte görünen ad: telefonda kısa ad (varsa), PC/tablette tam ad */
export const chipName = (c: Pick<Chip, 'name' | 'short'>, phone: boolean) =>
  phone && c.short ? c.short : c.name;
/** çip metni karakter sınırı (ad + boşluk + parçalar); aşan son parça "…" ile biter */
export const CHIP_MAX = 47;
/** HUD'da en çok satır; fazlası son satırda "+N etki" */
export const CHIP_ROWS = 3;
/** ertesi gün etkilerinden iyi olanlar (ton) */
export const GOOD_FX = new Set([
  'murat',
  'kpss',
  'kahve',
  'viral',
  'mecbur',
  'nostalji',
  'vazgecilmez',
  'network',
  'zam',
]);

/** fx anahtarı → etiket (kalıp sözcük) ve artınca ödül mü */
const AXIS: Record<string, { label: string; upGood: boolean }> = {
  espd: { label: 'düşman hızı', upGood: false },
  ehp: { label: 'düşman canı', upGood: false },
  spawn: { label: 'düşman sıklığı', upGood: false },
  heal: { label: 'iyileştirme', upGood: true },
  pay: { label: 'prim', upGood: true },
  hp: { label: 'can', upGood: true },
  area: { label: 'saldırı alanı', upGood: true },
  xp: { label: 'terfi hızı', upGood: true },
};

/** "-%10" → "−%10" (U+2212), sondaki nokta düşer */
const tidy = (s: string) => s.trim().replace(/\.$/, '').replace(/-%/g, '−%');

/** "Ad: etki." → { ad, etki } */
export function splitEff(eff: string) {
  const i = eff.indexOf(':');
  return i < 0 ? { name: tidy(eff), eff: '' } : { name: eff.slice(0, i).trim(), eff: tidy(eff.slice(i + 1)) };
}

/** fx sayılarından etki parçaları (sırası veride; lanette zarar önce), en çok 2 */
export function fxParts(x: AgendaItem | CurseItem, curse = false): EffLine[] {
  const out: EffLine[] = [];
  for (const [k, v] of Object.entries(x.fx ?? {})) {
    if (k === 'regen0') {
      if (v) out.push({ s: 'can yenileme yok', tone: 'bad' });
      continue;
    }
    const a = AXIS[k];
    if (!a || typeof v !== 'number' || !Number.isFinite(v) || v === 1) continue;
    const pct = Math.round(Math.abs(v - 1) * 100),
      up = v > 1;
    out.push({ s: `${a.label} ${up ? '+' : '−'}%${pct}`, tone: up === a.upGood ? 'good' : 'bad' });
  }
  if (curse) out.sort((a, b) => (a.tone === 'bad' ? 0 : 1) - (b.tone === 'bad' ? 0 : 1));
  return out.slice(0, 2);
}

function itemParts(x: AgendaItem | CurseItem, curse: boolean): EffLine[] {
  // düşman ağırlığı olan madde: asıl etki metnin ilk cümlesinde
  if (x.ew && Object.keys(x.ew).length) {
    const p = effParts(x.eff)[0];
    return p ? [{ s: tidy(p.s), tone: p.tone }] : [];
  }
  const f = fxParts(x, curse);
  if (f.length) return f;
  const p = effParts(x.eff)[0];
  return p && p.tone !== 'none' ? [{ s: tidy(p.s), tone: p.tone }] : [];
}

/** çip düz metni (karakter sınırı ve test için) */
export const chipText = (c: Chip) => [c.name, ...c.parts.map((p) => p.s)].join(' ');

/** CHIP_MAX'ı aşan çipin son parçasını "…" ile kısalt (ad kalır) */
export function fitChip(c: Chip, max = CHIP_MAX): Chip {
  const parts = c.parts.map((p) => ({ ...p }));
  const len = () => [c.name, ...parts.map((p) => p.s)].join(' ').length;
  while (parts.length > 1 && len() > max) parts.pop();
  if (parts.length && len() > max) {
    const p = parts[parts.length - 1],
      cut = Math.max(1, p.s.length - (len() - max) - 1);
    p.s = p.s.slice(0, cut).trimEnd() + '…';
  }
  return { ...c, parts };
}

export interface ChipCtx {
  agenda?: string | null;
  curse?: string | null;
  mod?: string | null;
  morn?: string | null;
}

/**
 * Faz E SEÇİM çipleri (docs/design/choices-v2.md §4): bugünkü seçimin kural adı + etki satırı parçaları (`bad` sırası
 * zarar tonunda), dokununca kural cümlesi. Kapalıyken ya da seçim yoksa boş.
 */
export function choiceChips(secim: DaySecim | null | undefined): Chip[] {
  if (!secim || !v2On()) return [];
  const out: Chip[] = [];
  for (const sc of SCENES) {
    const ch = secim[sc];
    if (!ch) continue;
    const sh = showOf(sc, ch, sc === 'boss' ? secim.bossType : secim.mudurType);
    if (!sh) continue;
    const parts: EffLine[] = sh.fx
      .split(' · ')
      .map((p, i) => ({ s: tidy(p), tone: sh.bad.includes(i) ? 'bad' : 'good' }));
    out.push({ tag: 'SEÇİM', name: sh.title, short: sh.short, parts, full: sh.line });
  }
  return out;
}

/**
 * Bugünün çipleri, yukarıdan aşağı: SEÇİM (Faz E, en yeni karar), LANET, GÜNDEM, DÜN, SABAH. Etkisiz olan (Sakin
 * Gün, sakin sabah) yok.
 */
export function chipsOf(g: ChipCtx, secim?: DaySecim | null): Chip[] {
  const out: Chip[] = [...choiceChips(secim)],
    cu = curseOf(g.curse),
    ag = agendaOf(g.agenda);
  if (cu) {
    const parts = itemParts(cu, true);
    if (parts.length)
      out.push({ tag: 'LANET', name: cu.t, short: cu.short, parts, full: `${cu.risk} ${cu.odul}` });
  }
  if (ag) {
    const parts = itemParts(ag, false);
    if (parts.length) out.push({ tag: 'GÜNDEM', name: ag.t, short: ag.short, parts, full: ag.eff });
  }
  const N = g.mod ? NEXTFX[g.mod] : undefined;
  if (N) {
    const s = splitEff(N),
      tone: Tone = GOOD_FX.has(g.mod!) ? 'good' : 'bad';
    out.push({
      tag: 'DÜN',
      name: s.name,
      short: NEXTFX_SHORT[g.mod!],
      parts: s.eff ? [{ s: s.eff, tone }] : [],
      full: N,
    });
  }
  const M = g.morn && g.morn !== 'sakin' ? MORN[g.morn] : undefined;
  if (M) {
    const s = splitEff(M.eff);
    out.push({
      tag: 'SABAH',
      name: s.name,
      short: M.short,
      parts: s.eff ? [{ s: s.eff, tone: M.good ? 'good' : 'bad' }] : [],
      full: M.eff,
    });
  }
  return orderChips(out.map((c) => fitChip(c)));
}

/**
 * F5L iyi/kötü ayrımı (Cenk 2026-12-09 PC ekranı: "Kamu Hayali sarı, prim… aynı kutuda"): çipin tek yönü var. Lanet ve
 * ilk etkisi zarar olan çip kötü (kırmızı kenar, aşağı ok); gerisi iyi (sarı kenar, yukarı ok).
 */
export const chipTone = (c: Chip): 'bad' | 'good' =>
  c.tag === 'LANET' || c.parts[0]?.tone === 'bad' ? 'bad' : 'good';

/** HUD'da çipte yazan tek etki: çipin yönündeki ilk parça (iki etki tek satırda birleşmez; tamamı dokununca/hover'da). */
export const chipLead = (c: Chip): EffLine | null => {
  const t = chipTone(c);
  return c.parts.find((p) => p.tone === t) ?? c.parts[0] ?? null;
};

/** önce kötüler (lanetler), sonra iyiler; kendi içinde sıra korunur */
export const orderChips = (list: Chip[]) => [
  ...list.filter((c) => chipTone(c) === 'bad'),
  ...list.filter((c) => chipTone(c) === 'good'),
];

/** HUD'da gösterilecekler: en çok CHIP_ROWS satır; fazlası varsa son satır "+N etki" (`more` = N) */
export function chipRows(chips: Chip[], rows = CHIP_ROWS): { show: Chip[]; more: number } {
  if (chips.length <= rows) return { show: chips, more: 0 };
  return { show: chips.slice(0, rows - 1), more: chips.length - (rows - 1) };
}
