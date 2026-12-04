import { DIALOG, QUIP, REPLY } from '../data';
import { plain } from './markup';
import type { Enemy, GameScene } from '../scenes/GameScene';
import { ctxTags, pickCtx } from './speech-ctx';
import { replyChance } from './dossier';
import { lineId, recentOf, remember, type Hist } from './gen';
import { Save } from './save';
import { patternGate } from './social';
import { canSay, say as sayLine, streamOpt } from './lines/book';
import { STREAM } from './lines/memory';
import type { PickCtx } from './lines/types';

/** Kahraman satırlarının kalıcı hafızası (günler arası; Save.data.hist['hero:persona']): son HERO_CAP satır. */
export const HERO_CAP = 48;
/** Kalabalık repliği eşiği (yakındaki düşman); toplu mail anında daha düşük. */
export const CROWD_N = 16;
export const CROWD_MAIL_N = 10;
/** Toplu mail anı süresi (sn) ve kalabalığın mail sayılması için mail/CC payı. */
export const MAIL_STORM = 20;
export const MAIL_SHARE = 0.4;
/** Mail ailesi düşmanları (Reply-All Maili, CC Sinan) ve toplu mail olayları (events.json `q`). */
const MAIL_TYPES = new Set(['mail', 'sinek']);
const MAIL_EVENTS = new Set(['ev_mail', 'ev_firtina']);

/**
 * Okuma normu (tek yer; D1, Cenk 2026-12-04: "karşılıklı konuşmalarda verdiğimiz süre okumaya yetmiyor"). Eski altyazı
 * normu (kelime 0,3 + taban 1,2 sn, 1,8–4 sn, boss +0,4) ~%37 uzadı. Kullananlar: bütün balonlar (düşman, boss, kahraman,
 * Murat), boss giriş kartı (`introHoldMs`), kahraman tanıtımı. `answer`: karşılıklı konuşmada cevap, ilk satırın okuma
 * süresinin bu payı dolunca gelir (ilk balon hâlâ ekranda; eskiden sabit 0,9–1,4 sn).
 */
export const READ = {
  word: 0.41,
  base: 1.65,
  min: 2.5,
  max: 5.5,
  boss: 0.55,
  answer: 0.6,
} as const;

/** Okuma süresi (sn): kelime başına READ.word + READ.base taban, READ.min–READ.max arası; boss satırı + READ.boss. */
export function readTime(text: string, boss = false) {
  const words = plain(text).trim().split(/\s+/).length; // vurgu işaretleri sayılmaz (systems/markup.ts)
  return Math.min(READ.max, Math.max(READ.min, READ.base + READ.word * words)) + (boss ? READ.boss : 0);
}

/** Karşılıklı konuşmada cevabın gecikmesi (sn): ilk satırın okuma süresinin READ.answer payı. */
export function answerDelay(first: string, boss = false) {
  return READ.answer * readTime(first, boss);
}

/**
 * Boss giriş kartının kendiliğinden kapanma süresi (ms; QA B6): replik 0,82 sn'de yazılmaya başlar, okuma normu
 * (`readTime`) replik + ipucu kadar ekranda kalır. En az eski 3,8 sn. En çok `INTRO_MAX`: iki kısa laf
 * (`INTRO_WORDS` kelime, boss'un sözü ve karşı laf; Cenk 2026-12-04 "hem boss hem Pınar karşılıklı lafını söylesin,
 * gerekirse süre uzasın") READ normuyla okunacak kadar, ≈ 7,4 sn (D1 öncesi 5,6). GameScene giriş kartı bekçisi
 * (`revealWatch`) `INTRO_MAX + 0,4 sn`'de dünyayı kendisi açar. Dokunarak 0,9 sn'den sonra her an kapanır.
 */
export const INTRO_TYPE_AT = 820,
  INTRO_MIN = 3800,
  INTRO_WORDS = 4,
  INTRO_MAX = INTRO_TYPE_AT + Math.round(2 * (READ.base + READ.word * INTRO_WORDS) * 1000);
/** Giriş kartı bekçisinin payı (sn): kartın kendi kapanışı `INTRO_MAX`'ta, bekçi bundan sonra (GameScene). */
export const INTRO_WATCH_PAD = 0.4;
export function introHoldMs(line: string, tip = '') {
  const read = (line.trim() ? readTime(line) : 0) + (tip.trim() ? readTime(tip) : 0);
  return Math.round(Math.min(INTRO_MAX, Math.max(INTRO_MIN, INTRO_TYPE_AT + read * 1000)));
}

/**
 * Kahraman replikleri — prototipteki quip()/quipC()/freshLine()/say() içindeki REPLY ve update() tetikleyicileri.
 * Ton ve satırlar prototipteki QUIP/REPLY tablolarından (persona sesine göre). Kurallar:
 * - Aynı anda tek replik beklemede; söylendikten sonra 8 sn (cevapta 12 sn) susar.
 * - Son 24 replikten biri tekrar edilmez; liste tükendiyse susar.
 * - Sosyal medya kalıbı (systems/social.ts): son 24 replikte geçen kalıptan ikinci satır (başka aday varsa) gelmez.
 * - Günler arası tazelik: önceki mesailerde söylenen son HERO_CAP satır (kayıtta kimlik olarak) havuzda başka
 *   aday varsa gelmez; hepsi söylendiyse en eskileri serbest (susmaz). Böylece "dünkü satır bugün" dönmez.
 * - Toplu mail anı (`crowd@mail`): REPLY-ALL olayı ya da CC sürüsünün "tümüne yanıtla"sından sonra MAIL_STORM sn
 *   kalabalık eşiği düşer ve kalabalık repliği `mail` etiketiyle seçilir; kalabalığın en az MAIL_SHARE'i mail/CC ise de.
 * - Durumlar: start/olay (ev_*), low, hurt, crowd, idle, late, lvl, evo, cay, simit, mail, zarf, streak, bossdown, revive.
 * - Bağlam (systems/speech-ctx.ts): havuz anahtarı `durum@etiket` (gün, saat, vuran düşman, boss, kritik, ilk);
 *   bağlam etkinse etiketli havuz önce denenir, etiketli satır bağlamı dışında çıkmaz.
 * Etkileşimler (DIALOG, dialog.json):
 * - Kapanış: konuşan düşman 3 sn içinde ölürse kahraman o tipe özel satır söyleyebilir (%60).
 * - Düşmanlar arası laf: 7–11 sn'de bir, yakındaki a→b çifti; b, a okunurken cevap verir (`answerDelay`).
 * - Kahramanın cevabı da duyduğu balonun okuma süresine göre gecikir (`replyDelay`; eskiden sabit 1,1 sn).
 * - Boss tepkisi: kahraman zorlanınca ya da terfi alınca sahadaki boss iğneler (12 sn bekleme).
 * - Düşman lafları tip başına tekrar hafızalı (havuzun yarısı); ekranda en çok bir ortam düşman balonu.
 */
export class Speech {
  private pend: { t: number; txt: string } | null = null;
  private cd = 0;
  private recent: string[] = [];
  private hurtAcc = 0;
  private hurtCd = 0;
  private crowdT = 0;
  private crowdCd = 0;
  private idleT = 0;
  private idleCd = 0;
  private lowCd = 0;
  private lateQ = false;
  /** toplu mail anı bitişi (rt; crowd@mail) */
  private mailT = -1;
  /** söylenen replik sayısı (test/istatistik) */
  said = 0;
  /** etkileşim sayaçları (test/istatistik) */
  stats = { callback: 0, banter: 0, boss: 0 };
  private spoke = new WeakMap<Enemy, number>();
  private sayMem = new Map<string, string[]>();
  private banterT = 8;
  private bossCd = 0;
  private enemyQ: { e: Enemy; txt: string; t: number } | null = null;
  /** son duyulan düşman satırı: zamanı (rt) ve balon ömrü (sn; cevap gecikmesi, replyDelay) */
  private heardAt = -1;
  private heardLife = 0;
  /** önceki mesailerde söylenenler (satır kimliği → yaş; 0 en yeni) */
  private past: Map<string, number>;
  /** son gün içi olay (events.json `q`, `ev_` öneki atılmış; Murat'ın kendi olayı hariç): bağlam `last:x` */
  lastEvent: string | null = null;

  /** hist: kalıcı geçmiş (varsayılan kayıt; test kendi nesnesini verir) */
  constructor(
    private s: GameScene,
    private hist: Hist = (Save.data.hist ??= {}),
  ) {
    this.past = new Map(recentOf(hist, 'hero', s.persona).map((id, i) => [id, i]));
  }

  /** Taze adaylar: bu mesaide söylenmemiş; mümkünse önceki mesailerde de söylenmemiş (yoksa en eski söylenen). */
  /** Önceki mesailerde söylendi mi (etiketli tek satırlık havuz her gün aynı satırı söyletmesin; speech-ctx pickCtx). */
  private seen = (x: string) => this.past.has(lineId(x));
  private freshOf = (L: string[]) => patternGate(this.freshLines(L), this.recent);
  private freshLines(L: string[]) {
    const c = L.filter((x) => !this.recent.includes(x));
    if (c.length <= 1 || !this.past.size) return c;
    const nv = c.filter((x) => !this.past.has(lineId(x)));
    if (nv.length) return nv;
    const age = (x: string) => this.past.get(lineId(x)) ?? 0,
      oldest = Math.max(...c.map(age));
    return c.filter((x) => age(x) === oldest);
  }
  private remember(t: string) {
    this.recent.push(t);
    if (this.recent.length > 24) this.recent.shift();
    remember(this.hist, 'hero', this.s.persona, lineId(t), HERO_CAP);
  }
  /** Bu satırı yakın zamanda söylenmiş say (ör. cut-in'deki günün cümlesi). */
  avoid(t: string) {
    this.remember(t);
  }
  private fresh(L: string[]): string | null {
    const c = this.freshOf(L);
    if (!c.length) return null;
    const t = this.s.rng.pick(c);
    this.remember(t);
    return t;
  }
  /** O anki bağlam etiketleri (extra: olaya konu boss tipi, `ilk` gibi çağıranın bildiği etiketler). */
  private ctx(extra: string[] = []) {
    const s = this.s;
    return ctxTags({
      rule: s.rule,
      t: s.t,
      killer: s.killer,
      bosses: [...extra, ...s.bosses.filter((b) => !b.dead && !b.seg).map((b) => b.type)],
      hpRatio: s.p.hp / s.p.maxHp,
      mood: s.mood,
      first: extra.includes('ilk'),
      curse: s.curse,
      agenda: s.agenda,
      mod: s.mod,
      morn: s.morn,
      week: s.tutorial ? undefined : Save.weekNo(),
      last: this.lastEvent,
    });
  }
  /** Bağlama göre taze satır seç (QUIP/REPLY havuzu). */
  private pickFor(P: Record<string, string[]> | undefined, kind: string, extra: string[] = []) {
    const t = pickCtx(P, kind, this.ctx(extra), () => this.s.rng.next(), this.freshOf, this.seen);
    if (!t) return null;
    this.remember(t);
    return t;
  }

  /** Durum repliği (gecikmeli). chance < 1 ise bazen susar. */
  quip(kind: string, delay = 0.3, chance = 1, extra: string[] = []) {
    if (kind.startsWith('ev_') && kind !== 'ev_murat') this.lastEvent = kind.slice(3);
    if (MAIL_EVENTS.has(kind)) this.mailStorm();
    const P = QUIP[this.s.persona];
    if (!P || this.s.rng.next() > chance) return;
    const t = this.pickFor(P, kind, extra);
    if (!t) return;
    this.pend = { t: this.s.rt + delay, txt: t };
    this.cd = this.s.rt + 8;
  }
  /** Sık tetiklenen durumlar için: başka replik beklerken veya soğurken susar. */
  quipC(kind: string, delay = 0.3, chance = 1, extra: string[] = []) {
    if (this.pend || this.s.rt < this.cd) return;
    this.quip(kind, delay, chance, extra);
  }
  /** Toplu mail anı başladı (REPLY-ALL olayı, CC sürüsü "tümüne yanıtla"): kısa süre kalabalık repliği `mail` bağlamında. */
  mailStorm() {
    this.mailT = this.s.rt + MAIL_STORM;
  }
  /** Şu an söylenmeyi bekleyen replik var mı (senaryolu anlar araya girmesin diye). */
  busy() {
    return !!this.pend;
  }
  /** Senaryolu cevap (soğuk açılış): şans ve soğuma yok, yalnız bekleyen replik varsa susar. */
  replyNow(type: string, delay = 1.1) {
    const t = this.pend ? null : this.pickFor(REPLY[this.s.persona], type);
    if (!t) return;
    this.pend = { t: this.s.rt + this.replyDelay(delay), txt: t };
    this.cd = this.s.rt + 6;
  }
  /**
   * Mekaniğe bağlı cevap (Fitne laf sokunca, systems/bugs.ts): şans çağıranda; bekleyen repliğin yerine geçer.
   * Taze satır yoksa false (cevap verilmedi sayılır).
   */
  answer(L: string[], delay = 0.9) {
    const t = this.fresh(L);
    if (!t) return false;
    this.pend = { t: this.s.rt + delay, txt: t };
    this.cd = this.s.rt + 8;
    return true;
  }
  /** Düşman lafına cevap: karakterin konuşkanlığıyla (dossier talk; baş belasına iki kat). */
  reply(type: string) {
    const R = REPLY[this.s.persona];
    if (!R || this.s.rng.next() >= replyChance(this.s.persona, type) || this.s.rt <= this.cd || this.pend)
      return;
    const t = this.pickFor(R, type);
    if (!t) return;
    this.pend = { t: this.s.rt + this.replyDelay(1.1), txt: t };
    this.cd = this.s.rt + 12;
  }

  /** Düşman lafı seç: tip başına tekrar hafızası (havuzun yarısı kadar geriye bakar). */
  enemyLine(type: string, L: string[]): string {
    const mem = this.sayMem.get(type) ?? [],
      c = patternGate(
        L.filter((x) => !mem.includes(x)),
        mem,
      ),
      t = this.s.rng.pick(c.length ? c : L);
    mem.push(t);
    if (mem.length > Math.max(1, Math.floor(L.length / 2))) mem.shift();
    this.sayMem.set(type, mem);
    return t;
  }
  /** Bu düşman şimdi konuştu (kapanış satırı için). */
  heard(e: Enemy) {
    this.spoke.set(e, this.s.rt);
    this.heardAt = this.s.rt;
    this.heardLife = this.s.bubbles?.find((b) => b.e === e)?.life ?? 0;
  }
  /**
   * Kahramanın cevap gecikmesi (D1): bu adımda duyulan satırın balonu varsa onun okuma süresinin READ.answer payı
   * (en az `min`), yoksa `min`. Cevap ilk balon okunurken gelir, okunmadan değil.
   */
  private replyDelay(min: number) {
    return this.heardAt === this.s.rt && this.heardLife > 0
      ? Math.max(min, READ.answer * this.heardLife)
      : min;
  }
  /** Ölen düşman az önce konuştuysa kahramanın kapanış satırı. */
  onKill(e: Enemy) {
    const at = this.spoke.get(e);
    if (at === undefined || this.s.rt - at > 3) return;
    const L = DIALOG.callback[this.s.persona]?.[e.type];
    if (!L || this.pend || this.s.rt < this.cd - 4 || this.s.rng.next() > 0.6) return;
    const t = this.fresh(L);
    if (!t) return;
    this.pend = { t: this.s.rt + 0.35, txt: t };
    this.cd = this.s.rt + 8;
    this.stats.callback++;
  }
  /** Sahadaki boss kahramanın durumuna laf atar. */
  bossReact(kind: 'low' | 'lvl') {
    const s = this.s;
    if (s.rt < this.bossCd) return;
    const x = (type: string): PickCtx => ({ ch: 'bark', who: `boss:${type}`, on: kind }),
      o = streamOpt('react'),
      b = s.bosses.find(
        (y) => !y.dead && !y.seg && s.onScreen(y, 0) && canSay(x(y.type), STREAM.react(y.type, kind), o),
      );
    if (!b) return;
    this.bossCd = s.rt + 12;
    const t = sayLine(x(b.type), STREAM.react(b.type, kind), o, s.lineRng.next())!.text;
    s.say(b, t, readTime(t, true), 'boss');
    this.stats.boss++;
  }
  private enemyBubbles() {
    return this.s.bubbles.filter((b) => b.style === 'enemy').length;
  }
  /** Ortam düşman lafı serbest mi (ekranda başka düşman balonu yokken). */
  ambientFree() {
    return this.enemyBubbles() === 0 && !this.enemyQ;
  }
  private banter(dt: number) {
    const s = this.s;
    if (this.enemyQ && s.rt >= this.enemyQ.t) {
      const { e, txt } = this.enemyQ;
      this.enemyQ = null;
      if (!e.dead) {
        s.say(e, txt, readTime(txt, e.boss), e.boss ? 'boss' : 'enemy');
        this.heard(e);
      }
    }
    if ((this.banterT -= dt) > 0) return;
    this.banterT = 7 + s.rng.next() * 4;
    if (!this.ambientFree()) return;
    const pairs = [...DIALOG.banter].sort(() => s.rng.next() - 0.5);
    for (const pr of pairs) {
      const as = s.en.filter((e) => e.type === pr.a && !e.dead && !e.seg && s.onScreen(e, -20));
      for (const a of as) {
        const b = s.en.find(
          (o) =>
            o !== a &&
            o.type === pr.b &&
            !o.dead &&
            !o.seg &&
            (o.boss ? s.onScreen(o, 0) : Math.hypot(o.x - a.x, o.y - a.y) < 70),
        );
        if (!b) continue;
        s.say(a, pr.say, readTime(pr.say), 'enemy');
        this.heard(a);
        this.enemyQ = { e: b, txt: pr.answer, t: s.rt + answerDelay(pr.say) };
        this.stats.banter++;
        return;
      }
    }
  }

  /** Her simülasyon adımının sonunda. hp0: adım başındaki can. */
  step(dt: number, hp0: number) {
    const s = this.s,
      p = s.p;
    this.banter(dt);
    if (this.pend && s.rt >= this.pend.t) {
      s.say(p, this.pend.txt, readTime(this.pend.txt), 'hero');
      this.pend = null;
      this.said++;
    }
    if (p.hp / p.maxHp < 0.3 && s.rt > this.lowCd) {
      this.lowCd = s.rt + 25;
      this.quip('low');
      this.bossReact('low');
    }
    if (p.hp < hp0) this.hurtAcc += hp0 - p.hp;
    this.hurtAcc *= Math.max(0, 1 - dt * 0.6);
    if (this.hurtAcc > p.maxHp * 0.15 && s.rt > this.hurtCd) {
      this.hurtCd = s.rt + 14;
      this.hurtAcc = 0;
      this.quipC('hurt', 0.2);
    }
    this.crowdT -= dt;
    if (this.crowdT <= 0) {
      this.crowdT = 1;
      let n = 0,
        m = 0;
      for (const e of s.en)
        if (!e.dead && Math.abs(e.x - p.x) < 48 && Math.abs(e.y - p.y) < 40) {
          n++;
          if (MAIL_TYPES.has(e.type)) m++;
        }
      const storm = s.rt < this.mailT;
      if (n >= (storm ? CROWD_MAIL_N : CROWD_N) && s.rt > this.crowdCd) {
        this.crowdCd = s.rt + 30;
        this.quipC('crowd', 0.2, 1, storm || m >= n * MAIL_SHARE ? ['mail'] : []);
      }
    }
    this.idleT = p.moving ? 0 : this.idleT + dt;
    if (this.idleT > 7 && s.rt > this.idleCd) {
      this.idleCd = s.rt + 35;
      this.quipC('idle', 0.2);
    }
    if (s.t >= 840 && !this.lateQ) {
      this.lateQ = true;
      this.quip('late', 0.4);
    }
  }
}
