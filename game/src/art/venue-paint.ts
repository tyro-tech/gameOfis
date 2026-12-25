/**
 * Mekân zemini kaydı: `office-rooms.json maps.<harita>.paint` → o mekânın çizimleri. `systems/office.ts` (oyun) ve
 * `ui/venue-thumb.ts` (kart resmi) yalnız buradan okur. Yeni mekân = kendi `<mekân>-art.ts` dosyası + buraya bir satır.
 */
import type { FloorBody, FloorMark } from './block-floor';
import { ARCHIVE_FRAMES, archiveFloor } from './archive-art';
import { CANTEEN_DOORS, CANTEEN_FRAMES, canteenFloor } from './canteen-art';
import { MEETING_DOORS, MEETING_FRAMES, meetingFloor } from './meeting-art';
import { METROBUS_DOORS, METROBUS_FRAMES, metrobusFloor } from './metrobus-art';
import { PARKING_CODES, PARKING_DOORS, PARKING_FRAMES, codeSpots, parkingFloor } from './parking-art';
import { ROOF_FRAMES, ROOF_ZONES, roofFloor } from './roof-art';
import { SERVER_FRAMES, serverFloor } from './server-art';

export interface VenuePaint {
  /** `office` dokusuna eklenen kareler (eşya, kapı, zemin kodu) */
  frames: string[];
  /** varyantın 320×320 blok zemini (RGBA); `marks` ve `bodies` blok koordinatında */
  floor(marks: FloorMark[], bodies: FloorBody[], mirror: boolean): Uint8ClampedArray;
  /** `spot` işaretinin (blok kodu) kareleri; kodu olmayan mekânda yok */
  spots?(p: FloorMark): { key: string; x: number; y: number }[];
}

export const VENUE_PAINT: Record<string, VenuePaint> = {
  parking: {
    frames: [...PARKING_FRAMES, ...PARKING_DOORS, ...PARKING_CODES],
    floor: parkingFloor,
    spots: codeSpots,
  },
  canteen: { frames: [...CANTEEN_FRAMES, ...CANTEEN_DOORS], floor: canteenFloor },
  server: { frames: SERVER_FRAMES, floor: serverFloor },
  meeting: { frames: [...MEETING_FRAMES, ...MEETING_DOORS], floor: meetingFloor },
  archive: { frames: ARCHIVE_FRAMES, floor: archiveFloor },
  roof: { frames: [...ROOF_FRAMES, ...ROOF_ZONES, ...PARKING_DOORS], floor: roofFloor },
  metrobus: { frames: [...METROBUS_FRAMES, ...METROBUS_DOORS], floor: metrobusFloor },
};
/** haritanın çizimi; `paint` alanı yoksa null (desen/döşeme zeminli kat) */
export const paintOf = (m: { paint?: string } | null | undefined): VenuePaint | null =>
  (m?.paint && VENUE_PAINT[m.paint]) || null;
