import MODES_ from '../data/modes.json';
import { DAYS, type PersonaId } from '../data';
import { calOf, type CalHost } from './calendar';
import type { FlowEvent } from './flow-machine';
import type { ModeId } from './mode';

/**
 * Mod menüsü (F5A; vizyon §4, ADR 0016 §2): Hikâye · Survivor · Fazla Mesai (F6B: tek tempo, `prefs.pace` yok).
 * T33d: ekran 24. kat asansör holü (üç turnike şeridi = üç mod; sanat `ui/menu-art.ts`, yerleşim `ui/menu-place.ts`).
 * Saf modül (Phaser yok, `Save` yok); sahne `scenes/ModeScene.ts`. Birim testi mode-menu.test.ts.
 *
 * BAYRAK: `modes.json menu.on` (varsayılan `true`, F5F) ya da yerel test kancası `?modes` (`?modes=0` kapatır). Kapalıyken
 * akış birebir bugünkü: açılış → Personel Dosyası, Hikâye seçilemez (`story.enabled: false`).
 * Açıkken ana menü = mod ekranı: Hikâye (yalnız Pınar) doğrudan sabaha; Survivor ve Fazla Mesai Personel Dosyası'na
 * (persona seçimi) mod seçili olarak gider, oradan "Modlar" ile geri. Kilitli mod yok (Fazla Mesai baştan açık).
 * Kayıt: son mod `prefs.mode` (zaten `story` kabul eder).
 */
export interface MenuData {
  on: boolean;
  /** lobideki turnikeler soldan sağa (T29; `menuLanes` doğrular) */
  lanes?: readonly string[];
}
export const MENU = (MODES_ as unknown as { menu?: MenuData }).menu ?? { on: false };

/** `?modes` açar, `?modes=0` kapatır (veri açıkken yerel kapatma); yoksa null. */
export function menuHook(search: string): boolean | null {
  const m = /[?&]modes(?:=([^&]*))?(?:&|$)/.exec(search);
  if (!m) return null;
  return m[1] !== '0';
}
/** Mod menüsü açık mı (kanca veriyi ezer). */
export const menuOn = (search = '', d: MenuData = MENU) => menuHook(search) ?? d.on === true;

/** Menüdeki modlar (sıra = ekrandaki sıra). Vaka ve eğitim menüde değil (Vaka Personel Dosyası'nda kalır). */
export const MENU_MODES = ['story', 'survivor', 'overtime'] as const satisfies readonly ModeId[];
export type MenuMode = (typeof MENU_MODES)[number];

/**
 * Lobideki turnikeler (T29, soldan sağa): `modes.json menu.lanes`. Turnike sayısı (2 ya da 3) yalnız veriyle değişir
 * (Ar-Ge: Fazla Mesai ayrı mod olmaktan çıkınca liste iki modlu olur). Bilinmeyen ve yinelenen id atılır; boş, bozuk ya
 * da tek modlu liste → üç mod (lobi en az iki turnikeyle kurulur).
 */
export function menuLanes(d: { lanes?: unknown } = MENU): readonly MenuMode[] {
  const raw = Array.isArray(d.lanes) ? (d.lanes as unknown[]) : [],
    out: MenuMode[] = [];
  for (const m of raw)
    if ((MENU_MODES as readonly unknown[]).includes(m) && !out.includes(m as MenuMode))
      out.push(m as MenuMode);
  return out.length >= 2 ? out : MENU_MODES;
}

/**
 * Mod adları: TEK YER (ad kararı tek satırla değişir; ör. Survivor'un Türkçe adı). Fazla Mesai'nin oyundaki adı onaylı
 * veriden gelebilir (`otName`, yoksa buradaki ad).
 */
export const MODE_NAME: Readonly<Record<MenuMode, string>> = {
  story: 'Hikâye',
  survivor: 'Survivor',
  overtime: 'Fazla Mesai',
};

/** Mod metni (T33d: alt panel): ad, tanıtım cümlesi, iki çip (düz bilgi rozeti), isteğe bağlı alt satır. */
export interface MenuLabel {
  name: string;
  /** tanıtım cümlesi (F5H, CEO onaylı: docs/production/approvals/2026-12-09-mode-cards.md; aynen) */
  blurb: string;
  chips: readonly [string, string];
  /** adın yanında sönük bilgi (persona / saat aralığı); yoksa null */
  sub: string | null;
}
export const MENU_LABEL: Readonly<Record<MenuMode, MenuLabel>> = {
  story: {
    name: MODE_NAME.story,
    blurb: 'Plazada ilk gün. İki haftalık deneme süresi.',
    chips: ['Plaza', '2 haftalık deneme'],
    sub: 'Ice Latte Pınar',
  },
  survivor: {
    name: MODE_NAME.survivor,
    blurb: 'Aday aranıyor. Bulununca kovalanıyor.',
    chips: ['Mülakat Günü', '~7,5 dakika'],
    sub: null,
  },
  overtime: {
    name: MODE_NAME.overtime,
    blurb: 'Herkes çıktı. Sen ve saat başı bir boss.',
    chips: ['Gece yarısı', 'Saatlik boss'],
    sub: '18:00–24:00',
  },
};

/** Hikâye/Survivor takvim günü → "Hafta 1 · Salı" (mevcut veri: `DAYS`). Bozuk gün (NaN, negatif) → Pazartesi. */
export function dayLabel(d: number): string {
  const day = Number.isFinite(d) && d > 0 ? Math.floor(d) : 0;
  return `Hafta ${Math.floor(day / 5) + 1} · ${DAYS[day % 5]}`;
}

/** Birincil düğmenin arayüz etiketleri (T33d; mizah satırı değil). */
export const CTA_START = 'BAŞLA';
export const CTA_CONTINUE = 'DEVAM';
export interface MenuCta {
  /** büyük etiket */
  main: string;
  /** yanında gün bilgisi (yalnız Hikâye) */
  info: string | null;
}
/**
 * Ana menünün tek birincil düğmesi (T33d): Hikâye bugünkü günüyle ("DEVAM · Hafta 1 · Salı"; ilk gün "BAŞLA ·
 * Hafta 1 · Pazartesi"), Survivor ve Fazla Mesai "BAŞLA" (persona Personel Dosyası'nda seçilir). Gün Hikâye takviminden.
 */
export function menuCta(mode: MenuMode, sv: CalHost): MenuCta {
  if (mode !== 'story') return { main: CTA_START, info: null };
  const d = calOf(sv, 'story').day,
    on = Number.isFinite(d) && d > 0;
  return { main: on ? CTA_CONTINUE : CTA_START, info: dayLabel(on ? d : 0) };
}
/** F5B: menünün marka bloğu; onaylı slogan (kök CLAUDE.md §1, Cenk), yeni metin değil */
export const MENU_TAGLINE = 'Beyaz yaka paça hayatta kal.';
/** Personel Dosyası'ndaki geri düğmesi (menü açıkken) */
export const BACK_LABEL = 'Modlar';

/** Hikâye yalnız Pınar (modes.json `story.personas`). */
export const STORY_PERSONA: PersonaId = 'pinar';

/**
 * Açılışta odaklı/vurgulu mod: kayıtlı son mod lobide turnikesi varsa o, değilse Hikâye (Hikâye turnikesi yoksa ilk
 * turnike). Bozuk/eski değer ya da turnikesi kalkmış mod (T29: Fazla Mesai) → Hikâye.
 */
export function menuFocus(prefMode: unknown, lanes: readonly MenuMode[] = menuLanes()): MenuMode {
  if ((lanes as readonly unknown[]).includes(prefMode)) return prefMode as MenuMode;
  return lanes.includes('story') ? 'story' : (lanes[0] ?? 'story');
}

/**
 * Seçim → akış olayı. Hikâye doğrudan sabah (kahraman cut-in'i, Pınar); Survivor/Fazla Mesai Personel Dosyası'na
 * (`menu` olayı, mod verisiyle).
 */
export function menuEvent(mode: MenuMode): FlowEvent {
  return mode === 'story'
    ? { type: 'pickMode', mode: 'story', persona: STORY_PERSONA, hero: true }
    : { type: 'menu', mode };
}

/** Kutu (mantıksal piksel; sol üst köşe). */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** dokunma hedefi tabanı (pt) */
export const MIN_TAP = 44;
