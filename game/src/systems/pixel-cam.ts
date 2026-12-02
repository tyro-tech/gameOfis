import type Phaser from 'phaser';

/**
 * Cihaz pikseli adımlı kamera (Cenk 2026-12-02: "telefonda karakter kaskal"). Kök neden: `roundPixels` açık kamera
 * kaydırmayı ve her sprite'ın konumunu tam dünya birimine (Math.floor) yuvarlıyordu; zoom 4'te dünya 4 cihaz pikseli
 * adımla kayıyor, yavaş yürüyüşte tıkırdıyordu. Şimdi:
 *
 * - kaydırma ve kahraman 1/zoom ızgarasında (1 cihaz pikseli) ilerler, kahraman ekranda sabit kalır;
 * - her sprite dörtgeni yine bütün cihaz pikseline oturur (Phaser `renderRoundPixels`, köşe kayması korunur): tam
 *   sayı ölçek, yumuşatma yok, yarım piksel bulanıklığı yok.
 *
 * Zoom tam sayı değilse Phaser'ın kendi davranışı (yuvarlama yok) sürer.
 */

/** v'yi 1/zoom ızgarasına yuvarla (cihaz pikseli). Zoom geçersizse ya da v sonlu değilse dokunmaz. */
export function snapDev(v: number, zoom: number) {
  if (!(zoom > 0) || !Number.isFinite(v)) return v;
  return Math.round(v * zoom) / zoom;
}

/**
 * Izgaraya oturan nesnelerin köşeleri tam .5'e düşmesin diye kaydırmaya eklenen küçük pay (cihaz pikseli). Tek zoom
 * (3, 5) ve tek genişlikte köşe hesabı x,5 ± kayan nokta hatası çıkar; Phaser'ın floor(x + 0,5)'i kareden kareye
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

/** Ana kameraya kur (sahne her açılışta çağırabilir; aynı kameraya ikinci kez sarmaz). */
export function devicePixelCamera(cam: Phaser.Cameras.Scene2D.Camera) {
  const c = cam as Cam;
  c.setRoundPixels(false); // kaydırma ve sprite konumu tam dünya birimine kesilmesin
  if (c.__devSnap) return;
  c.__devSnap = true;
  const pre = c.preRender;
  c.preRender = function (this: Cam) {
    pre.call(this);
    const z = this.zoomX,
      int = Number.isInteger(z) && z === this.zoomY;
    // sprite köşeleri cihaz pikseline (Phaser bunu yalnız roundPixels açıkken yapar)
    (this as unknown as { renderRoundPixels: boolean }).renderRoundPixels = int;
    if (!int) return;
    this.scrollX = snapScroll(this.scrollX, this.width * this.originX, z);
    this.scrollY = snapScroll(this.scrollY, this.height * this.originY, z);
  };
}
