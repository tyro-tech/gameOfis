import { DAYRULE, DAYS, EVENING, EVENING_FRI, NEXTFX, type CutPanel } from '../data';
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

/** İlk günden sonra uzun prolog yerine kısa sabah: gün başlığı + bugünün kuralı (+ dünkü twist etkisi). */
export function morningShort(): CutPanel[] {
  const r = DAYRULE[Save.dayIdx()],
    m = Save.data.next;
  const sc = (
    { pzt: 'street', sal: 'escal', car: 'yemek', per: 'inbox', cum: 'gmElev' } as Record<string, string>
  )[r.id];
  return [
    {
      sc: 'home',
      meta: `05:40 · ${DAYS[Save.dayIdx()].toLocaleUpperCase('tr')} · HAFTA ${Save.weekNo()}`,
      t: r.line,
    },
    { sc, clk: '08:59', meta: '09:00 · BUGÜNÜN KURALI', t: r.rule + (m ? ' Ayrıca: ' + NEXTFX[m] : '') },
  ];
}

/** Akşam kapanışı. TODO(dilim 6): twist paneli (EVENING[0..5] ile kapanış arasına). */
export function eveningList(friday: boolean): CutPanel[] {
  return [...EVENING.slice(0, 6), ...(friday ? EVENING_FRI : EVENING.slice(6, 8))];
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
