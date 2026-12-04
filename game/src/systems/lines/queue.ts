import type { BubbleStyle } from '../../scenes/GameScene';
import { admitBubble } from '../../ui/bubble-art';
import type { Channel } from './types';

/**
 * Tek konuşma kuyruğu (ADR 0017 §3; D2: oyundaki bütün balonlar `GameScene.say` → buradan). Seçilmiş satırı sahneye
 * "söyle" demeden önce **`admitBubble`'a sorar**; ekrandaki balonlara kabul otoritesi tek kalır (FB6: boss > kahraman >
 * NPC > düşman, toplam 3). Kanal politikası:
 *
 * | kanal     | balon | kabul edilmezse        | sıra                         |
 * | --------- | ----- | ---------------------- | ---------------------------- |
 * | bark      | evet  | düşer                  | —                            |
 * | npc       | evet  | ≤ NPC_WAIT sn bekler    | —                            |
 * | bossLead  | evet  | düşer (sırayı LeadTalk tutar, 0,4 sn sonra yeniden dener) | sıralı: öncekinin süresi dolmadan yenisi yok |
 * | bossIntro, hub, cut, ui | hayır (kendi katmanı) | — | dokunuşla ilerler (`tapStep`) |
 *
 * Bugünkü iki kural da burada: boss konuşurken böcek susar (`bug`), ekranda düşman balonu varken ortam lafı
 * açılmaz (`ambient`).
 */
export const NPC_WAIT = 2;
/** Kanal başına bekleyen en çok istek (eskisi düşer; sıra sonsuz büyümez). */
export const QUEUE_CAP = 4;

interface Policy {
  bubble: boolean;
  /** kabul edilmezse bekleme süresi (sn); 0 = düşer */
  wait: number;
  serial: boolean;
}
export const POLICY: Record<Channel, Policy> = {
  bark: { bubble: true, wait: 0, serial: false },
  npc: { bubble: true, wait: NPC_WAIT, serial: false },
  bossLead: { bubble: true, wait: 0, serial: true },
  bossIntro: { bubble: false, wait: 0, serial: false },
  hub: { bubble: false, wait: 0, serial: false },
  cut: { bubble: false, wait: 0, serial: false },
  ui: { bubble: false, wait: 0, serial: false },
};

export interface SayReq<S = unknown> {
  ch: Channel;
  style: BubbleStyle;
  text: string;
  /** balon ömrü (sn; `speech.readTime`) */
  dur: number;
  /** konuşan (sahne nesnesi; kuyruk dokunmaz, yalnız "aynı konuşanın balonu yenilenir" için karşılaştırır) */
  who?: S;
  id?: string;
  /** böcek lafı: boss balonu varken susar */
  bug?: boolean;
  /** ortam düşman lafı: ekranda düşman balonu varken açılmaz */
  ambient?: boolean;
}

/** Ekrandaki balon (kuyruğun gördüğü kadarı). */
export interface OnScreen<S = unknown> {
  style: BubbleStyle;
  e?: S;
}
/**
 * Sahne tarafı (GameScene): ekrandaki balonlar ve gösterme. `showSay(r, keep)`: `admitBubble` kabul etti; `keep` ekranda kalacak
 * balonlar (yer açmak için düşürülenler çıkmış), sahne bunları tutar ve yeni balonu ekler.
 */
export interface QueueView<S, B extends OnScreen<S> = OnScreen<S>> {
  readonly bubbles: readonly B[];
  showSay(r: SayReq<S>, keep: B[]): void;
}

export class SpeechQueue<S = unknown> {
  private q: { r: SayReq<S>; at: number }[] = [];
  private busy: Partial<Record<Channel, number>> = {};
  /** düşen istek sayısı (test/istatistik) */
  dropped = 0;

  offer(r: SayReq<S>, now: number) {
    const same = this.q.filter((x) => x.r.ch === r.ch);
    if (same.length >= QUEUE_CAP) {
      this.q.splice(this.q.indexOf(same[0]), 1);
      this.dropped++;
    }
    this.q.push({ r, at: now });
  }
  get size() {
    return this.q.length;
  }

  /** Söyle: sıraya koy ve hemen dene (bekleyenler önce). Döner: bu istek şimdi gösterildi mi. */
  say<B extends OnScreen<S>>(r: SayReq<S>, now: number, view: QueueView<S, B>): boolean {
    this.offer(r, now);
    return this.step(now, view).includes(r);
  }

  /**
   * Bekleyenleri sırayla dene; gösterilenleri döndürür. Kabul kararı yalnız `admitBubble` (aynı konuşanın eski balonu
   * sayılmaz: yenilenir); kabul edilen balon sonraki kararlarda ekranda sayılır (view.showSay sahneyi günceller).
   */
  step<B extends OnScreen<S>>(now: number, view: QueueView<S, B>): SayReq<S>[] {
    const out: SayReq<S>[] = [],
      keep: typeof this.q = [];
    for (const it of this.q) {
      const { r } = it,
        P = POLICY[r.ch],
        list = view.bubbles;
      if (!P.bubble) {
        out.push(r);
        view.showSay(r, [...list]);
        continue;
      }
      if (r.bug && list.some((b) => b.style === 'boss')) {
        this.dropped++;
        continue;
      }
      if (r.ambient && list.some((b) => b.style === 'enemy')) {
        this.dropped++;
        continue;
      }
      const waiting = P.serial && now < (this.busy[r.ch] ?? -Infinity),
        a = waiting
          ? null
          : admitBubble(
              list.filter((b) => r.who === undefined || b.e !== r.who),
              r.style,
            );
      if (a?.ok) {
        out.push(r);
        view.showSay(r, a.keep);
        if (P.serial) this.busy[r.ch] = now + r.dur;
      } else if (now - it.at < P.wait) keep.push(it);
      else this.dropped++;
    }
    this.q = keep;
    return out;
  }
}

/** Testler ve sahnesiz kullanım: düz dizi üstünde görünüm (gösterilen balon diziye eklenir). */
export function arrayView<S>(bubbles: OnScreen<S>[] = []): QueueView<S> & { bubbles: OnScreen<S>[] } {
  const v = {
    bubbles,
    showSay(r: SayReq<S>, keep: OnScreen<S>[]) {
      v.bubbles = [...keep, { style: r.style, e: r.who }];
    },
  };
  return v;
}

/**
 * Dokunuşlu kanallar (bossIntro, hub, cut): ilk dokunuş daktiloyu bitirir, ikincisi ilerletir. Daktilo bittiyse tek
 * dokunuş ilerletir; okuma süresi dolmasa da (oyuncu hızlı okuyorsa beklemez). Mesai içinde `bark` dokunuşla geçmez.
 */
export function tapStep(typed: boolean): 'finish' | 'advance' {
  return typed ? 'advance' : 'finish';
}
