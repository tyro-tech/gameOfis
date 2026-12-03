import { OpeningV3, v3Layout } from '../art/opening-v3';
import { parkFit } from '../systems/opening-flow';

/**
 * Açılış parkının (art/opening-v3.ts, Hale) tek örneği. Kurulumu iPhone'da birkaç yüz ms sürer (gök, şehir, zemin iki
 * havada önceden çizilir): BootScene yükleme çubuğu dolunca, "Devam için dokun" beklerken kurar; CoverScene aynı
 * boyuttaysa hazırını alır. Kapak kapanınca bırakılır (birkaç MB tampon).
 */
let park: OpeningV3 | null = null;

/** `w×h` sanat pikseli park (aynı boyutta hazırı varsa o) */
export function parkScene(w: number, h: number): OpeningV3 {
  const L = v3Layout(w, h);
  if (!park || park.L.W !== L.W || park.L.H !== L.H) park = new OpeningV3(L.W, L.H);
  return park;
}
/** cihaz pikseli ekran boyutuna göre parkı önceden kur (hata açılışı durdurmaz: kapak yeniden dener) */
export function prepareParkFor(devW: number, devH: number) {
  try {
    const f = parkFit(devW, devH);
    parkScene(f.w, f.h);
  } catch (e) {
    park = null;
    console.warn('park hazırlanamadı', e);
  }
}
export function dropPark() {
  park = null;
}
