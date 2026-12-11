import type Phaser from 'phaser';
import { GOLD } from '../data';
import { addGoldTexture } from '../art/gold-art';
import { Audio } from './audio';
import { streamRng } from './gen';
import type { Rng } from './rng';
import { ultiMagnet } from './ulti-fx';
import {
  addBag,
  bagCount,
  bagKind,
  dropGold,
  emptyBag,
  goldOn,
  goldSrc,
  rollGold,
  stepGold,
  toastBody,
  toastQ,
  type GoldBag,
  type GoldItem,
} from './bullion';
import type { GameScene } from '../scenes/GameScene';

/**
 * F6W gram altın, sahne yapıştırıcısı (kural `bullion.ts`, veri `data/gold.json`). GameScene'de yalnız beş kanca:
 * `makeBullion` (init), `bullionKill` (kill), `bullionStep` (step), `bullionSync` (render), `bullionBag` (gün sonu).
 * Kapalıyken (Fazla Mesai, eğitim, Vaka, `?gold=0`) durum null: hiçbir kanca çalışmaz, RNG çekilmez.
 * Zar kendi tohumlu akışından (`streamRng(seed, 'gold')`): ana simülasyon RNG'si değişmez.
 */
export interface BullionSt {
  rng: Rng;
  items: GoldItem[];
  spr: Map<GoldItem, Phaser.GameObjects.Image>;
  /** run boyunca toplanan (gün sonunda prime) */
  total: GoldBag;
  /** son espri satırı (art arda tekrar etmesin) */
  lastQ: string | null;
  /** ekranda espri (yazının q'su ya da kahramanın lafı) kalan süre (sim sn): doluyken yeni espri yok */
  jokeT: number;
  /** toplama parıltıları (kozmetik, en çok GLINT_CAP) */
  glints: { x: number; y: number; t: number; img: Phaser.GameObjects.Image }[];
}

const GLINT_CAP = 6,
  GLINT_T = 0.3,
  /** toplama yazısı: gövde ve espri ömrü (sn) */
  BODY_LIFE = 1.0,
  Q_LIFE = 1.7;

export function makeBullion(
  search: string,
  seed: number,
  run: { rule: string; tutorial: boolean },
): BullionSt | null {
  if (!goldOn(search, run)) return null;
  return {
    rng: streamRng(seed, 'gold'),
    items: [],
    spr: new Map(),
    total: emptyBag(),
    lastQ: null,
    jokeT: 0,
    glints: [],
  };
}

/** Altın şu an işler mi: Fazla Mesai'ye "Kal" ile geçilince ve metrobüs eğitiminde durur. */
const live = (g: GameScene) => !!g.bullion && !g.ot && !g.tut;

/** Devrilen düşman: kaynağına göre zar, düşerse yere (yer doluysa en yakın altına eklenir). */
export function bullionKill(
  g: GameScene,
  e: { type: string; x: number; y: number; boss?: boolean; seg?: boolean; grp?: boolean },
  reward: boolean,
) {
  const st = g.bullion;
  if (!st || !live(g)) return;
  const src = goldSrc(e, reward);
  if (!src) return;
  const bag = rollGold(src, () => st.rng.next());
  if (!bagCount(bag)) return;
  // boss parçaları biraz dağılsın (tek nokta değil); konum zarı da altın akışından
  const n = bagCount(bag);
  if (src === 'boss' && n > 1) {
    for (const k of ['tam', 'ceyrek', 'gram'] as const)
      for (let i = 0; i < bag[k]; i++) {
        const one = emptyBag();
        one[k] = 1;
        put(g, st, one, e.x + (st.rng.next() - 0.5) * 36, e.y + (st.rng.next() - 0.5) * 24);
      }
    return;
  }
  put(g, st, bag, e.x, e.y - 4);
}

function put(g: GameScene, st: BullionSt, bag: GoldBag, x: number, y: number) {
  const it = dropGold(st.items, bag, x, y);
  if (!it) return;
  addGoldTexture(g);
  st.spr.set(it, g.add.image(Math.round(x), Math.round(y), 'gold', `gold_${bagKind(bag)}_0`).setDepth(-999));
}

function drop(st: BullionSt, it: GoldItem) {
  st.spr.get(it)?.destroy();
  st.spr.delete(it);
}

/** Çekim + toplama (simülasyon adımı). */
export function bullionStep(g: GameScene, dt: number) {
  const st = g.bullion;
  if (!st) return;
  if (!live(g)) {
    // Fazla Mesai'ye geçildi: yerde kalan altın sessizce kalkar (Fazla Mesai'de altın yok)
    if (st.items.length) {
      for (const it of st.items) drop(st, it);
      st.items = [];
    }
    return;
  }
  if (st.jokeT > 0) st.jokeT -= dt;
  if (!st.items.length) return;
  const p = g.p;
  for (const it of stepGold(st.items, p.x, p.y, p.magnet * ultiMagnet(g), dt)) collect(g, st, it);
  st.items = st.items.filter((it) => !it.got);
}

function collect(g: GameScene, st: BullionSt, it: GoldItem) {
  addBag(st.total, it.bag);
  drop(st, it);
  const p = g.p;
  Audio.sfx('gold');
  if (st.glints.length < GLINT_CAP) {
    addGoldTexture(g);
    st.glints.push({
      x: p.x,
      y: p.y - 12,
      t: 0,
      img: g.add.image(Math.round(p.x), Math.round(p.y - 12), 'gold', 'gold_glint_0').setDepth(1e5),
    });
  }
  g.floatText(p.x, p.y - 34, toastBody(it.bag), '#ffd84d', 1, undefined, BODY_LIFE);
  // kahraman lafı (quip.json pick_gold): havuz boşsa ya da başka laf bekliyorsa hiç çağrılmaz (RNG çekilmez);
  // aynı anda iki espri yok: kahraman konuşuyorsa (bekleyen ya da balondaki laf) ya da bir espri hâlâ ekrandaysa
  // (art arda toplama) yalnız gövde; laf çıkarsa toplama yazısının esprisi gizlenir
  if (st.jokeT > 0 || g.speech.busy() || g.bubbles.some((b) => b.e === p)) return;
  // şans altının kendi akışından, satır `answer` ile (speech.quip ana RNG'yi çeker: bot simülasyonu kaymasın)
  const said = g.speech.can('pick_gold') && st.rng.next() < GOLD.quip && g.speech.answer('pick_gold', 0.25);
  if (said) {
    st.jokeT = Q_LIFE;
    return;
  }
  const q = toastQ(it.bag, g.lineRng.next(), st.lastQ);
  if (!q) return;
  st.lastQ = q;
  st.jokeT = Q_LIFE;
  g.floatText(p.x, p.y - 48, q, '#fff3b0', 0.75, undefined, Q_LIFE);
}

/** Çizim: yerdeki altın (kısa parıltı karesi) ve toplama parıltıları. Gerçek kare süresi `dt` (sn). */
export function bullionSync(g: GameScene, dt: number) {
  const st = g.bullion;
  if (!st) return;
  for (const it of st.items) {
    const s = st.spr.get(it);
    if (!s) continue;
    // her ~1,4 sn'de bir 0,14 sn parıltı pikseli; nesneye göre faz kayması (hepsi birden yanıp sönmesin)
    const ph = (it.a + (it.x % 7) * 0.2) % 1.4,
      f = `gold_${bagKind(it.bag)}_${ph < 0.14 ? 1 : 0}`;
    if (s.frame.name !== f) s.setFrame(f);
    s.setPosition(Math.round(it.x), Math.round(it.y - Math.abs(Math.sin(it.a * 3)) * 2));
  }
  if (!st.glints.length) return;
  const d = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 0;
  for (const gl of st.glints) {
    gl.t += d;
    const i = Math.min(2, Math.floor((gl.t / GLINT_T) * 3));
    gl.img.setFrame(`gold_glint_${i}`).setPosition(Math.round(gl.x), Math.round(gl.y - gl.t * 10));
    if (gl.t >= GLINT_T) gl.img.destroy();
  }
  st.glints = st.glints.filter((gl) => gl.t < GLINT_T);
}

/** Gün sonu: toplanan altın (hiç yoksa / kapalıyken undefined). */
export function bullionBag(g: GameScene): GoldBag | undefined {
  const st = g.bullion;
  return st && bagCount(st.total) > 0 ? { ...st.total } : undefined;
}
