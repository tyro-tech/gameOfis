/**
 * Terfi kartı sunum modeli (docs/ux/faz-cd-ulti-promo.md §3, Faz D). Saf: sahne, RNG ya da kayıt bilmez; UI
 * (`ui/choice-card.ts`) yalnız bunu çizer.
 * - `rarityOf` (K9): nadirlik sunumda türetilir (veri yok). Gerçek nadirlik gelirse yalnız bu değişir.
 * - `deptProgress`: departman rozeti (■ elindeki, ▨ bu kart, □ kalan) ve bonus durumu.
 * - `ortakOf` (§3.5): iki departmanı birden ilerleten kart (ORTAK PROJE).
 * - `deltaRows`: "ŞU AN → SONRA" satırları; kaynak `numParts`/`tradeChips`/`modChips`/`deptChips` (tek kaynak).
 * - `shortText`: kartta tek satır etki (`short` alanı, yoksa ilk cümle).
 */
import { EVOS, PD, WD, type TagId } from '../data';
import type { CardOption } from './progression';
import { TAGS, tagsOf } from './tags';
import { isTrade } from './faz2';
import { deptChips, modChips, tradeChips, type ChipPart } from '../ui/faz2-card';

/** STANDART · NADİR · DESTANSI · EFSANE */
export type Rarity = 0 | 1 | 2 | 3;
export const RARITY_NAME = ['STANDART', 'NADİR', 'DESTANSI', 'EFSANE'] as const;
/** bant rengi (ink `#1b1724` üstünde ≥ 8:1) */
export const RARITY_COL = [0xc9d1de, 0x8fb8ff, 0xd6a6ff, 0xffcf4d] as const;

/** Sunumdaki kart (terfi kartı; Öğle Arası kartı F6B'de silindi) */
export type ModelCard = CardOption;

/** İmza değiştirici (Faz D kiti): Tadil dalı ama imza silahında; DESTANSI (Bedo §4.2) */
export function rarityOf(o: ModelCard): Rarity {
  switch (o.kind) {
    case 'evo':
      return 3;
    case 'perk':
    case 'mod':
      return 2;
    case 'dept':
      return 1;
    case 'w':
      return o.lv ? 0 : 1;
    case 'p':
      return o.lv && !isTrade(o.id) ? 0 : 1;
    default:
      return 0; // can
  }
}

export interface DeptState {
  tag: TagId;
  /** elindeki (bu kart hariç) bu departmandan silah sayısı */
  have: number;
  /** bu kart eklenince doldurduğu kutu (0 ya da 1) */
  add: 0 | 1;
  /** bonus eşiği (kutu sayısı) */
  need: number;
  /** bonus zaten alınmış ya da eşik dolu (bu karttan önce) */
  active: boolean;
  /** bu kart eşiği tamamlıyor */
  completes: boolean;
}

/** Bonus eşiği (`pairedTags` min 2) */
export const DEPT_NEED = 2;

/**
 * Departman rozeti durumu: silah/evrim/Tadil/departman kartı için kartın etiketleri × elindeki silahlar. Pasif,
 * perk, can kartında []. Seviye artışı (silah zaten elde) kutu eklemez.
 */
export function deptProgress(
  o: ModelCard,
  w: Record<string, number>,
  owned: Partial<Record<TagId, number>> = {},
): DeptState[] {
  const id = o.kind === 'w' || o.kind === 'evo' || o.kind === 'mod' ? o.id : null;
  const tags: TagId[] = o.kind === 'dept' ? [o.id] : id ? tagsOf(id) : [];
  const fresh = o.kind === 'w' && !o.lv && !w[o.id];
  return tags
    .filter((t) => TAGS[t])
    .map((tag) => {
      const held = Object.keys(w).filter((k) => w[k] > 0 && tagsOf(k).includes(tag)).length,
        active = !!owned[tag] || held >= DEPT_NEED,
        add: 0 | 1 = fresh && !active ? 1 : 0;
      return {
        tag,
        have: Math.min(DEPT_NEED, held),
        add,
        need: DEPT_NEED,
        active,
        completes: add === 1 && held + 1 >= DEPT_NEED,
      };
    });
}

/**
 * ORTAK PROJE (§3.5): yeni silah kartı iki departman taşıyor ve oyuncu iki departmandan da en az bir silah tutuyor
 * (bu kart hariç). Seviye artışında yok. Döner: iki departman ya da null.
 */
export function ortakOf(o: ModelCard, w: Record<string, number>): [TagId, TagId] | null {
  if (o.kind !== 'w' || o.lv || w[o.id]) return null;
  const t = tagsOf(o.id);
  if (t.length < 2) return null;
  const has = (tag: TagId) => Object.keys(w).some((k) => k !== o.id && w[k] > 0 && tagsOf(k).includes(tag));
  return has(t[0]) && has(t[1]) ? [t[0], t[1]] : null;
}

/** "ŞU AN → SONRA" satırı: `k` ad, `a` şu an, `b` sonra, `d` fark (işaret hep yazılı), `good` kazanç mı */
export interface DeltaRow {
  k: string;
  a?: string;
  b: string;
  d?: string;
  good: boolean;
}

const nf = (v: number, dec = 1) => (Math.round(v * 10 ** dec) / 10 ** dec).toLocaleString('tr-TR');
/** pasif SV'deki toplam etki metni (`card-num` ile aynı hesap) */
function pasTot(id: string, sv: number): string {
  const n = PD[id]?.num;
  if (!n) return '';
  if (n.unit === '') return `+${nf(n.per * sv)}`;
  if (n.unit === '/sn') {
    const v = n.per * sv;
    return `${v < 0 ? '−' : '+'}${nf(Math.abs(v))}/sn`;
  }
  const v = n.mul ? (Math.pow(1 + n.per / 100, sv) - 1) * 100 : n.per * sv,
    r = Math.round(v);
  return `${r < 0 ? '−' : '+'}%${Math.abs(r)}`;
}
const fromChips = (p: ChipPart[]): DeltaRow[] => p.map((c) => ({ k: '', b: c.t, good: c.good }));

/**
 * Kartın sayısal satırları (kazanç önce, bedel sonra). `w` şu anki silahlar (evrimde temel silahın seviyesi).
 * Silah: Hasar a → b (+%x), Alan a → b (+n); yeni silah: Hasar yok → b. Pasif: Etki toplam a → b (fark tek SV).
 * Takaslı/Tadil/departman: veriden çip metni (ad sütunu boş). Perk, can: [] / tek satır.
 */
export function deltaRows(
  o: ModelCard,
  w: Record<string, number> = {},
  /** pasifin etkin kademesi (S3 `tiers.pasSv`: Mülakat'ta ortak pasif ölçeklenir); yoksa kademenin kendisi */
  sv: (id: string, lv: number) => number = (_id, lv) => lv,
  /** S3 silah kademe hasar katı (`tiers.tierDmg`; 5 kademe, wd.json dizisi 3): verilirse SV L hasarı = dizinin
   * min(L, uzunluk). öğesi × kat; verilmezse bugünkü satır (bayt bayt) */
  tm?: (lv: number) => number,
): DeltaRow[] {
  switch (o.kind) {
    case 'w': {
      const d = WD[o.id];
      if (!d) return [];
      if (!o.lv) return [{ k: 'Hasar', a: 'yok', b: `${d.dmg[0]}`, good: true }];
      const at = (L: number) => Math.round(d.dmg[Math.min(L, d.dmg.length) - 1] * tm!(L)),
        a = tm ? at(o.lv) : d.dmg[o.lv - 1],
        b = tm ? at(o.lv + 1) : d.dmg[Math.min(o.lv, d.dmg.length - 1)],
        out: DeltaRow[] = [
          {
            k: 'Hasar',
            a: `${a}`,
            b: `${b}`,
            d:
              a > 0 && b !== a
                ? `${b > a ? '+' : '−'}%${Math.round(Math.abs((b - a) / a) * 100)}`
                : undefined,
            good: b >= a,
          },
        ];
      const r = d.r;
      if (r && r[o.lv] !== undefined && r[o.lv - 1] !== undefined && r[o.lv] !== r[o.lv - 1])
        out.push({
          k: 'Alan',
          a: `${r[o.lv - 1]}`,
          b: `${r[o.lv]}`,
          d: `${r[o.lv] > r[o.lv - 1] ? '+' : '−'}${Math.abs(r[o.lv] - r[o.lv - 1])}`,
          good: r[o.lv] >= r[o.lv - 1],
        });
      return out;
    }
    case 'evo': {
      const v = EVOS.find((x) => x.to === o.id),
        to = WD[o.id];
      if (!v || !to) return [];
      const base = WD[v.w],
        lv = Math.max(1, Math.min(w[v.w] ?? base.dmg.length, base.dmg.length));
      return [{ k: 'Hasar', a: `${base.dmg[lv - 1]}`, b: `${to.dmg[0]}`, good: true }];
    }
    case 'p': {
      if (isTrade(o.id)) return fromChips(tradeChips(o.id, o.lv));
      const n = PD[o.id]?.num;
      if (!n) return [];
      // pasif hep kazanç (Bekleme −%8 de iyi); ad sütunu pasifin stat adı
      return [
        {
          k: n.stat,
          a: o.lv ? pasTot(o.id, sv(o.id, o.lv)) : 'yok',
          b: pasTot(o.id, sv(o.id, o.lv + 1)),
          d: o.lv ? pasTot(o.id, sv(o.id, 1)) : undefined,
          good: true,
        },
      ];
    }
    case 'mod':
      return fromChips(modChips(o.id, o.br));
    case 'dept':
      return fromChips(deptChips(o.id));
    case 'heal':
      return [{ k: 'Can', b: o.amt > 100 ? 'tam' : `+${o.amt}`, good: true }];
    default:
      return [];
  }
}

/** Kart yüzünde tek satır etki: `short` alanı, yoksa ilk cümle (nokta dahil). */
export function shortText(desc: string, short?: string): string {
  if (short) return short;
  const m = /^(.+?[.!?])(\s|$)/.exec(desc.trim()),
    first = m ? m[1] : desc.trim();
  // ilk cümle de uzunsa iki noktaya kadar (veri metninin kendi parçası; `short` gelince o kullanılır)
  const c = first.indexOf(':');
  return first.length > SHORT_MAX && c > 8 ? `${first.slice(0, c)}.` : first;
}
/** kısa satır hedefi (Narrative `short` ≤ 36 harf; otomatik kısaltma bunun üstünde devreye girer) */
export const SHORT_MAX = 40;
