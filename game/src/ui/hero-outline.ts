/**
 * Kahraman dış çizgisi (R5, roadmap Faz 1): kalabalıkta kahraman kaybolmasın diye persona renginde 1 sanat pikseli
 * dış çizgi. Doku tabanlı: kahramanın atlas karelerinden (`<spr>_<anim>_<i>`) bir kez tek bir CanvasTexture üretilir
 * (her kare için 2 px büyük hücre, yalnız saydam olup opak komşusu olan pikseller boyanır). Çizimde kahramanın
 * arkasında aynı kareyle tek bir sprite: shader/postFX yok, tek doku (batch bozulmaz), FPS değişmez.
 */
import type Phaser from 'phaser';

/**
 * `<spr>_(idle|walk|attack)_<i>` karelerinin dış çizgi dokusu; anahtar döner (zaten varsa yeniden üretmez).
 * `re` verilirse o kareler (ör. GM boss uyarısı `^gm_\\d+$`, T3); kare adları atlastakiyle aynı kalır.
 * `from`: karelerin dokusu (kodla çizilen boss `boss_<spr>`, kahraman `hero_<spr>`). v2 kahramanda gövde koyu konturla
 * kapalıdır, efekt pikselleri (toz, hız çizgisi, rüzgâr, kod) kontursuzdur: çizgi yalnız koyu konturun dışına çizilir.
 */
export function heroOutline(
  scene: Phaser.Scene,
  spr: string,
  color: string,
  re = new RegExp(`^${spr}_(idle|walk|attack)_\\d+$`),
  from = 'sp',
): string | null {
  const key = `ol_${spr}_${color.replace('#', '')}`;
  if (scene.textures.exists(key)) return key;
  if (!scene.textures.exists(from)) return null;
  const tex = scene.textures.get(from),
    names = tex.getFrameNames().filter((n) => re.test(n));
  if (!names.length) return null;
  const cells = names.map((n) => {
    const f = tex.get(n);
    return {
      n,
      f,
      w: f.realWidth + 2,
      h: f.realHeight + 2,
      // kırpılmış karede çizim ofseti (spriteSourceSize)
      tx: f.trimmed ? f.x : 0,
      ty: f.trimmed ? f.y : 0,
    };
  });
  const W = cells.reduce((a, c) => a + c.w, 0),
    H = Math.max(...cells.map((c) => c.h)),
    cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d');
  if (!g) return null;
  let ox = 0;
  const pos: number[] = [];
  for (const c of cells) {
    pos.push(ox);
    g.drawImage(
      // karenin kendi sayfası: kahraman atlası çok sayfalı, `tex.getSourceImage()` hep ilkini verir (başka çizimin
      // kenarı kahramanın çevresinde renkli ip gibi görünüyordu)
      c.f.source.image as CanvasImageSource,
      c.f.cutX,
      c.f.cutY,
      c.f.cutWidth,
      c.f.cutHeight,
      ox + 1 + c.tx,
      1 + c.ty,
      c.f.cutWidth,
      c.f.cutHeight,
    );
    ox += c.w;
  }
  const img = g.getImageData(0, 0, W, H),
    d = img.data,
    out = g.createImageData(W, H),
    o = out.data,
    r = parseInt(color.slice(1, 3), 16),
    gr = parseInt(color.slice(3, 5), 16),
    b = parseInt(color.slice(5, 7), 16),
    inkOnly = from.startsWith('hero_'),
    INK_MAX = 44, // en parlak kanal; kontur #15171c
    ink = (i: number) => d[i] <= INK_MAX && d[i + 1] <= INK_MAX && d[i + 2] <= INK_MAX,
    solid = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && d[(y * W + x) * 4 + 3] >= 128;
  const edge = (x: number, y: number) => solid(x, y) && (!inkOnly || ink((y * W + x) * 4));
  // hücreler arası sızma yok: her hücrenin 1 px kenarı boş, komşu hücreye yalnız boş kenar değer
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (solid(x, y)) continue;
      if (edge(x - 1, y) || edge(x + 1, y) || edge(x, y - 1) || edge(x, y + 1)) {
        const i = (y * W + x) * 4;
        o[i] = r;
        o[i + 1] = gr;
        o[i + 2] = b;
        o[i + 3] = 255;
      }
    }
  g.putImageData(out, 0, 0);
  const t = scene.textures.addCanvas(key, cv);
  if (!t) return null;
  cells.forEach((c, i) => {
    const fr = t.add(c.n, 0, pos[i], 0, c.w, c.h);
    // atlas çapası (anchor → pivot, ayak hizası): kahramanla aynı noktaya otursun (1 px kenar payıyla)
    if (fr && c.f.customPivot) {
      fr.customPivot = true;
      fr.pivotX = (c.f.pivotX * (c.w - 2) + 1) / c.w;
      fr.pivotY = (c.f.pivotY * (c.h - 2) + 1) / c.h;
    }
  });
  return key;
}
