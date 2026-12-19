import type Phaser from 'phaser';

/**
 * Boss portresi (tam ekran "geliş" anı için). Atlas'ta `portrait_<boss>` karesi varsa o kullanılır
 * (pixel artist çizimi; bkz. docs/art/pixel-artist-brief.md). Yoksa boss figüründen üretilir: koyu, alttan
 * kırmızı ışık, sağ/alt kenarda boss renginde parlama, 1 px hale, küçük beyaz kümelerde (göz) sarı ışık.
 */
export function portraitFrame(scene: Phaser.Scene, type: string, spr: string, rimHex: string) {
  if (scene.textures.get('sp').has(`portrait_${type}`)) return { key: 'sp', frame: `portrait_${type}` };
  const key = `portrait_${type}`;
  if (!scene.textures.exists(key)) {
    const f0 = spriteFrame(scene, spr),
      fr = scene.textures.getFrame(f0.key, f0.frame),
      PAD = 2,
      w = fr.cutWidth + PAD * 2,
      h = fr.cutHeight + PAD * 2,
      cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const cx = cv.getContext('2d')!;
    cx.imageSmoothingEnabled = false;
    cx.drawImage(
      fr.source.image as CanvasImageSource,
      fr.cutX,
      fr.cutY,
      fr.cutWidth,
      fr.cutHeight,
      PAD,
      PAD,
      fr.cutWidth,
      fr.cutHeight,
    );
    const img = cx.getImageData(0, 0, w, h);
    dramatize(img.data, w, h, hexRgb(rimHex));
    cx.putImageData(img, 0, 0);
    scene.textures.addCanvas(key, cv);
  }
  return { key, frame: undefined };
}

/**
 * Bir ED sprite'ının ilk karesi: atlas `sp` (`<spr>_0`), yoksa kodla çizilmiş doku (`boss_<spr>` boss, `bug_<spr>`
 * böcek/maiyet; T31 Mute Bey `art/mute-art.ts`). Hiçbiri yoksa atlas adı (Phaser eksik kare dokusu, çökmez).
 */
export function spriteFrame(scene: Phaser.Scene, spr: string): { key: string; frame: string } {
  const frame = `${spr}_0`,
    T = scene.textures;
  if (T.get('sp').has(frame)) return { key: 'sp', frame };
  for (const key of [`boss_${spr}`, `bug_${spr}`])
    if (T.exists(key) && T.get(key).has(frame)) return { key, frame };
  return { key: 'sp', frame };
}

export function hexRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Saf piksel işlemi (RGBA, yerinde). Birim testli: src/ui/portrait.test.ts */
export function dramatize(d: Uint8ClampedArray, w: number, h: number, rim: [number, number, number]) {
  const src = d.slice(),
    A = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : src[(y * w + x) * 4 + 3]),
    rimHi = rim.map((c) => Math.min(255, c + 70)) as [number, number, number];
  // gövdenin dikey sınırları (alttan ışık oranı için)
  let top = h,
    bot = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (A(x, y) > 0) {
        top = Math.min(top, y);
        bot = Math.max(bot, y);
      }
  const span = Math.max(1, bot - top);
  // göz adayları: üst yarıda beyaza yakın pikseller; yalnızca küçük kümeler (≤ 6 px: göz, gözlük camı) ışıldar,
  // büyük beyaz alanlar (Bedo'nun balon gövdesi, gömlek) normal gölgelenir
  const white = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    return src[i + 3] > 0 && Math.min(src[i], src[i + 1], src[i + 2]) > 195 && (y - top) / span < 0.55;
  };
  const glow = new Uint8Array(w * h),
    seen = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (seen[y * w + x] || !white(x, y)) continue;
      const comp: number[] = [],
        stack = [y * w + x];
      seen[y * w + x] = 1;
      while (stack.length) {
        const p = stack.pop()!,
          px = p % w,
          py = (p - px) / w;
        comp.push(p);
        for (const [nx, ny] of [
          [px + 1, py],
          [px - 1, py],
          [px, py + 1],
          [px, py - 1],
        ])
          if (nx >= 0 && ny >= 0 && nx < w && ny < h && !seen[ny * w + nx] && white(nx, ny)) {
            seen[ny * w + nx] = 1;
            stack.push(ny * w + nx);
          }
      }
      if (comp.length <= 6) for (const p of comp) glow[p] = 1;
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4,
        a = src[i + 3];
      if (a === 0) {
        // dış hale: opak komşusu olan boş piksel → yarı saydam boss rengi
        if (A(x - 1, y) || A(x + 1, y) || A(x, y - 1) || A(x, y + 1)) {
          d[i] = rim[0];
          d[i + 1] = rim[1];
          d[i + 2] = rim[2];
          d[i + 3] = 120;
        }
        continue;
      }
      const r = src[i],
        g = src[i + 1],
        b = src[i + 2],
        luma = 0.3 * r + 0.59 * g + 0.11 * b,
        k = (y - top) / span; // 0 üst … 1 alt: alttan kırmızı ışık
      if (luma < 40) {
        // dış çizgi: daha da koyu, hafif kırmızı
        d[i] = 22;
        d[i + 1] = 6;
        d[i + 2] = 10;
      } else if (glow[y * w + x]) {
        // göz → sarı ışık
        d[i] = 255;
        d[i + 1] = 225;
        d[i + 2] = 77;
      } else {
        // koyu ama detay korunur: orijinal renk ~%45, üstüne alttan artan kırmızı
        d[i] = Math.min(255, r * 0.5 + 24 + 80 * k);
        d[i + 1] = g * 0.4 + 4;
        d[i + 2] = b * 0.45 + 12;
      }
      // kenar ışığı: sağı ya da altı boş olan piksel
      if (!A(x + 1, y) || !A(x, y + 1)) {
        d[i] = rimHi[0];
        d[i + 1] = rimHi[1];
        d[i + 2] = rimHi[2];
      }
    }
}
