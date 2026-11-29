import {
  DAYRULE,
  DAYS,
  EVENING,
  EVENING_FRI,
  NEXTFX,
  type CutPanel,
  type Twist,
  MORN,
  rideOf,
  rideText,
} from '../data';
import { Save } from './save';

/**
 * Ara sahne listeleri ve metinleri — prototipteki cutText(), morningShort(), buildEvening() ve skipCuts ayarı.
 * Çizimler shared/cutscenes.js'te; panel metinleri prototipten export edilen MORNING/EVENING/EVENING_FRI/MID'de.
 */
const GUNLUK = ['pazartesiydi', 'salıydı', 'çarşambaydı', 'perşembeydi', 'cumaydı'];

/** Panelin metni: persona sürümü (yoksa Pınar'ınki), Cuma sürümü (tFri), {GUN} → "pazartesiydi"… */
export function cutText(c: CutPanel, persona: string, dayIdx = Save.dayIdx()): string {
  const raw = dayIdx === 4 && c.tFri ? c.tFri : c.t;
  const t = typeof raw === 'string' ? raw : (raw[persona] ?? raw.pinar);
  return t.replace('{GUN}', GUNLUK[dayIdx]);
}
/** Panelin alıntısı (varsa), personaya göre. */
export function cutQuote(c: CutPanel, persona: string): string {
  if (!c.q) return '';
  return typeof c.q === 'string' ? c.q : (c.q[persona] ?? c.q.pinar ?? '');
}

/**
 * İlk günden sonra her mesai başı kısa sabah (Cenk: "prolog her yeni mesaide olsun, isteyen geçsin"):
 * ev (günün sözü) → karakterin kendi ulaşımı + günün sabah durumu (hava, trafik, uyanma…) → bugünün kuralı,
 * dünkü twist'in ve sabahın etkisi. Sabah durumu goMorning'de seçilip Save.data.morn'a yazılır.
 */
export function morningShort(persona = 'pinar'): CutPanel[] {
  const r = DAYRULE[Save.dayIdx()],
    m = Save.data.next,
    f = Save.data.morn ? MORN[Save.data.morn] : undefined,
    ride = rideOf(persona);
  const sc = (
    { pzt: 'street', sal: 'escal', car: 'yemek', per: 'inbox', cum: 'gmElev' } as Record<string, string>
  )[r.id];
  return [
    {
      sc: 'home',
      meta: `05:40 · ${DAYS[Save.dayIdx()].toLocaleUpperCase('tr')} · HAFTA ${Save.weekNo()}`,
      // tırnaklı satır özlü söz: alıntı bloğu olarak
      ...(/^["“]/.test(r.line) ? { t: '', q: r.line.replace(/^["“]|["”]$/g, '') } : { t: r.line }),
    },
    ...(f
      ? [
          {
            sc: ride.sc,
            wx: f.wx,
            meta: ride.meta,
            t: rideText(f.t, ride),
            ...(f.q ? { q: f.q } : {}),
          } as CutPanel,
        ]
      : []),
    {
      sc,
      clk: '08:59',
      meta: '09:00 · BUGÜNÜN KURALI',
      t:
        r.rule +
        (m ? ' Ayrıca: ' + NEXTFX[m] : '') +
        (f && f.id !== 'sakin' ? ' Sabahtan kalan: ' + f.eff : ''),
    },
  ];
}

/**
 * Akşam kapanışı, kısa (Cenk: az oku, çok oyna): GM'nin akşam maili, turnike, günün twist'i, yatak
 * (Cuma: hafta sonu kapanışı).
 */
const EVE = (sc: string) => EVENING.filter((p) => p.sc === sc);
export function eveningList(friday: boolean, twist?: Twist | null): CutPanel[] {
  const tw: CutPanel[] = twist ? [{ sc: twist.sc, meta: twist.meta, t: twist.t, q: twist.q }] : [];
  return [...EVE('inbox'), ...EVE('turnike'), ...tw, ...(friday ? EVENING_FRI : EVE('home'))];
}

/** "Ara sahneler: kapalı" ayarı (prototiple aynı anahtar: of_skip). */
export const CutSettings = {
  get skip(): boolean {
    try {
      return localStorage.getItem('of_skip') === '1';
    } catch {
      return false;
    }
  },
  set skip(v: boolean) {
    try {
      localStorage.setItem('of_skip', v ? '1' : '0');
    } catch {
      /* özel mod */
    }
  },
};
