import { continueRender, delayRender, staticFile } from 'remotion';
import type { Frame, SceneEnv } from '../../../game/src/art/cutscenes.js';

/**
 * Oyunun sprite atlası (game/public/assets/sprites.*, tools/sync-assets.mjs kopyalar), oyundaki CutScene.atlasEnv ile
 * aynı biçim: kare başına tuval (n) + siluet (k). Sahne bileşenleri `useAtlas()` ile hazır olmasını bekler.
 */
interface AtlasFrame {
  frame: { x: number; y: number; w: number; h: number };
  anchor?: { x: number; y: number };
}
export interface Atlas {
  img: HTMLImageElement;
  frames: Record<string, AtlasFrame>;
  frame: (name: string) => Frame;
  list: (prefix: string) => Frame[];
  anchor: (name: string) => { x: number; y: number };
  env: (spr: string) => SceneEnv;
}

let ready: Atlas | null = null;
const handle = delayRender('atlas');
const img = new Image();
img.src = staticFile('assets/sprites.png');
Promise.all([
  new Promise<void>((r, j) => {
    img.onload = () => r();
    img.onerror = j;
  }),
  fetch(staticFile('assets/sprites.json')).then(
    (r) => r.json() as Promise<{ frames: Record<string, AtlasFrame> }>,
  ),
])
  .then(([, json]) => {
    const cache = new Map<string, Frame>();
    const frame = (name: string): Frame => {
      const hit = cache.get(name);
      if (hit) return hit;
      const f = json.frames[name];
      if (!f) throw new Error(`atlas: ${name} yok`);
      const n = document.createElement('canvas');
      n.width = f.frame.w;
      n.height = f.frame.h;
      n.getContext('2d')!.drawImage(
        img,
        f.frame.x,
        f.frame.y,
        f.frame.w,
        f.frame.h,
        0,
        0,
        f.frame.w,
        f.frame.h,
      );
      let k: HTMLCanvasElement | null = null;
      const out: Frame = {
        n,
        get k() {
          if (!k) {
            k = document.createElement('canvas');
            k.width = n.width;
            k.height = n.height;
            const x = k.getContext('2d')!;
            x.drawImage(n, 0, 0);
            x.globalCompositeOperation = 'source-in';
            x.fillStyle = '#08060c';
            x.fillRect(0, 0, k.width, k.height);
          }
          return k;
        },
      };
      cache.set(name, out);
      return out;
    };
    const lists = new Map<string, Frame[]>();
    const list = (prefix: string) => {
      let l = lists.get(prefix);
      if (!l) {
        l = [];
        for (let i = 0; json.frames[`${prefix}_${i}`]; i++) l.push(frame(`${prefix}_${i}`));
        lists.set(prefix, l);
      }
      return l;
    };
    const env = (spr: string): SceneEnv => ({
      SP: new Proxy({} as Record<string, Frame[]>, { get: (_, k: string) => list(k) }),
      FR: new Proxy({} as Record<string, Record<string, Frame[]>>, {
        get: (_, ch: string) =>
          new Proxy({} as Record<string, Frame[]>, { get: (__, an: string) => list(`${ch}_${an}`) }),
      }),
      personaFr: (an: string, t: number, dt = 0.1) => {
        const fr = list(`${spr}_${an}`);
        return fr[Math.floor(t / dt) % fr.length].n;
      },
    });
    ready = {
      img,
      frames: json.frames,
      frame,
      list,
      anchor: (name) => json.frames[name]?.anchor ?? { x: 0.5, y: 1 },
      env,
    };
    continueRender(handle);
  })
  .catch((e) => {
    console.error(e);
    continueRender(handle);
  });

/** Atlas yüklendiyse döner (render sırasında delayRender sayesinde her zaman hazır). */
export const useAtlas = () => ready;
