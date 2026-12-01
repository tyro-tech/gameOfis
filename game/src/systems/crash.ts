import type Phaser from 'phaser';

/**
 * Hataya dayanıklı oyun döngüsü (T2, 2026-12-01 "Bedo donması").
 *
 * Phaser'ın requestAnimationFrame döngüsü bir sonraki kareyi `game.step` BİTTİKTEN sonra ister
 * (phaser/src/dom/RequestAnimationFrame.js): herhangi bir sahnenin update/render'ında yakalanmayan tek bir hata
 * döngüyü sonsuza dek durdurur, oyun donar ve dokunuşlar da ölür. Burada:
 * - `install`: global `error` / `unhandledrejection` dinleyicisi; son hata `localStorage.of_lastErr`'e + console.error.
 * - `wrapStep` (main.ts postBoot): `game.step` try/catch ile sarılır; hata kaydedilir, o kare atlanır, döngü yaşar.
 * - `guard`: sahne update gövdeleri için aynı koruma (bir sahne patlasa da diğerleri o karede çizilir).
 * - Aynı kısa sürede çok hata gelirse (`ErrorGate`) sonsuz bozuk kare yerine oyun güvenle durur ve küçük bir
 *   uyarı çıkar: "Bir hata oldu — kaydedildi" (Devam / Menü).
 * `?test` modunda koruma yoktur: hata yine fırlatılır, `npm run check` (game:test) yakalar.
 */

/** Hata kaydı: `localStorage.of_lastErr` (JSON). */
export interface ErrInfo {
  msg: string;
  stack: string;
  /** ISO zaman */
  at: string;
  /** nerede yakalandı: 'step', 'Game.update', 'window', 'promise'… */
  where: string;
  /** o an etkin sahneler */
  scenes: string[];
  /** aynı mesajın bu oturumdaki tekrar sayısı */
  n: number;
}

/** Hatayı kayda çevir (saf). */
export function errInfo(err: unknown, where: string, scenes: string[], now: Date, n = 1): ErrInfo {
  const e = err as { message?: unknown; stack?: unknown } | null;
  const msg =
    e && typeof e === 'object' && typeof e.message === 'string'
      ? e.message
      : String(err ?? 'bilinmeyen hata');
  const stack = e && typeof e === 'object' && typeof e.stack === 'string' ? e.stack : '';
  return { msg, stack: stack.slice(0, 4000), at: now.toISOString(), where, scenes, n };
}

/**
 * Duraklatma kararı (saf): `windowMs` içinde `max` hata gelirse 'halt' (oyunu güvenle durdur), değilse 'skip'
 * (o kareyi atla, sür). Tek tük hata oyunu durdurmaz; her karede tekrar eden hata ~0,15 sn'de durdurur.
 */
export class ErrorGate {
  private times: number[] = [];
  constructor(
    readonly max = 8,
    readonly windowMs = 3000,
  ) {}
  hit(now: number): 'skip' | 'halt' {
    this.times.push(now);
    while (this.times.length && now - this.times[0] > this.windowMs) this.times.shift();
    return this.times.length >= this.max ? 'halt' : 'skip';
  }
  reset() {
    this.times.length = 0;
  }
}

const isTest = () => typeof location !== 'undefined' && /[?&]test\b/.test(location.search);

class CrashGuard {
  /** `?test`: koruma yok, hata fırlatılır */
  readonly test = isTest();
  /** güvenli duraklama: true iken `game.step` çalışmaz (döngü canlı, dünya donuk), uyarı açık */
  halted = false;
  readonly gate = new ErrorGate();
  private game?: Phaser.Game;
  private counts = new Map<string, number>();
  private box?: HTMLElement;

  /** Global dinleyiciler (main.ts, oyundan önce). */
  install() {
    if (typeof window === 'undefined') return;
    window.addEventListener('error', (ev) => this.record(ev.error ?? ev.message, 'window'));
    window.addEventListener('unhandledrejection', (ev) => this.record(ev.reason, 'promise'));
  }

  /** main.ts `postBoot`: döngü başlamadan önce `game.step`'i sar (Game.start, step'i bundan sonra bağlar). */
  wrapStep(game: Phaser.Game) {
    this.game = game;
    if (this.test) return;
    const step = game.step.bind(game);
    game.step = (time: number, delta: number) => {
      if (this.halted) return;
      try {
        step(time, delta);
      } catch (err) {
        this.report(err, 'step');
      }
    };
  }

  /** Sahne gövdesini koru: testte doğrudan çalıştır (hata fırlar), üretimde hatayı kaydet ve o kareyi atla. */
  guard(where: string, fn: () => void) {
    if (this.test) return fn();
    try {
      fn();
    } catch (err) {
      this.report(err, where);
    }
  }

  /** Yakalanan hata: kaydet, sayaca işle; çok sık geliyorsa oyunu güvenle durdur. */
  report(err: unknown, where: string) {
    this.record(err, where);
    if (!this.test && this.gate.hit(performance.now()) === 'halt') this.halt();
  }

  /** Yalnızca kayıt: console.error + `of_lastErr` (aynı mesaj sayılır, depolama her seferinde değil). */
  private record(err: unknown, where: string) {
    let scenes: string[] = [];
    try {
      scenes = this.game?.scene.getScenes(true).map((s) => s.scene.key) ?? [];
    } catch {
      /* sahne yöneticisi de bozuksa boş kalsın */
    }
    const key = String((err as { message?: string } | null)?.message ?? err);
    const n = (this.counts.get(key) ?? 0) + 1;
    this.counts.set(key, n);
    const info = errInfo(err, where, scenes, new Date(), n);
    // aynı hata her karede gelirse konsolu ve depolamayı boğma: 1., 2., 10., 100.… tekrar
    if (n > 2 && n !== 10 && n % 100 !== 0) return;
    console.error(`[OF!İŞ] ${where}: ${info.msg}`, err);
    try {
      localStorage.setItem('of_lastErr', JSON.stringify(info));
    } catch {
      /* gizli sekme / dolu depolama */
    }
  }

  /** Güvenli duraklama: dünya durur, küçük okunur uyarı (DOM: Phaser çizimi bozuk olabilir). */
  halt() {
    if (this.halted) return;
    this.halted = true;
    try {
      this.game?.sound.pauseAll();
    } catch {
      /* ses yoksa geç */
    }
    if (typeof document === 'undefined') return;
    const box = document.createElement('div');
    box.setAttribute('role', 'alertdialog');
    box.style.cssText =
      'position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);' +
      'z-index:9999;background:#15171c;color:#f4efe3;border:2px solid #ffd84d;padding:14px 16px;' +
      'font:600 15px Rubik,system-ui,sans-serif;text-align:center;max-width:calc(100vw - 32px);' +
      'box-shadow:0 4px 0 #000';
    const msg = document.createElement('div');
    msg.textContent = 'Bir hata oldu — kaydedildi';
    msg.style.marginBottom = '12px';
    box.append(msg);
    const btn = (label: string, fn: () => void, primary = false) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.style.cssText =
        'min-width:96px;min-height:44px;margin:0 6px;border:2px solid #000;font:700 15px Rubik,system-ui,sans-serif;' +
        (primary ? 'background:#ffd84d;color:#15171c' : 'background:#2b2e3d;color:#f4efe3');
      b.addEventListener('click', fn);
      box.append(b);
    };
    btn('Devam', () => this.resume(), true);
    // Menü: en güvenli kurtarma sayfayı yeniden açmak (kayıt localStorage'da, kapak → Personel Dosyası)
    btn('Menü', () => location.reload());
    document.body.append(box);
    this.box = box;
  }

  /** Uyarıdan devam: sayaç sıfırlanır; hata sürerse yeniden durur. */
  resume() {
    this.box?.remove();
    this.box = undefined;
    this.gate.reset();
    this.halted = false;
    try {
      this.game?.sound.resumeAll();
    } catch {
      /* ses yoksa geç */
    }
  }
}

export const Crash = new CrashGuard();

/**
 * Balon/laf için konuşan hâlâ sahnede mi (saf): ölmüş, gitmiş ya da sprite'ı yok edilmiş konuşmacıya balon açılmaz
 * (yok edilen Phaser sprite'ında `active` false, `anims` undefined olur).
 */
export function liveSpeaker(e: { dead?: boolean; gone?: boolean; spr?: { active?: boolean } | null }) {
  return !e.dead && !e.gone && (e.spr == null || e.spr.active !== false);
}

/**
 * Kilit bekçisi (saf): dünya bir kilitle durdurulduysa (boss giriş kartı, ara sahne) ve kilit sahibi `limit`
 * saniyeden uzun süre kapanmadıysa true döner; çağıran kilidi kaldırır. `t` kilit açık geçen süreyi biriktirir.
 */
export class LockWatch {
  t = 0;
  constructor(readonly limit: number) {}
  /** her karede: kilit açıksa süre biriktir; aşıldıysa true (ve sayaç sıfırlanır) */
  tick(locked: boolean, dt: number) {
    if (!locked) {
      this.t = 0;
      return false;
    }
    this.t += dt;
    if (this.t < this.limit) return false;
    this.t = 0;
    return true;
  }
}

/**
 * Ölü süzgeci (saf, sırayı korur). GameScene adımın sonunda da uygular: `updEnemies`'ten SONRA öldürenler
 * (Sınır dalgası `perks.ts`, Nuri'nin yalakaları) yok edilmiş sprite'larıyla çizime kalmasın (T2 "Bedo donması").
 */
export function pruneDead<T extends { dead?: boolean }>(list: T[]): T[] {
  return list.some((e) => e.dead) ? list.filter((e) => !e.dead) : list;
}
