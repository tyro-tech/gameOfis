import type Phaser from 'phaser';

/**
 * PC klavyesi (Cenk 2026-11-30: "tek butonlu sahneleri Enter'a basarak geçebileyim"): Enter / Space.
 * - Ana (sarı) düğmeler `confirmable` ile kaydolur; tuş, sahnede en son açılan görünür ana düğmeye basar.
 * - "Dokun, geç" ekranları (kahraman girişi, boss girişi) `onConfirm` ile doğrudan dinler.
 * - Açık bir modal (Ayarlar paneli) varken ana düğmeler tetiklenmez (`modal`).
 */
const stacks = new WeakMap<Phaser.Scene, Phaser.GameObjects.Container[]>();

const shown = (o: Phaser.GameObjects.Container) => {
  for (let p: Phaser.GameObjects.Container | null = o; p; p = p.parentContainer)
    if (!p.active || !p.visible || p.alpha === 0) return false;
  return true;
};

/** Ana düğmeyi Enter/Space'e bağla (ui/theme.ts button). */
export function confirmable(scene: Phaser.Scene, c: Phaser.GameObjects.Container, onTap: () => void) {
  const kb = scene.input.keyboard;
  if (!kb) return;
  let st = stacks.get(scene);
  if (!st) {
    const list: Phaser.GameObjects.Container[] = [];
    st = list;
    stacks.set(scene, list);
    const h = (e: KeyboardEvent) => {
      if (e.repeat || (scene.data.get('modal') ?? 0) > 0) return;
      for (let i = list.length - 1; i >= 0; i--) {
        const b = list[i];
        if (!b.active) {
          list.splice(i, 1);
          continue;
        }
        if (shown(b)) {
          (b.getData('tap') as () => void)();
          return;
        }
      }
    };
    kb.on('keydown-ENTER', h);
    kb.on('keydown-SPACE', h);
    scene.events.once('shutdown', () => {
      kb.off('keydown-ENTER', h);
      kb.off('keydown-SPACE', h);
      stacks.delete(scene);
    });
  }
  c.setData('tap', onTap);
  st.push(c);
}

/** Enter/Space bir kez → fn. Dönen fonksiyon dinlemeyi kaldırır (sahne kapanınca kendiliğinden kalkar). */
export function onConfirm(scene: Phaser.Scene, fn: () => void) {
  const kb = scene.input.keyboard;
  if (!kb) return () => {};
  const h = (e: KeyboardEvent) => {
    if (e.repeat) return;
    off();
    fn();
  };
  const off = () => {
    kb.off('keydown-ENTER', h);
    kb.off('keydown-SPACE', h);
  };
  kb.on('keydown-ENTER', h);
  kb.on('keydown-SPACE', h);
  scene.events.once('shutdown', off);
  return off;
}

/** Modal aç/kapa sayacı (Ayarlar paneli gibi): açıkken ana düğmeler klavyeyle tetiklenmez. */
export function markModal(scene: Phaser.Scene, owner: Phaser.GameObjects.GameObject) {
  scene.data.set('modal', (scene.data.get('modal') ?? 0) + 1);
  owner.once('destroy', () => scene.data.set('modal', Math.max(0, (scene.data.get('modal') ?? 1) - 1)));
}
