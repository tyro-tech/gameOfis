import { ARRIVE, DIALOG, PERSONA, type ArriveKind, type CutPanel } from '../data';
import { freshPick, layerRng } from './gen';

/**
 * Sabah varışı (Cenk 2026-12-01: "araçtan sonraki 4 sayfa çok uzun; her seferinde farklı olsun, karaktere özel"):
 * araçtan inince tek panel. Tür (çay ocağında Murat, turnike, lobide başka bir karakter, masan) karakterin
 * dosyasındaki ağırlıklarla seçilir; dinamik üretim çekirdeğiyle (systems/gen.ts) tohumlu ve taze: dünkü tür gelmez.
 */
const META: Record<ArriveKind, string> = {
  murat: '08:58 · ÇAY OCAĞI',
  turnike: '08:52 · TURNİKE',
  lobi: '08:50 · LOBİ',
  masa: '08:58 · MASAN',
};
const SC: Record<ArriveKind, string> = { murat: 'cay', turnike: 'turnike', lobi: 'escal', masa: 'office' };

/** Ağırlıklı tür seçimi: dinamik üretim çekirdeği (systems/gen.ts), bir önceki tür gelmez, yakın geçmiş az gelir. */
export function pickArriveKind(persona: string, r: number, recent: readonly string[] = []): ArriveKind {
  const w = ARRIVE.w[persona] ?? ARRIVE.w.pinar,
    ks = (Object.keys(w) as ArriveKind[]).filter((k) => w[k] > 0);
  return freshPick(
    ks,
    (k) => k,
    (k) => w[k],
    recent,
    r,
  );
}

/**
 * Bugünün varış paneli. Tür ve metin ayrı katmanlar (`arrive`, `arrive-t`): ikisi de taze seçilir, aynı lobi
 * cümlesi de yakın zamanda tekrar etmez. `recent` = son türler (eski kayıtta yalnız dünkü `lastArrive`),
 * `recentT` = son panel metinleri.
 */
export function arrivePanel(
  persona: string,
  day: number,
  runs: number,
  recent?: string | readonly string[] | null,
  recentT: readonly string[] = [],
): { kind: ArriveKind; panel: CutPanel } {
  const R = typeof recent === 'string' ? [recent] : (recent ?? []),
    kind = pickArriveKind(persona, layerRng('arrive', persona, day, runs).next(), R),
    rng = layerRng('arrive-t', persona, day, runs);
  let t: string;
  if (kind === 'murat') {
    const M = DIALOG.murat,
      name = (PERSONA as Record<string, { name: string }>)[persona]?.name.split(' ·')[0] ?? 'Sen',
      talk = M.talk?.[persona],
      pair: [string, string] = talk?.length
        ? freshPick(
            talk,
            (q) => q[0],
            () => 1,
            recentT,
            rng.next(),
          )
        : persona === 'serkan'
          ? [rng.pick(M.serkan), rng.pick(M.serkanReply)]
          : [rng.pick(M.whisper), '…'];
    t = `Murat Bey: "${pair[0]}" ${name}: "${pair[1]}"`;
  } else
    t = freshPick(
      ARRIVE[kind][persona] ?? ARRIVE[kind].pinar,
      (x) => x,
      () => 1,
      recentT,
      rng.next(),
    );
  return { kind, panel: { sc: SC[kind], meta: META[kind], t } };
}
