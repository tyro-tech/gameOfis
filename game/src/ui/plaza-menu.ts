import Phaser from 'phaser';
import { COL, FONT_BODY, FONT_PIX, button } from './theme';
import { frame } from './frames';
import { markModal } from './keys';
import { TapGuard } from './tap-guard';

/**
 * Plaza ana menüsü (T6, Cenk 2026-12-13: "start, option ve quit butonları olmalı ofiş plazada", "türkçe tabi ki").
 * Açılış sekansı biter (ya da atlanır), park son karede (Pınar kamerada, 09:00 yerinde) kalır, yağmur sürer; üç düğme:
 * BAŞLA (birincil, sarı), AYARLAR ve ÇIKIŞ (ikincil, koyu). Dikey yığın alt üçte birde, safe-area içinde, dokunma ≥ 44.
 * Geniş ekranda (PC) Pınar'ın solunda yer varsa yığın o boşlukta ortalanır (figürle çakışmaz); dikey telefonda Pınar
 * ekranın altını kapladığından yığın en altta, yüzün altında. Yerleşim saf (`plazaMenuPlace`, Vitest); çizim
 * `plazaMenu`; ÇIKIŞ kapanamayınca veda kartı `farewellCard`.
 */
export const PLAZA_MENU = {
  /** düğme genişliği (en çok) ve yükseklikleri (mantıksal px; ≥ 44) */
  w: 232,
  hMain: 52,
  h: 46,
  gap: 10,
  /** ekran kenarından (safe-area üstüne) en az pay */
  pad: 16,
  /** figürün yanındaki boşlukta yığının iki yanında istenen pay */
  side: 24,
  /** menü açıldıktan sonra bu kadar ms düğmeler (dokunuş ve Enter) yok sayılır: sekansı atlayan parmak/tuş basmasın */
  armMs: 300,
} as const;

export const PLAZA_LABELS = { start: 'BAŞLA', settings: 'AYARLAR', quit: 'ÇIKIŞ' } as const;
export type PlazaItem = keyof typeof PLAZA_LABELS;
export const PLAZA_ORDER: PlazaItem[] = ['start', 'settings', 'quit'];

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Insets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

/**
 * Düğmelerin merkezleri ve ölçüleri (tam sayı). `fig`: koşan Pınar'ın ekrandaki kutusu (mantıksal px; yoksa yalnız
 * alt orta). Yığının altı `H − safe.bottom − pad`; figürün solunda `w + 2·side` boşluk varsa x o boşluğun ortası.
 */
export function plazaMenuPlace(W: number, H: number, sa: Insets, fig?: Box | null) {
  const P = PLAZA_MENU,
    w = Math.max(160, Math.min(P.w, Math.floor(W - sa.left - sa.right - 2 * P.side))),
    hs = PLAZA_ORDER.map((k) => (k === 'start' ? P.hMain : P.h)),
    total = hs.reduce((a, b) => a + b, 0) + P.gap * (hs.length - 1);
  let x = Math.round(W / 2);
  if (fig && Number.isFinite(fig.x) && fig.x - sa.left >= w + 2 * P.side)
    x = Math.round(sa.left + (fig.x - sa.left) / 2);
  const bottom = Math.round(H - sa.bottom - P.pad);
  let y = bottom - total;
  const ys = hs.map((h) => {
    const c = Math.round(y + h / 2);
    y += h + P.gap;
    return c;
  });
  return { x, w, ys, hs, top: bottom - total, bottom };
}

/** Kurulan menü: kap, düğmeler (sıra `PLAZA_ORDER`). */
export interface PlazaMenu {
  root: Phaser.GameObjects.Container;
  buttons: Record<PlazaItem, Phaser.GameObjects.Container>;
  place: ReturnType<typeof plazaMenuPlace>;
}

/**
 * Menüyü kur ve yumuşakça göster. Dokunuş `TapGuard` ile (açılış kilidi + basış düğmede başlamalı: "Geç ›"i atlatan ya
 * da sekansı geçen parmak düğmeye düşmesin); klavye ↑↓ + Enter `ui/keys.ts` (BAŞLA birincil: Enter odak yokken ona).
 */
export function plazaMenu(
  scene: Phaser.Scene,
  W: number,
  H: number,
  sa: Insets,
  fig: Box | null,
  act: Record<PlazaItem, () => void>,
  now: () => number,
  depth = 30,
): PlazaMenu {
  const place = plazaMenuPlace(W, H, sa, fig),
    guard = new TapGuard(scene, now),
    root = scene.add.container(0, 0).setDepth(depth),
    armAt = now() + PLAZA_MENU.armMs,
    armed = (f: () => void) => () => {
      if (now() >= armAt) f();
    };
  const buttons = {} as Record<PlazaItem, Phaser.GameObjects.Container>;
  PLAZA_ORDER.forEach((k, i) => {
    const b = button(
      scene,
      place.x,
      place.ys[i],
      place.w,
      place.hs[i],
      PLAZA_LABELS[k],
      armed(act[k]),
      k === 'start',
      undefined,
      guard,
    );
    buttons[k] = b;
    root.add(b);
  });
  root.setAlpha(0).setY(8);
  scene.tweens.add({ targets: root, alpha: 1, y: 0, duration: 220, ease: 'Cubic.Out' });
  return { root, buttons, place };
}

/**
 * Veda kartı (ÇIKIŞ kapanamayınca: iOS, tarayıcı izin vermedi, eklenti yok). Ortada kâğıt kart, `line` + küçük
 * "Dokun: menüye dön"; dokunuş (açılıştan 300 ms sonra, her yerde), Enter / Space / Esc kapatır → `onClose`. Modal:
 * arkadaki menü klavyeyle gezilmez.
 */
export function farewellCard(scene: Phaser.Scene, W: number, H: number, line: string, onClose: () => void) {
  const root = scene.add.container(0, 0).setDepth(60);
  const shade = scene.add.rectangle(0, 0, W, H, 0x0d0b14, 0.78).setOrigin(0).setInteractive();
  const cw = Math.min(300, W - 48),
    ch = 128,
    cx = Math.round(W / 2),
    cy = Math.round(H / 2);
  const card = frame(scene, cx, cy, cw, ch, 'paper');
  const t = scene.add
    .text(cx, cy - 14, line, {
      fontFamily: FONT_PIX,
      fontSize: '24px',
      color: COL.paperInk,
      align: 'center',
      wordWrap: { width: cw - 32 },
    })
    .setOrigin(0.5);
  const hint = scene.add
    .text(cx, cy + ch / 2 - 22, 'Dokun: menüye dön', {
      fontFamily: FONT_BODY,
      fontSize: '13px',
      fontStyle: '800',
      color: '#5a5373',
    })
    .setOrigin(0.5);
  root.add([shade, card, t, hint]);
  root.setAlpha(0);
  scene.tweens.add({ targets: root, alpha: 1, duration: 160 });
  const armAt = scene.game.loop.time + 300;
  let done = false;
  const close = () => {
    if (done || scene.game.loop.time < armAt) return;
    done = true;
    root.destroy();
    onClose();
  };
  shade.on('pointerup', close);
  const kb = scene.input.keyboard;
  const key = (e: KeyboardEvent) => {
    if (e.repeat) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') close();
  };
  kb?.on('keydown', key);
  root.once('destroy', () => kb?.off('keydown', key));
  markModal(scene, root);
  return root;
}
