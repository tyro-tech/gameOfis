import { EVENTS, type DayEvent } from '../data';

/**
 * Gün içi olay zaman çizelgesi — prototipteki makeEvents()/runEvent() (v2-game.js, EVENTS tablosu).
 * Olaylar `t`'ye göre sıralıdır; her adımda vakti gelenler sırayla çalışır (prototip update(): `while (S.t >= events[0].t)`).
 */
export class EventTimeline {
  private q: DayEvent[];
  constructor(events: readonly DayEvent[] = EVENTS) {
    this.q = [...events].sort((a, b) => a.t - b.t);
  }
  /** Vakti gelen olayları sırayla döndürür ve kuyruktan çıkarır. */
  *due(t: number): Generator<DayEvent> {
    while (this.q.length && t >= this.q[0].t) yield this.q.shift()!;
  }
  /** (t0, t1] aralığındaki olaylar (kuyruktan çıkarmadan): Lodos Erhan'ın 10 sn önceden sezmesi. */
  peek(t0: number, t1: number): DayEvent[] {
    return this.q.filter((e) => e.t > t0 && e.t <= t1);
  }
  /** Kuyruğa olay ekle (sıra korunur; aynı anlılardan sonra): diyalog seçiminde Murat Bey'in fısıltısı. */
  add(ev: DayEvent) {
    const i = this.q.findIndex((e) => e.t > ev.t);
    if (i < 0) this.q.push(ev);
    else this.q.splice(i, 0, ev);
  }
  get remaining(): number {
    return this.q.length;
  }
}
