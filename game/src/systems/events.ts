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
  get remaining(): number {
    return this.q.length;
  }
}
