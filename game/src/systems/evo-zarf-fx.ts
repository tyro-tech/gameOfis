import type { GameScene } from '../scenes/GameScene';
import { EVOS, PD, WD } from '../data';
import { f2Loadout } from './faz2-fx';
import { applyChoice, upgradesLeft, type Option } from './progression';
import { IMPLEMENTED } from './weapons';
import { addPick } from './pickups';
import { lootLira } from './loot-fx';
import {
  envText,
  fullSwap,
  readyEvos,
  zarfEvoRolls,
  zarfItems,
  zarfLira,
  zarfTriple,
  type ZarfItem,
  type ZarfSrc,
} from './evo-zarf';
import { luckK } from './tiers';

/**
 * Zarf açılış anı (D, survivor-mode §4.2) sahne yapıştırıcısı. Kural ve içerik saf `systems/evo-zarf.ts`; burada yalnız
 * uygulama + olay. Ekran açmaz, dünyayı durdurmaz (T39: terfi ekranı sayılmaz); kaşe UIScene'de (`zarf` olayı, 1,3 sn).
 * 3'lü zarf doğrudan uygulanır (seçim istemez): ekran açmadığı için akış ve boss sırası bozulmaz, kart temposu aynı.
 */
export interface ZarfShow {
  /** evrim adı (zarftan evrim çıktıysa) */
  evo: string | null;
  triple: boolean;
  /** kaşenin altındaki öğe satırı (nötr: ad +1 / +1 seçim) */
  items: string[];
}

const itemLabel = (it: ZarfItem): string =>
  it.kind === 'evo'
    ? (WD[it.id]?.name ?? it.id)
    : it.kind === 'w'
      ? `${WD[it.id]?.name ?? it.id} +1`
      : it.kind === 'p'
        ? `${PD[it.id]?.name ?? it.id} +1`
        : '+1 seçim';

/** Zarf toplandı (kural açık run). `src` yoksa (testin bıraktığı zarf) onay zinciri sayılır: bugünkü ödül. */
export function openZarf(g: GameScene, src: ZarfSrc | undefined) {
  const r = g.evoRule!;
  const s = src ?? 'chain',
    // 3'lü zarı ayrı akıştan (kart/düşüş akışı kaymasın); yalnız kural kaynağında çekilir
    // S3 Şans: 3'lü şansı × (1 + şans × luck.triple) = zar / (1 + …); şans yoksa zar aynen
    triple = zarfTriple(
      r,
      s,
      r.from?.includes(s) ? g.zarfRng.next() / (1 + luckK(g.pas, g.tier, 'triple')) : NaN,
    ),
    // evrim zarı (`evoP`, Mülakat): yalnız olasılık < 1 iken ve 3'lü zarından sonra çekilir (kural yoksa akış aynı)
    evoRoll = zarfEvoRolls(r, s) ? g.zarfRng.next() : 0,
    out = zarfItems(f2Loadout(g), r, s, g.t, triple, evoRoll);
  let evo: string | null = null;
  // loot paketi (kural `lira`): build doluysa (evrim/kademe kalmadı) +1 seçim ₺ ya da simite döner; RNG çekilmez
  const l0 = f2Loadout(g),
    full =
      !!r.lira?.full &&
      !readyEvos(l0).length &&
      upgradesLeft(l0, IMPLEMENTED, g.persona, g.f2.on ? { faz2: true, banned: g.f2.banned } : {}) === 0,
    swap = fullSwap(r, full, g.p.hp / g.p.maxHp);
  let swapped = 0;
  for (const it of out.items) {
    if (it.kind === 'pick' && swap) {
      swapped++;
      if (swap.kind === 'simit') addPick(g, 'simit', g.p.x, g.p.y);
      else lootLira(g, swap.n, g.p.x, g.p.y - 42 - 10 * swapped);
    } else if (it.kind === 'pick') g.grantBonus();
    else if (it.kind === 'evo') {
      const v = EVOS.find((x) => x.to === it.id);
      if (!v) continue;
      g.applyEvo(it as Option, 'zarf');
      evo = WD[it.id]?.name ?? it.id;
    } else {
      applyChoice(f2Loadout(g), it as Option);
      if (it.kind === 'p') g.recompute();
    }
  }
  const p = g.p;
  lootLira(g, zarfLira(r, triple), p.x, p.y - 42); // zarfa ₺: tekli küçük, 3'lü büyük (kural yoksa 0, yazı yok)
  if (!evo && !triple && !swapped) g.floatText(p.x, p.y - 30, 'İkramiye! +1 seçim', '#ffc94d');
  if (!evo) g.speech.quip('zarf', 0.3, 0.8);
  const show: ZarfShow = { evo, triple, items: out.items.map(itemLabel) };
  g.events.emit('zarf', show);
}

/** Kaşenin altındaki satır: evrim > 3'lü > yok (düz zarf yalnız kaşe + yüzen yazı). */
/** 3'lü zarfta "üç kalem" satırı (evrim öğelerde adıyla yazılır), tek evrimde evrim satırı, ikramiyede satır yok. */
export const zarfLine = (z: ZarfShow): string | null =>
  z.triple ? envText('triple') : z.evo ? envText('evo') : null;
