/**
 * Geri düğmesi yerleşimi (saf; docs/ux/back-button.md). Tam ekran her alt ekranda (Özlük, Sicil, Personel Dosyası,
 * çay ocağı…) düğme AYNI yerde durur: sol üst, güvenli alanın 12 px içinde ve 8 px aşağısında, 44 px yüksek.
 * Sahne konumu kendi hesaplamaz, buradan okur; içerik düğmenin altından başlar (`backBottom`) ya da yatayda
 * çakışmıyorsa (`backClear`) yanında kalır. Phaser'a dokunmaz (birim testli: back-box.test.ts).
 */
export interface Inset {
  top: number;
  left: number;
}
export interface BackRect {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** dokunma hedefi yüksekliği ve en az genişlik (mantıksal px) */
export const BACK_H = 44,
  BACK_MIN_W = 96,
  /** güvenli alan kenarından uzaklık: yatay / dikey */
  BACK_PAD_X = 12,
  BACK_PAD_Y = 8,
  /** düğme ile içerik arasındaki boşluk */
  BACK_GAP = 8;

/** Düğme yazısı: "‹ " + ad. Ad uzadıkça (Ana menü, Modlar) genişler; "‹ Geri" en dar (96). */
export const backLabel = (name: string) => `‹ ${name}`;

/** Sol üst kutu. `label` düğmede görünen tam yazı (`backLabel`); 9 px/harf + 28 px dolgu, en az 96. */
export function backBox(label: string, sa: Inset): BackRect {
  return {
    x: sa.left + BACK_PAD_X,
    y: sa.top + BACK_PAD_Y,
    w: Math.max(BACK_MIN_W, 28 + 9 * label.length),
    h: BACK_H,
  };
}

/** Düğmenin altı + boşluk: içeriğin tam genişlikte başlayabileceği ilk y. */
export const backBottom = (b: BackRect) => b.y + b.h + BACK_GAP;

/** Düğmenin sağı + boşluk: yanındaki içeriğin başlayabileceği ilk x. */
export const backRight = (b: BackRect) => b.x + b.w + 12;

/** İçerik soldan `left`te başlıyorsa düğmenin sağında mı (yan yana sığar, aşağı itmeye gerek yok). */
export const backClear = (b: BackRect, left: number) => left >= backRight(b);
