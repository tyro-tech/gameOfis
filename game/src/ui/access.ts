import { ULTI_SIDE_DEFAULT, type UltiSide } from './ulti-place';
import { parseKeyHintMode, type KeyHintMode } from './key-hint-pref';

/**
 * Erişilebilirlik ve rahatlık ayarları (Ayarlar paneli; docs/ux/playtests/2026-11-30-revision-v1.md L1): ekran sarsıntısı açık/kapalı, yazı boyutu
 * Normal/Büyük. Tarayıcı belleğinde (özel modda varsayılana düşer).
 */
const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* özel mod */
  }
};

let ultiAutoC: boolean | undefined;
let ultiSideC: UltiSide | undefined;
export const Access = {
  /** kamera sarsıntısı (platform/screen.ts shakeCss) */
  get shake() {
    return read('of_shake') !== '0';
  },
  set shake(v: boolean) {
    write('of_shake', v ? '1' : '0');
  },
  /** büyük yazı: balonlar, ara sahne metni, kart açıklamaları ×1,25 */
  get big() {
    return read('of_bigtext') === '1';
  },
  set big(v: boolean) {
    write('of_bigtext', v ? '1' : '0');
  },
  /**
   * Otomatik ulti (docs/ux/ulti-and-choices.md §4): çubuk dolunca kural uygunsa kendiliğinden patlar, düğme gizli.
   * Varsayılan kapalı. Oyun her adımda sorar: localStorage okuması önbellekli.
   */
  get ultiAuto() {
    return (ultiAutoC ??= read('of_ultiauto') === '1');
  },
  set ultiAuto(v: boolean) {
    ultiAutoC = v;
    write('of_ultiauto', v ? '1' : '0');
  },
  /** Ulti düğmesi tarafı (ui/ulti-place.ts): varsayılan sol alt; her kare sorulur, önbellekli. */
  get ultiSide(): UltiSide {
    return (ultiSideC ??= read('of_ultiside') === 'R' ? 'R' : ULTI_SIDE_DEFAULT);
  },
  set ultiSide(v: UltiSide) {
    ultiSideC = v;
    write('of_ultiside', v);
  },
  /** Tuş ipuçları (ui/key-hint-pref.ts): Hep / İlk 3 mesai (varsayılan) / Kapalı */
  get keyHints(): KeyHintMode {
    return parseKeyHintMode(read('of_keyhints'));
  },
  set keyHints(v: KeyHintMode) {
    write('of_keyhints', v);
  },
  /** Kapak: yaka kartı tek dokunuşla okunur (sürükleme gerekmez). Varsayılan kapalı (sürükle). */
  get tapScan() {
    return read('of_tapscan') === '1';
  },
  set tapScan(v: boolean) {
    write('of_tapscan', v ? '1' : '0');
  },
  /** yazı boyutu (px), büyük yazı açıksa ölçekli */
  fs(px: number) {
    return `${Math.round(px * (this.big ? 1.25 : 1))}px`;
  },
};

/** Kayıt yedeği: kayıt → kısa kod (OFIS1:base64) ve geri. Geçersiz kodda null. */
export function exportSave(data: object) {
  const json = JSON.stringify(data);
  return 'OFIS1:' + btoa(String.fromCharCode(...new TextEncoder().encode(json)));
}
export function importSave(code: string): Record<string, unknown> | null {
  try {
    const b64 = code.trim().replace(/^OFIS1:/, ''),
      bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)),
      o = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
    return typeof o.day === 'number' && typeof o.gold === 'number' ? o : null;
  } catch {
    return null;
  }
}
