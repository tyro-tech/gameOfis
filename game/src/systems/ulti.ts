import { BOSS_ATK, ULTI, type PersonaId, type UltiDef } from '../data';
import { attacksOf, delayAtk, type AtkState } from './boss-attacks';

/**
 * Ulti çubuğu (Kart T5; sayılar docs/design/ulti-and-choices.md §1, veri data/ulti.json). Bu dosya saf: Phaser ve
 * sahne yok, Vitest'le sınanır. Sahneye bağlama ve on ultinin davranışı `systems/ulti-fx.ts`.
 *
 * Çubuk 0–100, 20'den başlar. Dolum kaynakları (hepsi `mul` = `PACE.ultiFill` × persona `fill` ile çarpılır):
 * - devirme: `0,10 × xp`, son 1 oyun sn'de devirmeden gelen en çok 2,5 (kayan pencere; tavan çarpandan önce)
 * - boss'a vuruş: boss maxHp'sinin her %1'i için 0,5, boss başına en çok 20; boss devrilince +15
 * - hasar alma: (dtk sonrası) her 1 can için 0,3 × persona `hurtFill`, vuruş başına en çok 6
 * - taban: 0,05 / oyun sn
 * Ulti aktifken çubuk dolmaz; aktifken gösterilen doluluk kalan süredir. Süreler gerçek saniye.
 */
export const BAR = ULTI.bar;
/** boss'a ulti başına toplam hasar tavanı (maxHp oranı) */
export const ULTI_BOSS_CAP = BAR.bossDmgCap;

/** Persona ulti tanımı; yoksa bu personada ulti yok (çubuk, düğme gizli). */
export const ultiDef = (id: PersonaId): UltiDef | undefined => ULTI.persona[id];
export const hasUlti = (id: PersonaId) => !!ultiDef(id);
/** Tanımdaki sayı alanı (yoksa `d`). */
export const num = (u: UltiDef | undefined, k: string, d = 0) => {
  const v = u?.[k];
  return typeof v === 'number' ? v : d;
};

/** `?ulti=full`: çubuk dolu başlar (test kancası). */
export const FULL_HOOK = typeof location !== 'undefined' && /[?&]ulti=full\b/.test(location.search);

/**
 * Oyunda gösterilecek ulti metni. Onaysız satır repoya ve yayına girmez (repo public; taslaklar gitignore'daki
 * onay dosyasında): data/ulti.json'da yalnız onaylı metin durur. Global `approved` (ve persona `approved`) false
 * iken ya da metin yokken nötr: ad yerine "ULTİ", hazır balonu ve tetik repliği yok. `data` testler içindir.
 */
export function ultiText(id: PersonaId, data = ULTI) {
  const u = data.persona[id],
    ok = data.approved && u?.approved !== false && !!u?.name;
  if (!u || !ok)
    return { name: data.neutral.name, say: [] as string[], ready: [] as string[], approved: false };
  return { name: u.name ?? data.neutral.name, say: u.say ?? [], ready: u.ready ?? [], approved: true };
}

/**
 * Ultinin oyuncuya anlatımı (Title persona kartı, HeroIntro cut-in'i, mola listesi): onaylı ad + tek satır düz işlev
 * tanımı (`desc`, ≤ 40). Onaysızken ya da ad/desc yoksa null (gösterilmez).
 */
export function ultiDesc(id: PersonaId, data = ULTI): { name: string; desc: string } | null {
  const t = ultiText(id, data),
    d = data.persona[id]?.desc;
  return t.approved && typeof d === 'string' && d.trim() ? { name: t.name, desc: d } : null;
}

/**
 * Tekrarsız satır seçimi: son söylenen(ler) dışından seç; hepsi yakın zamanda söylendiyse yalnız en son söyleneni
 * dışla (tek satırlık listede o satır). `recent` en yeni sonda; `r` [0, 1) rastgele (sahnede `rng.next()`).
 */
export function pickFresh(lines: readonly string[], recent: readonly string[], r: number): string | null {
  if (!lines.length) return null;
  let pool = lines.filter((l) => !recent.includes(l));
  if (!pool.length) {
    const last = recent[recent.length - 1];
    pool = lines.length > 1 ? lines.filter((l) => l !== last) : [...lines];
  }
  return pool[Math.min(pool.length - 1, Math.floor(Math.max(0, r) * pool.length))] ?? null;
}

/** Devirme payı: kayan penceredeki toplam `inWin` iken bu devirmeden gelen (tavan çarpandan önce). */
export const killFill = (xp: number, inWin: number) =>
  Math.max(0, Math.min(BAR.kill * xp, BAR.killCap - inWin));
/** Boss vuruşu payı: `frac` = hasar / boss maxHp, `got` = bu boss'tan şimdiye kadar alınan. */
export const bossHitFill = (frac: number, got: number) =>
  Math.max(0, Math.min(BAR.bossPer1 * frac * 100, BAR.bossCap - got));
/** Hasar alma payı (vuruş başına tavanlı). */
export const hurtFill = (hp: number, mul = 1) => Math.max(0, Math.min(BAR.hurtCap, BAR.hurt * hp * mul));
/** Boss'a bu ultiden verilebilecek hasar: ulti başına toplam en çok maxHp × `cap`. */
export const capBossDamage = (maxhp: number, dealt: number, want: number, cap = ULTI_BOSS_CAP) =>
  Math.max(0, Math.min(want, maxhp * cap - dealt));
/** Rollback (İbrahim): son penceredeki can kaybı, [min, max] × maxHp aralığında. */
export const rollbackHeal = (loss: number, maxHp: number, min: number, max: number) =>
  Math.min(max * maxHp, Math.max(min * maxHp, loss));

/** Otomatik ulti girdisi (bot da aynısını kullanır). */
export interface AutoIn {
  /** kahramanın `auto.r` px'indeki düşman sayısı */
  near: number;
  /** görüş alanında boss var mı */
  boss: boolean;
  /** can oranı */
  hp: number;
  /** çubuk kaç sn'dir dolu bekliyor */
  fullFor: number;
  /** son pencerede alınan hasar / maxHp (İbrahim) */
  loss: number;
  /** görüşteki bildirim düşmanı sayısı (Hale) */
  notify?: number;
  /** görüşteki düşman mermisi sayısı (Erhan) */
  bullets?: number;
  /** ulti yarıçapındaki düşman sayısı (Nuri: `r` px) */
  nearR?: number;
  /** kahraman yürüyor mu (Timur yalnız dururken basar) */
  moving?: boolean;
}
/**
 * Otomatik ulti kuralı (§1): çubuk doluyken (a) yakında ≥ 12 düşman, (b) görüşte boss, (c) can < %35,
 * (d) 8 sn'dir dolu. Persona istisnaları (§2 `auto` sütunu): İbrahim (a)/(b) yerine son 5 sn kaybı ≥ %20
 * (iyileşme boşa gitmesin); Hale görüşte ≥ 10 bildirim (`autoNotify`); Erhan görüşte ≥ 6 düşman mermisi ya da standart;
 * Nuri `r` px içinde ≥ 8 düşman; Timur yalnız dururken (yürürken hiç basmaz: hareket ultiyi bitirir).
 */
export function autoDecide(id: PersonaId, s: AutoIn): boolean {
  const A = ULTI.auto,
    u = ultiDef(id);
  if (id === 'timur' && s.moving) return false;
  if (s.hp < A.hp || s.fullFor >= A.wait) return true;
  if (id === 'ibo') return s.loss >= num(u, 'autoLoss', 0.2);
  if (id === 'hale') return (s.notify ?? 0) >= num(u, 'autoNotify', 15);
  if (id === 'nuri') return (s.nearR ?? 0) >= num(u, 'autoNear', 8);
  if (id === 'erhan' && (s.bullets ?? 0) >= num(u, 'autoBullets', 6)) return true;
  return s.near >= A.n || s.boss;
}

// ---- B dalgası (Kart T9) saf yardımcıları: sahne glue'su systems/ulti-fx.ts ----
interface Pt {
  x: number;
  y: number;
}
/** (x, y)'ye en yakından uzağa en çok `n` öğe (Hüseyin zinciri, Hale'nin sildikleri). Girdi dizisi değişmez. */
export function nearestFirst<T extends Pt>(list: readonly T[], x: number, y: number, n: number): T[] {
  const d = (e: T) => (e.x - x) ** 2 + (e.y - y) ** 2;
  return list
    .map((e) => ({ e, d: d(e) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, Math.max(0, n))
    .map((q) => q.e);
}
/** Mehmet'in kopyaları: (x, y) çevresinde kenarı `side` px eşkenar üçgen (üst köşe yukarıda). */
export function decoyPts(x: number, y: number, side: number): Pt[] {
  const R = side / Math.sqrt(3);
  return [0, 1, 2].map((i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 3;
    return { x: x + Math.cos(a) * R, y: y + Math.sin(a) * R };
  });
}
/** En yakın nokta (boş dizide null). */
export function nearestPt(pts: readonly Pt[], x: number, y: number): Pt | null {
  let best: Pt | null = null,
    bd = Infinity;
  for (const q of pts) {
    const d = (q.x - x) ** 2 + (q.y - y) ** 2;
    if (d < bd) {
      bd = d;
      best = q;
    }
  }
  return best;
}
/** Nuri'nin tarafa geçirebileceği aday: sıradan, yaşayan, yasaklı tipte değil. */
export interface AllyCand extends Pt {
  type: string;
  maxhp: number;
  boss: boolean;
  seg?: boolean;
  dead?: boolean;
}
/** Nuri: adaylardan en yüksek maxHp'li en çok `n` tanesi (boss, kuyruk halkası ve `ban` tipleri geçmez). */
export function allyPick<T extends AllyCand>(list: readonly T[], n: number, ban: readonly string[]): T[] {
  return list
    .filter((e) => !e.dead && !e.boss && !e.seg && !ban.includes(e.type))
    .sort((a, b) => b.maxhp - a.maxhp)
    .slice(0, Math.max(0, n));
}
/**
 * Timur'un dünya yavaşlaması: kahraman hızı `still` px/sn'nin altındaysa (durmuş) dünya × `slow`, boss × `bossSlow`;
 * yürüyorsa dünya × `moveSlow`, boss × `moveBossSlow`.
 */
export function timurSlow(speed: number, u: UltiDef | undefined) {
  const still = speed < num(u, 'still', 5);
  return still
    ? { e: num(u, 'slow', 0.1), b: num(u, 'bossSlow', 0.4), still }
    : { e: num(u, 'moveSlow', 0.6), b: num(u, 'moveBossSlow', 0.8), still };
}
/** Erhan'ın süpürme ön çizgisi: ulti başından `el` sn sonra, (−R … +R) aralığında bakış yönü ekseninde konum. */
export const windFront = (el: number, dur: number, R: number) =>
  -R + 2 * R * Math.min(1, Math.max(0, el / dur));
/** Süpürme değdi mi: noktanın bakış eksenindeki izdüşümü ön çizginin gerisinde ve yanal uzaklığı ≤ R. */
export function windTouches(
  o: Pt,
  w: { x: number; y: number; dx: number; dy: number; R: number },
  front: number,
) {
  const rx = o.x - w.x,
    ry = o.y - w.y,
    along = rx * w.dx + ry * w.dy,
    side = Math.abs(rx * -w.dy + ry * w.dx);
  return along <= front && along >= -w.R && side <= w.R;
}
/** Boss saldırı sayaçları (çağırma, atış, nişan, halka, atılma) `sec` sn ertelenir (Hale). Yalnız başlamış olanlar. */
export function bossDelay(e: { type: string; atk?: AtkState }, sec: number) {
  if (e.atk) delayAtk(e.atk, attacksOf(BOSS_ATK, e.type), sec);
}
/** Hüseyin'in işareti: işaret sürüyorsa hasar çarpanı payı (`bonus`), yoksa 0. */
export const markBonus = (mark: number | undefined, rt: number, bonus: number) =>
  mark !== undefined && mark > rt ? bonus : 0;

/** Çubuğun durumu (saf). Sahne her adımda `tick`, olaylarda `onKill/onBossHit/onBossKill/onHurt/onTouch` çağırır. */
export class UltiBar {
  /** doluluk 0–100 */
  v: number;
  /** kalan ulti süresi (gerçek sn) ve toplam */
  active = 0;
  dur = 1;
  /** dolu bekleme süresi (oyun sn; otomatik kuralın (d) şartı: 8 oyun sn) */
  fullFor = 0;
  /** bu mesaide kullanılan ulti sayısı (bot) */
  used = 0;
  /** dolu olduğu bildirildi mi (balon/ses bir kez) */
  told = false;
  /**
   * Dolum kapalı: ulti bitiş kancası (`end`) çalışırken açılır. `tick` süre bitince `active = 0` yaptığından
   * bitişteki patlama/çıkışla devrilenler (Serkan, Mehmet, Nuri) aksi halde çubuğu hemen besliyordu (QA T6).
   */
  muted = false;
  /** ultiden boss'lara giden toplam hasar (bot: ultiBoss) */
  bossDmg = 0;
  /** bu ultide boss başına verilen hasar (tavan için) */
  bossDealt = new Map<object, number>();
  private gt = 0;
  private rt = 0;
  private kills: { t: number; a: number }[] = [];
  private bossGot = new Map<object, number>();
  private hurtLog: { t: number; a: number }[] = [];
  private touchLog: { t: number; a: number }[] = [];
  constructor(
    /** PACE.ultiFill × persona fill */
    readonly mul = 1,
    /** persona hasar dolumu çarpanı */
    readonly hurtMul = 1,
    start = BAR.start,
  ) {
    this.v = start;
  }
  get ready() {
    return this.active <= 0 && this.v >= 100;
  }
  /** gösterilecek doluluk 0–1 (aktifken kalan süre) */
  get shown() {
    return this.active > 0 ? this.active / this.dur : this.v / 100;
  }
  /** Ham pay ekle (çarpanlı); aktifken eklenmez. Eklenen miktarı döner. */
  add(a: number) {
    if (this.active > 0 || this.muted || a <= 0) return 0;
    const v0 = this.v;
    this.v = Math.min(100, this.v + a * this.mul);
    return this.v - v0;
  }
  /**
   * Bir adım. `dt` gerçek sn (ulti süresi, hasar penceresi), `gdt` oyun sn (taban dolum, devirme penceresi, dolu
   * bekleme). `frozen`: süre ilerlemez (boss girişi ağır çekimi: iki ağır çekim üst üste binmez).
   * Ulti bu adımda bittiyse true döner.
   */
  tick(dt: number, gdt: number, frozen = false): boolean {
    this.rt += dt;
    this.gt += gdt;
    while (this.hurtLog.length && this.hurtLog[0].t < this.rt - 10) this.hurtLog.shift();
    if (this.active > 0) {
      if (frozen) return false;
      this.active -= dt;
      if (this.active <= 0) {
        this.active = 0;
        this.v = 0;
        return true;
      }
      return false;
    }
    this.add(BAR.base * gdt);
    this.fullFor = this.v >= 100 ? this.fullFor + gdt : 0; // oyun sn (tasarım §1 (d): 8 oyun sn)
    return false;
  }
  onKill(xp: number) {
    while (this.kills.length && this.kills[0].t <= this.gt - 1) this.kills.shift();
    const inWin = this.kills.reduce((s, k) => s + k.a, 0),
      a = killFill(xp, inWin);
    if (a > 0) this.kills.push({ t: this.gt, a });
    return this.add(a);
  }
  onBossHit(boss: object, frac: number) {
    if (this.active > 0) return 0;
    const got = this.bossGot.get(boss) ?? 0,
      a = bossHitFill(frac, got);
    this.bossGot.set(boss, got + a);
    return this.add(a);
  }
  onBossKill() {
    return this.add(BAR.bossKill);
  }
  /** Alınan hasar (dtk sonrası can). Rollback penceresine de yazılır. */
  onHurt(hp: number) {
    if (hp <= 0) return 0;
    this.hurtLog.push({ t: this.rt, a: hp });
    return this.add(hurtFill(hp, this.hurtMul));
  }
  /**
   * Sürekli temas hasarı (her adım küçük pay): "vuruş başına en çok 6" kuralı burada 1 gerçek sn'lik kayan
   * pencereye uygulanır (adım başına çağrıldığında tavan delinmesin; QA T6). Rollback penceresine de yazılır.
   */
  onTouch(hp: number) {
    if (hp <= 0) return 0;
    this.hurtLog.push({ t: this.rt, a: hp });
    while (this.touchLog.length && this.touchLog[0].t <= this.rt - 1) this.touchLog.shift();
    const inWin = this.touchLog.reduce((s, k) => s + k.a, 0),
      a = Math.max(0, Math.min(hurtFill(hp, this.hurtMul), BAR.hurtCap - inWin));
    if (a > 0) this.touchLog.push({ t: this.rt, a });
    return this.add(a);
  }
  /** son `sec` gerçek saniyede alınan hasar */
  loss(sec: number) {
    let s = 0;
    for (const h of this.hurtLog) if (h.t > this.rt - sec) s += h.a;
    return s;
  }
  /** Ultiyi erken bitir (Timur yürüdü): bir sonraki `tick` bitişi bildirir. */
  cut() {
    if (this.active > 0) this.active = 1e-9;
  }
  /** Ultiyi başlat (dolu değilse false). */
  fire(dur: number) {
    if (!this.ready) return false;
    this.v = 0;
    this.dur = Math.max(0.05, dur);
    this.active = this.dur;
    this.fullFor = 0;
    this.used++;
    this.bossDealt.clear();
    return true;
  }
  /** Boss'a ulti hasarı: tavanı uygular, verilebilecek miktarı döner ve kaydeder. */
  bossShare(boss: object, maxhp: number, want: number) {
    const dealt = this.bossDealt.get(boss) ?? 0,
      d = capBossDamage(maxhp, dealt, want);
    this.bossDealt.set(boss, dealt + d);
    this.bossDmg += d;
    return d;
  }
}
