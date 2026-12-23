import { afterEach, expect, it, vi } from 'vitest';
import { heroOutline } from './hero-outline';

/** iki sayfalı atlas: getSourceImage hep ilk sayfayı verir, karenin kendi sayfası `frame.source.image` */
function fakeScene(pageOf: Record<string, string>) {
  const drawn: unknown[] = [],
    ctx = {
      drawImage: (src: unknown) => drawn.push(src),
      getImageData: (_x: number, _y: number, w: number, h: number) => ({
        data: new Uint8ClampedArray(w * h * 4),
      }),
      createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: () => {},
    };
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  const frame = (n: string) => ({
    source: { image: pageOf[n] },
    realWidth: 4,
    realHeight: 4,
    cutX: 0,
    cutY: 0,
    cutWidth: 4,
    cutHeight: 4,
    trimmed: false,
    customPivot: false,
  });
  const tex = { getFrameNames: () => Object.keys(pageOf), get: frame, getSourceImage: () => 'sayfa-0' },
    scene = {
      textures: {
        exists: (k: string) => k === 'hero_ink',
        get: () => tex,
        addCanvas: () => ({ add: () => null }),
      },
    };
  return { scene: scene as unknown as Parameters<typeof heroOutline>[0], drawn };
}
afterEach(() => vi.unstubAllGlobals());

it('dış çizgi her kareyi kendi atlas sayfasından okur (Cenk 2026-12-23: "renkli ipsel efektler var")', () => {
  const { scene, drawn } = fakeScene({
    pinar_idle_0: 'sayfa-1',
    pinar_walk_0: 'sayfa-0',
    pinar_walk_1: 'sayfa-1',
  });
  expect(heroOutline(scene, 'pinar', '#ff8fb1', undefined, 'hero_ink')).toBe('ol_pinar_ff8fb1');
  expect(drawn).toEqual(['sayfa-1', 'sayfa-0', 'sayfa-1']);
});
