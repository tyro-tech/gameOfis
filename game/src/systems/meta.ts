import { DAYRULE, DAYS, LOSE, TWISTS, T_END, type Twist } from '../data';
import type { Rng } from './rng';
import type { SaveData } from './save';

/**
 * Meta döngü — prototipteki payout(), pickTwist(), endGame() kayıt kısmı ve mesai sonu metinleri.
 * Saf fonksiyonlar: sahneden bağımsız, birim testli (meta.test.ts).
 */
export interface RunResult {
  win: boolean;
  kills: number;
  level: number;
  /** oyun saati (sn, 0..900) */
  t: number;
  /** günün kuralı id'si: pzt/sal/car/per/cum */
  rule: string;
  quick: boolean;
}
export interface Pay {
  base: number;
  mult: number;
  total: number;
  why: string[];
}

/** Prim: etkisiz/24 + seviye×1,5 + saat payı×45 + kazanınca 45 (kısa mesaide yarısı). Cuma kazancı ve "Maaş yattı" ×2. */
export function payout(r: RunResult, twistId?: string | null): Pay {
  const base = Math.round(
    (r.kills / 24 + r.level * 1.5 + (r.t / T_END) * 45 + (r.win ? 45 : 0)) * (r.quick ? 0.5 : 1),
  );
  let mult = 1;
  const why: string[] = [];
  if (r.win && r.rule === 'cum') {
    mult *= 2;
    why.push('Cuma çifte prim');
  }
  if (twistId === 'maas') {
    mult *= 2;
    why.push('Maaş yattı');
  }
  return { base, mult, total: base * mult, why };
}

/** Akşam twist'i: personaya uygun olanlardan, dünküyle aynı olmayan rastgele biri. */
export function pickTwist(persona: string, lastTwist: string | null, rng: Rng): Twist {
  const pool = TWISTS.filter((x) => (!x.who || x.who === persona) && x.id !== lastTwist);
  return rng.pick(pool);
}

/**
 * Günün sonucunu kayda işle. Kazanınca gün ilerler, twist'in ertesi gün etkisi (next) yazılır;
 * kaybedince Fesih sayılır, aynı gün tekrar. Dönen: hafta bitti mi (Cuma kazancı → hafta sonu dükkânı).
 */
export function applyDayEnd(sv: SaveData, r: RunResult, pay: Pay, twist: Twist | null): { weekEnd: boolean } {
  const friday = sv.day % 5 === 4;
  sv.gold += pay.total;
  sv.earned += pay.total;
  sv.runs++;
  sv.kills += r.kills;
  if (r.win) {
    sv.wins++;
    sv.next = twist?.next ?? null;
    sv.lastTwist = twist?.id ?? null;
    sv.day++;
  } else {
    sv.fesih++;
    sv.next = null;
  }
  return { weekEnd: r.win && friday };
}

/** Mesai sonu ekranının ana metni. Kazanınca yarının kuralı + twist etkisi, kaybedince ölüm sebebi + anlatıcı. */
export function overText(
  sv: SaveData,
  win: boolean,
  weekEnd: boolean,
  twist: Twist | null,
  killer: string,
): string {
  if (!win)
    return `${LOSE[killer] ?? LOSE.zombie} Anlatıcı: "Kovulmak, İstanbul'da oturarak eve dönmenin bilinen tek yoludur." Yarın aynı gün, başka bir plazada yeniden başvuruyorsun.`;
  const d = sv.day % 5;
  const head = weekEnd
    ? 'Haftayı bitirdin. Hafta sonu seni bekliyor; Pazartesi de seni bekliyor, ama daha sabırlı.'
    : `Yarın: ${DAYS[d].toLocaleUpperCase('tr')}. ${DAYRULE[d].rule}`;
  return head + (twist?.eff ? ' ' + twist.eff : '');
}

/** Kalıcı ayarlar (prototiple aynı anahtarlar): kısa mesai, en iyi çıkış saati. */
const ls = {
  get(k: string) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k: string, v: string) {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* özel mod */
    }
  },
};
export const MetaSettings = {
  /** Kısa mesai: saat ×3 hızlı (~5 dk), XP ×3,2, boss canı ×0,6, prim yarı. */
  get quick() {
    return ls.get('of_quick') === '1';
  },
  set quick(v: boolean) {
    ls.set('of_quick', v ? '1' : '0');
  },
  /** En uzun dayanılan oyun saati (sn). Güncellenirse yeni değeri döner. */
  best(t: number): number {
    const b = Math.max(+(ls.get('of_best') ?? 0) || 0, Math.min(t, T_END));
    ls.set('of_best', String(b));
    return b;
  },
};
