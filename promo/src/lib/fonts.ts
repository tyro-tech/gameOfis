import { continueRender, delayRender, staticFile } from 'remotion';

/**
 * Oyunun yazı tipleri (paketteki @fontsource dosyaları, tools/sync-assets.mjs kopyalar): Pixelify Sans (başlık),
 * Rubik (gövde), rakamlar Tiny5 ("OF Rakam", oyundaki gibi: Pixelify'da 5=S, 2=Z). Türkçe harfler latin-ext'te:
 * iki alt küme unicode-range ile aynı aileye yüklenir.
 */
export const PIX = '"OF Rakam", "Pixelify Sans", monospace';
export const BODY = 'Rubik, system-ui, sans-serif';

const LATIN =
  'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
const LATIN_EXT =
  'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';

const faces: FontFace[] = [];
for (const [sub, range] of [
  ['latin', LATIN],
  ['latin-ext', LATIN_EXT],
] as const) {
  for (const w of [400, 700])
    faces.push(
      new FontFace('Pixelify Sans', `url(${staticFile(`fonts/pixelify-${sub}-${w}.woff2`)})`, {
        weight: String(w),
        unicodeRange: range,
      }),
    );
  for (const w of [600, 800])
    faces.push(
      new FontFace('Rubik', `url(${staticFile(`fonts/rubik-${sub}-${w}.woff2`)})`, {
        weight: String(w),
        unicodeRange: range,
      }),
    );
}
for (const w of ['400', '700'])
  faces.push(
    new FontFace('OF Rakam', `url(${staticFile('fonts/tiny5.woff2')})`, {
      weight: w,
      unicodeRange: 'U+0030-003A',
    }),
  );

const h = delayRender('yazı tipleri');
Promise.all(faces.map((f) => f.load()))
  .then((loaded) => {
    for (const f of loaded) document.fonts.add(f);
    continueRender(h);
  })
  .catch((e) => {
    console.error(e);
    continueRender(h);
  });
