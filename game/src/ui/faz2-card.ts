/**
 * Faz 2 kart çipleri (docs/ux/faz2-screens.md R8–R12): kazanç (yeşil) ve bedel (kırmızı) parçaları, veriden.
 * Saf (Vitest): sahne bilmez. Metin yalnız sayı + kalıp sözcük (sistem dili; espri değil); işaret her zaman yazılı
 * (`+` / `−` U+2212, ×) ki renk körlüğünde de ayrışsın. UIScene `cardFace` çizer.
 */
import { FAZ2, TRADE, WD, type Branch, type TagId, type TradeAxis } from '../data';
import { TAGS, tagsOf } from '../systems/tags';
import { tradeParts } from '../systems/faz2';

export interface ChipPart {
  t: string;
  /** true = kazanç (yeşil), false = bedel (kırmızı) */
  good: boolean;
}

const AXIS: Record<TradeAxis, string> = {
  dmg: 'Hasar',
  hp: 'Can',
  magnet: 'Toplama',
  area: 'Alan',
  spd: 'Hareket',
  cd: 'Bekleme',
  dtk: 'Alınan hasar',
  regen: 'Yenilenme',
};
/** 0,15 → "%15" (tam sayı), işaretli: "+%15" / "−%8" */
const pct = (v: number) => `${v < 0 ? '−' : '+'}%${Math.round(Math.abs(v) * 100)}`;
/** 2.6 → "×2,6" */
const mul = (v: number) => `×${(Math.round(v * 100) / 100).toLocaleString('tr-TR')}`;
const num = (v: number) => (Math.round(v * 10) / 10).toLocaleString('tr-TR');

/**
 * R8 takaslı: artı (yeşil) ve eksi (kırmızı) çip, alınınca ulaşılacak toplam (SV `lv + 1`). Sıra hep artı → eksi.
 * Takaslı değilse [].
 */
export function tradeChips(id: string, lv: number): ChipPart[] {
  if (!TRADE[id]) return [];
  return tradeParts(id, lv).map((p) => ({
    t:
      p.axis === 'regen'
        ? `${p.total < 0 ? '−' : '+'}${num(Math.abs(p.total))}/sn`
        : `${pct(p.total)} ${AXIS[p.axis]}`,
    good: p.sign === 'plus',
  }));
}

/** R10 Tadil dalı: davranış farkı (kazanç önce, bedel sonra); `id` temel silah */
export function modChips(id: string, br: Branch): ChipPart[] {
  const f = WD[id]?.mods?.[br]?.fx;
  if (!f) return [];
  const g: string[] = [],
    b: string[] = [];
  if (f.dmgMul !== undefined && f.dmgMul !== 1) (f.dmgMul > 1 ? g : b).push(`Hasar ${mul(f.dmgMul)}`);
  if (f.n === 1) b.push(id === 'kase' ? 'Tek damga' : 'Tek mermi');
  if (f.pierceAdd) g.push(`Delme +${f.pierceAdd}`);
  if (f.bounce) g.push('Sekme');
  if (f.puddleR) g.push(f.slow ? `Zemin %${Math.round(f.slow * 100)} yavaş` : 'Islak zemin');
  if (f.hopDmg) g.push(`2. iniş ${mul(f.hopDmg)}`);
  if (f.pushMul !== undefined && f.pushMul < 0) g.push('Sana çeker');
  if (f.pushMul === 0) b.push('İtme yok');
  if (f.stun === 0) b.push('Sersemletme yok');
  else if (f.stun) g.push(`${num(f.stun)} sn sersemletme`);
  if (f.rings?.length) g.push(`${f.rings.length} halka`);
  if (f.jAdd) g.push(`Zincir +${f.jAdd}`);
  if (f.decay !== undefined && f.decay < 1) b.push(`Atlayışta ${mul(f.decay)}`);
  if (f.j === 1) b.push('Zincir yok');
  if (f.cdMul !== undefined && f.cdMul !== 1) (f.cdMul > 1 ? b : g).push(`Bekleme ${pct(f.cdMul - 1)}`);
  // Faz 3 R18 (Kartvizit, Legacy): nişan, kart sayısı, iz ömrü, alan, patlama
  if (f.aim) g.push('Hedefe atar');
  if (f.nMul !== undefined && f.nMul !== 1)
    (f.nMul > 1 ? g : b).push(`${id === 'kopya' ? 'Kopya' : 'Kart'} ${mul(f.nMul)}`);
  if (f.lifeMul !== undefined && f.lifeMul !== 1)
    (f.lifeMul > 1 ? g : b).push(`${id === 'kopya' ? 'Süre' : 'İz ömrü'} ${mul(f.lifeMul)}`);
  if (f.rMul !== undefined && f.rMul !== 1)
    (f.rMul > 1 ? g : b).push(`${id === 'kart' && !f.ring ? 'Menzil' : 'Alan'} ${mul(f.rMul)}`);
  if (f.burst) {
    g.push(`Patlama / ${num(f.burst)} sn`);
    b.push('İz yok');
  }
  // Faz 3 R18 (Kaşe, Çay, Yaka Kartı): sersemletme, ıslak imza, dalga, yavaşlatma, savuruş
  if (f.stunAdd) g.push(`+${num(f.stunAdd)} sn sersemlik`);
  if (f.mark) g.push(`Damgalı ${pct(f.mark)} hasar`);
  if (f.markT) g.push(`Damga ${num(f.markT)} sn sürer`);
  if (f.pulse) g.push(`Dalga / ${num(f.pulse)} sn`);
  if (f.pulseMul) g.push(`Dalga hasarı ${mul(f.pulseMul)}`);
  if (f.slow && !f.puddleR) g.push(`%${Math.round(f.slow * 100)} yavaşlatır`);
  if (f.ring) g.push('360° savuruş');
  if (f.stunFirst) g.push(`İlki ${num(f.stunFirst)} sn sersem`);
  // Faz D imza değiştiricileri (m3/m4): davranış etiketi (sistem dili)
  if (f.line) g.push(`Hat boyunca delme ${f.linePierce ?? ''}`.trim());
  if (f.crowd) g.push('En kalabalığa');
  if (f.pile) g.push(`Kâğıt yığını ${num(f.pile)} sn`);
  if (f.link) g.push(`İzde düşman başına +%${Math.round(f.link * 100)}`);
  if (f.fuse) {
    g.push(`${num(f.fuse)} sn sonra patlama ${mul(f.fuseMul ?? 1)}`);
    b.push('İz hasar vermez');
  }
  if (f.boom) g.push('Geri döner');
  if (f.conv) g.push(`${num(f.conv)} sn taraf değiştirir`);
  // Faz D3 (Hale, Hüseyin, Erhan, Mehmet, Timur, Nuri)
  if (f.aura) g.push('Sürekli halka');
  if (f.notifyStun) g.push(`Bildirim ${num(f.notifyStun)} sn donar`);
  if (f.clearBul) g.push('Mermi siler');
  if (f.grow === 1) b.push('Hasar büyümez');
  if (f.lastBoom) g.push(`Son halka patlar ${mul(f.lastMul ?? 1)}`);
  if (f.ccSlow) g.push(`İletilen %${Math.round(f.ccSlow * 100)} yavaş`);
  if (f.wall) g.push(`Çarpışma ${mul(f.wall)}`);
  if (f.tail) g.push(`Hız +%${Math.round(f.tail * 100)} / ${num(f.tailT ?? 2)} sn`);
  if (f.reflect) g.push('Boss mermisi geri');
  if (f.follow) g.push('Kopya seni izler');
  if (f.burnMul) g.push(`Bitişte patlama ${mul(f.burnMul)}`);
  if (f.lure) g.push(`Boss ${num(f.lure)} sn kopyada`);
  if (f.triple) {
    g.push(`${f.triple} darbe ${mul(f.tripleMul ?? 1)}`);
    b.push('Sıçrama yok');
  }
  if (f.shove) {
    g.push(`İtme + ${num(f.stunT ?? 0.8)} sn sersem`);
    b.push('Sıçrama yok');
  }
  if (f.stand) g.push('Dururken şok halkası');
  if (f.fan) g.push(`${f.fan} gül yelpaze`);
  if (f.pull) g.push('Yakındakini çeker');
  return [...g.map((t) => ({ t, good: true })), ...b.map((t) => ({ t, good: false }))];
}

/** R9 departman bonusu: tek yeşil çip (`tags.json bonus.fx`) */
export function deptChips(tag: TagId): ChipPart[] {
  const f = TAGS[tag]?.bonus?.fx;
  if (!f) return [];
  const p: string[] = [];
  if (f.dmg) p.push(`Hasar ${pct(f.dmg)}`);
  if (f.stunP) p.push(`%${Math.round(f.stunP * 100)} sersemletme`);
  if (f.slow) p.push(`%${Math.round(f.slow * 100)} yavaş`);
  if (f.bossDmg) p.push(`Boss ${pct(f.bossDmg)}`);
  if (f.heal) p.push(`Devrilen +${num(f.heal)} can`);
  if (f.xp) p.push(`Devrilen XP ${pct(f.xp)}`);
  return p.length ? [{ t: p.join(' · '), good: true }] : [];
}

/** R9: departmanı paylaşan elindeki silahların adları (en çok 2, fazlası "+n") */
export function deptHolders(tag: TagId, w: Record<string, number>): string {
  const ids = Object.keys(w).filter((id) => tagsOf(id).includes(tag)),
    names = ids.slice(0, 2).map((id) => WD[id]?.name ?? id);
  return names.join(' · ') + (ids.length > 2 ? ` +${ids.length - 2}` : '');
}

/** R12 Öğle Arası sabit kart çipleri (`faz2.json lunch`) */
export function lunchChips(pick: 'tabldot' | 'tatli'): ChipPart[] {
  const L = FAZ2.lunch;
  return pick === 'tabldot'
    ? [{ t: `Can tam · maks ${pct(L.hpMul - 1)}`, good: true }]
    : [{ t: `${L.xpT} sn XP ${mul(L.xpMul)}`, good: true }];
}

/** HUD Tatlı çipi: "×1,4 · 42" (kalan oyun-sn); bittiyse null */
export function tatliChip(xpUntil: number, t: number): string | null {
  const left = Math.ceil(xpUntil - t);
  return left > 0 ? `${mul(FAZ2.lunch.xpMul)} · ${left}` : null;
}
