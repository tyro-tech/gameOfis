import { ED, type Choice, type ChoiceScene } from '../data';
import type { GameScene, Enemy } from '../scenes/GameScene';
import { fxOf, midBase, record, sceneOfMid, stackFx } from './choices';
import { Save } from './save';

/**
 * Diyalog seçiminin sahne yapıştırıcısı (Kart T10): seçimi canlı GameScene'e uygular. Saf hesap `systems/choices.ts`.
 * GameScene'e dokunmadan: günün etkisi `g.dfx`'e yığılır (doğma, can, iyileşme, XP canlı okunur; boss canı doğarken),
 * ulti çubuğu `g.ultiBar.add`, Murat Bey'in fısıltısı zaman çizelgesine banner olayı, Lafı kes bedeli `npcs.ts`
 * (çay) ve `bosses.ts` (boss ilk darbe + hız) kayıttaki bugünkü seçimden okur.
 */

/** Sahnenin boss tipi: MID kökü bir boss ise o (can, bedo, gm…). */
export const bossOfMid = (mid: string) => {
  const b = midBase(mid);
  return ED[b]?.boss ? b : null;
};

/** Günün sıradaki ilk boss'u (fısıltı için). */
export function nextBoss(g: GameScene) {
  return g.timeline?.peek(g.t, Infinity).find((e) => e.do === 'boss' && e.type) ?? null;
}

/**
 * Seçimi uygula + kaydet. `mid`: sahneyi açan gün içi ara sahne. Aynı sahne günde bir kez (ikinci çağrı false).
 * Nötr (geç / ara sahneler kapalı) için çağrılmaz.
 */
export function applyChoice(g: GameScene, scene: ChoiceScene, ch: Choice, mid: string): boolean {
  const bossType = bossOfMid(mid),
    f = fxOf(scene, ch),
    sv = Save.data,
    here = scene === 'murat' ? g.npcs?.find((n) => n.cue && !n.gone) : undefined;
  const extra =
    scene === 'boss'
      ? { bossType: bossType ?? undefined }
      : scene === 'mudur'
        ? { mudurType: bossType ?? undefined }
        : f.noTea
          ? // Murat bu ziyaret için zaten yoldaysa (sahne onu görünce açılır) sayaç onu da saydı: ziyaret öncesi sayı
            { muratAt: g.muratVisits - (here ? 1 : 0) }
          : {};
  if (!record(sv, scene, ch, extra)) return false;
  if (here && f.noTea) here.dry = true; // bu ziyaret çaysız, sessiz
  g.dfx = stackFx(g.dfx, f, bossType);
  g.recompute();
  if (f.bar && !f.firstHit) g.ultiBar?.add(f.bar); // boss'unki doğarken (bossKick)
  if (f.hint) {
    const b = nextBoss(g);
    if (b) {
      const at = Math.max(g.t, b.t - f.hint * (g.scale_ || 1));
      g.timeline.add({
        t: at,
        do: 'banner',
        title: 'FISILTI',
        sub: `${f.hint} sn sonra: ${ED[b.type!]?.name ?? b.type}`,
      });
    }
  }
  Save.write();
  return true;
}

/** Boss doğunca (bosses.ts spawnBoss): bugün bu boss'un sahnesinde Lafı kes seçildiyse hız + ilk darbe + çubuk. */
export function bossKick(g: GameScene, e: Enemy) {
  const s = Save.data.secim;
  if (!s || s.boss !== 'cut' || s.kicked || s.bossType !== e.type) return;
  const f = fxOf('boss', 'cut');
  s.kicked = true;
  if (f.bossSpd && Number.isFinite(f.bossSpd)) e.spd *= f.bossSpd;
  if (f.firstHit && Number.isFinite(f.firstHit)) e.hp = Math.max(1, e.hp - e.maxhp * f.firstHit);
  if (f.bar) g.ultiBar?.add(f.bar);
}

/** Murat Bey bu ziyarette çay getirir mi: 'tea' (olağan), 'dry' (Lafı kes anındaki ziyaret), 'skip' (sonrakiler). */
export function muratTea(visitsBefore: number): 'tea' | 'dry' | 'skip' {
  const s = Save.data.secim;
  if (!s || s.murat !== 'cut' || s.muratAt == null) return 'tea';
  return visitsBefore <= s.muratAt ? 'dry' : 'skip';
}

/**
 * Bot / test kancası (`?test`): ara sahneler kapalıyken (manual) seçimi olay anında uygula. `tools/balance.mjs`
 * `CH=listen|a|b|cut|rand` ile `runEvent`'i sarar ve bunu çağırır.
 */
export function botChoose(g: GameScene, mid: string, ch: Choice, dayIdx = Save.dayIdx()) {
  const scene = sceneOfMid(mid, dayIdx);
  return scene ? applyChoice(g, scene, ch, mid) : false;
}

if (typeof window !== 'undefined' && typeof location !== 'undefined' && /[?&]test\b/.test(location.search))
  (window as unknown as { __ofisChoices: object }).__ofisChoices = { botChoose, sceneOfMid };
