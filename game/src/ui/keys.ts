import Phaser from 'phaser';

/**
 * PC klavyesi.
 * - Enter / Space: odaklı öğe varsa ona, yoksa sahnede en son açılan görünür ana (sarı) düğmeye basar (`confirmable`).
 * - Oklar / Tab (Cenk 2026-12-01: "terfi ekranı çıktığında oklarla aşağı yukarı gidip seçebileyim"): `focusable` ile
 *   kaydolan öğeler arasında uzamsal gezinme; odaklı öğenin çevresinde sarı çerçeve. Fare/dokunuş çerçeveyi gizler.
 *   Sol/Sağ yalnızca aynı satırdaki öğelere gider; Aşağı/Yukarı listenin sonunda başa sarar.
 * - Kapsam (`focusScope`): açık bir katman (terfi kartları, mola, Ayarlar) varken yalnızca onun içindekiler gezilir;
 *   katman kapanınca odak önceki öğeye döner.
 * - "Dokun, geç" ekranları `onConfirm` ile doğrudan dinler. Esc → `onBack`.
 */
type Obj = Phaser.GameObjects.GameObject & { parentContainer: Phaser.GameObjects.Container | null };
interface Item {
  hit: Obj;
  fire: () => void;
  /** odak çerçevesinin ölçüsü (varsayılan hit) */
  box: Obj;
  id?: string;
  /** odak göründüğünde (ör. kaydırma alanında görünür yap) */
  onFocus?: () => void;
  /** false: sarı odak çerçevesi çizilmez, öğe odağı kendisi gösterir (terfi kartı seçili hâli) */
  ring?: boolean;
}
interface Scope {
  root: Obj;
  prev: Item | null;
}
interface St {
  items: Item[];
  primary: Phaser.GameObjects.Container[];
  scopes: Scope[];
  focus: Item | null;
  lastId?: string;
  /** klavye kipi: son giriş tuştu (çerçeve görünür) */
  kbd: boolean;
  /** katman yeni açıldı: bu zamandan önce Enter/Space yutulur (kazara seçim olmasın) */
  armAt: number;
  ring: Phaser.GameObjects.Graphics;
  /** sahne Sol/Sağ'ı kendisi kullanıyorsa (karakter seçimi) gezinme yalnız aynı satırda öğe varsa tüketir */
  hFallback?: (dir: number) => void;
}
const states = new WeakMap<Phaser.Scene, St>();

const shown = (o: Obj) => {
  if (!o.active) return false;
  const v = o as unknown as { visible?: boolean; alpha?: number };
  if (v.visible === false || v.alpha === 0) return false;
  for (let p = o.parentContainer; p; p = p.parentContainer) if (!p.active || !p.visible) return false; // ebeveyn alfası: giriş animasyonu sırasında 0
  return true;
};
const inside = (o: Obj, root: Obj) => {
  if (o === root) return true;
  for (let p = o.parentContainer; p; p = p.parentContainer) if (p === root) return true;
  return false;
};
const bounds = (o: Obj) => (o as unknown as { getBounds: () => Phaser.Geom.Rectangle }).getBounds();

function st(scene: Phaser.Scene): St | null {
  const kb = scene.input.keyboard;
  if (!kb) return null;
  const s0 = states.get(scene);
  if (s0) return s0;
  const ring = scene.add.graphics().setDepth(5000);
  const S: St = { items: [], primary: [], scopes: [], focus: null, kbd: false, armAt: 0, ring };
  states.set(scene, S);

  const confirm = (e: KeyboardEvent) => {
    if (e.repeat || scene.time.now < S.armAt) return;
    const f = valid(S);
    if (f && S.kbd) return activate(f);
    if ((scene.data.get('modal') ?? 0) > 0 && !S.scopes.length) return;
    for (let i = S.primary.length - 1; i >= 0; i--) {
      const b = S.primary[i];
      if (!b.active) {
        S.primary.splice(i, 1);
        continue;
      }
      if (shown(b as Obj) && inScope(S, b as Obj)) return void (b.getData('tap') as () => void)();
    }
  };
  const nav = (e: KeyboardEvent) => {
    const k = e.key;
    let dx = 0,
      dy = 0;
    const vScroll = !!scene.data.get('scrollKeys'); // kaydırma alanı oklarla kayar (ui/scroll-area.ts bindKeys)
    if (vScroll && (k === 'ArrowUp' || k === 'ArrowDown')) return;
    if (k === 'ArrowUp') dy = -1;
    else if (k === 'ArrowDown') dy = 1;
    else if (k === 'ArrowLeft') dx = -1;
    else if (k === 'ArrowRight') dx = 1;
    else if (k === 'Tab') {
      e.preventDefault();
      return void tab(S, e.shiftKey ? -1 : 1);
    } else return;
    if (!move(S, dx, dy) && dx && S.hFallback) S.hFallback(dx);
  };
  const mouse = () => {
    if (S.kbd) {
      S.kbd = false;
      draw(S);
    }
  };
  kb.on('keydown-ENTER', confirm);
  kb.on('keydown-SPACE', confirm);
  kb.on('keydown', nav);
  scene.input.on('pointerdown', mouse);
  const tick = () => draw(S);
  scene.events.on('postupdate', tick);
  scene.events.once('shutdown', () => {
    kb.off('keydown-ENTER', confirm);
    kb.off('keydown-SPACE', confirm);
    kb.off('keydown', nav);
    scene.input.off('pointerdown', mouse);
    scene.events.off('postupdate', tick);
    states.delete(scene);
  });
  return S;
}

function topScope(S: St) {
  while (S.scopes.length && !S.scopes[S.scopes.length - 1].root.active) S.scopes.pop();
  return S.scopes[S.scopes.length - 1];
}
function inScope(S: St, o: Obj) {
  const sc = topScope(S);
  return !sc || inside(o, sc.root);
}
function candidates(S: St) {
  S.items = S.items.filter((i) => i.hit.active);
  return S.items.filter((i) => shown(i.hit) && inScope(S, i.hit));
}
function valid(S: St) {
  const f = S.focus;
  return f && f.hit.active && shown(f.hit) && inScope(S, f.hit) ? f : null;
}
/** başlangıç odağı: kapsamdaki ana düğme, yoksa okuma sırasındaki ilk öğe */
function initial(S: St, list: Item[]) {
  for (let i = S.primary.length - 1; i >= 0; i--) {
    const it = list.find((x) => x.box === (S.primary[i] as Obj));
    if (it) return it;
  }
  return order(list)[0];
}
function order(list: Item[]) {
  return list
    .map((i) => ({ i, b: bounds(i.box) }))
    .sort((a, b) =>
      Math.abs(a.b.centerY - b.b.centerY) > 6 ? a.b.centerY - b.b.centerY : a.b.centerX - b.b.centerX,
    )
    .map((x) => x.i);
}
function set(S: St, it: Item | null) {
  S.focus = it;
  S.kbd = true;
  if (it) {
    S.lastId = it.id;
    it.onFocus?.();
  }
  draw(S);
}
function move(S: St, dx: number, dy: number) {
  const list = candidates(S);
  if (!list.length) return false;
  const cur = valid(S);
  if (!cur || !S.kbd) {
    // ilk ok: önce çerçeveyi göster (yatay okta sahnenin kendi işi sürsün)
    if (dx && S.hFallback) return false;
    set(S, cur ?? initial(S, list));
    return true;
  }
  const a = bounds(cur.box);
  let best: Item | null = null,
    bestD = Infinity;
  for (const it of list) {
    if (it === cur) continue;
    const b = bounds(it.box);
    if (dx) {
      // yalnız aynı satır: dikey aralıklar örtüşmeli
      if (b.bottom <= a.top + 2 || b.top >= a.bottom - 2) continue;
      const d = (b.centerX - a.centerX) * dx;
      if (d <= 2) continue;
      if (d < bestD) {
        bestD = d;
        best = it;
      }
    } else {
      const d = (b.centerY - a.centerY) * dy;
      if (d <= 4) continue;
      // önce en yakın satır, o satırda yatayca en yakın öğe (satır toleransı 8 px)
      const score = Math.round(d / 8) * 10000 + Math.abs(b.centerX - a.centerX);
      if (score < bestD) {
        bestD = score;
        best = it;
      }
    }
  }
  if (!best && dy) {
    // liste sonu: başa / sona sar
    const o = order(list);
    best = dy > 0 ? o[0] : o[o.length - 1];
    if (best === cur) return true;
  }
  if (!best) return false;
  set(S, best);
  return true;
}
function tab(S: St, dir: number) {
  const list = order(candidates(S));
  if (!list.length) return;
  const cur = valid(S);
  const i = cur && S.kbd ? list.indexOf(cur) : dir > 0 ? -1 : 0;
  set(S, list[(i + dir + list.length) % list.length]);
}
function activate(it: Item) {
  const c = it.box as unknown as Phaser.GameObjects.Container;
  if (c.scene && 'scale' in c) {
    c.scene.tweens.add({ targets: c, scale: { from: 0.95, to: 1 }, duration: 120 });
  }
  it.fire();
}
function draw(S: St) {
  const g = S.ring;
  if (!g.active) return;
  g.clear();
  const f = S.kbd ? valid(S) : null;
  if (!f || f.ring === false) return;
  const b = bounds(f.box),
    t = g.scene.time.now,
    pad = 3 + Math.round((Math.sin(t / 160) + 1) * 1);
  g.lineStyle(3, 0x15171c, 1).strokeRect(
    b.x - pad - 1,
    b.y - pad - 1,
    b.width + pad * 2 + 2,
    b.height + pad * 2 + 2,
  );
  g.lineStyle(2, 0xffd84d, 1).strokeRect(b.x - pad, b.y - pad, b.width + pad * 2, b.height + pad * 2);
  // köşe imleri (pixel his)
  g.fillStyle(0xffffff, 1);
  for (const [x, y] of [
    [b.x - pad - 1, b.y - pad - 1],
    [b.right + pad - 2, b.y - pad - 1],
    [b.x - pad - 1, b.bottom + pad - 2],
    [b.right + pad - 2, b.bottom + pad - 2],
  ])
    g.fillRect(x, y, 3, 3);
}

/**
 * Klavyeyle gezilebilir öğe. `hit` görünürlük/kapsam için, `box` çerçeve için (varsayılan hit).
 * Aynı `id` ile yeniden kurulan öğe (ör. dükkân satırı satın alınca yeniden çizilir) odağı geri alır.
 */
export function focusable(
  scene: Phaser.Scene,
  hit: Phaser.GameObjects.GameObject,
  fire: () => void,
  o: { box?: Phaser.GameObjects.GameObject; id?: string; onFocus?: () => void; ring?: boolean } = {},
) {
  const S = st(scene);
  if (!S) return;
  const it: Item = {
    hit: hit as Obj,
    fire,
    box: (o.box ?? hit) as Obj,
    id: o.id,
    onFocus: o.onFocus,
    ring: o.ring,
  };
  S.items.push(it);
  if (o.id && S.kbd && S.lastId === o.id && !valid(S)) S.focus = it;
}

/** Ana düğmeyi Enter/Space'e bağla (ui/theme.ts button). */
export function confirmable(scene: Phaser.Scene, c: Phaser.GameObjects.Container, onTap: () => void) {
  const S = st(scene);
  if (!S) return;
  c.setData('tap', onTap);
  S.primary.push(c);
}

/**
 * Katman açıldı: yalnızca `root` içindeki öğeler gezilir. Klavye kipindeyse odak hemen katmanın ilk öğesine geçer
 * (`first`), katman kapanınca önceki odağa döner.
 */
export function focusScope(
  scene: Phaser.Scene,
  root: Phaser.GameObjects.GameObject,
  first?: Phaser.GameObjects.GameObject,
  /** fareli/klavyeli cihazda odağı baştan göster (terfi kartları) */
  auto = false,
) {
  const S = st(scene);
  if (!S) return;
  const sc: Scope = { root: root as Obj, prev: valid(S) };
  S.scopes.push(sc);
  if (auto && !scene.sys.game.device.input.touch) {
    S.kbd = true;
    S.armAt = scene.time.now + 350;
  }
  if (S.kbd) {
    S.focus = null;
    scene.time.delayedCall(0, () => {
      const list = candidates(S);
      const it =
        (first && list.find((i) => i.hit === first || i.box === first)) ||
        (list.length ? initial(S, list) : null);
      if (it) set(S, it);
    });
  }
  root.once('destroy', () => {
    S.scopes = S.scopes.filter((x) => x !== sc);
    if (sc.prev && sc.prev.hit.active) S.focus = sc.prev;
    draw(S);
  });
}

/** Sahne Sol/Sağ'ı kendisi kullanıyor (karakter seçimi): aynı satırda öğe yoksa `fn(±1)` çağrılır. */
export function horizontalFallback(scene: Phaser.Scene, fn: (dir: number) => void) {
  const S = st(scene);
  if (S) S.hFallback = fn;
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

/** Esc / Backspace → fn (geri). Açık modal varken çalışmaz. */
export function onBack(scene: Phaser.Scene, fn: () => void) {
  const kb = scene.input.keyboard;
  if (!kb) return;
  const h = (e: KeyboardEvent) => {
    if (e.repeat || (e.key !== 'Escape' && e.key !== 'Backspace')) return;
    if ((scene.data.get('modal') ?? 0) > 0) return;
    fn();
  };
  kb.on('keydown', h);
  scene.events.once('shutdown', () => kb.off('keydown', h));
}

/** Modal aç/kapa sayacı (Ayarlar paneli gibi): açıkken arkadaki öğeler gezilmez, Esc geri gitmez. */
export function markModal(
  scene: Phaser.Scene,
  owner: Phaser.GameObjects.GameObject,
  first?: Phaser.GameObjects.GameObject,
  /** odağı baştan göster (`focusScope auto`) */
  auto = false,
) {
  scene.data.set('modal', (scene.data.get('modal') ?? 0) + 1);
  owner.once('destroy', () => scene.data.set('modal', Math.max(0, (scene.data.get('modal') ?? 1) - 1)));
  focusScope(scene, owner, first, auto);
}
