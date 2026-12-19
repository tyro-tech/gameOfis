import MODES_ from '../data/modes.json';
import LOOT_ from '../data/loot.json';
import type { PersonaId } from '../data';

/**
 * Mod = yapılandırma (ADR 0016 §2). Saf: Phaser yok, `Save` yok. Yeni mod ya da kural = `data/modes.json` satırı +
 * (gerekirse) `run-result.ts` kural tablosu satırı; sahne kodu mod adına dallanmaz.
 * - `enabled: false` mod kodda ve veride durur, menüde/akışta görünmez (Hikâye, Faz 4).
 * - Tempo tek (F6B: tam mesai ve `pace` alanı silindi; her mod `balance.json` pace.quick ile oynar).
 * - `result`: `applyResult` kural tablosunun anahtarı (systems/run-result.ts).
 * - `saveScope`: run sonucunun kayda yazılma biçimi: `held` = run boyunca kayıt tutulur, sonuç bırakılırken uygulanır
 *   (Vaka, `Save.hold/release`); diğerleri doğrudan yazılır.
 */
export const MODE_IDS = ['story', 'survivor', 'overtime', 'daily', 'tutorial'] as const;
export type ModeId = (typeof MODE_IDS)[number];
/** `interview`: Survivor Mülakat Günü (ADR 0022; mod verisinde değil, `RunConfig.iv` seçer) */
export type ResultRule = 'day' | 'overtime' | 'daily' | 'interview';

export interface ModeDef {
  id: ModeId;
  enabled: boolean;
  /** oynanabilir personalar: açılmış olanlar ya da sabit liste */
  personas: 'unlocked' | PersonaId[];
  /** `day` 09–18, `overtime` 18–24 */
  clock: 'day' | 'overtime';
  /** takvim (hafta sayısı, kayıpta gün ilerler mi); yoksa takvimsiz */
  calendar: { weeks: number; advanceOnLose: boolean } | null;
  /** mesai sonrası merkez (çay ocağı, ADR 0019): `result → hub`, değilse `result → menu / ertesi sabah` */
  hub: boolean;
  cuts: { morning: boolean; evening: boolean; mid: boolean };
  agenda: boolean;
  curse: 'daily' | 'contract' | 'none';
  bosses: 'day' | 'hourly';
  ending: boolean;
  saveScope: 'story' | 'profile' | 'held';
  result: ResultRule;
  /**
   * Kamera profili (1b, survivor-mode §13; anahtar `modes.json cameras`): `classic` bugünkü zoom ve doğuş halkası,
   * `wide` telefonda karakter/görüş kuralı + dikeyde de kutu kenarı halkası (`ui/camera-mode.ts`). Bir modu açmak tek satır.
   */
  camera: CameraId;
  /**
   * Evrim kuralı profili (G, survivor-mode §4.3; anahtar `modes.json evoRules`, `systems/evo-zarf.ts`): `card` bugünkü
   * (evrim terfi kartından), `zarf` evrim yalnız 12:00 sonrası elit/boss zarfından. Bir modu çevirmek tek satır.
   */
  evo: string;
  /**
   * Silah nişanı profili (Survivor "A — Nişan"; anahtar `modes.json aims`, `systems/aim-modes.ts`): `auto` bugünkü
   * (en yakın / rastgele), `skill` profildeki silahlar baktığı yöne / bumerang / yay. Bir modu açmak tek satır.
   */
  aim: AimId;
  /**
   * Kırılabilir dekor + zemin eşyası profili (C, survivor gap §C; anahtar `data/loot.json rules`, `systems/loot.ts`):
   * `none` kapalı (bugünkü), `iv` Mülakat Günü. Bir modu açmak tek satır.
   */
  loot: string;
  /**
   * Run sonu karnesi rapor satırları (E, survivor gap §E; anahtar `modes.json karneRules`, `systems/karne-report.ts`):
   * `none` bugünkü kart, `iv` Mülakat Günü (En verimli kalem, hasar dökümü, Çıkış sebebi). Bir modu açmak tek satır.
   */
  karne: string;
  /**
   * Yasak listesi profili (Cenk 2026-12-18; anahtar `modes.json banRules`, `systems/mode-ban.ts`): `none` bugünkü,
   * `iv` Mülakat Günü (Sunum Lazeri ve evrimi yok). Bir modu çevirmek tek satır.
   */
  ban: string;
  /**
   * Aday Beyan Formu profili (survivor-mode §8; anahtar `modes.json formRules`, `systems/form.ts`): `none` form yok
   * (bugünkü, K0), `iv` Mülakat Günü (kademe tablosu `survivor.json form`). Bir modu açmak tek satır.
   */
  form: string;
  /**
   * Yarıda bırak / devam et (survivor-mode §9.7; `systems/run-snap.ts`): saat başı anlık görüntü yerel kayda yazılır,
   * başlıkta "Devam et". Yalnız Mülakat Günü (`iv`) ve Vaka dışı run'da etkin; kapalı modda hiçbir şey yazılmaz.
   */
  resume: boolean;
  /**
   * 18:00 "Kal?" uzantısı profili (Cenk 2026-12-18; anahtar `modes.json stayRules`, `systems/overtime.ts stayRuleOf`):
   * `none` Kal yok, `day` Hikâye (6 saat, 24:00 kararı), `iv` Mülakat Günü (3 saat, sonra Sizi Ararız). Tek satır.
   */
  stay: string;
  /**
   * Oda fiziği profili (Cenk 2026-12-18; anahtar `modes.json wallRules`, `systems/walls.ts wallRuleOf`): `player`
   * bugünkü (yalnız oyuncu duvara çarpar), `solid` Mülakat Günü (düşman, mermi, alan etkisi duvar/camı geçmez; modern
   * kat). Bir modu çevirmek tek satır.
   */
  walls: string;
  /**
   * Kademe/yuva/kart havuzu profili (S3, Cenk 2026-12-18 Karar 2–3, vs-function-map §6; anahtar `modes.json
   * tierRules`, `systems/tiers.ts tierRuleOf`): `none` bugünkü (3 kademe), `iv` Mülakat Günü (5 kademe, 5 + 5 yuva,
   * yeni pasifler + Şans, fazlalık kartları gizli).
   */
  tiers: string;
  /**
   * Satır kapısı profili (Cenk 2026-12-19 "survivor hikâyeden bağımsız"; anahtar `modes.json lineRules`,
   * `systems/line-rule.ts lineRuleOf`): `none` bugünkü (bütün satırlar), `iv` Mülakat Günü (Hikâye'ye bağlı satır,
   * gün içi ara sahne ve kovulma gösterilmez). Bir modu çevirmek tek satır.
   */
  lines: string;
}

export const CAMERA_IDS = ['classic', 'wide'] as const;
export type CameraId = (typeof CAMERA_IDS)[number];
export const AIM_IDS = ['auto', 'skill'] as const;
export type AimId = (typeof AIM_IDS)[number];

const KEYS: (keyof ModeDef)[] = [
  'id',
  'enabled',
  'personas',
  'clock',
  'calendar',
  'hub',
  'cuts',
  'agenda',
  'curse',
  'bosses',
  'ending',
  'saveScope',
  'result',
  'camera',
  'evo',
  'aim',
  'loot',
  'karne',
  'ban',
  'form',
  'resume',
  'stay',
  'walls',
  'tiers',
  'lines',
];
const ONE_OF: Partial<Record<keyof ModeDef, readonly unknown[]>> = {
  clock: ['day', 'overtime'],
  curse: ['daily', 'contract', 'none'],
  bosses: ['day', 'hourly'],
  saveScope: ['story', 'profile', 'held'],
  result: ['day', 'overtime', 'daily'],
  camera: CAMERA_IDS,
  evo: Object.keys(MODES_.evoRules),
  aim: AIM_IDS,
  loot: Object.keys(LOOT_.rules),
  karne: Object.keys(MODES_.karneRules),
  ban: Object.keys(MODES_.banRules),
  form: Object.keys(MODES_.formRules),
  stay: Object.keys(MODES_.stayRules),
  walls: Object.keys(MODES_.wallRules),
  tiers: Object.keys(MODES_.tierRules),
  lines: Object.keys(MODES_.lineRules),
};

/** `modes.json` doğrulama: bilinmeyen/eksik alan, bilinmeyen değer, eksik ya da çift mod, boş persona listesi. */
export function validateModes(raw: unknown, personas: readonly string[]): string[] {
  const err: string[] = [];
  const list = (raw as { modes?: unknown })?.modes;
  if (!Array.isArray(list)) return ['modes dizisi yok'];
  const seen = new Set<string>();
  for (const m of list as Record<string, unknown>[]) {
    const id = String(m?.id);
    if (!(MODE_IDS as readonly string[]).includes(id)) err.push(`bilinmeyen mod: ${id}`);
    if (seen.has(id)) err.push(`çift mod: ${id}`);
    seen.add(id);
    for (const k of Object.keys(m))
      if (!KEYS.includes(k as keyof ModeDef)) err.push(`${id}: bilinmeyen alan ${k}`);
    for (const k of KEYS) if (!(k in m)) err.push(`${id}: eksik alan ${k}`);
    for (const [k, vals] of Object.entries(ONE_OF))
      if (k in m && !vals.includes(m[k])) err.push(`${id}.${k}: geçersiz ${JSON.stringify(m[k])}`);
    if (typeof m.enabled !== 'boolean' || typeof m.hub !== 'boolean')
      err.push(`${id}: enabled/hub boolean değil`);
    if (typeof m.resume !== 'boolean') err.push(`${id}: resume boolean değil`);
    const ps = m.personas;
    if (ps !== 'unlocked') {
      if (!Array.isArray(ps) || !ps.length) err.push(`${id}: persona listesi boş`);
      else
        for (const p of ps) if (!personas.includes(p as string)) err.push(`${id}: bilinmeyen persona ${p}`);
    }
    const c = m.calendar as ModeDef['calendar'];
    if (c !== null && (typeof c !== 'object' || !(c.weeks >= 1) || typeof c.advanceOnLose !== 'boolean'))
      err.push(`${id}: takvim geçersiz`);
  }
  for (const id of MODE_IDS) if (!seen.has(id)) err.push(`eksik mod: ${id}`);
  return err;
}

export const MODES: Readonly<Record<ModeId, Readonly<ModeDef>>> = Object.freeze(
  Object.fromEntries((MODES_.modes as ModeDef[]).map((m) => [m.id, Object.freeze(m)])) as Record<
    ModeId,
    ModeDef
  >,
);

export const modeDef = (id: ModeId): Readonly<ModeDef> => MODES[id];
/** Menüde/akışta görünen modlar (Hikâye Faz 4'e kadar kapalı). */
export const enabledModes = () => MODE_IDS.filter((id) => MODES[id].enabled);
