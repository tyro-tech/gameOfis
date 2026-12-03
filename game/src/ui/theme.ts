import { frame, pressable } from './frames';
import { confirmable, focusable } from './keys';
import type { TapGuard } from './tap-guard';

export const COL = {
  bg: 0x29233a,
  panel: 0x1e1a2b,
  ink: '#f5f1ff',
  muted: '#a79fbd',
  postit: '#ffd84d',
  postitN: 0xffd84d,
  paper: 0xf4f0e6,
  paperInk: '#1b1724',
  mint: '#5be0a3',
  blue: 0x8fb8ff,
  alarm: '#ff5d73',
};
/**
 * Pixel yazı: harfler Pixelify Sans, rakamlar, ":" ve "₺" Tiny5 ("OF Rakam", main.ts'te unicode-range ile yalnız 0–9, ":" ve ₺).
 * Denetim 2026-11-30: Pixelify'da 5 ile S, 2 ile Z birebir aynı ("07:0S", "₺S20"); saat/prim/sayaç okunmuyordu.
 */
export const FONT_PIX = '"OF Rakam", "Pixelify Sans", monospace';
export const FONT_BODY = 'Rubik, system-ui, sans-serif';
/**
 * VHS / sistem satırı (Faz 3 R23, K8): VT323 (`@fontsource/vt323`, OFL). Yalnız VHS mola etiketleri ve Bedo/sistem
 * satırları; HUD'a girmez. Tam sayı 16/32 px. ₺ VT323'te yok: "OF Rakam"a (Tiny5) düşer. BootScene yalnız latin alt
 * kümesini (~18 KB) beklemeden önyükler; Türkçe harfli (ğ ş İ) bir sistem satırı eklenirse latin-ext'i de önyükle
 * (Phaser metni font geç gelirse yeniden çizilmez).
 */
export const FONT_VHS = 'VT323, "OF Rakam", monospace';

/**
 * Dokunmatik buton: pixel çerçeve (ui/frames.ts; ana = sarı post-it, ikincil = koyu) + metin, pointerup ile
 * tetiklenir, basınca hafif küçülür. `guard` verilirse dokunuş `ui/tap-guard.ts` kuralıyla (açılış kilidi + basış
 * düğmede başlamalı); verilmezse eski davranış.
 */
export function button(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  onTap: () => void,
  /** true: sarı ana düğme · false: koyu ikincil · 'danger': koyu kırmızı ana düğme (Fazla Mesai'ye başla) */
  primary: boolean | 'danger' = true,
  /** solda pixel ikon (ui/icons.ts ICONS anahtarı) */
  icon?: string,
  /** seçmeli dokunuş koruması (ara sahne, diyalog seçimi) */
  guard?: TapGuard,
) {
  const c = scene.add.container(x, y);
  const danger = primary === 'danger';
  const bg = frame(scene, 0, 0, w, h, danger ? 'danger' : primary ? 'btn' : 'btn2');
  const t = scene.add
    .text(0, 0, label, {
      fontFamily: FONT_BODY,
      fontSize: '16px',
      fontStyle: '800',
      color: danger ? '#ffe9ec' : primary ? COL.paperInk : COL.ink,
    })
    .setOrigin(0.5, 0.56); // alt gölge payı: yazı optik ortada
  c.add([bg, t]);
  if (icon && scene.textures.exists(`ic_${icon}`)) {
    // ikon + yazı birlikte ortalanır; yazı değişince `relabel` yeniden ortalar
    const im = scene.add.image(0, -1, `ic_${icon}`),
      gap = 6;
    const lay = () => {
      const tw = im.width + gap + t.width;
      im.setX(-tw / 2 + im.width / 2);
      t.setX(-tw / 2 + im.width + gap + t.width / 2);
    };
    lay();
    c.add(im);
    c.setData('relabel', (s: string) => {
      t.setText(s);
      lay();
    });
  } else c.setData('relabel', (s: string) => t.setText(s));
  bg.setInteractive({ useHandCursor: true });
  if (guard) guard.add(bg, onTap);
  else bg.on('pointerup', onTap);
  pressable(c, bg);
  if (primary) confirmable(scene, c, onTap); // PC: Enter / Space (ui/keys.ts)
  focusable(scene, bg, onTap, { box: c, id: `btn:${label}` }); // PC: oklarla gezilir
  return c;
}
