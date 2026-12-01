import { ULTI, type PersonaId, type UltiDef } from '../data';

/**
 * Ulti çubuğu (Kart T5; sayılar docs/design/ulti-and-choices.md §1, veri data/ulti.json). Bu dosya saf: Phaser ve
 * sahne yok, Vitest'le sınanır. Sahneye bağlama ve dört ultinin davranışı `systems/ulti-fx.ts`.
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

/** Persona ulti tanımı; yoksa (B dalgası personaları, T9) bu personada ulti yok. */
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
}
/**
 * Otomatik ulti kuralı (§1): çubuk doluyken (a) yakında ≥ 12 düşman, (b) görüşte boss, (c) can < %35,
 * (d) 8 sn'dir dolu. İbrahim'in istisnası: (a)/(b) yerine son 5 sn kaybı ≥ %20 (iyileşme boşa gitmesin).
 */
export function autoDecide(id: PersonaId, s: AutoIn): boolean {
  const A = ULTI.auto;
  if (s.hp < A.hp || s.fullFor >= A.wait) return true;
  if (id === 'ibo') return s.loss >= num(ultiDef(id), 'autoLoss', 0.2);
  return s.near >= A.n || s.boss;
}

/** Çubuğun durumu (saf). Sahne her adımda `tick`, olaylarda `onKill/onBossHit/onBossKill/onHurt` çağırır. */
export class UltiBar {
  /** doluluk 0–100 */
  v: number;
  /** kalan ulti süresi (gerçek sn) ve toplam */
  active = 0;
  dur = 1;
  /** dolu bekleme süresi (gerçek sn; otomatik kuralın (d) şartı) */
  fullFor = 0;
  /** bu mesaide kullanılan ulti sayısı (bot) */
  used = 0;
  /** dolu olduğu bildirildi mi (balon/ses bir kez) */
  told = false;
  /** ultiden boss'lara giden toplam hasar (bot: ultiBoss) */
  bossDmg = 0;
  /** bu ultide boss başına verilen hasar (tavan için) */
  bossDealt = new Map<object, number>();
  private gt = 0;
  private rt = 0;
  private kills: { t: number; a: number }[] = [];
  private bossGot = new Map<object, number>();
  private hurtLog: { t: number; a: number }[] = [];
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
    if (this.active > 0 || a <= 0) return 0;
    const v0 = this.v;
    this.v = Math.min(100, this.v + a * this.mul);
    return this.v - v0;
  }
  /**
   * Bir adım. `dt` gerçek sn (ulti süresi, dolu bekleme, hasar penceresi), `gdt` oyun sn (taban dolum, devirme
   * penceresi). `frozen`: süre ilerlemez (boss girişi ağır çekimi: iki ağır çekim üst üste binmez).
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
    this.fullFor = this.v >= 100 ? this.fullFor + dt : 0;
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
  /** son `sec` gerçek saniyede alınan hasar */
  loss(sec: number) {
    let s = 0;
    for (const h of this.hurtLog) if (h.t > this.rt - sec) s += h.a;
    return s;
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
