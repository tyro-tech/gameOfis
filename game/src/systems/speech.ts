import { QUIP, REPLY } from '../data';
import type { GameScene } from '../scenes/GameScene';

/**
 * Kahraman replikleri — prototipteki quip()/quipC()/freshLine()/say() içindeki REPLY ve update() tetikleyicileri.
 * Ton ve satırlar prototipteki QUIP/REPLY tablolarından (persona sesine göre). Kurallar:
 * - Aynı anda tek replik beklemede; söylendikten sonra 8 sn (cevapta 12 sn) susar.
 * - Son 24 replikten biri tekrar edilmez; liste tükendiyse susar.
 * - Durumlar: start/olay (ev_*), low, hurt, crowd, idle, late, lvl, evo, cay, simit, mail, zarf, streak, bossdown.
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
  /** söylenen replik sayısı (test/istatistik) */
  said = 0;

  constructor(private s: GameScene) {}

  private fresh(L: string[]): string | null {
    const c = L.filter((x) => !this.recent.includes(x));
    if (!c.length) return null;
    const t = this.s.rng.pick(c);
    this.recent.push(t);
    if (this.recent.length > 24) this.recent.shift();
    return t;
  }

  /** Durum repliği (gecikmeli). chance < 1 ise bazen susar. */
  quip(kind: string, delay = 0.3, chance = 1) {
    const L = QUIP[this.s.persona]?.[kind];
    if (!L || this.s.rng.next() > chance) return;
    const t = this.fresh(L);
    if (!t) return;
    this.pend = { t: this.s.rt + delay, txt: t };
    this.cd = this.s.rt + 8;
  }
  /** Sık tetiklenen durumlar için: başka replik beklerken veya soğurken susar. */
  quipC(kind: string, delay = 0.3, chance = 1) {
    if (this.pend || this.s.rt < this.cd) return;
    this.quip(kind, delay, chance);
  }
  /** Düşman lafına cevap (%25). */
  reply(type: string) {
    const R = REPLY[this.s.persona]?.[type];
    if (!R || this.s.rng.next() >= 0.25 || this.s.rt <= this.cd || this.pend) return;
    const t = this.fresh(R);
    if (!t) return;
    this.pend = { t: this.s.rt + 1.1, txt: t };
    this.cd = this.s.rt + 12;
  }

  /** Her simülasyon adımının sonunda. hp0: adım başındaki can. */
  step(dt: number, hp0: number) {
    const s = this.s,
      p = s.p;
    if (this.pend && s.rt >= this.pend.t) {
      s.say(p, this.pend.txt, 2.8, 'hero');
      this.pend = null;
      this.said++;
    }
    if (p.hp / p.maxHp < 0.3 && s.rt > this.lowCd) {
      this.lowCd = s.rt + 25;
      this.quip('low');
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
      let n = 0;
      for (const e of s.en) if (!e.dead && Math.abs(e.x - p.x) < 48 && Math.abs(e.y - p.y) < 40) n++;
      if (n >= 16 && s.rt > this.crowdCd) {
        this.crowdCd = s.rt + 30;
        this.quipC('crowd', 0.2);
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
