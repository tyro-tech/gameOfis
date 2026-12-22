/**
 * Arayüz v3 ortak düzenleri (parçalar `ui/kit-parts.ts`): karton dosya + kâğıt yaprak, dosya sekmeleri, karne kaşesi,
 * rakam hücresi, hak düğmesinin üç hâli (alınır / parası yetmez / alınmış). Ekranlar bunu çağırır, kendi kutusunu çizmez.
 */
import Phaser from 'phaser';
import { Access } from './access';
import { KIT, num } from './kit-ink';
import { glyph, panel, stampKey, tag } from './kit-parts';
import { COL, FONT_BODY, FONT_PIX } from './theme';

/** kâğıt üstünde kilitli/sönük yazı (≥ 4,5:1; saydamlıkla soluklaştırma yok) */
export const DIM_INK = '#5a5370';

/** Karton dosya (sert gölge kutunun dışına taşar) */
export const dossier = (scene: Phaser.Scene, x: number, y: number, w: number, h: number) =>
  panel(scene, 'folder', x, y, w + 3, h + 4);

/** Dosyanın içindeki kâğıt yaprak: `x`/`w` dosyanın kutusu, `y0`–`y1` içeriğin üst ve alt sınırı, `rim` karton kenarı */
export const leaf = (scene: Phaser.Scene, x: number, y0: number, w: number, y1: number, rim = 8) =>
  panel(scene, 'paper', x + rim, y0 - 8, w - 2 * rim + 3, y1 - y0 + 17);

export interface TabDef {
  id: string;
  label: string;
  /** yazının sağında çipe ayrılan yer (px) */
  extra?: number;
}

/** Sekme enleri: yazı 14 → 12 px, kalan yer eşit pay; en dar sekme 38 px. */
export function tabWidths(scene: Phaser.Scene, tabs: readonly TabDef[], room: number) {
  const MIN = 38,
    t = scene.add.text(0, 0, '', { fontFamily: FONT_BODY, fontStyle: '800' }).setVisible(false);
  /** `px` boyunda enler; `pad` geniş sekmelerin yazı dışı payı */
  const at = (px: number) => {
    const ws = tabs.map((n) => t.setFontSize(px).setText(n.label).width + (n.extra ?? 0));
    // kısa sekmeler tabana oturur, kalan pay ötekilere bölünür
    let pad = (room - ws.reduce((a, v) => a + v, 0)) / tabs.length;
    for (let k = 0; k < 3; k++) {
      const wide = ws.filter((v) => v + pad >= MIN);
      pad =
        (room - MIN * (tabs.length - wide.length) - wide.reduce((a, v) => a + v, 0)) /
        Math.max(1, wide.length);
    }
    return { w: ws.map((v) => Math.max(MIN, v + pad)), px, pad };
  };
  let lay = at(14);
  for (let px = 13; lay.pad < 14 && px >= 12; px--) lay = at(px);
  t.destroy();
  return lay;
}

/** görünür sekme yüksekliği (dokunma alanı 44) */
const TAB_H = 38;

/**
 * Dosya sekmeleri: açık olan sarı kenarlı, 4 px yüksek ve altındaki kâğıtla birleşik; ötekiler kartonun renginde, yaprağın
 * arkasında. Yer: `y` yaprağın üst kenarı. Çağıran sırayla ekler: `off` · yaprak · `on` · `top`. `paint(i)` seçiliyi değiştirir.
 */
export function tabStrip(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  defs: readonly TabDef[],
  pick: (i: number) => void,
) {
  const lay = tabWidths(scene, defs, w),
    ov = lay.px <= 12 ? 1.5 : -1, // dar ekranda komşu sekmeler konturu paylaşır (yazıya yer kalır)
    off = scene.add.container(0, 0),
    on = scene.add.container(0, 0),
    top = scene.add.container(0, 0);
  let l = x;
  const items = defs.map((d, i) => {
    const tw = lay.w[i],
      cx = Math.round(l + tw / 2),
      face = (k: string, up: number) =>
        panel(scene, k, l - ov, y - TAB_H + 3 - up, tw + 2 * ov, TAB_H + up + 1),
      faceOn = face('tab_on', 4),
      faceOff = face('tab_off', 0),
      box = { x: Math.round(l), y: y - 44 + 3, w: Math.round(tw), h: 44 },
      hit = scene.add
        .rectangle(box.x, box.y, box.w, box.h, 0xffffff, 0.001)
        .setOrigin(0)
        .setInteractive({ useHandCursor: true })
        .setName(`tab:${d.id}`),
      text = scene.add
        .text(cx - (d.extra ?? 0) / 2, 0, d.label, {
          fontFamily: FONT_BODY,
          fontSize: `${lay.px}px`,
          fontStyle: '800',
          color: COL.paperInk,
        })
        .setOrigin(0.5);
    l += tw;
    hit.on('pointerup', () => pick(i));
    on.add(faceOn);
    off.add(faceOff);
    top.add([hit, text]);
    return { id: d.id, box, hit, text, faceOn, faceOff };
  });
  const paint = (sel: number) =>
    items.forEach((it, i) => {
      const s = i === sel;
      it.faceOn.setVisible(s);
      it.faceOff.setVisible(!s);
      it.text.setY(y - TAB_H / 2 + (s ? 3 : 5));
    });
  return { off, on, top, items, paint };
}

/**
 * Karne kaşesi (ONAYLANDI yeşil / REDDEDİLDİ kırmızı): kart açılınca bir kez çakar (sakin modda durur). Merkez (x, y);
 * `room` sığacağı en.
 */
export function verdict(scene: Phaser.Scene, x: number, y: number, label: string, good: boolean, room = 150) {
  const col = good ? KIT.good : KIT.red;
  let px = 20;
  const wide = (p: number) => scene.textures.get(stampKey(scene, label, col, p)).getSourceImage().width;
  while (px > 14 && wide(px) > room) px--;
  const im = scene.add.image(x, y, stampKey(scene, label, col, px)).setName('verdict');
  if (!Access.noFlash) {
    im.setScale(1.7).setAlpha(0);
    scene.tweens.add({ targets: im, scale: 1, alpha: 1, duration: 140, delay: 120, ease: 'Quad.easeIn' });
  }
  return im;
}

/** Hak düğmesinin hâli: alınır · parası yetmez · alınmış/tavan · kilitli */
export type DealState = 'buy' | 'poor' | 'done' | 'locked';
/** hücre tonu: alınmış nane, yetmeyen ve kilitli kum, alınır beyaz (biçim farkı `dealFace`'te) */
const DEAL_TINT: Record<DealState, string> = {
  buy: '#ffffff',
  poor: '#efe6d2',
  done: '#d6f0dc',
  locked: '#e6dcc6',
};

/** Hak satırının zemini: form hücresi, hâle göre ton */
export function dealRow(scene: Phaser.Scene, st: DealState, x: number, y: number, w: number, h: number) {
  const p = panel(scene, 'row', x, y, w, h);
  if (p instanceof Phaser.GameObjects.NineSlice) p.setTint(num(DEAL_TINT[st]));
  else p.setFillStyle(num(DEAL_TINT[st]));
  return p;
}

/**
 * Fiyat yüzü (merkez cx, cy): alınır = kabarık sarı düğme + fiyat · yetmez = çökük, kesik çerçeveli kutu + kırmızı fiyat ·
 * alınmış = yeşil kaşe (düğme değil). Etkileşimi çağıran ekler. Dönen: `[zemin, yazı]`.
 */
export function dealFace(
  scene: Phaser.Scene,
  st: Exclude<DealState, 'locked'>,
  cx: number,
  cy: number,
  w: number,
  h: number,
  label: string,
): [Phaser.GameObjects.NineSlice | Phaser.GameObjects.Rectangle, Phaser.GameObjects.GameObject] {
  const x = Math.round(cx - w / 2),
    y = Math.round(cy - h / 2),
    price = (color: string, dy = 0) =>
      scene.add
        .text(cx, cy + dy, label, { fontFamily: FONT_PIX, fontSize: '16px', fontStyle: '800', color })
        .setOrigin(0.5);
  if (st === 'done') {
    const bg = scene.add.rectangle(cx, cy, w, h, 0xffffff, 0.001);
    return [bg, scene.add.image(cx, cy, stampKey(scene, label, KIT.good, 13))];
  }
  if (st === 'buy') return [panel(scene, 'btn', x, y, w, h).setData('kit', 'btn'), price(COL.paperInk, -2)];
  const bg = tag(scene, x, y + 2, w - 4, h - 6, '#e3d9c2');
  return [bg, price(KIT.bad, -1).setX(cx - 2)];
}

/** Seviye kutucukları (dolu sarı, boş kâğıt; mürekkep kontur) */
export function pips(
  scene: Phaser.Scene,
  x: number,
  y: number,
  have: number,
  max: number,
  size: number,
  step: number,
  col: string = KIT.yellow,
) {
  const g = scene.add.graphics();
  for (let k = 0; k < max; k++) {
    g.fillStyle(num(KIT.ink), 1).fillRect(x + k * step, y, size, size);
    g.fillStyle(num(k < have ? col : KIT.paperSh), 1).fillRect(x + k * step + 1, y + 1, size - 2, size - 2);
  }
  return g;
}

/** Karnenin rakamı: başlık + değer */
export interface Figure {
  k: string;
  v: string;
}
/**
 * "Ne kazandın" hücresi: solda büyük kazanç (32 px, yeşil), sağda en çok üç küçük rakam. Dönen `val` sayarak artabilir.
 * Koordinat sol üst; nesneler sırayla eklenir.
 */
export function earnBox(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  big: Figure & { color?: string },
  side: readonly Figure[],
  o: { good?: boolean; bigShare?: number } = {},
) {
  const h = 66,
    cell = panel(scene, 'row', x, y, w, h),
    cap = (cx: number, s: string) =>
      scene.add.text(cx, y + 9, s, {
        fontFamily: FONT_BODY,
        fontSize: '12px',
        fontStyle: '700',
        color: KIT.soft,
      }),
    objs: Phaser.GameObjects.GameObject[] = [cell],
    lw = Math.round(w * (o.bigShare ?? (side.length > 2 ? 0.4 : 0.42))),
    sw = (w - lw) / Math.max(1, side.length);
  if (cell instanceof Phaser.GameObjects.NineSlice)
    cell.setTint(num(o.good === false ? '#fff3cf' : '#dff5e2'));
  const val = scene.add.text(x + 12, y + 25, big.v, {
    fontFamily: FONT_PIX,
    fontSize: '32px',
    color: big.color ?? KIT.good,
  });
  if (val.width > lw - 18) val.setFontSize(24).setY(y + 29);
  objs.push(cap(x + 12, big.k), val);
  side.forEach((s, i) => {
    const sx = x + lw + i * sw,
      v = scene.add.text(sx + 10, y + 27, s.v, {
        fontFamily: FONT_PIX,
        fontSize: '24px',
        color: COL.paperInk,
      });
    if (v.width > sw - 14) v.setFontSize(16).setY(y + 32);
    objs.push(scene.add.rectangle(sx, y + 10, 1, h - 20, num('#a9b8a4')).setOrigin(0), cap(sx + 10, s.k), v);
  });
  return { objs, h, val };
}

/** "Neden bitti" satırı: pembe hücre, solda etiket, sağda sebep */
export function causeRow(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  label: string,
  name: string,
  px = 14,
) {
  const h = 32;
  return {
    h,
    objs: [
      panel(scene, 'row_red', x, y, w, h),
      scene.add
        .text(x + 12, y + h / 2, label, {
          fontFamily: FONT_BODY,
          fontSize: '12px',
          fontStyle: '700',
          color: KIT.soft,
        })
        .setOrigin(0, 0.5),
      scene.add
        .text(x + w - 12, y + h / 2, name, {
          fontFamily: FONT_BODY,
          fontSize: `${px}px`,
          fontStyle: '800',
          color: KIT.bad,
        })
        .setOrigin(1, 0.5),
    ] as Phaser.GameObjects.GameObject[],
  };
}

/** "Sıradaki adım" hücresi: sarı not, solda ok; `extra` metnin altında ek yer (hedef çubuğu). Merkezsiz, sol üst. */
export function nextRow(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  text: string,
  px = 13,
  extra = 0,
  max = 3,
) {
  const t = scene.add.text(x + 32, y + 8, text, {
      fontFamily: FONT_BODY,
      fontSize: `${px}px`,
      fontStyle: '800',
      color: COL.paperInk,
      wordWrap: { width: w - 44 },
      maxLines: max,
      lineSpacing: 1,
    }),
    h = Math.ceil(t.height) + 16 + extra,
    cell = panel(scene, 'row', x, y, w, h);
  if (cell instanceof Phaser.GameObjects.NineSlice) cell.setTint(num('#ffedaa'));
  return {
    h,
    text: t,
    objs: [
      cell,
      glyph(scene, 'next', x + 17, y + 8 + Math.min(17, t.height) / 2, KIT.ink, 1.5),
      t,
    ] as Phaser.GameObjects.GameObject[],
  };
}

/** Silah/güçlendirme ikon hücresi (merkez) */
export const iconCell = (scene: Phaser.Scene, cx: number, cy: number, size: number) =>
  panel(scene, 'row', cx, cy, size, size).setOrigin(0.5);

/** Kapalı düğme görünümü (merkez): gri yüz, koyu gri yazı; etkileşim yok. `list` düzeni `button()` ile aynı. */
export function offFace(scene: Phaser.Scene, cx: number, cy: number, w: number, h: number, label: string) {
  return scene.add.container(cx, cy, [
    panel(scene, 'btn_off', 0, 0, w, h).setOrigin(0.5),
    scene.add
      .text(-2, -2, label, {
        fontFamily: FONT_BODY,
        fontSize: '16px',
        fontStyle: '800',
        color: '#3b3646',
      })
      .setOrigin(0.5),
  ]);
}
