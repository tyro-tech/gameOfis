/**
 * Hayatta kalma aracı HUD'u (FS2; mantık systems/survival.ts `survView`, saf ve testli):
 * - Pınar (shield): can çubuğunun hemen üstünde 3 px buz mavisi kalkan şeridi; boşken koyu, kırılınca kısa beyaz parlama.
 * - Hüseyin (ward): can çubuğunun sağında 16 px tutanak ikonu; beklerken soluk, alttan renklenerek dolar, hazırken tam
 *   renk ve hafif nabız.
 * - Nuri (leech): can çubuğunun sağında küçük pembe "+N" (saniyede bir, 1,2 sn; floatText yerine).
 * - Hale (defer, FS3): bekleyen borç can çubuğunun içinde, kırmızı dolgunun sağ ucunda lavanta dilim (canın o kadarı
 *   yavaşça düşecek; yarısı silinir); üstünde 1 px açık lavanta çizgi. Yuva istemez, çubuk kısalmaz.
 * Telefon/tablet şeridinde yuva can çubuğunun dışında (bilet sütununa dek boşluk var); masaüstü köşe kümesinde can
 * çubuğu `SLOT_W` kadar kısalır (`survSlotW`). Metin yok: yalnız şerit, ikon ve sayı (onaydan bağımsız).
 */
import Phaser from 'phaser';
import { survOf, survView, type SurvHost } from '../systems/survival';
import { FONT_BODY, FONT_PIX } from './theme';
import { Access } from './access';

/** ikon / sayı yuvası: 6 boşluk + 20 içerik */
export const SLOT_W = 26;
const ICON = 16;

/** Can çubuğunun sağında yuva isteyen araç mı (ward, leech): masaüstünde çubuk bu kadar kısalır. */
export const survSlotW = (persona: string) => {
  const k = survOf(persona)?.k;
  return k === 'ward' || k === 'leech' ? SLOT_W : 0;
};

/** 8×8 tutanak: '#' kenar (araç rengi), '+' kâğıt, '=' satır, 'o' mühür */
const DOC = ['######..', '#++++##.', '#+==+++#', '#++++++#', '#+===++#', '#++++++#', '#+==+oo#', '########'];
const LIT: Record<string, number> = { '+': 0xf4f0e6, '=': 0x8a8070, o: 0xd63a52 };
const DIM: Record<string, number> = { '#': 0x6a6284, '+': 0x3a3450, '=': 0x4f4868, o: 0x4f4868 };

interface Bar {
  /** can çubuğunun dış dikdörtgeni (çerçeve dahil) */
  x: number;
  y: number;
  w: number;
  h: number;
  /** kalkan şeridinin üst kenarı (F6Q telefon: `hpBlock`); yoksa çubuğun 4 px üstü */
  lineY?: number;
}

/**
 * HUD öğelerini kurar; her karede çağrılacak güncelleyiciyi döner (araç yoksa null).
 * `bar`: can çubuğunun dış dikdörtgeni; yuva (ward/leech) çubuğun sağ kenarından 6 px sonra başlar.
 */
export function buildSurvHud(scene: Phaser.Scene, g: SurvHost, bar: Bar): (() => void) | null {
  const v0 = survView(g);
  if (!v0) return null;
  const sx = bar.x + bar.w + 6,
    cy = bar.y + bar.h / 2;
  if (v0.k === 'shield') {
    const y = bar.lineY ?? bar.y - 4,
      bg = scene.add.rectangle(bar.x, y, bar.w, 3, 0x0b1a24, 0.9).setOrigin(0),
      fill = scene.add.rectangle(bar.x, y, 0, 3, v0.c).setOrigin(0);
    let last = v0.f,
      flashUntil = 0;
    return () => {
      const v = survView(g);
      if (v?.k !== 'shield') return;
      if (last > 0 && v.f <= 0) flashUntil = scene.time.now + 220; // kırıldı
      last = v.f;
      fill.width = Math.round(bar.w * v.f);
      bg.setFillStyle(scene.time.now < flashUntil ? (Access.noFlash ? 0x8fa3bd : 0xffffff) : 0x0b1a24, 0.9);
    };
  }
  if (v0.k === 'defer') {
    // iç dolgu: çerçeve 1 px (UIScene: hp dikdörtgeni x+1, y+1, w−2, h−2)
    const ix = bar.x + 1,
      iy = bar.y + 1,
      iw = bar.w - 2,
      ih = bar.h - 2,
      dim = scene.add.rectangle(ix, iy, 0, ih, v0.c, 0.85).setOrigin(0),
      top = scene.add.rectangle(ix, iy, 0, 1, 0xf2ecff, 0.9).setOrigin(0);
    return () => {
      const v = survView(g);
      if (v?.k !== 'defer') return;
      const w = Math.round(iw * Math.min(v.f, v.hp)),
        x = ix + Math.round(iw * v.hp) - w;
      dim.setPosition(x, iy).width = w;
      top.setPosition(x, iy).width = w;
    };
  }
  if (v0.k === 'ward') {
    const gr = scene.add.graphics(),
      x = sx,
      y = Math.round(cy - ICON / 2);
    let drawn = -1;
    return () => {
      const v = survView(g);
      if (v?.k !== 'ward') return;
      // dolum 8 satıra nicelenir: yalnız değişince yeniden çizilir
      const lit = v.ready ? 8 : Math.floor(v.f * 8);
      if (lit !== drawn) {
        drawn = lit;
        gr.clear();
        DOC.forEach((row, j) =>
          [...row].forEach((ch, i) => {
            if (ch === '.') return;
            const on = j >= 8 - lit,
              col = on ? (ch === '#' ? v.c : LIT[ch]) : DIM[ch];
            gr.fillStyle(col, 1).fillRect(x + i * 2, y + j * 2, 2, 2);
          }),
        );
      }
      gr.setAlpha(v.ready ? 0.8 + 0.2 * Math.sin(scene.time.now / 160) : 1);
    };
  }
  const t = scene.add
    .text(sx, cy, '', {
      fontFamily: FONT_PIX,
      fontSize: '16px',
      color: '#ffffff',
      stroke: '#000',
      strokeThickness: 3,
    })
    .setColor(`#${v0.c.toString(16).padStart(6, '0')}`)
    .setOrigin(0, 0.5);
  return () => {
    const v = survView(g);
    if (v?.k !== 'leech') return;
    const s = v.n > 0 ? `+${v.n}` : '';
    if (t.text !== s) {
      t.setText(s);
      // yuvaya sığmazsa (çok basamak) küçük gövde yazısı
      if (t.width > SLOT_W - 6) t.setFontFamily(FONT_BODY).setFontStyle('800').setFontSize(12);
    }
    t.setAlpha(v.a);
  };
}
