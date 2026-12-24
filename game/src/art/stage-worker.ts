/**
 * Karakter seçiminin sahne arka planı ana iş parçacığının dışında çizilir (tek sahne 40–150 ms, yavaş telefonda ×4):
 * kaydırma ve ilk açılış takılmaz. Çizimler saf (`stage-look.ts scene`), DOM yok. Kullanan: `ui/stage-art.ts`.
 */
import type { PersonaId } from '../data';
import { STAGE } from './stage-look';
import type { StageView } from './stage-scenes';

export interface PlateAsk {
  id: PersonaId;
  v: StageView;
}
export interface PlateAnswer {
  id: PersonaId;
  w: number;
  h: number;
  /** RGBA; kayıt yoksa ya da çizim hata verdiyse null */
  px: ArrayBuffer | null;
}
const port = self as unknown as {
  onmessage: ((e: MessageEvent<PlateAsk>) => void) | null;
  postMessage(m: PlateAnswer, transfer?: Transferable[]): void;
};
port.onmessage = ({ data: { id, v } }) => {
  try {
    const f = STAGE[id]!.scene(v),
      px = f.pixels().buffer as ArrayBuffer;
    port.postMessage({ id, w: f.w, h: f.h, px }, [px]);
  } catch {
    port.postMessage({ id, w: 0, h: 0, px: null });
  }
};
