import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import INDEX_ from '../../public/assets/bosses.json';
import { entranceDone, entranceOf, ENTRANCES, warmEntrance } from './boss-entrances';
import { buildBoard, buildBosses, buildFinale } from './boss-look';
import { BOOT_PAGES, loadPage, pageUrl, slicePage } from './boss-pages';
import { BEDO_INK_ENTRANCE } from './bedo-ink-figure';
import { CEO_INK_ENTRANCE } from './ceo-ink-figure';
import { HAYRO_INK_ENTRANCE } from './hayro-ink-figure';
import { IK_INK_ENTRANCE } from './ik-ink-figure';
import { KILIT_INK_ENTRANCE } from './kilitcioglu-ink-figure';
import { MUTE_INK_ENTRANCE } from './mute-ink-figure';
import { SIZI_INK_ENTRANCE } from './sizi-ink-figure';
import { MUTE_FRAMES } from './mute-art';
import { HAYRO_FRAMES } from './hayro-art';
import { IK_FRAMES } from './ik-art';
import { KILIT_FRAMES } from './kilitcioglu-art';
import { CEO_FRAMES } from './ceo-art';
import { BEDO_FRAMES } from './bedo-art';
import { SIZI_FRAMES } from './sizi-art';

const INDEX = INDEX_ as unknown as Record<
  string,
  { frames: Record<string, number[]>; rest?: number[]; hold?: number[] }
>;
const ROOT = path.resolve(__dirname, '../..'),
  file = (key: string) => path.join(ROOT, 'public', pageUrl(key)),
  tool = (f: string) => import(/* @vite-ignore */ path.join(ROOT, 'tools', f));
const INK = {
  mute: MUTE_INK_ENTRANCE,
  kuyruk: HAYRO_INK_ENTRANCE,
  can: IK_INK_ENTRANCE,
  bedo: BEDO_INK_ENTRANCE,
  gm: CEO_INK_ENTRANCE,
  m55: KILIT_INK_ENTRANCE,
  sizi: SIZI_INK_ENTRANCE,
};

describe('ince piksel boss sayfaları (npm run game:bosses)', () => {
  it('sayfalar çizimle aynı; kırmızıysa: npm run game:bosses', { timeout: 300_000 }, async () => {
    const { bossPages, pageFile } = await tool('boss-atlas.mjs'),
      { decode } = await tool('png-rgba.mjs'),
      { pages, index } = await bossPages();
    expect(INDEX, 'npm run game:bosses').toEqual(index);
    const files = readdirSync(path.join(ROOT, 'public/assets')).filter((f) => /^(boss|ent)-.*\.png$/.test(f));
    expect(files.sort()).toEqual(Object.keys(pages).map(pageFile).sort());
    for (const key in pages) {
      const p = decode(file(key));
      expect([p.w, p.h], key).toEqual([pages[key].w, pages[key].h]);
      expect(Buffer.compare(p.px, pages[key].px), `${key}: npm run game:bosses`).toBe(0);
    }
  });

  it('sahadaki her kare sayfasında; açılışta yalnız saha ve büst sayfaları', () => {
    const field = {
      mute: MUTE_FRAMES,
      kuyruk: HAYRO_FRAMES,
      ik: IK_FRAMES,
      kilit: KILIT_FRAMES,
      bedo: BEDO_FRAMES,
      sizi: SIZI_FRAMES,
    };
    for (const [spr, t] of Object.entries(field))
      expect(Object.keys(INDEX[`boss_${spr}`].frames).sort(), spr).toEqual(Object.keys(t).sort());
    expect(
      ['gm', 'gmk1', 'gmk2', 'gmk3'].flatMap((k) => Object.keys(INDEX[`boss_${k}`].frames)).sort(),
    ).toEqual(Object.keys(CEO_FRAMES).sort());
    for (const k of BOOT_PAGES) expect(existsSync(file(k)), k).toBe(true);
    expect(BOOT_PAGES.some((k) => k.startsWith('ent_'))).toBe(false);
  });

  it.each(Object.entries(INK))('%s: sahne kaydı çizimle aynı, istediği her kare sayfada', (type, ink) => {
    const a = ENTRANCES[type],
      { frames: _, prop, ...rest } = ink,
      page = INDEX[`ent_${type}`].frames;
    expect({ ...a, lean: undefined }).toEqual({ ...rest, prop: { n: prop.n, px: prop.px } });
    for (const f of [
      ...a.move.map((m) => m.f),
      ...a.hold,
      a.glint.f,
      ...a.vs.talk,
      a.vs.rest,
      a.vs.blink,
      a.quick,
    ])
      expect(page[f]?.slice(2), f).toEqual([a.w * 2 + 4, a.h * 2 + 4]);
    expect(page.prop0).toBeDefined();
    for (const b of [type, `${type}_bare`]) expect(INDEX.boss_bust.frames[b]?.slice(2), b).toEqual([64, 72]);
  });
});

describe('sayfa yükleme', () => {
  afterEach(() => vi.unstubAllGlobals());
  const image = (ok = true) =>
    vi.stubGlobal(
      'Image',
      class {
        src = '';
        decode = () => (ok ? Promise.resolve() : Promise.reject(new Error('ağ yok')));
      },
    );
  const scene = (keys: string[], json: unknown = INDEX) => {
    // eski atlasın aynı adlı animasyonları
    const A = new Map(['gmk1', 'gmk2', 'gmk3', 'sizi'].map((k) => [k, 'sp']));
    const T = new Map(keys.map((k) => [k, new Map<string, { pivotX?: number }>()]));
    return {
      cache: { json: { get: () => json } },
      textures: {
        exists: (k: string) => T.has(k),
        addImage: (k: string) => void T.set(k, new Map()),
        remove: (k: string) => void T.delete(k),
        get: (k: string) => ({
          has: (n: string) => T.get(k)!.has(n),
          add: (n: string) => (T.get(k)!.set(n, {}), T.get(k)!.get(n)),
        }),
      },
      anims: {
        exists: (k: string) => A.has(k),
        remove: (k: string) => void A.delete(k),
        create: (d: { key: string; frames: { key: string }[] }) => void A.set(d.key, d.frames[0].key),
      },
      T,
      A,
    } as unknown as Parameters<typeof loadPage>[0] & {
      T: typeof T;
      A: typeof A;
    };
  };
  it('kareler çapayla bir kez eklenir; sayfa ya da dizin yoksa çökmez', () => {
    const s = scene(['boss_mute']);
    expect(slicePage(s, 'boss_mute', [0.5, 0.8])).toBe(true);
    expect(s.T.get('boss_mute')!.size).toBe(Object.keys(INDEX.boss_mute.frames).length);
    expect([...s.T.get('boss_mute')!.values()][0]).toMatchObject({
      customPivot: true,
      pivotX: 0.5,
      pivotY: 0.8,
    });
    expect(slicePage(s, 'boss_mute')).toBe(true);
    expect(slicePage(s, 'boss_ik')).toBe(false);
    expect(slicePage(scene(['boss_mute'], null), 'boss_mute')).toBe(false);
    expect(() => loadPage(scene([], null), 'ent_mute')).not.toThrow();
  });

  it('açılış: yüklenen her sayfa karelere bölünür (büst dahil; bölünmezse eski çizime düşer)', () => {
    const s = scene(BOOT_PAGES);
    buildBosses(s);
    for (const k of BOOT_PAGES) expect([...s.T.get(k)!.keys()], k).toEqual(Object.keys(INDEX[k].frames));
  });

  it('kurul ve Sizi arka planda gelir: kareler çapalı, animasyonlar yeni dokudan (atlastaki eskisi değil)', async () => {
    image();
    const s = scene([]);
    buildBoard(s);
    buildFinale(s);
    await vi.waitFor(() => expect(s.T.size).toBe(4));
    for (const k of ['gmk1', 'gmk2', 'gmk3', 'sizi']) {
      expect(s.A.get(k), k).toBe(`boss_${k}`);
      expect([...s.T.get(`boss_${k}`)!.values()][0], k).toMatchObject({ customPivot: true });
    }
  });

  it('boss sahnesi: yaklaşınca gelir, oynayınca bırakılır; ağ yoksa hata fırlamaz', async () => {
    image();
    const s = scene([]);
    expect(entranceOf(s, 'mute')).toBeNull();
    warmEntrance(s, ['mute']);
    await vi.waitFor(() => expect(entranceOf(s, 'mute')).not.toBeNull());
    expect(s.T.get('ent_mute')!.size).toBe(Object.keys(INDEX.ent_mute.frames).length);
    warmEntrance(s, []); // kart henüz açılmadı: kalır
    expect(entranceOf(s, 'mute')).not.toBeNull();
    entranceDone('mute');
    warmEntrance(s, []);
    expect(s.T.has('ent_mute')).toBe(false);
    image(false);
    warmEntrance(s, ['can']);
    await new Promise((r) => setTimeout(r, 0));
    expect(entranceOf(s, 'can')).toBeNull();
  });
});
