import type { CutPanel, PersonaId } from '../data';
import type { DailyPlan } from './daily';
import { MODES, type ModeId } from './mode';
import type { LegacyRunData, RunConfig } from './run-config';

/**
 * Oyun akışı durum makinesi (ADR 0016 §1). Saf: Phaser yok, `Save` yok. `next(state, event)` → yeni durum + oynanacak
 * adımlar; adımları yalnız `flow-director.ts` oynatır (sahne yöneticisine dokunan tek yer). Sahneler geçiş yapmaz,
 * olay yollar. Ana akış: boot → cover → menu → (hub) → prep → shift → result → (hub | prep | shop | menu).
 * - F3A çay ocağı bayrağı (`systems/hub-room.ts`): tutanak `next` olayına `hub: true` ekler → `hub`; ocaktan
 *   Özlük/Sicil `open`+`hub` verisiyle açılır, `back` ocağa döner; Devam `leaveHub` → sabah (hafta sonu: Özlük).
 * - F3C (ADR 0019 §7): ocaktan gelen sabah KISA (`short`): varış panelleri atlanır, doğrudan Mesai Kartı (merkez az
 *   önce görüldü). Hafta sonunda bayrak Özlük'e geçer, Pazartesi sabahı da kısa. Dokunuş: tap-budget.ts.
 * - `prep` sabah adımlarıdır (kahraman cut-in'i, prolog/sabah ara sahnesi, oynanabilir yolculuk, Mesai Kartı);
 *   ara sahne bir durum değil adımdır. Sabah planı kayda bağlı: makine yalnız `morning` adımı verir, yönetmen
 *   `flow.ts planMorning` ile açar.
 * - `hub` (çay ocağı, ADR 0019) yalnız `hub: true` modda (Hikâye, Faz 3/4); bugün hiçbir açık mod merkeze uğramaz.
 * - F5A mod menüsü (`systems/mode-menu.ts`, bağlam `ctx.modes`): açıkken ana menü = mod ekranı (`Modes`); açılış ve
 *   Ana menü oraya gider. `menu {mode}` Personel Dosyası'nı (Title) mod verisiyle açar, `menu`
 *   (modsuz) mod ekranına döner (Özlük/Sicil Personel Dosyası'nda kalır, dönüşleri oraya). Hikâye yalnız bu bağlamda seçilir (`story.enabled: false`); seçince bugünkü sabah
 *   yolu (kahraman cut-in'i → sabah), mesai sonu çay ocağı. Kapalıyken (`ctx` yok) her geçiş bugünküyle birebir.
 * - Geçersiz olay durumu değiştirmez, adım vermez (`invalid`); yönetmen uyarı yazar, oyun donmaz.
 */
export type FlowState =
  'boot' | 'cover' | 'menu' | 'hub' | 'prep' | 'shift' | 'result' | 'shop' | 'record' | 'ending';

export type SceneKey =
  | 'Boot'
  | 'Cover'
  | 'Title'
  | 'HeroIntro'
  | 'Game'
  | 'UI'
  | 'Shop'
  | 'Sicil'
  | 'Cut'
  | 'Agenda'
  | 'Hub'
  | 'Modes'
  | 'Update';

/** Zincirdeki sıradaki sahne (Cut/Agenda verisindeki `next`; bugünkü sözleşme). */
export interface SceneStep {
  scene: string;
  data?: object;
}

/**
 * Çay ocağı girişi (F3A, `systems/hub-room.ts`): sahne verisi; Özlük/Sicil aynı veriyle açılır ve `back` ile ocağa
 * döner. `win`/`weekEnd` Devam'ın gittiği yeri belirler.
 */
export interface HubEntry {
  persona: PersonaId;
  weekEnd: boolean;
  win: boolean;
  mode?: ModeId;
}

/** Mesai verisi: `RunConfig` ya da eski sahne verisi (yönetmen `toRunConfig` ile çevirir). */
export type GameData = RunConfig | LegacyRunData;

export type FlowEvent =
  | { type: 'bootDone'; cover: boolean }
  | { type: 'coverDone' }
  /** Ayarlar: "Açılışı yeniden izle" */
  | { type: 'replayCover' }
  /** menüden mod seçildi (MESAİYE BAŞLA, Fazla Mesai, Vaka, eğitim); `hero`: kahraman cut-in'i oynar */
  | {
      type: 'pickMode';
      mode: ModeId;
      persona: PersonaId;
      hero?: boolean;
      plan?: DailyPlan;
      /** devam et (`systems/run-snap.ts`): yarıda bırakılan run'ın tohumuyla, kahraman girişi olmadan */
      resume?: { seed: number };
    }
  /**
   * sabah adımları (cut-in bitti, hafta sonundan Pazartesi'ye, merkezden çıkış). `short`: ocaktan gelindi (F3C;
   * bayrak kapalıyken alan hiç yok)
   */
  | { type: 'morning'; persona: PersonaId; short?: boolean }
  /** zincirdeki adım bitti (ara sahne, Mesai Kartı): sıradaki sahne */
  | { type: 'step'; next: SceneStep }
  /** doğrudan mesai (eğitim bitti → ilk mesai, yolculuk bitti) */
  | { type: 'startShift'; data: GameData }
  /** tutanak açıldı */
  | { type: 'shiftEnd' }
  /**
   * tutanak birincil düğme: ertesi sabah / aynı gün tekrar / hafta sonu. `hub`: çay ocağı bayrağı açık (F3A;
   * kapalıyken alan yok, olay bugünküyle aynı); `win` ocağın Devam hedefi için.
   */
  | { type: 'next'; persona: PersonaId; weekEnd: boolean; mode?: ModeId; hub?: boolean; win?: boolean }
  /** Fazla Mesai / Vaka "Tekrar" */
  | { type: 'retry'; data: GameData }
  /** final kararı: kapanış ara sahnesi, sonra hafta sonu (Kal) ya da menü (İstifa) */
  | { type: 'ending'; choice: 'kal' | 'istifa'; persona: PersonaId; list: CutPanel[] }
  /** menüden ya da (`hub` verisiyle) çay ocağından Özlük / Sicil */
  | {
      type: 'open';
      screen: 'shop' | 'record';
      persona: PersonaId;
      hub?: HubEntry;
      /** T15c: lobi danışmasından açılan Sicil; Geri lobiye döner */
      lobby?: boolean;
      /** Sicil'in açılacak sekmesi (Survivor 2: danışmadan "Başarımlar") */
      tab?: 'ach';
    }
  /** ocaktan Devam: sabah; `weekEnd` iken Hafta sonu (Özlük, hafta sonu) */
  | { type: 'leaveHub'; persona: PersonaId; weekEnd?: boolean }
  /** ana menü (yarıda bırakılan mesai kapanır) */
  | { type: 'quit' }
  /** menü yeniden kurulur (yedek geri yüklendi, yeni oyun) */
  | { type: 'reload' }
  /**
   * F5A (yalnız `ctx.modes`): mod ekranından Personel Dosyası'na (`mode`: Survivor / Fazla Mesai seçili) ya da
   * (modsuz) Personel Dosyası'ndan mod ekranına
   */
  | { type: 'menu'; mode?: ModeId }
  /** Özlük / Sicil → menü; `hub` verisiyle açıldıysa ocağa, `lobby` ile açıldıysa lobiye döner */
  | { type: 'back'; hub?: HubEntry; lobby?: boolean };

export type FlowStep =
  /** oyun sahnelerini kapat (Game, UI, Cut, Shop, Agenda; gönderen hariç) */
  | { op: 'stopRun' }
  | { op: 'stop'; scene: SceneKey }
  | { op: 'start'; scene: string; data?: object }
  /** sabah planı (kayda bağlı; yönetmen açar). `short`: ocaktan gelindi, varış panelleri yok (F3C) */
  | { op: 'morning'; persona: PersonaId; short?: boolean }
  /** yarıda bırakılan mesainin seçimleri prime yazılmaz (kayıttan silinir) */
  | { op: 'quitRun' };

/** Makinenin okuduğu oturum bağlamı (yönetmen doldurur). Yoksa bugünkü akış. */
export interface FlowCtx {
  /** F5A mod menüsü açık (`systems/mode-menu.ts menuOn`) */
  modes?: boolean;
  /**
   * Survivor = Mülakat Günü (ADR 0022, `systems/interview.ts ivOn`): sabah/prolog/Mesai Kartı yok; kahraman cut-in'i
   * (varsa) → doğrudan mesai (mülakat kartı oyunda). Yoksa bugünkü takvimli sabah yolu.
   */
  iv?: boolean;
}

export interface FlowOut {
  state: FlowState;
  steps: FlowStep[];
  invalid?: boolean;
}

/** Sahne → kaba durum (yönetmenin uzlaştırması için). */
const SCENE_STATE: Record<string, FlowState> = {
  Boot: 'boot',
  Cover: 'cover',
  Title: 'menu',
  HeroIntro: 'prep',
  Cut: 'prep',
  Agenda: 'prep',
  Game: 'shift',
  UI: 'shift',
  Shop: 'shop',
  Sicil: 'record',
  Hub: 'hub',
  Modes: 'menu',
};
export const stateOfScene = (key: string): FlowState | null => SCENE_STATE[key] ?? null;

/**
 * Bilinen durumu olayı yollayan sahneyle uzlaştır: testler ve araçlar sahneleri doğrudan açabilir (yönetmeni
 * atlayarak); olay geldiğinde gönderen sahnenin durumu esas alınır. `shift` ⊃ `result`, `prep` ⊃ `ending`.
 */
export function reconcile(state: FlowState, sender: string): FlowState {
  const s = stateOfScene(sender);
  if (!s || s === state) return state;
  if (s === 'shift' && state === 'result') return state;
  if (s === 'prep' && state === 'ending') return state;
  return s;
}

const go = (state: FlowState, ...steps: FlowStep[]): FlowOut => ({ state, steps });
const start = (scene: string, data?: object): FlowStep =>
  data ? { op: 'start', scene, data } : { op: 'start', scene };
/** `step` olayında hedef sahnenin durumu (bilinmeyen sahne: durum aynı) */
const target = (cur: FlowState, scene: string): FlowState =>
  cur === 'ending' && (scene === 'Cut' || scene === 'Agenda') ? 'ending' : (stateOfScene(scene) ?? cur);
/** hafta sonu ekranı (Özlük, hafta sonu kipi); `short`: ocaktan geçildi, Pazartesi sabahı kısa (F3C) */
const weekendShop = (persona: PersonaId, short = false) =>
  start('Shop', short ? { weekend: true, persona, short } : { weekend: true, persona });
/** sabah adımı; `short` yalnız ocaktan gelince yazılır (bayrak kapalıyken adım bugünküyle birebir) */
const morning = (persona: PersonaId, short?: boolean): FlowStep =>
  short ? { op: 'morning', persona, short } : { op: 'morning', persona };
/** çay ocağına gir (bugünkü mesaiyi kapatarak) */
const toHub = (e: HubEntry): FlowOut => go('hub', { op: 'stopRun' }, start('Hub', e));

/** ana menü sahnesi: mod menüsü açıkken mod ekranı, değilse Personel Dosyası (bugünkü) */
const menuScene = (c: FlowCtx, data?: object) => start(c.modes ? 'Modes' : 'Title', data);

type Handler<E> = (s: FlowState, e: E, c: FlowCtx) => FlowOut | null;
type Table = { [K in FlowEvent['type']]: Handler<Extract<FlowEvent, { type: K }>> };
const ANY_RUN: FlowState[] = ['shift', 'result'];

const TABLE: Table = {
  bootDone: (s, e, c) =>
    s !== 'boot' ? null : e.cover ? go('cover', start('Cover')) : go('menu', menuScene(c)),
  coverDone: (s, _e, c) => (s === 'cover' ? go('menu', menuScene(c, { from: 'cover' })) : null),
  replayCover: (s) => (s === 'menu' ? go('cover', start('Cover', { replay: true })) : null),
  pickMode(s, e, c) {
    const m = MODES[e.mode];
    // F5A: Hikâye (kapalı mod) yalnız mod menüsünden; bugünkü sabah yolu, merkez mesai sonunda
    const story = e.mode === 'story' && !!c.modes;
    if (s !== 'menu' || !m || !(m.enabled || story)) return null;
    if (m.hub && !story) return go('hub', start('Hub', { persona: e.persona }));
    switch (e.mode) {
      case 'overtime':
        return go('shift', start('Game', { persona: e.persona, ot: 'title' }));
      case 'daily':
        return e.plan
          ? go('shift', { op: 'stopRun' }, start('Game', { persona: e.plan.persona, daily: e.plan }))
          : null;
      case 'tutorial':
        return go('shift', start('Game', { persona: e.persona, tutorial: true }));
      default:
        if (c.iv && e.mode === 'survivor' && e.resume)
          return go(
            'shift',
            { op: 'stopRun' },
            start('Game', { persona: e.persona, iv: true, resume: true, seed: e.resume.seed }),
          );
        if (c.iv && e.mode === 'survivor')
          return e.hero
            ? go('prep', start('HeroIntro', { persona: e.persona, iv: true }))
            : go('shift', { op: 'stopRun' }, start('Game', { persona: e.persona, iv: true }));
        return e.hero
          ? go('prep', start('HeroIntro', { persona: e.persona }))
          : go('prep', { op: 'morning', persona: e.persona });
    }
  },
  morning: (s, e) =>
    s === 'prep' || s === 'shop' || s === 'hub' || s === 'menu'
      ? go('prep', morning(e.persona, e.short))
      : null,
  step: (s, e) =>
    s === 'boot' || s === 'cover' ? null : go(target(s, e.next.scene), start(e.next.scene, e.next.data)),
  startShift: (s, e) => (s === 'prep' || s === 'shift' ? go('shift', start('Game', e.data)) : null),
  shiftEnd: (s) => (s === 'shift' || s === 'result' ? go('result') : null),
  next(s, e) {
    if (!ANY_RUN.includes(s)) return null;
    // F3A bayrağı: her mesai sonu (hafta sonu dahil) tek durak çay ocağı; kapalıyken aşağıdaki bugünkü yol
    if (e.hub)
      return toHub({ persona: e.persona, weekEnd: e.weekEnd, win: e.win ?? e.weekEnd, mode: e.mode });
    if (e.weekEnd) return go('shop', { op: 'stop', scene: 'Game' }, weekendShop(e.persona));
    if (e.mode && MODES[e.mode].hub)
      return toHub({ persona: e.persona, weekEnd: false, win: !!e.win, mode: e.mode });
    return go('prep', { op: 'morning', persona: e.persona });
  },
  retry: (s, e) => (ANY_RUN.includes(s) ? go('shift', { op: 'stopRun' }, start('Game', e.data)) : null),
  // F4I: gerçek son (İstifa) ana menüye: mod menüsü açıkken mod ekranı (Hikâye oradan girilir), kapalıyken bugünkü başlık
  ending: (s, e, c) =>
    ANY_RUN.includes(s)
      ? go(
          'ending',
          { op: 'stop', scene: 'Game' },
          start('Cut', {
            list: e.list,
            persona: e.persona,
            next:
              e.choice === 'kal'
                ? { scene: 'Shop', data: { weekend: true, persona: e.persona } }
                : { scene: c.modes ? 'Modes' : 'Title', data: {} },
          }),
        )
      : null,
  open(s, e) {
    // menüden (bugünkü) ya da ocaktan (giriş verisi ekrana geçer, `back` onunla döner)
    if (!(s === 'menu' || (s === 'hub' && e.hub))) return null;
    const hub = e.hub ? { hub: e.hub } : {};
    return e.screen === 'shop'
      ? go('shop', start('Shop', { weekend: false, persona: e.persona, ...hub }))
      : go(
          'record',
          e.hub
            ? start('Sicil', hub)
            : e.lobby
              ? start('Sicil', { lobby: true, ...(e.tab ? { tab: e.tab } : {}) })
              : start('Sicil'),
        );
  },
  leaveHub: (s, e) =>
    s !== 'hub'
      ? null
      : e.weekEnd
        ? go('shop', weekendShop(e.persona, true))
        : go('prep', morning(e.persona, true)),
  quit: (s, _e, c) => (s === 'boot' ? null : go('menu', { op: 'quitRun' }, { op: 'stopRun' }, menuScene(c))),
  reload: (s, _e, c) => (s === 'menu' ? go('menu', menuScene(c)) : null),
  // menüden açılan Özlük/Sicil Personel Dosyası'na döner (mod menüsünde Özlük/Sicil yok; F5A)
  back: (s, e) =>
    s !== 'shop' && s !== 'record'
      ? null
      : e.hub
        ? go('hub', start('Hub', e.hub))
        : e.lobby
          ? go('menu', start('Modes'))
          : go('menu', start('Title')),
  menu: (s, e, c) =>
    s !== 'menu' || !c.modes
      ? null
      : e.mode
        ? e.mode === 'survivor' || e.mode === 'overtime'
          ? go('menu', start('Title', { mode: e.mode }))
          : null
        : go('menu', start('Modes')),
};

/** Saf geçiş: geçersiz olay → aynı durum, adım yok, `invalid: true`. `ctx` yoksa bugünkü akış. */
export function next(state: FlowState, ev: FlowEvent, ctx: FlowCtx = {}): FlowOut {
  const h = TABLE[ev.type] as Handler<FlowEvent> | undefined;
  return h?.(state, ev, ctx) ?? { state, steps: [], invalid: true };
}

export const FLOW_STATES: readonly FlowState[] = [
  'boot',
  'cover',
  'menu',
  'hub',
  'prep',
  'shift',
  'result',
  'shop',
  'record',
  'ending',
];
