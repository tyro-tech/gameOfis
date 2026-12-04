import Phaser from 'phaser';
import { intersectBox, worldRectToBox, type Box } from './clip-box';

/**
 * Kırpma (Phaser 4, ADR 0020). v3'teki `setMask(createGeometryMask())` WebGL'de artık çalışmıyor (yalnız uyarı basar,
 * nesne kırpılmadan çizilir). İki yol:
 *
 * - `clipRect`: dikdörtgen (kaydırma listesi, Title karakter şeridi). Kabın bir render adımı çizim bağlamını kopyalar ve
 *   GL makas kutusunu (scissor) daraltır: ek framebuffer yok, maliyet bir batch bölünmesi.
 * - `clipShape`: eğik şekil (VS ve HeroIntro büstü). Mask filtresi (dış filtre = kamera uzayı, v3 geometri maskesiyle
 *   aynı anlam). Nesne her karede bir framebuffer'a çizilir: yalnız kısa giriş kartlarında kullan.
 *
 * Canvas yedeğinde (WebGL yok) v3'ün geometri maskesi hâlâ çalışır: ikisi de ona düşer.
 */

type Ctx = Phaser.Renderer.WebGL.DrawingContext & {
  height: number;
  useCanvas: boolean;
  state: { scissor: { box: number[] } };
};
type StepObj = Phaser.GameObjects.GameObject & {
  addRenderStep: (fn: unknown, index?: number) => unknown;
  renderWebGLStep: (...a: unknown[]) => void;
};

function isWebGL(scene: Phaser.Scene) {
  return scene.sys.game.renderer.type === Phaser.WEBGL;
}

function geometryMask(scene: Phaser.Scene, draw: (g: Phaser.GameObjects.Graphics) => void) {
  const g = scene.make.graphics({}, false);
  draw(g.fillStyle(0xffffff));
  return g.createGeometryMask();
}

/**
 * Nesneyi (genelde Container) sahne koordinatındaki sabit dikdörtgenle kırp. Dikdörtgen nesneyle birlikte kaymaz
 * (v3 maskesi gibi dünyaya sabit): kaydırılan içerik pencerenin içinde kalır.
 */
export function clipRect<T extends Phaser.GameObjects.GameObject>(
  obj: T,
  x: number,
  y: number,
  w: number,
  h: number,
): T {
  const scene = obj.scene;
  if (!isWebGL(scene)) {
    (obj as unknown as Phaser.GameObjects.Components.Mask).setMask(
      geometryMask(scene, (g) => g.fillRect(x, y, w, h)),
    );
    return obj;
  }
  const rect: Box = { x, y, w, h };
  (obj as unknown as StepObj).addRenderStep(
    (
      renderer: unknown,
      go: StepObj,
      dc: Ctx,
      parentMatrix: unknown,
      renderStep = 0,
      displayList?: unknown,
      displayListIndex?: number,
    ) => {
      const cam = dc.camera as Phaser.Cameras.Scene2D.Camera,
        ctx = dc.getClone() as Ctx,
        [bx, by, bw, bh] = ctx.state.scissor.box,
        cur: Box = { x: bx, y: ctx.height - by - bh, w: bw, h: bh }, // GL (alt orijin) → sol üst
        box = intersectBox(cur, worldRectToBox(cam.getViewMatrix(!dc.useCanvas), rect));
      ctx.setScissorEnable(true);
      ctx.setScissorBox(box.x, box.y, box.w, box.h);
      ctx.use();
      go.renderWebGLStep(renderer, go, ctx, parentMatrix, renderStep + 1, displayList, displayListIndex);
      ctx.release();
    },
    0,
  );
  return obj;
}

/**
 * Nesneyi sahne koordinatında bir şekille kırp (`draw` beyaz doldurur). Dış Mask filtresi: maske kamera uzayında,
 * nesne kayarken maske yerinde kalır (v3 geometri maskesi gibi). Şekil sabitse dokusu bir kez çizilir.
 */
export function clipShape<T extends Phaser.GameObjects.GameObject>(
  obj: T,
  draw: (g: Phaser.GameObjects.Graphics) => void,
): T {
  const scene = obj.scene;
  if (!isWebGL(scene)) {
    (obj as unknown as Phaser.GameObjects.Components.Mask).setMask(geometryMask(scene, draw));
    return obj;
  }
  const g = scene.make.graphics({}, false);
  draw(g.fillStyle(0xffffff));
  const f = obj as unknown as Phaser.GameObjects.Components.Filters;
  f.enableFilters();
  // şekil ve kamera sabit: maske dokusu ilk karede bir kez çizilir (her kare yeniden çizmesin)
  f.filters!.external.addMask(g).autoUpdate = false;
  obj.once(Phaser.GameObjects.Events.DESTROY, () => g.destroy());
  return obj;
}
