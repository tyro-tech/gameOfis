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

/** Efekt saydamlığı basamakları (en yüksek = bugünkü görünüm); oyun her karede sorar. */
export const VFX_ALPHA_STEPS = [1, 0.7, 0.4] as const;
export const parseVfxAlpha = (v: string | null): number => {
  const n = v === null ? 1 : parseInt(v, 10);
  return VFX_ALPHA_STEPS.find((s) => Math.round(s * 100) === n) ?? 1;
};
/** Efekt saydamlığı etiketi: "%100" / "%70" / "%40" (en yüksek = bugünkü görünüm). */
export const vfxAlphaLabel = (a: number) => `%${Math.round(a * 100)}`;
/** Basamak listesinde `dir` kadar ilerle (−1 daha opak, +1 daha saydam; uçlarda durur). */
export function stepVfxAlpha(cur: number, dir: 1 | -1) {
  const i = VFX_ALPHA_STEPS.findIndex((s) => s === cur);
  return VFX_ALPHA_STEPS[Math.max(0, Math.min(VFX_ALPHA_STEPS.length - 1, (i < 0 ? 0 : i) + dir))];
}

/**
 * Ekran sarsıntısı şiddeti (T33, GAG "ekran sarsıntısını azalt"): Kapalı / Hafif (×0,5) / Tam (×1, bugünkü görünüm).
 * Sarsıntı kuralı (`systems/shake-policy.test.ts`) aynen geçerli; bu yalnız kuralın çıktısını çarpar (`platform/screen.ts`).
 * Kayıt: `of_shake` '1' tam (eski değer), '0' kapalı (eski değer), 'h' hafif.
 */
export const SHAKE_STEPS = ['off', 'half', 'full'] as const;
export type ShakeLevel = (typeof SHAKE_STEPS)[number];
export const SHAKE_LABEL: Record<ShakeLevel, string> = { off: 'Kapalı', half: 'Hafif', full: 'Tam' };
export const SHAKE_MUL: Record<ShakeLevel, number> = { off: 0, half: 0.5, full: 1 };
export const parseShakeLevel = (v: string | null): ShakeLevel =>
  v === '0' ? 'off' : v === 'h' ? 'half' : 'full';
const shakeKey = (l: ShakeLevel) => (l === 'off' ? '0' : l === 'half' ? 'h' : '1');
/** Basamak listesinde `dir` kadar ilerle (−1 azalt, +1 artır; uçlarda durur). */
export function stepShake(cur: ShakeLevel, dir: 1 | -1): ShakeLevel {
  const i = SHAKE_STEPS.indexOf(cur);
  return SHAKE_STEPS[Math.max(0, Math.min(SHAKE_STEPS.length - 1, i + dir))];
}

let ultiAutoC: boolean | undefined;
let ultiSideC: UltiSide | undefined;
let dmgNumsC: boolean | undefined;
let noFlashC: boolean | undefined;
let vfxAlphaC: number | undefined;
let heroTopC: boolean | undefined;

export const Access = {
  /** kamera sarsıntısı şiddeti (platform/screen.ts shakeCss): Kapalı / Hafif / Tam */
  get shakeLevel(): ShakeLevel {
    return parseShakeLevel(read('of_shake'));
  },
  set shakeLevel(l: ShakeLevel) {
    write('of_shake', shakeKey(l));
  },
  /** sarsıntı çarpanı: 0 / 0,5 / 1 */
  get shakeMul() {
    return SHAKE_MUL[this.shakeLevel];
  },
  /** kamera sarsıntısı açık mı (Hafif de açık sayılır; sakin kipli görünümler yalnız Kapalı'da) */
  get shake() {
    return this.shakeLevel !== 'off';
  },
  set shake(v: boolean) {
    this.shakeLevel = v ? 'full' : 'off';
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
  /**
   * Hasar sayıları (Erişim/Ekran): açık = bugünkü görünüm (varsayılan). Kapalıyken yalnız vuruş sayıları gizlenir
   * (GameScene.floatText); altın, "TORPİL" gibi bilgi yazıları kalır. Oyun her vuruşta sorar: önbellekli.
   */
  get dmgNums() {
    return (dmgNumsC ??= read('of_dmgnum') !== '0');
  },
  set dmgNums(v: boolean) {
    dmgNumsC = v;
    write('of_dmgnum', v ? '1' : '0');
  },
  /**
   * Yanıp sönmeyi azalt (varsayılan kapalı): beyaz vuruş parlaması, atılan düşman uyarısı, kahraman hasar titremesi,
   * tam ekran renk flaşı, boss girişi şimşeği ve kritik sayı yanıp sönmesi sakinleşir; bilgi kalır (ezilme, sabit renk,
   * zemin şeridi). Her karede sorulur: önbellekli.
   */
  get noFlash() {
    return (noFlashC ??= read('of_noflash') === '1');
  },
  set noFlash(v: boolean) {
    noFlashC = v;
    write('of_noflash', v ? '1' : '0');
  },
  /** Hareket ya da flaş azaltma istendi (sarsıntı kapalı ya da yanıp sönmeyi azalt): sakin kipli görünümler. */
  get calm() {
    return !this.shake || this.noFlash;
  },
  /** Silah efektleri saydamlığı: 1 (varsayılan) / 0,7 / 0,4. Yalnız kahramanın silah efektleri; düşman uyarıları değil. */
  get vfxAlpha() {
    return (vfxAlphaC ??= parseVfxAlpha(read('of_vfxa')));
  },
  set vfxAlpha(v: number) {
    vfxAlphaC = parseVfxAlpha(String(Math.round(v * 100)));
    write('of_vfxa', String(Math.round(vfxAlphaC * 100)));
  },
  /** Kahraman hep üstte (varsayılan kapalı): kahraman efektlerin ve düşmanların üstünde çizilir. */
  get heroTop() {
    return (heroTopC ??= read('of_herotop') === '1');
  },
  set heroTop(v: boolean) {
    heroTopC = v;
    write('of_herotop', v ? '1' : '0');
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
