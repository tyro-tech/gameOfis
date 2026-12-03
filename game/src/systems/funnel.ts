/**
 * Açılış hunisi: yerel ölçüm (`of_funnel`, hiçbir yere gönderilmez). Her uygulama açılışı bir koşu: kapak (park
 * sekansı) göründü, ilk dokunuş, sekans atlandı mı, kısa açılış mı, Personel Dosyası, oyun başladı (kart FO5: kart
 * okutma adımı yok).
 * Süreler uygulama açılışından (sayfa yüklenişi) beri ms. Son 10 koşu tutulur. Kabul (2026-12-02): ilk açılış →
 * oyun ≤ 30 sn, tekrar ≤ 8 sn (`game/tests/opening.mjs`). `?test`'te `window.__funnel()` özet döner.
 */
export type FunnelMark = 'cover' | 'touch' | 'title' | 'game';
export interface FunnelRun {
  cover?: number;
  touch?: number;
  title?: number;
  game?: number;
  /** park sekansı dokunuşla atlandı */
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
  let run: FunnelRun = {};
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
      run = {};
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
    /** park sekansı atlandı (dokunuş / tıklama / Enter / Space) */
    skipped() {
      run.skip = true;
      save();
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
