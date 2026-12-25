import SOUNDS_ from '../data/sounds.json';
import { PERSONA, WD, type PersonaId } from '../data';
import { Audio } from './audio';
import { renderCue, type Note } from './cue-synth';

/**
 * Oyun içi ses (Cenk 2026-12-23: "her silahın bossun bir sesi olur … kişinin kafasını karıştırmadan kaos
 * yarattırmadan"). Sesler `data/sounds.json` (notalar + düzey), burada yalnız karışım kuralı: kendi silahın önde, öteki
 * silahlar kısık ve sayıca sınırlı, boss uyarısı gibi anlarda geri kalan her şey geri çekilir. Kural saf (`SoundMix`),
 * çalma `Audio.desk()` kanalından: ses kapalıyken ve test/sessiz kipte hiç düğüm kurulmaz. Ses kozmetik: simülasyona
 * dokunmaz, ana RNG çekilmez (Math.random serbest).
 */
export type RawNote = (number | string)[];
export interface CueDef {
  name: string;
  /** düzey çarpanı (ölçülen gürlükten) */
  g: number;
  n: RawNote[];
  /** aynı ses en sık (sn) */
  every?: number;
}
export type SoundEvent = 'warn' | 'hurt' | 'promo' | 'evo' | 'envelope' | 'bossdown' | 'closing' | 'door';
interface SoundData {
  mix: {
    own: number;
    other: number;
    ownGap: number;
    otherGap: number;
    voiceWin: number;
    voices: number;
    hush: number;
    hushK: number;
    hitGap: number;
    hitGain: number;
    pickGap: number;
    pickGain: number;
    vary: number;
    evoDet: number;
    evoGain: number;
    duck: number;
    duckWarn: number;
  };
  weapons: Record<string, CueDef>;
  evoBody: RawNote;
  bosses: Record<string, CueDef>;
  events: Record<SoundEvent, CueDef>;
  gong: CueDef;
  hit: CueDef;
  pick: CueDef & { steps: number[] };
}
export const SOUNDS = SOUNDS_ as unknown as SoundData;
const MIX = SOUNDS.mix;

/** Veri satırı → nota: [gecikme, süre, frekans, bitiş (0 = sabit), kazanç, dalga, darlık, giriş, düz]. `det` perde çarpanı. */
export function toNotes(raw: readonly RawNote[], det = 1): Note[] {
  return raw.map((r) => {
    const [at, d, f, f2, v, type, q, rise, flat] = r as [
      number,
      number,
      number,
      number,
      number,
      Note['type'],
      number?,
      number?,
      number?,
    ];
    return {
      at,
      d,
      f: f * det,
      ...(f2 ? { f2: f2 * det } : null),
      v,
      type,
      ...(q ? { q } : null),
      ...(rise ? { in: rise } : null),
      ...(flat ? { flat: true } : null),
    };
  });
}

/** Silahın sesi: kendi satırı, yoksa temel silahınki (evrim: bir dörtlü pes + alt gövde, daha dolgun). */
export function weaponCue(id: string): { key: string; def: CueDef; evo: boolean } | null {
  const own = SOUNDS.weapons[id];
  if (own) return { key: id, def: own, evo: false };
  const base = WD[id]?.base,
    def = base ? SOUNDS.weapons[base] : undefined;
  return def ? { key: base!, def, evo: true } : null;
}

/** Karışım kuralı (saf; zaman sn). Her çağrı çalınacak düzeyi verir, 0 = bu sefer susar. */
export class SoundMix {
  private at: Record<string, number> = {};
  private voices: number[] = [];
  private hushT = -Infinity;

  private gate(key: string, now: number, gap: number) {
    if (now - (this.at[key] ?? -Infinity) < gap) return false;
    this.at[key] = now;
    return true;
  }
  /** boss uyarısı, terfi, boss girişi: `sec` boyunca silah/isabet/puan geri çekilir */
  hush(now: number, sec = MIX.hush) {
    this.hushT = Math.max(this.hushT, now + sec);
  }
  private k(now: number) {
    return now < this.hushT ? MIX.hushK : 1;
  }
  weapon(key: string, own: boolean, now: number, every = 0): number {
    if (now - (this.at[key] ?? -Infinity) < Math.max(every, own ? MIX.ownGap : MIX.otherGap)) return 0;
    if (!own) {
      this.voices = this.voices.filter((t) => now - t < MIX.voiceWin);
      if (this.voices.length >= MIX.voices) return 0;
      this.voices.push(now);
    }
    this.at[key] = now;
    return (own ? MIX.own : MIX.other) * this.k(now);
  }
  hit(now: number) {
    return this.gate('hit', now, MIX.hitGap) ? MIX.hitGain * this.k(now) : 0;
  }
  pick(now: number) {
    return this.gate('pick', now, MIX.pickGap) ? MIX.pickGain * this.k(now) : 0;
  }
  event(k: string, now: number, every = 0) {
    return this.gate('ev:' + k, now, every) ? 1 : 0;
  }
}

class SoundBoard {
  private mix = new SoundMix();
  private step = 0;
  private stepAt = -1e9;

  /** bağlam saati; ses kapalı ya da bağlam uykuda (ya da birim testte sahte Audio): null */
  private now() {
    return Audio.clock?.() ?? null;
  }
  private count(k: string) {
    Audio.played[k] = (Audio.played[k] ?? 0) + 1;
  }
  private out(notes: Note[], gain: number) {
    const a = Audio.desk();
    if (a) renderCue(a.ac, a.sfx, notes, a.ac.currentTime + 0.005, gain);
  }

  /** Silah ateşledi (ya da sürekli silah değdi). `persona`: kendi imza silahı önde duyulur. */
  weapon(id: string, persona?: PersonaId) {
    const now = this.now(),
      c = now === null ? null : weaponCue(id);
    if (now === null || !c) return;
    const own = !!persona && PERSONA[persona]?.start === c.key,
      g = this.mix.weapon(c.key, own, now, c.def.every);
    if (!g) return;
    this.count('w:' + c.key);
    const det = (c.evo ? MIX.evoDet : 1) * 2 ** (((Math.random() * 2 - 1) * MIX.vary) / 1200),
      notes = toNotes(c.def.n, det);
    if (c.evo) notes.push({ ...toNotes([SOUNDS.evoBody])[0], v: (SOUNDS.evoBody[4] as number) / c.def.g });
    this.out(notes, c.def.g * g * (c.evo ? MIX.evoGain : 1));
  }
  /** Mermi düşmana değdi: kısık, seyrek. */
  hit() {
    const now = this.now(),
      g = now === null ? 0 : this.mix.hit(now);
    if (!g) return;
    this.count('hit');
    this.out(toNotes(SOUNDS.hit.n, 2 ** ((Math.random() - 0.5) / 6)), SOUNDS.hit.g * g);
  }
  /** Puan toplandı: art arda toplarken beş basamak yükselir, ara verince baştan. */
  pick() {
    const now = this.now(),
      g = now === null ? 0 : this.mix.pick(now);
    if (now === null || !g) return;
    this.count('pick');
    this.step = now - this.stepAt < 0.6 ? Math.min(this.step + 1, SOUNDS.pick.steps.length - 1) : 0;
    this.stepAt = now;
    this.out(toNotes(SOUNDS.pick.n, SOUNDS.pick.steps[this.step] / SOUNDS.pick.steps[0]), SOUNDS.pick.g * g);
  }
  /** Nadir ve önemli an: her zaman duyulur; müzik ve silahlar geri çekilir (hasar hariç). */
  event(k: SoundEvent) {
    const now = this.now(),
      def = SOUNDS.events[k];
    if (now === null || !this.mix.event(k, now, def.every)) return;
    this.count(k);
    if (k !== 'hurt') {
      this.mix.hush(now);
      Audio.duck(k === 'warn' ? MIX.duckWarn : MIX.duck, k === 'closing' ? 2 : k === 'warn' ? 0.7 : 1);
    }
    this.out(toNotes(def.n), def.g);
  }
  /** Boss sahneye giriyor: kendi kısa teması (Yönetim Kurulu CEO'nunki). `gain`: sahnenin kendi sesleri varken kısık. */
  boss(type: string, gain = 1) {
    const now = this.now(),
      def = SOUNDS.bosses[type] ?? SOUNDS.bosses.gm;
    if (now === null || !this.mix.event('boss', now, 0.5)) return;
    this.count('boss');
    this.mix.hush(now, 1.2);
    Audio.duck(MIX.duck, 1.6);
    this.out(toNotes(def.n), def.g * gain);
  }
  /** Mesai gongu (kart okutma bip'i + gong). Döner: gerçekten kuruldu mu. */
  gong(): boolean {
    const now = this.now(),
      a = now === null ? null : Audio.desk();
    if (!a) return false;
    this.count('gong');
    renderCue(a.ac, a.sfx, toNotes(SOUNDS.gong.n), a.ac.currentTime + 0.03, SOUNDS.gong.g);
    return true;
  }
}
export const Sound = new SoundBoard();
