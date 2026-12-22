/**
 * Boss saldırı pozunun ortak seçimi (saf; art/boss-look.ts kayıtlı boss'lar). Çizelge (`AtkSheet`) boss'un kendi
 * dosyasında: `tele` uyarı süresi, `hit` vuruş karesi, `end` toparlanmanın sonu (ms).
 */
export type AtkSheet = Record<string, { tele: number; end: number }>;
/** Süren saldırı pozu: saldırı kimliği + başladığı an (oyun saati, sn). */
export interface BossPose {
  id: string;
  at: number;
}
/** vuruş karesi, sırada başka uyarı olsa da en az bu kadar ekranda kalır (sn) */
const HOLD = 0.14;
/** … ama öteki bu kadar yakınsa sıra ona geçer: onun vuruş karesi de kaçmasın (~2 kare) */
const NEAR = 0.04;
/** uyarı bundan erken kaybolduysa vurmadı, kesildi (sn; bir çizim karesi payı) */
const CUT = 0.05;

/**
 * O anki poz. `live`: uyarısı süren saldırılar (kimlik → geçen sn), `now`: oyun saati. Uyarılar üst üste binebilir:
 * önce vuracak olan oynar, vuruş karesi `HOLD` kadar kalır, sonra öteki kendi anından sürer; böylece her saldırının
 * vuruş karesi görünür. Uyarı yoksa toparlanma, o da bitince null → yürüyüş.
 */
export function pickPose(
  sheet: AtkSheet,
  cur: BossPose | null,
  live: Record<string, number>,
  now: number,
): BossPose | null {
  let id = '',
    left = Infinity;
  for (const k in live) {
    if (!sheet[k]) continue;
    const l = sheet[k].tele / 1000 - live[k];
    if (l < left) [id, left] = [k, l];
  }
  if (cur && live[cur.id] === undefined) {
    // uyarısı bitti: vurduysa vuruş karesi + toparlanma; yarıda kesildiyse (kepçe tepsiyi bekletti) bırakılır
    const a = sheet[cur.id],
      past = now - cur.at;
    if (past >= a.tele / 1000 - CUT)
      if (id ? past < a.tele / 1000 + HOLD && left > NEAR : past * 1000 < a.end) return cur;
  }
  if (!id) return null;
  return { id, at: now - live[id] };
}
