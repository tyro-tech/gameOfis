import { useLayoutEffect, useRef } from 'react';
import type React from 'react';

/**
 * Pixel tuvali: sanat pikseliyle çizilir, video pikseline TAM SAYI ölçekle büyür (image-rendering: pixelated).
 * Oyundaki kural: her zaman tam sayı ölçek, yumuşatma kapalı. `draw` her karede çağrılır (Remotion karesi).
 */
export const PixelCanvas: React.FC<{
  w: number;
  h: number;
  scale: number;
  draw: (g: CanvasRenderingContext2D) => void;
  style?: React.CSSProperties;
}> = ({ w, h, scale, draw, style }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const g = ref.current?.getContext('2d');
    if (!g) return;
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, w, h);
    draw(g);
  });
  return (
    <canvas
      ref={ref}
      width={w}
      height={h}
      style={{ width: w * scale, height: h * scale, imageRendering: 'pixelated', display: 'block', ...style }}
    />
  );
};

/** Hazır bir tuvali (büst, turnike) tam sayı ölçekle göster. */
export const PixelImage: React.FC<{ src: HTMLCanvasElement; scale: number; style?: React.CSSProperties }> = ({
  src,
  scale,
  style,
}) => (
  <PixelCanvas
    w={src.width}
    h={src.height}
    scale={scale}
    draw={(g) => g.drawImage(src, 0, 0)}
    style={style}
  />
);

/** Atlas karesini sanat koordinatında çiz: (x, ayak y), çapa (0.5, 1) varsayılan; flip yatay. */
export function drawSprite(
  g: CanvasRenderingContext2D,
  img: CanvasImageSource & { width: number; height: number },
  x: number,
  feet: number,
  flip = false,
  ax = 0.5,
  ay = 1,
) {
  const dx = Math.round(x - img.width * ax),
    dy = Math.round(feet - img.height * ay);
  if (!flip) return g.drawImage(img, dx, dy);
  g.save();
  g.translate(dx + img.width, dy);
  g.scale(-1, 1);
  g.drawImage(img, 0, 0);
  g.restore();
}

/** Phaser setTint gibi çarpma tonu (zombiler kapakta karartılmış); önbellekli. */
const tints = new Map<string, HTMLCanvasElement>();
export function tinted(img: HTMLCanvasElement, color: string, key: string) {
  const k = key + color;
  const hit = tints.get(k);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const x = c.getContext('2d')!;
  x.drawImage(img, 0, 0);
  x.globalCompositeOperation = 'multiply';
  x.fillStyle = color;
  x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = 'destination-in';
  x.drawImage(img, 0, 0);
  tints.set(k, c);
  return c;
}

/** Siluet büst (kilitli karakter, oyundaki TitleScene ile aynı): gövde koyu, arka ışık soluk karakter renginde. */
export function silhouette(src: HTMLCanvasElement, rim: string) {
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const g = out.getContext('2d')!;
  g.drawImage(src, 0, 0);
  const im = g.getImageData(0, 0, out.width, out.height),
    d = im.data,
    r = parseInt(rim.slice(1), 16),
    [rr, rg, rb] = [(r >> 16) & 255, (r >> 8) & 255, r & 255];
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const isRim = d[i] === rr && d[i + 1] === rg && d[i + 2] === rb;
    d[i] = isRim ? Math.round(rr * 0.55) : 14;
    d[i + 1] = isRim ? Math.round(rg * 0.55) : 12;
    d[i + 2] = isRim ? Math.round(rb * 0.55) : 22;
  }
  g.putImageData(im, 0, 0);
  return out;
}

/** Tohumlu sarsıntı (CSS px): ilk karede güçlü, `len` karede söner. */
export function shake(frame: number, at: number, len: number, px: number, seed = 1) {
  const f = frame - at;
  if (f < 0 || f >= len) return { x: 0, y: 0 };
  const k = 1 - f / len,
    a = Math.sin((f + 1) * 12.9898 * seed) * 43758.5453,
    b = Math.sin((f + 1) * 78.233 * seed) * 12345.678;
  return {
    x: Math.round((a - Math.floor(a) - 0.5) * 2 * px * k),
    y: Math.round((b - Math.floor(b) - 0.5) * 2 * px * k),
  };
}
