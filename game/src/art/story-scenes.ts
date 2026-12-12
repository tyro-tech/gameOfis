import type { SceneEnv, SceneFn } from './cutscenes.js';
import { digits, ptext, seeded } from './cutscenes.js';

/**
 * Oyuna özel ara sahne çizimleri (160×90): `art/cutscenes.js`'teki aynı adlı sahnelerin üstüne yazar (CutScene,
 * katalog). Tarihsel olarak donmuş prototiple paylaşılan dosyaya dokunmamak için burada; artık cutscenes.js de
 * yalnız oyunun (ADR 0011), sahneler oraya da taşınabilir.
 *
 * home (Cenk 2026-12-01, ilk izlenim; denetim: "yatak boş, düz dikdörtgenler"): karakter yastıkta uyuyor, yorgan
 * nefesle inip kalkıyor, Z'ler yükseliyor; 1,2 sn sonra alarm çalar: saat sarsılır, yorgan kıpırdar. Akşam
 * sürümünde (o.ev) uyanık, yüzü telefon ışığında. Duvarda askıda yaka kartı, pencerede şehir ışıkları.
 */
const px = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
};

/** D2 tekniği (docs/art/pixel-artist-brief.md): lacivert dış kontur. Eski kural #15171c, atlasta #1b1e34 yalnız D2'de. */
export const D2_OUTLINE = [0x1b, 0x1e, 0x34] as const;
export function isD2(rgba: ArrayLike<number>) {
  for (let i = 0; i < rgba.length; i += 4)
    if (
      rgba[i + 3] === 255 &&
      rgba[i] === D2_OUTLINE[0] &&
      rgba[i + 1] === D2_OUTLINE[1] &&
      rgba[i + 2] === D2_OUTLINE[2]
    )
      return true;
  return false;
}

/** Kahraman karesinin baş bölgesi, 90° sola yatırılmış (yastıkta yatan baş). Kare başına önbellekli. */
const lying = new WeakMap<CanvasImageSource, HTMLCanvasElement>();
function lyingHead(f: HTMLCanvasElement) {
  const hit = lying.get(f);
  if (hit) return hit;
  const cx = f.getContext('2d')!;
  // baş: eski kural idle karesinde x 9..26, y 0..15 (insan sprite'ı 40×34, baş hx=11, hy=4); D2 seti (T23, Pınar,
  // lacivert kontur #1b1e34) daha dar ve yukarıda: x 14..26, y 0..13. D2 karesi tepe satırındaki konturla tanınır.
  const d2 = isD2(cx.getImageData(0, 0, f.width, 2).data),
    SX = d2 ? 14 : 8,
    SW = d2 ? 13 : 18,
    SH = d2 ? 14 : 16,
    src = cx.getImageData(SX, 0, SW, SH).data,
    out = document.createElement('canvas');
  out.width = SH;
  out.height = SW;
  const g = out.getContext('2d')!,
    im = g.createImageData(SH, SW);
  // (x, y) → (y, SW-1-x): saçın tepesi sola bakar, yüz yukarı
  for (let y = 0; y < SH; y++)
    for (let x = 0; x < SW; x++) {
      const i = (y * SW + x) * 4,
        o = ((SW - 1 - x) * SH + y) * 4;
      for (let k = 0; k < 4; k++) im.data[o + k] = src[i + k];
    }
  g.putImageData(im, 0, 0);
  lying.set(f, out);
  return out;
}

export function storyScenes(env: SceneEnv): Record<string, SceneFn> {
  const { personaFr } = env;
  return {
    home(g, t, o) {
      const ev = !!o.ev,
        ring = !ev && t > 1.2,
        blink = ring && Math.floor(t * 8) % 2 === 0;
      // oda: duvar, zemin, süpürgelik
      px(g, 0, 0, 160, 90, ev ? '#0b0c1c' : '#13142c');
      px(g, 0, 74, 160, 16, ev ? '#0d0c18' : '#18172e');
      px(g, 0, 73, 160, 1, '#24223e');
      // pencere: şehir ışıkları, sabah tarafı hafif aydınlık
      px(g, 100, 8, 46, 30, ev ? '#141a38' : '#1b2347');
      const r = seeded(3);
      for (let i = 0; i < 18; i++) {
        const x = 102 + Math.floor(r() * 42),
          y = 12 + Math.floor(r() * 24);
        px(g, x, y, 1, 1, Math.sin(t * 2 + i) > -0.3 ? '#ffd84d' : '#6a5a2a');
      }
      px(g, 100, 8, 46, 1, '#3a3f66');
      px(g, 122, 8, 1, 30, '#3a3f66');
      px(g, 100, 23, 46, 1, '#3a3f66');
      px(g, 99, 38, 48, 2, '#2a2848'); // denizlik
      // pencereden zemine vuran soluk ışık
      g.fillStyle = ev ? 'rgba(120,140,220,0.05)' : 'rgba(150,170,255,0.07)';
      g.beginPath();
      g.moveTo(100, 40);
      g.lineTo(146, 40);
      g.lineTo(130, 74);
      g.lineTo(80, 74);
      g.fill();
      // askıda yaka kartı (iş hep orada)
      px(g, 74, 14, 2, 2, '#8a919d');
      px(g, 71, 16, 1, 8, '#2f6bff');
      px(g, 78, 16, 1, 8, '#2f6bff');
      px(g, 70, 24, 10, 7, '#e9ecf2');
      px(g, 71, 25, 3, 3, '#c9a07a');
      px(g, 75, 26, 4, 1, '#5c6270');
      px(g, 75, 28, 3, 1, '#5c6270');
      // yatak: başlık, çerçeve, ayaklar, çarşaf
      px(g, 6, 44, 4, 30, '#2a2140');
      px(g, 8, 60, 80, 12, '#3b2f55');
      px(g, 8, 60, 80, 1, '#5a4a80');
      px(g, 10, 72, 4, 4, '#2a2140');
      px(g, 82, 72, 4, 4, '#2a2140');
      px(g, 8, 56, 80, 5, '#e8e0f0');
      // yastık
      px(g, 10, 48, 20, 9, '#f4f0fa');
      px(g, 10, 55, 20, 2, '#cfc6e2');
      // baş yastıkta (yatırılmış kare)
      const head = lyingHead(personaFr('idle', 0, 1) as unknown as HTMLCanvasElement);
      g.drawImage(head, 13, 39 + (ring ? (blink ? -1 : 0) : 0));
      // yorgan: nefesle inip kalkar, alarmda kıpırdar
      const breath = ring ? (blink ? 1 : -1) : Math.round(Math.sin(t * 2.2));
      px(g, 28, 50 + breath, 58, 9, '#5b4a8a');
      px(g, 36, 47 + breath, 34, 4, '#5b4a8a'); // gövde tümseği
      px(g, 28, 50 + breath, 58, 1, '#7a68b0');
      px(g, 36, 47 + breath, 34, 1, '#7a68b0');
      px(g, 28, 58 + breath, 58, 1, '#463a6e');
      // komodin + çalar saat
      px(g, 92, 60, 22, 14, '#4a3a2a');
      px(g, 92, 60, 22, 1, '#6a5240');
      px(g, 101, 66, 4, 1, '#2a2016'); // çekmece
      const sx = ring ? (blink ? 1 : -1) : 0;
      px(g, 93 + sx, 52, 20, 8, blink ? '#6fc2ff' : '#5a6a9a');
      digits(g, ev ? '23:50' : '05:40', 94 + sx, 53, '#0b0c1c', 1);
      if (ring) {
        px(g, 92 + sx, 49, 2, 2, '#ffd84d');
        px(g, 111 + sx, 49, 2, 2, '#ffd84d');
        px(g, 102, 46, 2, 2, '#ffd84d');
        if (blink) {
          px(g, 89, 54, 2, 1, '#ffd84d');
          px(g, 115, 54, 2, 1, '#ffd84d');
        }
      }
      if (!ev && !ring)
        // Z'ler: baştan yükselir, solar
        for (let i = 0; i < 3; i++) {
          const k = (t * 0.9 + i / 3) % 1,
            a = 1 - k;
          g.globalAlpha = a;
          ptext(g, 'Z', 28 + i * 3 + k * 6, 38 - k * 16, '#c9c1f5');
          g.globalAlpha = 1;
        }
      if (ev) {
        // akşam: telefon ışığı yüzde
        px(g, 26, 44, 3, 5, '#111');
        px(g, 26, 45, 3, 3, '#6fc2ff');
        g.fillStyle = 'rgba(111,194,255,0.16)';
        g.fillRect(12, 38, 20, 14);
      }
    },
  };
}
