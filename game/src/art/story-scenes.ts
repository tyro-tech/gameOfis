import type { SceneEnv, SceneFn } from './cutscenes.js';
import { digits, ptext, seeded } from './cutscenes.js';
import type { HeroDrawable } from './hero-look';
import { CAT_DEFAULT, CAT_T, catSprite, catZ, type CatPose } from './cat';
import { BED_AT, PINAR_BED, PINAR_SIT, SIT_AT, type Art } from './pinar-scenes';

/**
 * Oyuna özel ara sahne çizimleri (160×90): `art/cutscenes.js`'teki aynı adlı sahnelerin üstüne yazar (CutScene,
 * katalog). Tarihsel olarak donmuş prototiple paylaşılan dosyaya dokunmamak için burada; artık cutscenes.js de
 * yalnız oyunun (ADR 0011), sahneler oraya da taşınabilir.
 *
 * home (Cenk 2026-12-01, ilk izlenim; denetim: "yatak boş, düz dikdörtgenler"): karakter yastıkta uyuyor, yorgan
 * nefesle inip kalkıyor, Z'ler yükseliyor; 1,2 sn sonra alarm çalar: saat sarsılır, yorgan kıpırdar. Akşam
 * sürümünde (o.ev) uyanık, yüzü telefon ışığında. Duvarda askıda yaka kartı, pencerede şehir ışıkları.
 *
 * Pınar'ın kedisi (T26): yalnız Pınar'da yorganın üstünde kıvrılıp uyur (akşam da). Sabah alarm çalınca önce kedi
 * uyanır (kulak, kafa, gerinme, atlayış; art/cat.ts CAT_T), Pınar alarmı uyuyarak dinler, sonra gözünü açıp doğrulur.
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

/** Kahraman karesinin baş bölgesi, 90° sola yatırılmış (yastıkta yatan baş; Pınar'ın yatağı `pinar-scenes.ts`). */
const lying = new WeakMap<CanvasImageSource, HTMLCanvasElement>();
function lyingHead(f: HTMLCanvasElement) {
  const hit = lying.get(f);
  if (hit) return hit;
  // baş idle karesinde x 9..26, y 0..15 (insan sprite'ı 40×34, baş hx=11, hy=4); v2 karesi taşma payı kadar içeride, 3 px uzun
  const { ox = 0, oy } = f as HeroDrawable,
    SX = 8 + ox,
    SY = oy ? oy - 3 : 0,
    SW = 18,
    SH = 16,
    src = f.getContext('2d')!.getImageData(SX, SY, SW, SH).data,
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

/** Kodla çizilmiş kare → tuval (bir kez). */
const arts = new WeakMap<Art, HTMLCanvasElement>();
function artCanvas(a: Art) {
  let c = arts.get(a);
  if (!c) {
    c = document.createElement('canvas');
    c.width = a.w;
    c.height = a.h;
    const g = c.getContext('2d')!,
      im = g.createImageData(a.w, a.h);
    im.data.set(a.pixels());
    g.putImageData(im, 0, 0);
    arts.set(a, c);
  }
  return c;
}

/**
 * Kedi: yorganın tümseğinde (alt kenar y 47 + yorgan nefesi) kıvrılır (x 46); alarmdan sonra (a ≥ 0) CAT_T sırasıyla
 * kulak, kafa, gerinme, yere atlayış (yatağın önü, x 66, alt y 86), "pof" iniş + toz, yerde oturup kuyruk sallar, Pınar'a bakar.
 */
function drawCat(
  g: CanvasRenderingContext2D,
  t: number,
  a: number,
  breath: number,
  coat: Parameters<typeof catSprite>[1],
) {
  const put = (pose: CatPose, x: number, bottom: number) => {
    const s = catSprite(pose, coat);
    g.drawImage(s, Math.round(x), Math.round(bottom) - s.height + 1);
  };
  const bed = 48 + breath;
  if (a < 0) {
    // uyku: kendi nefesi (sırt 1 px), arada bir küçük z
    put(Math.sin(t * 2.6 + 1) > 0.2 ? 'curlIn' : 'curl', 46, bed);
    const k = (t * 0.45) % 1;
    if (k < 0.7) {
      g.globalAlpha = 1 - k / 0.7;
      catZ(g, 62 + Math.round(k * 3), 34 - Math.round(k * 9), '#c9c1f5');
      g.globalAlpha = 1;
    }
  } else if (a < CAT_T.alert) put(Math.floor(a / 0.12) % 2 ? 'twitch' : 'curl', 46, bed);
  else if (a < CAT_T.stretch) put('alert', 46, bed);
  else if (a < CAT_T.jump) put('stretch', 40, bed);
  else if (a < CAT_T.land) {
    const p = (a - CAT_T.jump) / (CAT_T.land - CAT_T.jump);
    put('jump', 44 + p * 16, bed + (86 - bed) * p - Math.sin(p * Math.PI) * 9);
  } else {
    put(a < CAT_T.settle ? 'plop' : Math.floor(t * 2.5) % 2 ? 'sitTail' : 'sit', 66, 86);
    // "pof": iki yana ufak toz bulutu, açılıp söner
    const k = (a - CAT_T.land) / 0.4;
    if (k < 1) {
      g.globalAlpha = 1 - k;
      const d = Math.round(k * 5);
      for (const [x, y] of [
        [64 - d, 85],
        [63 - d, 83 - Math.round(k * 2)],
        [66 - d, 82 - Math.round(k * 3)],
        [84 + d, 85],
        [85 + d, 83 - Math.round(k * 2)],
        [82 + d, 82 - Math.round(k * 3)],
      ])
        px(g, x, y, 2, 1, '#9a94b8');
      g.globalAlpha = 1;
    }
  }
}

export function storyScenes(env: SceneEnv): Record<string, SceneFn> {
  const { personaFr } = env,
    coat = env.catCoat ?? CAT_DEFAULT;
  return {
    home(g, t, o) {
      const ev = !!o.ev,
        // Pınar'ın kedisi (T26): sabahları alarmdan sonra geçen süre (a), kedi tepkisi → Pınar uyanır → alarm susar
        cat = env.persona === 'pinar',
        pin = cat && !ev,
        a = pin ? t - 1.2 : -1,
        up = pin && a >= CAT_T.up,
        ring = !ev && t > 1.2 && !(pin && a >= CAT_T.quiet),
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
      if (up) {
        // doğrulmuş: baş + omuzlar, pijama; arada bir göz kırpar, yorgan kucağında
        const shut = Math.floor(t * 10) % 18 === 0;
        g.drawImage(
          artCanvas(shut ? PINAR_SIT.blink : PINAR_SIT.open),
          SIT_AT[0],
          SIT_AT[1] + (a < CAT_T.up + 0.12 ? 1 : 0),
        );
        px(g, 10, 53, 20, 5, '#5b4a8a');
        px(g, 10, 53, 20, 1, '#7a68b0');
        px(g, 10, 57, 20, 1, '#463a6e');
      } else if (pin) {
        // alarmı uyuyarak dinler; gözünü açınca başı bir kez sıçrar
        const shut = a < CAT_T.eyes,
          jolt = a >= CAT_T.eyes && a < CAT_T.eyes + 0.12 ? -1 : 0;
        g.drawImage(artCanvas(shut ? PINAR_BED.asleep : PINAR_BED.awake), BED_AT[0], BED_AT[1] + jolt);
      } else if (cat) {
        // akşam: telefon elinde, ekran ışığı yanağında
        g.drawImage(artCanvas(PINAR_BED.phone), BED_AT[0], BED_AT[1]);
      } else {
        // baş yastıkta (yatırılmış kare)
        const idle = personaFr('idle', 0, 1) as unknown as HTMLCanvasElement;
        g.drawImage(lyingHead(idle), 13, 39 + (ring ? (blink ? -1 : 0) : 0));
      }
      // yorgan: nefesle inip kalkar, alarmda kıpırdar (Pınar alarmı uyuyarak dinler)
      const breath = up ? 0 : ring && !pin ? (blink ? 1 : -1) : Math.round(Math.sin(t * 2.2));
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
      if (pin ? a < CAT_T.eyes : !ev && !ring)
        // Z'ler: baştan yükselir, solar
        for (let i = 0; i < 3; i++) {
          const k = (t * 0.9 + i / 3) % 1,
            a = 1 - k;
          g.globalAlpha = a;
          ptext(g, 'Z', 28 + i * 3 + k * 6, 38 - k * 16, '#c9c1f5');
          g.globalAlpha = 1;
        }
      if (ev && !cat) {
        // akşam: telefon ışığı yüzde
        px(g, 26, 44, 3, 5, '#111');
        px(g, 26, 45, 3, 3, '#6fc2ff');
        g.fillStyle = 'rgba(111,194,255,0.16)';
        g.fillRect(12, 38, 20, 14);
      }
      if (cat) drawCat(g, t, a, breath, coat);
    },
  };
}
