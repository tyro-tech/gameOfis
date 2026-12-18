import type { GameScene } from '../scenes/GameScene';
import { EVOS, PD, WD } from '../data';
import { f2Loadout } from './faz2-fx';
import { applyChoice, type Option } from './progression';
import { envText, zarfEvoRolls, zarfItems, zarfTriple, type ZarfItem, type ZarfSrc } from './evo-zarf';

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
    triple = zarfTriple(r, s, r.from?.includes(s) ? g.zarfRng.next() : NaN),
    // evrim zarı (`evoP`, Mülakat): yalnız olasılık < 1 iken ve 3'lü zarından sonra çekilir (kural yoksa akış aynı)
    evoRoll = zarfEvoRolls(r, s) ? g.zarfRng.next() : 0,
    out = zarfItems(f2Loadout(g), r, s, g.t, triple, evoRoll);
  let evo: string | null = null;
  for (const it of out.items) {
    if (it.kind === 'pick') g.grantBonus();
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
  if (!evo && !triple) g.floatText(p.x, p.y - 30, 'İkramiye! +1 seçim', '#ffc94d');
  if (!evo) g.speech.quip('zarf', 0.3, 0.8);
  const show: ZarfShow = { evo, triple, items: out.items.map(itemLabel) };
  g.events.emit('zarf', show);
}

/** Kaşenin altındaki satır: evrim > 3'lü > yok (düz zarf yalnız kaşe + yüzen yazı). */
/** 3'lü zarfta "üç kalem" satırı (evrim öğelerde adıyla yazılır), tek evrimde evrim satırı, ikramiyede satır yok. */
export const zarfLine = (z: ZarfShow): string | null =>
  z.triple ? envText('triple') : z.evo ? envText('evo') : null;
