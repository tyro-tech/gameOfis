/**
 * Departman (sinerji etiketi) piktogramı 7×7, `#` dolu (Hale çizene kadar kod; renk `tags.json`). Çizim
 * `ui/choice-card.ts` `picto` (tam sayı ölçek). Her `tags.json` etiketinin bir piktogramı olmalı (`tag-picto.test.ts`).
 */
export const PICTO: Record<string, readonly string[]> = {
  kirtasiye: ['.####..', '.#..#..', '.#.##..', '.#.#.#.', '.#.#.#.', '.#...#.', '..###..'], // ataş
  dijital: ['#######', '#.....#', '#.....#', '#.....#', '#######', '...#...', '.#####.'], // monitör
  ikram: ['.....#.', '#####..', '#####..', '#####.#', '.###.#.', '..#....', '.###...'], // bardak
  // T29 (Cenk: "Ağ yazan yerin yanında sembol yok"): eski çapraz düğüm çarpı gibi okunuyordu; şimdi ağ şeması
  ag: ['..###..', '..###..', '...#...', '..#.#..', '.#...#.', '###.###', '###.###'], // ağ şeması
  idari: ['..###..', '..###..', '...#...', '...#...', '#######', '#######', '.......'], // damga
};
