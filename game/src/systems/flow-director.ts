import type Phaser from 'phaser';
import { useScope, type CalScope } from './calendar';
import { Crash } from './crash';
import { next as flowNext, reconcile, type FlowEvent, type FlowState, type FlowStep } from './flow-machine';
import { planMorning, quitRun } from './flow';
import { calScope } from './hub-room';
import { menuOn } from './mode-menu';
import { ivOn } from './interview';
import { freshSeed, seedFromUrl } from './rng';
import { toRunConfig, type LegacyRunData, type RunConfig, type RunCtx } from './run-config';
import { Save } from './save';

/**
 * Akış yönetmeni (ADR 0016 §1): Phaser sahne yöneticisine (`scene.start/launch/restart/run`) dokunan TEK dosya
 * (mandal: systems/flow-ratchet.test.ts). Sahneler geçiş yapmaz, olay yollar: `Flow.send(this, { type: 'next', … })`.
 * Karar saf makinede (systems/flow-machine.ts); burada yalnız adımlar oynatılır:
 * - `start` gönderen sahnenin eklentisiyle (Phaser `start` gönderen sahneyi durdurur; bugünkü davranış), `Game`
 *   hedefinde veri `RunConfig`'e çevrilir (oturum bağlamı `runCtx`: tempo ayarı, URL tohumu, kayıt günü, çay).
 * - `morning`: sabah planı kayda bağlı (systems/flow.ts `planMorning`), ilk adımı oynatılır.
 * - Geçersiz olay: durum değişmez, adım yok, `Crash.report` uyarısı (oyun donmaz).
 * Mesai içi kaplamalar (HUD, gün içi/akşam ara sahnesi) `overlay`, sahnenin kendini yeniden kurması (düzen,
 * sekme) `refresh`: akış durumu değişmez.
 * - F5A mod menüsü: makineye bağlam `{ modes: menuOn(?modes) }` (kapalıyken boş bağlam: bugünkü akış). Hikâye
 *   seçilince oturum izi `Flow.story` açılır: sabah zincirinden gelen gün mesaisi (eski veri, mod Survivor) `RunConfig`'e
 *   `story` modu olarak çevrilir (tutanak → çay ocağı, Hikâye dilimi). Başka mod seçilince ya da Ana menüde kapanır.
 */

/** oyun sahneleri: ana menüye ya da sabaha dönerken kapanır (gönderen hariç) */
const RUN_SCENES = ['Game', 'UI', 'Cut', 'Fired', 'Shop', 'Agenda'];
const TRACE_MAX = 200;

/** Oturum bağlamı: `RunConfig` kurulurken okunur (GameScene.init de eski veri gelirse bunu kullanır). */
export function runCtx(): RunCtx {
  const sv = Save.data;
  return {
    seed: () => seedFromUrl() ?? freshSeed(),
    day: sv.day,
    tea: sv.tea ?? null,
    ...(Flow.story ? { story: true } : {}),
  };
}
/**
 * F4H takvim kapsamı (hub-room.ts `calScope`): mod seçimi ve her sabah Hikâye dilimine (Hikâye modu ya da bayrakla
 * Pınar) giriliyorsa Hikâye takvimi, değilse Survivor'unki üste gelir; Ana menü ve menüye dönüş Survivor'a döndürür.
 * Değişince yazılır. (GameScene.init de run'ın dilimiyle aynısını yapar: doğrudan Game açan test/bot için.)
 */
function syncScope(s: CalScope) {
  if (Save.apply((sv) => useScope(sv, s))) Save.write();
}

/** Mesai verisi → `RunConfig` (zaten config ise olduğu gibi). */
export const runConfig = (d: RunConfig | LegacyRunData | undefined) => toRunConfig(d, runCtx());

function play(from: Phaser.Scene, s: FlowStep, trace: string[]) {
  const sm = from.scene;
  switch (s.op) {
    case 'stopRun':
      for (const k of RUN_SCENES) if (k !== from.scene.key && sm.isActive(k)) sm.stop(k);
      return;
    case 'stop':
      if (sm.isActive(s.scene)) sm.stop(s.scene);
      return;
    case 'quitRun':
      return quitRun();
    case 'morning': {
      syncScope(calScope(Flow.story ? 'story' : 'survivor', s.persona, location.search));
      const p = planMorning(s.persona, s.short);
      for (const k of RUN_SCENES) if (k !== from.scene.key && sm.isActive(k)) sm.stop(k);
      trace.push(`start:${p.scene}`);
      sm.start(p.scene, p.data);
      return;
    }
    case 'start': {
      const data = s.scene === 'Game' ? runConfig(s.data as LegacyRunData) : s.data;
      trace.push(`start:${s.scene}`);
      sm.start(s.scene, data);
      return;
    }
  }
}

/** Makine bağlamı: mod menüsü (F5A), Mülakat Günü (ADR 0022). Kapalıyken alan yazılmaz (bugünkü akış). */
const flowCtx = (search: string) => ({
  ...(menuOn(search) ? { modes: true } : {}),
  ...(ivOn(search) ? { iv: true } : {}),
});

export const Flow = {
  state: 'boot' as FlowState,
  /** F5A: bu oturumda Hikâye seçildi (yalnız mod menüsü açıkken; `runCtx`) */
  story: false,
  /** olay ve sahne izi (test: `window.__flow.trace`; en çok TRACE_MAX) */
  trace: [] as string[],
  /** Olay yolla: makine yeni durumu ve adımları verir, yönetmen oynatır. */
  send(from: Phaser.Scene, ev: FlowEvent) {
    const cur = reconcile(this.state, from.scene.key),
      out = flowNext(cur, ev, flowCtx(location.search));
    this.trace.push(`${cur}:${ev.type}${out.invalid ? '!' : ''}>${out.state}`);
    if (out.invalid) {
      Crash.report(new Error(`akış: ${cur} durumunda geçersiz olay ${ev.type}`), 'flow');
      this.state = cur;
    } else {
      this.state = out.state;
      // F4I: kapanış zinciri ana menüye inince (gerçek son) de oturumun Hikâye'si kapanır, Survivor takvimi üste gelir
      const home = ev.type === 'quit' || (ev.type === 'step' && out.state === 'menu');
      if (ev.type === 'pickMode') this.story = ev.mode === 'story';
      else if (home) this.story = false;
      if (ev.type === 'pickMode') syncScope(calScope(ev.mode, ev.persona, location.search));
      else if (home || ev.type === 'menu') syncScope('survivor');
      for (const s of out.steps) play(from, s, this.trace);
    }
    if (this.trace.length > TRACE_MAX) this.trace.splice(0, this.trace.length - TRACE_MAX);
    return !out.invalid;
  },
  /** Mesai içi kaplama (HUD, ara sahne, kovulma) gönderenin üstünde paralel açılır; akış durumu değişmez. */
  overlay(from: Phaser.Scene, key: 'UI' | 'Cut' | 'Fired', data: object) {
    from.scene.launch(key, data);
  },
  /** Sahne kendini aynı ya da yeni veriyle yeniden kurar (düzen değişti, sekme, not kademesi); akış aynı. */
  refresh(from: Phaser.Scene, data?: object) {
    from.scene.restart(data);
  },
  /** T21 yeni sürüm bildirimi sahnesi (tüm sahnelerin üstünde, açılışta bir kez). */
  update(game: Phaser.Game) {
    game.scene.run('Update');
  },
};
