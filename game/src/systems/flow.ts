import { DAYRULE, MORNING, pickMorning, rideOf, type PersonaId } from '../data';
import { rollDay } from './agenda';
import { layerRng, recentOf, remember } from './gen';
import { morningShort } from './cuts';
import { Save } from './save';
import { TUT_AT } from './tutorial';

/** Zincirdeki sahne adımı (Cut/Agenda `next` sözleşmesi; flow-machine.ts SceneStep). */
export interface PrepStep {
  scene: string;
  data: object;
}

/**
 * Sabah planı (prep; prototipteki goMorning): ilk gün uzun prolog, sonra kısa sabah, sonra mesai. Sabah her mesaide
 * gelir ve "Geç" ile atlanır; "Ara sahneler: kapalı" yalnız gün içi sahneleri kapatır (Cenk 2026-11-30: "prolog her
 * yeni mesaide olsun, isteyen geçsin"). Günün sabah durumu, gündem ve lanet adayları kayda yazılır; dönen ilk adımı
 * (ve zincirini) yalnız akış yönetmeni (systems/flow-director.ts) oynatır. Sahne geçişi yapmaz.
 *
 * `short` (F3C, ADR 0019 §7): çay ocağından gelindi. Varış panelleri (ev, araç, çay ocağı/turnike) atlanır, ilk adım
 * doğrudan Mesai Kartı: ocak az önce görüldü, dokunuş bütçesi bayrak kapalı yolu aşmaz (tap-budget.ts). Kayıt işleri
 * (sabah durumu, gündem, lanet) aynen yapılır; günün kuralı ve sabahın etkisi oyunda gün başlığında. "Yolda oyna"
 * açıksa yolculuk kalır, ardından panel yok. İlk gün (prolog/eğitim) kısalmaz.
 */
export function planMorning(persona: PersonaId, short = false): PrepStep {
  const game = { scene: 'Game', data: { persona } };
  // ilk gün, eğitim görülmediyse: prologun metrobüse kadarki panelleri → oynanabilir metrobüs eğitimi
  if (!Save.data.seenTut && Save.data.day === 0) {
    Save.data.seenProlog = true;
    Save.data.morn = null;
    Save.write();
    const tut = { scene: 'Game', data: { persona, tutorial: true } };
    return {
      scene: 'Cut',
      data: { list: MORNING.slice(0, TUT_AT), persona, last: 'Metrobüse bin', next: tut },
    };
  }
  const first = !Save.data.seenProlog;
  // günün sabah durumu (ilk gün yok: uzun prolog): gün + run + persona ile tohumlu, kayda yazılır
  // dinamik üretim çekirdeği (systems/gen.ts): katman tohumu + taze seçim, geçmiş Save.data.hist
  if (first) Save.data.morn = null;
  else {
    const m = pickMorning(
      persona,
      layerRng('morning', persona, Save.data.day, Save.data.runs).next(),
      recentOf(Save.data.hist, 'morning', persona),
    ).id;
    Save.data.morn = m;
    Save.data.hist = remember(Save.data.hist ?? {}, 'morning', persona, m);
  }
  // günün gündemi (systems/agenda.ts): ayrı katman, sabah durumundan sonra; ilk gün yok. Lanet sabah kartında seçilir.
  // aynı gün (gün + mesai + persona) yeniden girişte gündem ve lanet adayları korunur (rollDay); seçilen lanet sıfırlanır
  Save.data.curse = null;
  Save.data.secim = null; // diyalog seçimleri run başına (systems/choices.ts); yarıda bırakılan mesaiden kalmaz
  if (first) Save.data.agenda = null;
  else {
    const { pick, fresh } = rollDay(
      Save.data.dayPick,
      {
        persona,
        rule: DAYRULE[Save.dayIdx()].id,
        week: Save.weekNo(),
        morn: Save.data.morn,
        mod: Save.data.next,
      },
      Save.data.day,
      Save.data.runs,
      Save.data.hist,
    );
    Save.data.dayPick = pick;
    Save.data.agenda = pick.agenda;
    if (fresh) Save.data.hist = remember(Save.data.hist ?? {}, 'agenda', persona, pick.agenda);
  }
  Save.write();
  if (first) {
    Save.data.seenProlog = true;
    Save.write();
  }
  if (first) return { scene: 'Cut', data: { list: MORNING, persona, next: game } };
  // Mesai Kartı (scenes/AgendaScene.ts): gündem + lanet seçimi; yolculuktan ÖNCE (Game açılırken lanet bilinmeli)
  const card = (next: { scene: string; data: object }) => ({ scene: 'Agenda', data: { persona, next } });
  if (short) {
    const sc = rideOf(persona).sc;
    return card(
      RideSettings.on && PLAYABLE_RIDES.includes(sc)
        ? { scene: 'Game', data: { persona, ride: sc, after: [] } }
        : game,
    );
  }
  const list = morningShort(persona);
  Save.write(); // morningShort bugünün varış türünü yazar (yarın aynısı gelmesin)
  const sc = rideOf(persona).sc,
    rideAt = list.findIndex((p) => p.sc === sc && p.meta === rideOf(persona).meta);
  // kendi aracında kısa oynanabilir yolculuk (Cenk: "metrobüsteki gibi diğer araçlarda da"): ev + araç
  // panelinden sonra oyna, kalan panel (bugünün kuralı) sonra; araba (trafik) şimdilik yalnız panel
  if (RideSettings.on && rideAt >= 0 && PLAYABLE_RIDES.includes(sc))
    return {
      scene: 'Cut',
      data: {
        list: list.slice(0, rideAt + 1),
        persona,
        last: 'Yola çık',
        next: card({ scene: 'Game', data: { persona, ride: sc, after: list.slice(rideAt + 1) } }),
      },
    };
  return { scene: 'Cut', data: { list, persona, next: card(game) } };
}

/** Ana menüye dönerken: yarıda bırakılan mesainin seçimleri prime yazılmaz (kayıttan silinir). */
export function quitRun() {
  if (Save.data.secim) {
    Save.data.secim = null;
    Save.write();
  }
}

/** Oynanabilir yolculuğu olan araçlar (systems/tutorial.ts VEH). */
export const PLAYABLE_RIDES = ['metro', 'bus', 'dolmus', 'servis', 'traffic'];
/** Ayarlar → "🚌 Yolda oyna" (varsayılan açık, of_ride). */
export const RideSettings = {
  get on(): boolean {
    try {
      return localStorage.getItem('of_ride') !== '0';
    } catch {
      return true;
    }
  },
  set on(v: boolean) {
    try {
      localStorage.setItem('of_ride', v ? '1' : '0');
    } catch {
      /* özel mod */
    }
  },
};
