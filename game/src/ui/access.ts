import { ULTI_SIDE_DEFAULT, type UltiSide } from './ulti-place';
import { parseKeyHintMode, type KeyHintMode } from './key-hint-pref';
import { parseSpeed, type Look } from './a11y-look';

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

/**
 * T34A okunurluk tabanı (GAG Basic "okunur varsayılan yazı boyutu"): oyuncunun okuması gereken her metin en az bu
 * kadar mantıksal px (telefonda uiScale 1: CSS px). Süs yazıları (tabela, dekor) hariç; `font-floor.test.ts` tarar.
 */
export const MIN_READ_PX = 12;
/** Büyük yazı katsayısı (Rubik gövde yazısı; docs/ux/layout-system.md §2.5) */
export const BIG_TEXT_K = 1.25;
/** Pixel yazı ızgarası (Pixelify / OF Rakam: 1 em = 8 piksel): pixel yazı yalnız bunun katlarında çizilir. */
export const PIX_GRID = 8;
/** Gövde yazısı boyu (px, tam sayı): Büyük yazıda ×1,25, hiçbir zaman okunurluk tabanının altında değil. */
export const readPx = (px: number, big: boolean) =>
  Math.max(MIN_READ_PX, Math.round(px * (big ? BIG_TEXT_K : 1)));
/**
 * Pixel yazı boyu: 8'in katına yuvarlanır (tam sayı ölçek), Büyük yazıda bir ızgara basamağı iri (16 → 24, 24 → 32).
 * Taban 16 (8 px pixel yazı okunmaz).
 */
export const pixPx = (px: number, big: boolean) =>
  Math.max(2 * PIX_GRID, Math.round(px / PIX_GRID) * PIX_GRID) + (big ? PIX_GRID : 0);

/**
 * HUD pixel yazısı (T34A Büyük yazı HUD'da): kutu yüksekliği `need`'e yetiyorsa bir basamak iri, yetmiyorsa taban
 * (çubuk ve rozet dışına taşmaz). `need`: iri yazının çizilen boyu + 3 px (rakam 5/8 em, harf 7/8 em).
 */
export const hudPixPx = (px: number, big: boolean, boxH: number, need: number) =>
  `${pixPx(px, big && boxH >= need)}px`;
/** saat "88:88" genişliği / yazı boyu (OF Rakam 4×5 rakam; 32 px ≈ 88 px, ui/digit-font.ts) */
export const CLOCK_W_PER_PX = 2.75;
/**
 * HUD saati (pixel): kısa hücrede (< 52) 24, yoksa 32; Büyük yazıda bir basamak iri, ancak "88:88" hücreye ve altındaki
 * gün · kat satırıyla birlikte yüksekliğe sığarsa (saat ile gün satırı çakışmaz).
 */
export function clockPx(cell: { w: number; h: number }, big: boolean) {
  const base = cell.h < 52 ? 24 : 32,
    up = base + PIX_GRID,
    fits = CLOCK_W_PER_PX * up <= cell.w - 4 && 0.75 * up + readPx(12, true) + 4 <= cell.h;
  return `${big && fits ? up : base}px`;
}

/**
 * Balon süresi (T34A, GAG "metin kendi hızında"): Normal / Uzun (×1,5) / Çok uzun (×2). Yalnız sahadaki konuşma
 * balonunun ömrünü çarpar (GameScene.showSay); konuşma kuyruğu ve okuma normu (`systems/speech.ts` READ) aynı.
 * Kayıt: `of_bubble` 'n' / 'l' / 'xl'; yoksa Normal.
 */
export const BUBBLE_STEPS = ['n', 'l', 'xl'] as const;
export type BubbleLen = (typeof BUBBLE_STEPS)[number];
export const BUBBLE_LABEL: Record<BubbleLen, string> = { n: 'Normal', l: 'Uzun', xl: 'Çok uzun' };
export const BUBBLE_MUL: Record<BubbleLen, number> = { n: 1, l: 1.5, xl: 2 };
export const parseBubbleLen = (v: string | null): BubbleLen => (v === 'l' || v === 'xl' ? v : 'n');
/** Basamak listesinde `dir` kadar ilerle (uçlarda durur). */
export function stepBubble(cur: BubbleLen, dir: 1 | -1): BubbleLen {
  const i = BUBBLE_STEPS.indexOf(cur);
  return BUBBLE_STEPS[Math.max(0, Math.min(BUBBLE_STEPS.length - 1, i + dir))];
}

let ultiAutoC: boolean | undefined;
let bubbleC: BubbleLen | undefined;
let ultiSideC: UltiSide | undefined;
let dmgNumsC: boolean | undefined;
let noFlashC: boolean | undefined;
let vfxAlphaC: number | undefined;
let heroTopC: boolean | undefined;
let hcC: boolean | undefined;
let cbC: boolean | undefined;
let speedC: number | undefined;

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
  /** büyük yazı: balonlar, ara sahne metni, kart açıklamaları ve HUD (T34A) ×1,25 */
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
  /** Yüksek kontrast (T34C, varsayılan kapalı): boss halkası, telgraf, kırılabilir kalın + koyu altlık. Önbellekli. */
  get hiContrast() {
    return (hcC ??= read('of_hicon') === '1');
  },
  set hiContrast(v: boolean) {
    hcC = v;
    write('of_hicon', v ? '1' : '0');
  },
  /** Renk körü yardımı (T34C, varsayılan kapalı): renkle ayrılan öğelere biçim/desen (ui/a11y-look.ts). Önbellekli. */
  get cbAid() {
    return (cbC ??= read('of_cbaid') === '1');
  },
  set cbAid(v: boolean) {
    cbC = v;
    write('of_cbaid', v ? '1' : '0');
  },
  /** iki görme anahtarı birlikte (çizim her karede sorar) */
  get look(): Look {
    return { hc: this.hiContrast, cb: this.cbAid };
  },
  /** Oyun hızı ayarı 1 / 0,9 / 0,8 (T34C; koşu çarpanı `runSpeed`, Vaka'da 1). Kayıt `of_speed` '100'/'90'/'80'. */
  get gameSpeed() {
    return (speedC ??= parseSpeed(read('of_speed')));
  },
  set gameSpeed(v: number) {
    speedC = parseSpeed(String(Math.round(v * 100)));
    write('of_speed', String(Math.round(speedC * 100)));
  },
  /** Balon süresi (Normal / Uzun / Çok uzun); her balonda sorulur: önbellekli. */
  get bubbleLen(): BubbleLen {
    return (bubbleC ??= parseBubbleLen(read('of_bubble')));
  },
  set bubbleLen(v: BubbleLen) {
    bubbleC = v;
    write('of_bubble', v);
  },
  /** balon ömrü çarpanı: 1 / 1,5 / 2 */
  get bubbleMul() {
    return BUBBLE_MUL[this.bubbleLen];
  },
  /** yazı boyutu (px), büyük yazı açıksa ölçekli; okunurluk tabanının (12) altına inmez */
  fs(px: number) {
    return `${readPx(px, this.big)}px`;
  },
  /** pixel yazı boyutu (px): 8'in katı, büyük yazıda bir basamak iri */
  pfs(px: number) {
    return `${pixPx(px, this.big)}px`;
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
