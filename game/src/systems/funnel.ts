/**
 * Açılış hunisi: yerel ölçüm (`of_funnel`, hiçbir yere gönderilmez). Her uygulama açılışı bir koşu: kapak göründü,
 * ilk dokunuş, kart okutuldu (ms + deneme + nasıl), atlandı mı, kısa açılış mı, Personel Dosyası, oyun başladı.
 * Süreler uygulama açılışından (sayfa yüklenişi) beri ms. Son 10 koşu tutulur. Kabul (2026-12-02): ilk açılış →
 * oyun ≤ 30 sn, tekrar ≤ 8 sn (`game/tests/opening.mjs`). `?test`'te `window.__funnel()` özet döner.
 */
export type ScanMode = 'drag' | 'tap' | 'auto' | 'key' | 'skip';
export type FunnelMark = 'cover' | 'touch' | 'scan' | 'title' | 'game';
export interface FunnelRun {
  cover?: number;
  touch?: number;
  scan?: number;
  title?: number;
  game?: number;
  /** okutma denemesi (erken bırakılan sürüklemeler dahil, okunan son deneme de sayılır) */
  tries: number;
  mode?: ScanMode;
  skip?: boolean;
  short?: boolean;
}
export interface FunnelData {
  opens: number;
  runs: FunnelRun[];
}
export interface KV {
  get(k: string): string | null;
  set(k: string, v: string): void;
}
export const FUNNEL_KEY = 'of_funnel',
  FUNNEL_KEEP = 10;

function parse(s: string | null): FunnelData {
  try {
    const o = JSON.parse(s ?? '') as Partial<FunnelData>;
    if (o && typeof o.opens === 'number' && Array.isArray(o.runs))
      return { opens: o.opens, runs: o.runs.slice(0, FUNNEL_KEEP) };
  } catch {
    /* bozuk ya da yok */
  }
  return { opens: 0, runs: [] };
}

export function createFunnel(store: KV, now: () => number) {
  const data = parse(store.get(FUNNEL_KEY));
  let run: FunnelRun = { tries: 0 };
  const save = () => {
    try {
      store.set(FUNNEL_KEY, JSON.stringify(data));
    } catch {
      /* özel mod / kota */
    }
  };
  return {
    /** uygulama açıldı (main.ts, bir kez) */
    begin() {
      run = { tries: 0 };
      data.opens++;
      data.runs.unshift(run);
      data.runs.length = Math.min(data.runs.length, FUNNEL_KEEP);
      save();
    },
    /** ilk kez olan an (sonrakiler yok sayılır) */
    mark(k: FunnelMark) {
      if (run[k] != null) return;
      run[k] = Math.round(now());
      save();
    },
    attempt() {
      run.tries++;
      save();
    },
    scanned(mode: ScanMode) {
      if (run.scan != null) return;
      if (mode !== 'skip' && mode !== 'auto') run.tries++;
      run.mode = mode;
      if (mode === 'skip') run.skip = true;
      this.mark('scan');
    },
    short(v: boolean) {
      run.short = v;
      save();
    },
    get run(): Readonly<FunnelRun> {
      return run;
    },
    data(): Readonly<FunnelData> {
      return data;
    },
    /** kısa özet: açılış sayısı, bu koşu, ilk (tam) ve son tekrar açılışın oyuna varış süresi */
    summary() {
      const full = data.runs.filter((r) => r.cover != null && !r.short && r.game != null);
      const rep = data.runs.filter((r) => r.short && r.game != null);
      return {
        opens: data.opens,
        run: { ...run },
        firstToGame: full.length ? full[full.length - 1].game : undefined,
        repeatToGame: rep.length ? rep[0].game : undefined,
      };
    },
  };
}

const local: KV = {
  get: (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* özel mod */
    }
  },
};
export const Funnel = createFunnel(local, () =>
  typeof performance !== 'undefined' ? performance.now() : Date.now(),
);
