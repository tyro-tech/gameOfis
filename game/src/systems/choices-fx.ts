import { CHOICES, ED, openRoster, type Choice, type ChoiceScene, type DayEvent } from '../data';
import type { GameScene, Enemy } from '../scenes/GameScene';
import {
  CH,
  angryOf,
  fxOf,
  midBase,
  record,
  recordQuiet,
  relOfFx,
  sceneOfMid,
  showOf,
  stackFx,
  v2On,
} from './choices';
import { hitap } from './cuts';
import { addClue, clueOfWeek } from './hub';
import { sliceOn } from './hub-room';
import type { ModeId } from './mode';
import { activeGifts, forPersona, giftFx, giftsOf, relOf, type GiftFx } from './rel';
import { isSelfMurat } from './self-murat';
import { Save } from './save';

/**
 * Diyalog seçiminin sahne yapıştırıcısı (Kart T10; Faz E docs/design/choices-v2.md): seçimi canlı GameScene'e
 * uygular. Saf hesap `systems/choices.ts` + `systems/rel.ts`. GameScene'e dokunmadan: günün etkisi `g.dfx`'e yığılır
 * (doğma, can, iyileşme, XP canlı okunur; boss canı doğarken), ulti çubuğu `g.ultiBar.add`, Murat Bey'in fısıltısı
 * zaman çizelgesine banner olayı, Lafı kes bedeli `npcs.ts` (çay) ve `bosses.ts` (boss doğarken: ilk darbe, hız,
 * kalkan, öfke, zaaf) kayıttaki bugünkü seçimden okur.
 *
 * Faz E (yalnız `v2.approved`): ilişki değişikliği `secim.rel`'e (gün sonunda işlenir), kural kartı (banner),
 * dedikodu → boss zaafı (`secim.weak`), öfkeli boss (`e.rage`), kalıcı hediyeler mesai başında (`g.chx`).
 */

/** Mesai başı seçim/hediye durumu (GameScene.chx). */
export interface ChoiceRun {
  /** Faz E açık ve gerçek mesai (eğitim, Vaka, Fazla Mesai değil) */
  on: boolean;
  /** etkin hediyelerin birleşik etkisi */
  gift: GiftFx;
  /** günün ilk boss'u (Kulak Misafiri) */
  first: string | null;
  /** Demlik: ilk çay bonusu henüz kullanılmadı */
  teaFirst: boolean;
  /** Küs: hız etkisi açık (süresi dolunca recompute) */
  spdOn: boolean;
}

const fin = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;
const V2 = () => CH.v2;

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
 * Mesai başı (ulti çubuğundan önce): etkin hediyeler ve günün ilk boss'u. Eğitim, Vaka ve Fazla Mesai'de kapalı
 * (herkese aynı başlangıç).
 */
export function initChoiceRun(g: GameScene) {
  const on = v2On(CHOICES) && !g.tutorial && !g.daily && !g.otIn;
  // Murat Bey oynanırken Murat ekseninin hediyeleri yok (kendine çay getiremez; systems/rel.ts forPersona)
  const gift = giftFx(
    on ? forPersona(activeGifts(relOf(Save.data.rel), giftsOf(Save.data.gifts)), g.persona) : [],
  );
  const first = on
    ? (g.timeline?.peek(0, Infinity).find((e) => e.do === 'boss' && e.type)?.type ?? null)
    : null;
  g.chx = { on, gift, first, teaFirst: on && gift.firstTea > 0, spdOn: false };
}
/** Ulti dolum çarpanı (Erişim Anahtarı). */
export const choiceUltiFill = (g: GameScene) => (g.chx?.on ? g.chx.gift.ultiFill : 1);

/** Mesai başı (ulti çubuğundan sonra): Soğuk Çay ulti payı, Kişisel Asistan yeniden çekme, "YENİ" kartları. */
export function startChoiceRun(g: GameScene) {
  const c = g.chx;
  if (!c?.on) return;
  if (c.gift.bar) g.ultiBar?.add(c.gift.bar);
  if (c.gift.reroll) g.rerolls += c.gift.reroll;
  const fresh = giftsOf(Save.data.giftsNew),
    defs = V2()?.gifts ?? {};
  fresh.forEach((id, i) => {
    const d = defs[id];
    if (!d?.name || (d.axis === 'murat' && isSelfMurat(g.persona))) return; // Murat kendine toast yazmaz
    const toast = (d.toast ?? '').replace('{HITAP}', hitap(g.persona));
    g.timeline.add({
      t: 12 + i * 8,
      do: 'banner',
      keep: true, // T21: kalıcı hediye haberi boss sırasında düşmez (systems/boss-hush.ts)
      title: `YENİ: ${d.name.toLocaleUpperCase('tr')}`,
      // personalar baştan açıkken "karakter seçiminde açıldı" cümlesi düşer, Murat'ın sözü kalır
      sub: `${d.fx.unlock && openRoster() ? '' : (d.desc ?? '')}${toast ? ` ${d.by ?? ''}: "${toast}"` : ''}`.trim(),
    } as DayEvent);
  });
  if (fresh.length) {
    Save.data.giftsNew = [];
    Save.write();
  }
}

/**
 * Seçimi uygula + kaydet. `mid`: sahneyi açan gün içi ara sahne. Aynı sahne günde bir kez (ikinci çağrı false).
 * Nötr (geç / ara sahneler kapalı / süre doldu) için çağrılmaz.
 */
export function applyChoice(g: GameScene, scene: ChoiceScene, ch: Choice, mid: string): boolean {
  const bossType = bossOfMid(mid),
    f = fxOf(scene, ch),
    sv = Save.data,
    on = v2On(CH),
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
  const s = sv.secim!;
  if (here && f.noTea) here.dry = true; // bu ziyaret çaysız, sessiz
  g.dfx = stackFx(g.dfx, f, bossType);
  if (on) {
    const rel = (s.rel ??= {});
    for (const [a, v] of Object.entries(relOfFx(f, bossType)) as [keyof typeof rel, number][])
      rel[a] = (rel[a] ?? 0) + v;
    if (fin(f.teaVisit)) g.timeline.add({ t: Math.max(g.t + 30, f.teaVisit), do: 'murat' } as DayEvent);
    if (fin(f.spd) && g.chx) g.chx.spdOn = true;
    // kural kartı (gün kuralı kartıyla aynı dil): ara sahne kapanınca
    const sh = showOf(scene, ch, bossType);
    if (sh)
      g.timeline.add({
        t: g.t,
        do: 'banner',
        keep: true, // T21: günün kuralı düşmez
        title: `BUGÜNÜN KURALI: ${sh.title.toLocaleUpperCase('tr')}`,
        sub: sh.line,
      } as DayEvent);
  }
  g.recompute();
  if (f.bar && !f.firstHit) g.ultiBar?.add(f.bar); // boss'unki doğarken (bossKick)
  if (f.hint) {
    const b = nextBoss(g);
    if (b) {
      const at = Math.max(g.t, b.t - f.hint * (g.scale_ || 1));
      g.timeline.add({
        t: at,
        do: 'banner',
        keep: true, // T21: FISILTI (hikâye) düşmez
        title: 'FISILTI',
        sub: `${f.hint} sn sonra: ${ED[b.type!]?.name ?? b.type}`,
      });
    }
  }
  if (on && fin(f.gossip) && !g.chx?.gift.noGossip) {
    // dedikodu: sıradaki ilk boss'un zaafı bugün açık; boss'tan `gossip` gerçek sn önce o boss'a özel fısıltı
    const b = nextBoss(g);
    if (b?.type) {
      s.weak = b.type;
      const line = (V2()?.gossip[b.type] ?? '').replace('{HITAP}', hitap(g.persona));
      g.timeline.add({
        t: Math.max(g.t, b.t - f.gossip * (g.scale_ || 1)),
        do: 'banner',
        keep: true, // T21: FISILTI (hikâye) düşmez
        title: 'FISILTI',
        sub: line || (ED[b.type]?.name ?? b.type),
      } as DayEvent);
    }
  }
  // F4B E5: "Dinle" pano ipucu (Hikâye dilimi, ipucunun haftası); bayrak kapalıyken yok
  if (
    choiceClue(
      f.clue,
      g.cfg?.mode,
      g.persona,
      typeof location !== 'undefined' ? location.search : '',
      Save.weekNo(),
    )
  )
    addClue(sv, f.clue);
  g.events?.emit('chips');
  Save.write();
  return true;
}

/** Seçim ipucu panoya girer mi (F4B E5): yalnız Hikâye dilimi (bayrak + mod + persona) ve ipucunun kendi haftası. */
export const choiceClue = (
  clue: string | undefined,
  mode: ModeId | undefined,
  persona: string,
  search: string,
  week: number,
): clue is string => !!clue && sliceOn(mode, persona, search) && clueOfWeek(clue, week);

/** Faz E: süre doldu (cevapsız): etki yok, ilişki yok; sahne bugün kapanır, tutanakta "Cevap vermedin.". */
export function quietChoice(g: GameScene, scene: ChoiceScene): boolean {
  if (!recordQuiet(Save.data, scene)) return false;
  g.events?.emit('chips');
  Save.write();
  return true;
}

/**
 * Boss doğunca (bosses.ts spawnBoss): öfke (Faz E), sonra bugün bu boss'un sahnesindeki seçimin doğum etkileri
 * (hız, ilk darbe + çubuk; Faz E: kalkan yok, hasar, sakin bant), zaaf bayrağı, hediyeler (Bedo sabrı).
 */
export function bossKick(g: GameScene, e: Enemy) {
  const s = Save.data.secim,
    c = g.chx;
  if (c?.on) {
    const ang = angryOf(s, e.type, c.gift.angry);
    if (ang) {
      e.hp *= ang.hp;
      e.maxhp *= ang.hp;
      e.dmgMul = (e.dmgMul ?? 1) * ang.dmg;
      e.rage = { pay: ang.pay, zarf: ang.zarf ?? 0 };
      e.rageOn = true;
      if (e.type === 'bedo') e.angry = true;
      const sv = (Save.data.secim ??= {});
      sv.angryUp = [...(sv.angryUp ?? []), { type: e.type, pay: ang.pay }];
      const line = V2()?.angryLine[e.type];
      if (line) g.enemySay(e, line);
    }
    if (e.type === 'bedo' && c.gift.bedoRage > 0) e.rageAt = c.gift.bedoRage;
    e.weak = s?.weak === e.type || (c.gift.weakFirst && c.first === e.type);
  }
  if (!s) return;
  for (const sc of ['mudur', 'boss'] as const) {
    const ch = s[sc],
      t = sc === 'boss' ? s.bossType : s.mudurType,
      kk = sc === 'boss' ? 'kicked' : 'kickedM';
    if (!ch || t !== e.type || s[kk]) continue;
    const f = fxOf(sc, ch);
    if (!f.firstHit && !f.bossSpd && !f.noShield && !f.bossDmg && !f.bossCalm) continue;
    s[kk] = true;
    if (fin(f.bossSpd)) e.spd *= f.bossSpd;
    if (fin(f.firstHit)) e.hp = Math.max(1, e.hp - e.maxhp * f.firstHit);
    if (f.firstHit && f.bar) g.ultiBar?.add(f.bar);
    if (f.noShield) e.noGate = true;
    if (fin(f.bossDmg)) e.dmgMul = (e.dmgMul ?? 1) * f.bossDmg;
    if (fin(f.bossCalm)) e.calm = f.bossCalm;
  }
}

/** Boss devrildi (GameScene.kill, ödüllü): öfkeli boss primi gün sonuna, Öncelikli Hedef ek zarf. */
export function bossDown(g: GameScene, e: Enemy) {
  if (!e.rage) return;
  const s = (Save.data.secim ??= {});
  (s.angryDown ??= []).push({ type: e.type, pay: e.rage.pay });
  for (let i = 0; i < e.rage.zarf; i++) g.dropPick('zarf', e.x + 10 * (i + 1), e.y + 4, 'boss');
  e.rage = undefined;
}

/** Zaaf anı (bosses.ts: boss'un mevcut uyarısının bitişi): zaafı açık boss'ta pencere açılır. */
export function openWeak(g: GameScene, e: Enemy) {
  const w = V2()?.weak;
  if (!e.weak || e.dead || !w) return;
  e.weakUntil = g.rt + w.window;
  g.floatText(e.x, e.y - 48, V2()!.icon.weak, '#ffd84d', 1.2);
}
/** Vuruş çarpanı: zaaf penceresi açıksa ×`weak.mul`. */
export function weakMul(e: Enemy, rt: number) {
  return e.weakUntil != null && rt < e.weakUntil ? (V2()?.weak.mul ?? 1) : 1;
}
/** Kilitçioğlu'nun zaafı: çağırdığı takvim devrilince canından `m55Cal`. */
export function calWeak(g: GameScene, e: Enemy) {
  if (e.type !== 'cal') return;
  const w = V2()?.weak,
    m = g.bosses.find((b) => b.type === 'm55' && !b.dead && b.weak);
  if (!m || !w) return;
  m.hp = Math.max(1, m.hp - m.maxhp * w.m55Cal);
  m.flash = 0.08;
  m.weakUntil = g.rt + 0.3; // halkada kısa sarı işaret
  g.floatText(m.x, m.y - 40, `−%${Math.round(w.m55Cal * 100)}`, '#ffd84d');
}

/** Boss'un oyuncuya hasar çarpanı (sakin toplantı ×0,85, öfkeli ×1,2). */
export function choiceDmgMul(g: GameScene, src?: string) {
  if (!src || !ED[src]?.boss) return 1;
  const b = g.bosses.find((x) => x.type === src && !x.dead && !x.seg);
  return b?.dmgMul ?? 1;
}

/** Kahraman hızı (Küs: 12:00'ye kadar ×1,1). */
export function choiceSpd(g: GameScene) {
  const ch = Save.data.secim?.murat;
  if (!ch || !g.chx?.spdOn) return 1;
  const f = fxOf('murat', ch);
  return fin(f.spd) && g.t < (f.spdUntil ?? Infinity) ? f.spd : 1;
}
/** Her adım: süreli etkiler bitince yeniden hesap. */
export function choiceTick(g: GameScene) {
  const c = g.chx;
  if (!c?.spdOn) return;
  const ch = Save.data.secim?.murat,
    until = ch ? fxOf('murat', ch).spdUntil : undefined;
  if (!ch || until == null || g.t >= until) {
    c.spdOn = false;
    g.recompute();
  }
}

/** Çay iyileşmesi: Çay Günü ×1,3 (yalnız çay), Demlik ilk çay +20. */
export function teaHeal(g: GameScene, base: number) {
  if (base <= 0) return base;
  const ch = Save.data.secim?.murat,
    m = ch && g.chx?.on ? fxOf('murat', ch).tea : undefined;
  let h = Math.round(base * (fin(m) ? m : 1));
  if (g.chx?.teaFirst) {
    g.chx.teaFirst = false;
    h += g.chx.gift.firstTea;
  }
  return h;
}

/** Cuma GM can çarpanı (Kıdem: ×1,5 yerine ×1,25). */
export const gmFriMul = (g: GameScene) => (g.chx?.on && g.chx.gift.gmFri > 0 ? g.chx.gift.gmFri : 1.5);
/** Kilitçioğlu süre sınırı (Zamanında Çıkış: 35 → 25 gerçek sn). */
export const m55Max = (g: GameScene, base: number) =>
  g.chx?.on && g.chx.gift.m55Max > 0 ? Math.min(base, g.chx.gift.m55Max) : base;

/** Murat Bey bu ziyarette çay getirir mi: 'tea' (olağan), 'dry' (Lafı kes anındaki ziyaret), 'skip' (sonrakiler). */
export function muratTea(visitsBefore: number): 'tea' | 'dry' | 'skip' {
  const s = Save.data.secim;
  if (!s || s.murat !== 'cut' || s.muratAt == null) return 'tea';
  return visitsBefore <= s.muratAt ? 'dry' : 'skip';
}

/**
 * Bot / test kancası (`?test`): ara sahneler kapalıyken (manual) seçimi olay anında uygula. `tools/balance.mjs`
 * `CH=listen|a|b|cut|none|rand` ile `runEvent`'i sarar ve bunu çağırır (`none`: süre doldu).
 */
export function botChoose(g: GameScene, mid: string, ch: Choice | 'none', dayIdx = Save.dayIdx()) {
  const scene = sceneOfMid(mid, dayIdx);
  if (!scene) return false;
  return ch === 'none' ? quietChoice(g, scene) : applyChoice(g, scene, ch, mid);
}

if (typeof window !== 'undefined' && typeof location !== 'undefined' && /[?&]test\b/.test(location.search))
  (window as unknown as { __ofisChoices: object }).__ofisChoices = { botChoose, sceneOfMid, Save };
