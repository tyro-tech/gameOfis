// "OF Rakam" rakam fontu (0–9, ":"): elle çizilmiş 4×5 glifler (src/ui/digit-font.ts) → src/assets/fonts/of-digits.ttf
//   npm run game:digits      (Node 24: .ts tip ayıklama ile doğrudan içe aktarır; dış paket yok)
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDigitFont } from '../src/ui/digit-font.ts';

const out = resolve(dirname(fileURLToPath(import.meta.url)), '../src/assets/fonts/of-digits.ttf');
const b = buildDigitFont();
writeFileSync(out, b);
console.log(`of-digits.ttf ${b.length} bayt → ${out}`);
