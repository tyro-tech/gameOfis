// Kalıcı kayıt: gün, prim, Özlük Hakları. Prototipteki şemayla birebir (of_save_v1).
import { DAYS, UPG } from '../data';

export interface SaveData {
  seenTut: boolean;
  day: number;
  gold: number;
  earned: number;
  up: Record<string, number>;
  runs: number;
  wins: number;
  fesih: number;
  kills: number;
  seenProlog: boolean;
  next: string | null;
  lastTwist: string | null;
  /** açılış töreni gösterilmiş personalar (systems/unlocks.ts) */
  seenUnlock: string[];
}
const KEY = 'of_save_phaser_v1';
const def = (): SaveData => ({
  seenTut: false,
  day: 0,
  gold: 0,
  earned: 0,
  up: {},
  runs: 0,
  wins: 0,
  fesih: 0,
  kills: 0,
  seenProlog: false,
  next: null,
  lastTwist: null,
  seenUnlock: [],
});

export const Save = {
  data: ((): SaveData => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s) return { ...def(), ...s };
    } catch {
      /* özel mod */
    }
    return def();
  })(),
  write() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch {
      /* yoksay */
    }
  },
  dayIdx() {
    return this.data.day % 5;
  },
  weekNo() {
    return Math.floor(this.data.day / 5) + 1;
  },
  dayName() {
    return DAYS[this.dayIdx()];
  },
  up(id: string) {
    return this.data.up[id] || 0;
  },
  cost(id: string) {
    return Math.round(UPG[id].base * Math.pow(1.6, this.up(id)));
  },
  buy(id: string) {
    const c = this.cost(id);
    if (this.up(id) >= UPG[id].max || this.data.gold < c) return false;
    this.data.gold -= c;
    this.data.up[id] = this.up(id) + 1;
    this.write();
    return true;
  },
};
