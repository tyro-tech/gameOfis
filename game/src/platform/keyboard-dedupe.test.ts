import { describe, expect, it } from 'vitest';
import { dedupeKeyboard } from './keyboard-dedupe';

/** Phaser 4.2.1 `KeyboardPlugin.update`'in ilgili kısmı: kuyruğun tamamı baştan, yalnız ardışık aynı olay atlanır. */
function fakePlugin() {
  const manager = { queue: [] as { code: number; type: string; timeStamp: number }[] };
  class Plugin {
    manager = manager;
    got: string[] = [];
    prev = { code: -1, time: -1, type: '' };
    update() {
      const queue = this.manager.queue;
      const len = queue.length;
      for (let i = 0; i < len; i++) {
        const e = queue[i];
        if (e.code === this.prev.code && e.timeStamp === this.prev.time && e.type === this.prev.type)
          continue;
        this.prev = { code: e.code, time: e.timeStamp, type: e.type };
        this.got.push(`${e.type}:${e.code}`);
      }
    }
  }
  /** yerel olay: kuyruğa it, sonra her eklentiyi işlet (KeyboardManager.onKeyDown) */
  const press = (plugins: Plugin[], type: string, code: number, t: number) => {
    manager.queue.push({ code, type, timeStamp: t });
    plugins.forEach((p) => p.update());
  };
  /** oyun adımı sonu: kuyruk yeni diziyle değişir (KeyboardManager.postUpdate) */
  const postStep = () => {
    manager.queue = [];
  };
  return { Plugin, manager, press, postStep };
}

const LEFT = 37,
  RIGHT = 39;
const frame = (press: ReturnType<typeof fakePlugin>['press'], pl: unknown[]) => {
  const p = pl as never[];
  press(p, 'keydown', LEFT, 1);
  press(p, 'keyup', LEFT, 2);
  press(p, 'keydown', RIGHT, 3);
  press(p, 'keyup', RIGHT, 4);
};

describe('klavye: tek kareye sığan olaylar tek kez yayımlanır (T18)', () => {
  it('yama olmadan Phaser aynı karedeki olayları yeniden oynatır (hatanın kendisi)', () => {
    const { Plugin, press } = fakePlugin();
    const p = new Plugin();
    frame(press, [p]);
    expect(p.got.filter((g) => g === `keydown:${RIGHT}`).length).toBeGreaterThan(1);
  });

  it('yamayla her fiziksel olay tam bir kez', () => {
    const { Plugin, press } = fakePlugin();
    dedupeKeyboard(Plugin.prototype);
    const p = new Plugin();
    frame(press, [p]);
    expect(p.got).toEqual([`keydown:${LEFT}`, `keyup:${LEFT}`, `keydown:${RIGHT}`, `keyup:${RIGHT}`]);
  });

  it('adım sonunda kuyruk yenilenince sayaç sıfırlanır: sonraki karenin olayları da gelir', () => {
    const { Plugin, press, postStep } = fakePlugin();
    dedupeKeyboard(Plugin.prototype);
    const p = new Plugin();
    frame(press, [p]);
    postStep();
    press([p], 'keydown', 13, 5); // Enter
    expect(p.got[p.got.length - 1]).toBe('keydown:13');
    expect(p.got.length).toBe(5);
  });

  it('her eklenti kuyruğu kendi sayacıyla görür; karede sonradan gelen eklenti baştan okur', () => {
    const { Plugin, manager, press } = fakePlugin();
    dedupeKeyboard(Plugin.prototype);
    const a = new Plugin(),
      b = new Plugin();
    press([a], 'keydown', LEFT, 1);
    press([a, b], 'keyup', LEFT, 2); // b ilk kez devrede: kuyruğu baştan görür
    press([a, b], 'keydown', RIGHT, 3);
    expect(a.got).toEqual([`keydown:${LEFT}`, `keyup:${LEFT}`, `keydown:${RIGHT}`]);
    expect(b.got).toEqual([`keydown:${LEFT}`, `keyup:${LEFT}`, `keydown:${RIGHT}`]);
    expect(manager.queue.length).toBe(3); // asıl kuyruk bozulmadı
  });

  it('iki kez kurulsa tek sarmal', () => {
    const { Plugin, press } = fakePlugin();
    dedupeKeyboard(Plugin.prototype);
    const once = Plugin.prototype.update;
    dedupeKeyboard(Plugin.prototype);
    expect(Plugin.prototype.update).toBe(once);
    const p = new Plugin();
    frame(press, [p]);
    expect(p.got.length).toBe(4);
  });
});
