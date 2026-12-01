import { ARRIVE, DIALOG, PERSONA, type ArriveKind, type CutPanel } from '../data';
import { Rng } from './rng';

/**
 * Sabah varışı (Cenk 2026-12-01: "araçtan sonraki 4 sayfa çok uzun; her seferinde farklı olsun, karaktere özel"):
 * araçtan inince tek panel. Tür (çay ocağında Murat, turnike, lobide başka bir karakter, masan) karakterin
 * dosyasındaki ağırlıklarla seçilir; dünkü türle aynısı gelmez. Seçim gün + run + karakterle tohumlu.
 */
const META: Record<ArriveKind, string> = {
  murat: '08:58 · ÇAY OCAĞI',
  turnike: '08:52 · TURNİKE',
  lobi: '08:50 · LOBİ',
  masa: '08:58 · MASAN',
};
const SC: Record<ArriveKind, string> = { murat: 'cay', turnike: 'turnike', lobi: 'escal', masa: 'office' };

/** Ağırlıklı tür seçimi (dünkü hariç). */
export function pickArriveKind(persona: string, r: () => number, last?: string | null): ArriveKind {
  const w = ARRIVE.w[persona] ?? ARRIVE.w.pinar,
    ks = (Object.keys(w) as ArriveKind[]).filter((k) => k !== last && w[k] > 0),
    total = ks.reduce((a, k) => a + w[k], 0);
  let x = r() * total;
  for (const k of ks) if ((x -= w[k]) < 0) return k;
  return ks[ks.length - 1];
}

/** Bugünün varış paneli. */
export function arrivePanel(
  persona: string,
  day: number,
  runs: number,
  last?: string | null,
): { kind: ArriveKind; panel: CutPanel } {
  const rng = new Rng(
      (day + 1) * 104729 + runs * 7907 + [...persona].reduce((a, c) => a * 31 + c.charCodeAt(0), 17),
    ),
    kind = pickArriveKind(persona, () => rng.next(), last);
  let t: string;
  if (kind === 'murat') {
    const M = DIALOG.murat,
      name = (PERSONA as Record<string, { name: string }>)[persona]?.name.split(' ·')[0] ?? 'Sen',
      talk = M.talk?.[persona],
      pair: [string, string] = talk?.length
        ? rng.pick(talk)
        : persona === 'serkan'
          ? [rng.pick(M.serkan), rng.pick(M.serkanReply)]
          : [rng.pick(M.whisper), '…'];
    t = `Murat Bey: "${pair[0]}" ${name}: "${pair[1]}"`;
  } else t = rng.pick(ARRIVE[kind][persona] ?? ARRIVE[kind].pinar);
  return { kind, panel: { sc: SC[kind], meta: META[kind], t } };
}
