/**
 * Hakkımızda paneli (T15c, danışma menüsü): düz bilgi metni, mizah yok (yeni satır Narrative + onay ister).
 * Gizlilik cümleleri kodla doğrulandı (2026-12-14):
 * - analiz/reklam aracı yok; ağa giden tek istek `platform/update.ts` yeni sürüm denetimi (aynı sunucudaki
 *   `version.json`, kişisel veri yok; `?test`/uygulama içinde kapalı);
 * - kayıt yalnız cihazda (`systems/save.ts`, localStorage `of_save_phaser_v1`);
 * - playtest kaydı (`systems/playtest-log.ts`) varsayılan kapalı, açılırsa da cihazda kalır.
 * Saf: Phaser yok. Birim testi about.test.ts.
 */
import type { BuildInfo } from './update-check';

export const ABOUT_NAME = 'OF!İŞ: Survivors';
export const ABOUT_CREDITS = 'OF!İŞ ekibi';
export const ABOUT_SUPPORT = 'github.com/tyro-tech/gameOfis';

export interface AboutSection {
  head: string;
  body: string[];
}

/** derleme kimliğinden okunur sürüm: `abc1234 · 2026-12-14` (bilinmiyorsa "geliştirme") */
export function aboutVersion(b: BuildInfo | null | undefined): string {
  const sha = (b?.sha ?? '').slice(0, 7),
    day = /^\d{4}-\d{2}-\d{2}/.exec(b?.time ?? '')?.[0];
  if (!sha || sha === 'dev' || sha === 'local') return 'geliştirme';
  return day ? `${sha} · ${day}` : sha;
}

export function aboutSections(b: BuildInfo | null | undefined): AboutSection[] {
  return [
    { head: ABOUT_NAME, body: [`Sürüm ${aboutVersion(b)}`] },
    { head: 'Krediler', body: [ABOUT_CREDITS] },
    {
      head: 'Gizlilik',
      body: [
        'Oyun kişisel veri toplamaz; reklam ya da analiz aracı yok.',
        'Kayıt yalnız bu cihazda tutulur.',
        'İnternete giden tek istek yeni sürüm denetimidir; kişisel bilgi içermez.',
      ],
    },
    { head: 'Destek', body: [`Hata ve öneri: ${ABOUT_SUPPORT}`] },
  ];
}
