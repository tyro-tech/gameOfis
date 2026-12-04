/**
 * Dokunuş bütçesi (ADR 0019 §4, vizyon §5 kabul ölçütü 1): tutanaktan 09:00'a, "Geç"/hızlı geçen oyuncunun dokunuş
 * sayısı bugünküyle aynı ya da az. Saf: Phaser yok.
 * - `fastPath(opts)`: hızlı oyuncunun yolu (ekran + o ekrandan çıkmak için gereken dokunuş), bugünkü koddan sayıldı.
 * - `TAP_BASE`: bugünkü yolun sayısı (taban; düşerse aynı commit'te düşür, artamaz).
 * - `TapLog`: headless sayaç (Faz 3: HubScene + `game/tests/hub.mjs`, `?test`'te `window.__taps`); sahne girişlerini ve
 *   dokunuşları kaydeder, iki ekran arasındaki dokunuşu sayar.
 * Birim testi tap-budget.test.ts.
 */

export type Screen = 'tutanak' | 'evening' | 'hub' | 'title' | 'heroIntro' | 'morning' | 'card' | 'shift';
export interface TapStep {
  screen: Screen;
  /** bu ekrandan bir sonrakine geçmek için en az dokunuş (otomatik geçen ekran 0) */
  taps: number;
  /** kodda nerede (sayımın dayanağı) */
  at: string;
}
export interface FlowOpts {
  /** Hikâye'de merkez (ADR 0019): tutanak → merkez → sabah */
  hub: boolean;
  /** Mesai Kartı (gündem + lanet; scenes/AgendaScene.ts) bu modda var mı */
  card: boolean;
}

/**
 * Hızlı oyuncunun tutanaktan mesaiye yolu (kazanılan, hafta sonu olmayan gün; oynanabilir yolculuk kapalı, `of_ride=0`).
 * Akşam ara sahnesi bugün tutanaktan ÖNCE gelir (GameScene `evening` → `over`), sayıma girmez.
 */
export function fastPath(o: FlowOpts): TapStep[] {
  const p: TapStep[] = [
    o.hub
      ? { screen: 'tutanak', taps: 1, at: 'UIScene showOver: birincil düğme → merkez' }
      : { screen: 'tutanak', taps: 1, at: 'UIScene showOver: "ERTESİ SABAH" → flow.planMorning' },
  ];
  if (o.hub) p.push({ screen: 'hub', taps: 1, at: 'HubScene: "Mesaiye dön ›" (ADR 0019 §4; Faz 3)' });
  p.push({ screen: 'morning', taps: 1, at: 'CutScene: "Geç" (flow.planMorning morningShort)' });
  if (o.card) p.push({ screen: 'card', taps: 1, at: 'AgendaScene: "Mesaiye başla"' });
  p.push({ screen: 'shift', taps: 0, at: 'GameScene: 09:00' });
  return p;
}
export const tapCount = (p: readonly TapStep[]) => p.reduce((n, s) => n + s.taps, 0);

/** Bugünkü yol (merkez yok, Mesai Kartı var): tutanak 1 + sabah 1 + Mesai Kartı 1. */
export const TAP_BASE = 3;

/** Sayım olayı: ekrana giriş ya da dokunuş. */
type TapEv = { k: 'enter' | 'tap'; s: string };

/** Headless dokunuş sayacı. Saf; sahne `enter(key)` ve her eylem düğmesinde `tap(key)` çağırır. */
export class TapLog {
  private ev: TapEv[] = [];
  enter(screen: string) {
    this.ev.push({ k: 'enter', s: screen });
  }
  tap(screen: string) {
    this.ev.push({ k: 'tap', s: screen });
  }
  /** `from` ekranına SON girişten sonra `to` ekranına ilk girişe kadar dokunuş; yol yoksa null. */
  between(from: string, to: string): number | null {
    let a = -1;
    for (let i = this.ev.length - 1; i >= 0; i--)
      if (this.ev[i].k === 'enter' && this.ev[i].s === from) {
        a = i;
        break;
      }
    if (a < 0) return null;
    let n = 0;
    for (let i = a + 1; i < this.ev.length; i++) {
      const e = this.ev[i];
      if (e.k === 'enter' && e.s === to) return n;
      if (e.k === 'tap') n++;
    }
    return null;
  }
  clear() {
    this.ev = [];
  }
}
