import type Phaser from 'phaser';

/**
 * Cihaz pikseli adımlı kamera (Cenk 2026-12-02: "telefonda karakter kaskal"). Kök neden: `roundPixels` açık kamera
 * kaydırmayı ve her sprite'ın konumunu tam dünya birimine (Math.floor) yuvarlıyordu; zoom 4'te dünya 4 cihaz pikseli
 * adımla kayıyor, yavaş yürüyüşte tıkırdıyordu. Şimdi:
 *
 * - kaydırma ve kahraman 1/zoom ızgarasında (1 cihaz pikseli) ilerler, kahraman ekranda sabit kalır;
 * - her sprite dörtgeni yine bütün cihaz pikseline oturur (`installPixelRounding`, Phaser 4 nesne başına köşe
 *   yuvarlaması): tam sayı ölçek, yumuşatma yok, yarım piksel bulanıklığı yok.
 *
 * Zoom tam ya da yarım basamak (2,5: ara kamera) değilse Phaser'ın kendi davranışı (yuvarlama yok) sürer.
 */

/**
 * Izgaraya oturan zoom: tam sayı ya da yarım basamak. Yarımda sanat pikseli 2 ve 3 cihaz pikseli sırayla çizilir; konum
 * cihaz pikselinde kaldığı için bu dizi nesneyle birlikte kayar, yürürken titremez.
 */
export const onGrid = (z: number) => z > 0 && Number.isInteger(z * 2);

/** v'yi 1/zoom ızgarasına yuvarla (cihaz pikseli). Zoom geçersizse ya da v sonlu değilse dokunmaz. */
export function snapDev(v: number, zoom: number) {
  if (!(zoom > 0) || !Number.isFinite(v)) return v;
  return Math.round(v * zoom) / zoom;
}

/**
 * Izgaraya oturan nesnelerin köşeleri tam .5'e düşmesin diye kaydırmaya eklenen küçük pay (cihaz pikseli). Tek zoom
 * (3, 5) ve tek genişlikte köşe hesabı x,5 ± kayan nokta hatası çıkar; Phaser'ın Math.round'u kareden kareye
 * bir aşağı bir yukarı yuvarlar (1 px titreme). Pay bu hatadan çok büyük, gözle görülmeyecek kadar küçük.
 */
const BIAS = 1e-3;

/**
 * Kamera kaydırması (dünya birimi): bakılan nokta (`scroll + origin`, Phaser'ın takip hedefi) ızgaraya oturur; böylece
 * ızgaradaki kahramanın ekran konumu kareden kareye aynı kalır. Kendi çıktısına uygulanınca değişmez (kayma yok).
 */
export function snapScroll(scroll: number, origin: number, zoom: number) {
  if (!(zoom > 0) || !Number.isFinite(scroll) || !Number.isFinite(origin)) return scroll;
  return snapDev(scroll + origin, zoom) - origin - BIAS / zoom;
}

/** Sahnenin ana kamera zoom'u (kamerasız test sahnesinde 0: `snapDev` dokunmaz). */
export function camZoom(s: { cameras?: { main?: { zoom: number } } }) {
  return s.cameras?.main?.zoom ?? 0;
}

type Cam = Phaser.Cameras.Scene2D.Camera & { __devSnap?: boolean };

/**
 * Phaser 4 köşe yuvarlama kuralı (ADR 0020). v3'te kamera (`renderRoundPixels`) zoom tam sayıyken her dörtgeni cihaz
 * pikseline otururdu; v4'te karar nesne başına (`GameObject#willRoundVertices`) ve varsayılan `safeAuto` yalnız
 * ölçeksiz matriste yuvarlar: zoom'lu dünya ve arayüz kamerasında hiçbir şey yuvarlanmaz (titreme, yarım piksel).
 * Bizim kural v3'ün davranışı: kamera `roundPixels` açık ve zoom tam sayı (iki eksende aynı) ise yuvarla; yalnız
 * dönen nesne (ya da dönen kabın içindeki) yuvarlanmaz: köşeleri ayrı ayrı yuvarlanınca şekli titrer (PS1 görünümü).
 */
export function roundsVertices(
  roundPixels: boolean,
  zoomX: number,
  zoomY: number,
  onlyTranslated: boolean,
  rotated: boolean,
  /** dünya kamerası (`devicePixelCamera`): yarım basamak da ızgarada; arayüz ölçeği yalnız tam sayıda */
  half = false,
) {
  if (!roundPixels) return false;
  if (onlyTranslated) return true;
  return !rotated && zoomX === zoomY && zoomX > 0 && (half ? onGrid(zoomX) : Number.isInteger(zoomX));
}

type RoundObj = {
  vertexRoundMode: string;
  rotation?: number;
  parentContainer?: { rotation?: number; parentContainer?: unknown } | null;
};
/** nesne ya da kaplarından biri dönmüş mü */
export function isRotated(o: RoundObj) {
  if (o.rotation) return true;
  for (let p = o.parentContainer; p; p = p.parentContainer as RoundObj['parentContainer'])
    if (p.rotation) return true;
  return false;
}

/**
 * Kuralı tüm oyun nesnelerine bir kez kur (main.ts, oyundan önce). Yalnız varsayılan kipteki (`safeAuto`) nesneler;
 * elle `setVertexRoundMode` verilmiş nesne Phaser'ın kuralıyla kalır.
 */
export function installPixelRounding(proto: { willRoundVertices: (c: never, t: boolean) => boolean }) {
  const orig = proto.willRoundVertices;
  proto.willRoundVertices = function (
    this: RoundObj,
    camera: Phaser.Cameras.Scene2D.Camera,
    onlyTranslated: boolean,
  ) {
    if (this.vertexRoundMode !== 'safeAuto') return orig.call(this, camera as never, onlyTranslated);
    // cihaz pikseli kamerası (startFollow roundPixels'i false yapar) her zaman kurala girer
    const dev = !!(camera as Cam).__devSnap,
      rp = camera.roundPixels || dev;
    return roundsVertices(rp, camera.zoomX, camera.zoomY, onlyTranslated, isRotated(this), dev);
  };
}

/**
 * Ana kameraya kur (sahne her açılışta çağırabilir; aynı kameraya ikinci kez sarmaz). v4'te kamera kaydırmayı
 * yuvarlamaz (v3 `roundPixels` ile Math.floor ederdi); kaydırma burada 1/zoom ızgarasına oturur, köşeler
 * `installPixelRounding` ile cihaz pikseline.
 */
export function devicePixelCamera(cam: Phaser.Cameras.Scene2D.Camera) {
  const c = cam as Cam;
  if (c.__devSnap) return;
  c.__devSnap = true;
  const pre = c.preRender;
  c.preRender = function (this: Cam) {
    pre.call(this);
    const z = this.zoomX;
    if (!(onGrid(z) && z === this.zoomY)) return;
    const ox = this.width * this.originX,
      oy = this.height * this.originY,
      sx = snapScroll(this.scrollX, ox, z),
      sy = snapScroll(this.scrollY, oy, z);
    if (sx === this.scrollX && sy === this.scrollY) return;
    this.scrollX = sx;
    this.scrollY = sy;
    // v4 kaydırmayı görünüm matrisine preRender içinde gömer: ızgaradaki kaydırmayla matrisi yeniden kur
    // (Camera.preRender'ın "Regular camera" dalı + sarsıntı ofseti; filtre kamerası bu yolu kullanmaz)
    const self = this as unknown as {
      matrix: Phaser.GameObjects.Components.TransformMatrix;
      matrixExternal: Phaser.GameObjects.Components.TransformMatrix;
      matrixCombined: Phaser.GameObjects.Components.TransformMatrix;
      isObjectInversion?: boolean;
      shakeEffect: { isRunning: boolean; _offsetX: number; _offsetY: number };
    };
    if (self.isObjectInversion) return;
    const m = self.matrix;
    m.applyITRS(ox, oy, (this as unknown as { rotation: number }).rotation, z, z);
    m.translate(-sx - ox, -sy - oy);
    if (self.shakeEffect.isRunning) m.translate(self.shakeEffect._offsetX, self.shakeEffect._offsetY);
    self.matrixExternal.multiply(m, self.matrixCombined);
    const w = this.width / z,
      h = this.height / z;
    this.midPoint.set(sx + this.width / 2, sy + this.height / 2);
    this.worldView.setTo(this.midPoint.x - w / 2, this.midPoint.y - h / 2, w, h);
  };
}

/**
 * FB7 (Cenk 2026-12-04: "boss ve silahları, silah efektleri bir tık büyüsün"): bir basamak büyük sanat pikseli.
 * `n` cihaz pikseli / sanat pikseli; dönüş bir sonraki temiz (tam sayı) adım: en az +1 px, büyük ızgarada ~%25
 * (2→3, 3→4, 4→5, 6→8, 8→10). Bozuk girdi 1.
 */
export const STEP_UP = 1.25;
export function stepUp(n: number) {
  const m = Math.round(n);
  if (!(m >= 1)) return 1;
  return Math.max(m + 1, Math.round(m * STEP_UP));
}
/** tam sayı adımın ölçeği bu oranı geçerse (zoom 1'de 2×) büyütme yapılmaz: "bir tık", iki kat değil */
export const UP_MAX = 1.5;

/**
 * Dünya üstü vurgu ölçeği (boss sprite'ı, silah mermisi, kıvılcım, efekt pikseli): `stepUp(zoom) / zoom`. Böylece
 * büyütülmüş sanat pikseli yine bütün cihaz pikseline oturur (zoom 4 → 1,25; 3 → 1,33; 2 → 1,5). Zoom 1'de tam sayı
 * adım 2× olur, büyütme yok (1). Yarım basamakta bir üst tam sayı (2,5 → 3: vurgu temiz piksel); başka kesirde STEP_UP. Yalnız çizim; çarpışma, menzil ve
 * hasar alanı bu ölçeği kullanmaz (simülasyon cihazdan bağımsız kalır).
 */
export function upScale(zoom: number) {
  if (!(zoom > 0) || !Number.isFinite(zoom)) return 1;
  if (!Number.isInteger(zoom)) return onGrid(zoom) ? Math.ceil(zoom) / zoom : STEP_UP;
  const s = stepUp(zoom) / zoom;
  return s > UP_MAX + 1e-9 ? 1 : s;
}
