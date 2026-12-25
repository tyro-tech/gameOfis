import { openZarf } from './evo-zarf-fx';
import type { ZarfSrc } from './evo-zarf';
import { PERSONA } from '../data';
import { teaHeal } from './choices-fx';
import type Phaser from 'phaser';
import { Audio } from './audio';
import { Sound } from './sound';
import type { GameScene } from '../scenes/GameScene';
import { teaBase } from './lines/day-log';
import { foeDrops, lowFoe, swapPick } from './loot';
import { lootApply } from './loot-fx';
import { venueRush } from './venue';
import { LOOT_TEX } from '../art/loot-art';
import { PICK_GLOW, pickFrameAt } from '../art/pickup-art';

/**
 * Yerden toplanan eşyalar — prototipteki applyPick() (v2-game.js 406–410), toplama updGems() içinde,
 * düşüş kill() içinde (403). Çay: Murat Bey ve nadir düşüş; simit, toplu mail: nadir düşüş; zarf: boss ve onay zinciri.
 */
/** `sil` / `klasor` / `bakim`: C zemin eşyaları (yalnız loot profili açık modda; `loot-fx.ts lootApply`) */
export type PickKind = 'cay' | 'simit' | 'mailpick' | 'zarf' | 'sil' | 'klasor' | 'bakim' | 'lira';
export interface Pick {
  k: PickKind;
  x: number;
  y: number;
  /** yaşı (sn): parlama ve zıplama animasyonu */
  a: number;
  got?: boolean;
  /** Murat Bey elden getirdi (`npcs.ts`; `murat.kus` kapsamı) */
  byMurat?: boolean;
  /** zarf kaynağı (G, `systems/evo-zarf.ts`): elit, boss ya da onay zinciri; evrim kuralı yalnız elit/boss zarfına bakar */
  src?: ZarfSrc;
  /** `_0..3` kareli çizim (`pickup-art.ts pickFrameAt`): ₺ döner, diğerleri parlar */
  anim?: boolean;
  spr: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Ellipse;
}

export const PICK_RADIUS = 12;
/** Ekranda aynı anda en çok bu kadar düşüş (prototip: S.picks.length < 12). */
export const MAX_DROPS = 12;
/** Normal düşmandan düşüş eşikleri (birikimli): çay %0,7 · simit %0,3 · toplu mail %0,3 */
const DROP = { cay: 0.007, simit: 0.01, mailpick: 0.013 } as const;

export function addPick(s: GameScene, k: PickKind, x: number, y: number, src?: ZarfSrc): Pick {
  const glow = s.add.ellipse(x, y - 1, 14, 5, PICK_GLOW[k] ?? 0xffd84d, 0.2).setDepth(-500);
  // yere düşen eşya çizimi `art/pickup-art.ts` (loot dokusu, `_0..3`) önce; yoksa atlas `sp` (çay, toplu mail, zarf)
  const f = `${k}_0`,
    own = s.textures.exists(LOOT_TEX) && s.textures.get(LOOT_TEX).has(f),
    spr = s.add
      .image(x, y, own ? LOOT_TEX : s.textures.get('sp').has(f) ? 'sp' : LOOT_TEX, f)
      .setOrigin(0.5, 1)
      .setDepth(y);
  const pk: Pick = { k, x, y, a: 0, spr, glow };
  if (own && s.textures.get(LOOT_TEX).has(`${k}_1`)) pk.anim = true;
  if (src) pk.src = src;
  s.picks.push(pk);
  return pk;
}

/** Normal düşman ölünce şans eseri düşüş (boss/zincir düşüşleri ayrı). */
export function rollDrop(s: GameScene, x: number, y: number) {
  if (s.picks.length >= MAX_DROPS) return;
  const r = s.rng.next();
  const rule = s.loot?.rule;
  if (!foeDrops(rule)) {
    // loot paketi (Mülakat): sıradan düşman yalnız XP gem bırakır; zar yine çekildi. Düşük can telafisi: aynı zarla simit,
    // oyuncunun ayağına (kaçarken geri dönüp toplamak gerekmesin; zayıf oyuncu baskı altında yerdekine gitmez)
    const L = s.loot;
    const food = venueRush(s.venue, s.t).food; // mekân akını
    if (L && r < food * lowFoe(rule, s.p.hp / s.p.maxHp, s.t, L.stats.pity ?? 0, s.p.level)) {
      addPick(s, 'simit', s.p.x, s.p.y);
      L.stats.pity = (L.stats.pity ?? 0) + 1;
    }
    return;
  }
  if (r < DROP.cay) addPick(s, 'cay', x, y);
  else if (r < DROP.simit) addPick(s, 'simit', x, y);
  else if (r < DROP.mailpick) addPick(s, swapPick(s.loot?.rule ?? null, 'mailpick') as PickKind, x, y); // C: Mülakat'ta Ortak Klasör
}

export function applyPick(s: GameScene, k: PickKind, byMurat = false, src?: ZarfSrc) {
  const p = s.p;
  s.picked[k] = (s.picked[k] ?? 0) + 1;
  if (k === 'zarf') Sound.event('envelope');
  else Audio.sfx('pickup');
  if (k === 'cay') {
    // twist: Murat Bey döndü / küs (ya da dünkü Lafı kes bayrağı: `teaMod`) · gündem: iyileştirme çarpanı · lanet: Çaysız Mesai (0)
    // Faz E: Çay Günü ×1,3 ve Demlik ilk çay +20 (systems/choices-fx.ts teaHeal; kapalıyken aynen)
    const h = s.dfx.regen0
      ? 0
      : teaHeal(
          s,
          Math.round(
            teaBase(s.teaMod, byMurat) * s.dfx.heal * (PERSONA[s.persona]?.teaMul ?? 1), // Murat Bey: çay ona iki kat
          ),
        );
    p.hp = Math.min(p.maxHp, p.hp + h);
    s.floatText(p.x, p.y - 30, `+${h} çay`, '#ff9a7a');
    s.speech.quip('cay', 0.2, 0.5);
  } else if (k === 'simit') {
    const h = Math.round(60 * s.dfx.heal);
    p.hp = Math.min(p.maxHp, p.hp + h);
    s.floatText(p.x, p.y - 30, `+${h} simit`, '#e9c46a');
    s.speech.quip('simit', 0.2, 0.6);
  } else if (k === 'mailpick') {
    for (const g of s.gems) g.mag = true;
    s.floatText(p.x, p.y - 30, 'Toplu mail!', '#a9d8ff');
    s.speech.quip('mail', 0.2, 0.6);
  } else if (lootApply(s, k)) {
    // C: Tümünü Sil / Ortak Klasör / Sistem Bakımda (loot-fx.ts)
  } else if (k === 'zarf' && s.evoRule) {
    openZarf(s, src); // G + D: Survivor evrim kuralı (modes.json evo); kaşe + içerik, ekran açmaz
  } else if (k === 'zarf') {
    s.grantBonus(); // T39 tek kapı: ekran açmaz, sonraki terfi ekranına +1 seçim (çubuğu hızlandırmaz)
    s.floatText(p.x, p.y - 30, 'İkramiye! +1 seçim', '#ffc94d');
    s.speech.quip('zarf', 0.3, 0.8);
  }
}

export function updatePicks(s: GameScene, dt: number) {
  const p = s.p;
  for (const k of s.picks) {
    k.a += dt;
    if (k.k === 'lira') {
      // ₺ gem gibi mıknatısla gelir (oyuncu toplamak için tek tek yürümesin)
      const dx = p.x - k.x,
        dy = p.y - k.y,
        d = Math.hypot(dx, dy) || 1;
      if (d < p.magnet) {
        const st = Math.min(240 * dt, d);
        k.x += (dx / d) * st;
        k.y += (dy / d) * st;
      }
    }
    if (Math.hypot(p.x - k.x, p.y - k.y) < PICK_RADIUS) {
      k.got = true;
      applyPick(s, k.k, !!k.byMurat, k.src);
    }
  }
  for (const k of s.picks)
    if (k.got) {
      // toplama anı: gem gibi kısa pop (×2 → ×1 söner, `feel.ts`) + küçük yıldız; sprite pop bitince silinir
      s.feel.pop(k.spr.setDepth(p.y + 1), s.time.now);
      s.sparks.star(k.x, k.y - 6);
      k.glow.destroy();
    }
  s.picks = s.picks.filter((k) => !k.got);
}

export function syncPicks(s: GameScene) {
  for (const k of s.picks) {
    const lift = Math.abs(Math.sin(k.a * 3));
    // zemin parıltısı eşya yükseldikçe daralır (gölge gibi; zeminden ayrılır), rengi eşyanınki
    k.glow
      .setFillStyle(PICK_GLOW[k.k] ?? 0xffd84d, 0.2 + 0.12 * Math.sin(k.a * 5))
      .setPosition(Math.round(k.x), Math.round(k.y) - 1)
      .setSize(14 - Math.round(lift * 4), 5);
    k.spr.setPosition(Math.round(k.x), Math.round(k.y - 1 - lift * 3));
    if (k.anim) k.spr.setFrame(`${k.k}_${pickFrameAt(k.k, k.a, k.x)}`);
  }
}
