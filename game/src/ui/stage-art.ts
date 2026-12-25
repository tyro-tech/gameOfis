import type Phaser from 'phaser';
import type { PersonaId } from '../data';
import type { PlateAnswer, PlateAsk } from '../art/stage-worker';
import type { StageView } from '../art/stage-scenes';
import type { StageCell, StageData } from './stage-place';

/**
 * Sahneli karakter seçiminin dokuları: figür şeridi (`assets/stage-<id>.png`, `npm run game:stage`; karakter başına
 * ~2 MB doku), imza hareketi (`stage-<id>-move.png`, en çok 3,5 MB) ve arka plan (iş parçacığında çizilir,
 * `art/stage-worker.ts`). Yalnız istenen karakterler bellekte kalır (`keep`: seçili + iki komşu). Ağır iş (doku yükleme)
 * kuyruktadır; sahne yalnız ekran dururken `pump` çağırır, kaydırma sırasında yeni doku kurulmaz. Sıra: seçilinin figürü,
 * sahnesi, hareketi; sonra komşular.
 */
const FIG = (id: string) => `stage_fig_${id}`,
  BG = (id: string) => `stage_bg_${id}`,
  MOVE = (id: string) => `stage_move_${id}`;
export const STAGE_JSON = 'stage',
  STAGE_SIL = 'stage_sil';

export const stageData = (scene: Phaser.Scene) =>
  (scene.cache.json.get(STAGE_JSON) as StageData | undefined) ?? null;

type State = 'load' | 'ready' | 'fail';
/** kuyruktaki işler; aynı karakterde soldaki önce */
const JOBS = ['fig', 'bg', 'move'] as const;
type Job = (typeof JOBS)[number];
export class StageArt {
  private fig = new Map<PersonaId, State>();
  private bg = new Map<PersonaId, State>();
  private mv = new Map<PersonaId, State>();
  /** bellekte kalacaklar, öncelik sırasıyla (ilki seçili) */
  private want: PersonaId[] = [];
  private jobs: { id: PersonaId; kind: Job; run: () => void }[] = [];
  private worker: Worker | null = null;
  private dead = false;
  constructor(
    private scene: Phaser.Scene,
    private data: StageData | null,
    /** sahnenin çizim pikselindeki ölçüsü ve figürün yeri; ayağı `foot` satırında olan karenin görünen satır sayısı */
    private view: (id: PersonaId, c: StageCell) => { v: StageView; rows: (foot: number) => number },
    /** dokular hazır (ya da olmadı): sayfa kendini yeniler */
    private changed: (id: PersonaId) => void,
    /** karakter bellekten çıkıyor: sayfa görüntülerini bıraksın */
    private drop: (id: PersonaId) => void,
    /** bu karakterin hareketi oynayacak mı (kayıt var, kilitli değil, "hareketi azalt" kapalı) */
    private moves: (id: PersonaId) => boolean,
  ) {}

  cell(id: PersonaId): StageCell | null {
    return this.data?.who[id] ?? null;
  }
  /** hazır doku anahtarları; yüklenirken null */
  figKey = (id: PersonaId) => (this.fig.get(id) === 'ready' ? FIG(id) : null);
  bgKey = (id: PersonaId) => (this.bg.get(id) === 'ready' ? BG(id) : null);
  moveKey = (id: PersonaId) => (this.mv.get(id) === 'ready' ? MOVE(id) : null);
  /** kaydı yok ya da figürü yüklenemedi: eski görünüm */
  failed = (id: PersonaId) => !this.cell(id) || this.fig.get(id) === 'fail';
  ready = (id: PersonaId) =>
    this.failed(id) || (this.fig.get(id) === 'ready' && !!this.bg.get(id) && this.bg.get(id) !== 'load');

  /** yalnız bunlar bellekte kalır; ilk sıradaki önce hazırlanır */
  keep(ids: PersonaId[]) {
    this.want = [...ids];
    for (const id of [...this.fig.keys()]) if (!ids.includes(id)) this.free(id);
    for (const id of ids) {
      const c = this.cell(id);
      if (!c || this.fig.has(id)) continue;
      const { v, rows } = this.view(id, c);
      this.fig.set(id, 'load');
      this.bg.set(id, 'load');
      this.ask({ id, v });
      this.sheet(id, 'fig', FIG(id), `assets/stage-${id}.png`, c, rows(c.foot[1]), this.fig);
    }
    this.loadMove(ids[0]);
  }
  /** şeridi çöz, kareleriyle dokuya çevir (kuyrukta); `rows` altındaki satırlar görünmez */
  private sheet(
    id: PersonaId,
    kind: Job,
    key: string,
    src: string,
    c: { n: number; w: number; h: number },
    rows: number,
    to: Map<PersonaId, State>,
  ) {
    const img = new Image();
    img.src = src;
    img.decode().then(
      () =>
        this.queue(id, kind, () => {
          // bırakılıp yeniden istenen karakterin eski çözümü: dokusu zaten kuruldu
          if (to.get(id) !== 'load') return;
          const T = this.scene.textures.addImage(key, img)!;
          for (let i = 0; i < c.n; i++) T.add(i, 0, i * c.w, 0, c.w, Math.max(1, Math.min(c.h, rows)));
          to.set(id, 'ready');
        }),
      () => this.queue(id, kind, () => to.set(id, 'fail')),
    );
  }
  private loadMove(id: PersonaId | undefined) {
    const c = id && this.cell(id),
      m = c && c.move;
    if (!m || this.mv.has(id) || !this.moves(id)) return;
    this.mv.set(id, 'load');
    this.sheet(
      id,
      'move',
      MOVE(id),
      `assets/stage-${id}-move.png`,
      m,
      this.view(id, c).rows(m.foot[1]),
      this.mv,
    );
  }
  /** sıradaki tek işi yapar (ekran dururken, karede bir); `busy`: hareket oynuyor, öbür hareketler beklesin */
  pump(busy = false) {
    // komşuların hareketi en sona: önce herkesin figürü ve sahnesi
    if (!busy && this.want.every((id) => this.ready(id))) for (const id of this.want) this.loadMove(id);
    const rank = (j: { id: PersonaId; kind: Job }) =>
      this.want.indexOf(j.id) * JOBS.length + JOBS.indexOf(j.kind);
    let k = -1;
    this.jobs.forEach((j, i) => {
      if (busy && j.kind === 'move') return;
      if (k < 0 || rank(j) < rank(this.jobs[k])) k = i;
    });
    if (k < 0) return;
    const [j] = this.jobs.splice(k, 1);
    j.run();
    if (j.kind !== 'move') this.changed(j.id);
  }
  private queue(id: PersonaId, kind: Job, run: () => void) {
    if (this.dead || !this.want.includes(id)) return;
    this.jobs.push({ id, kind, run });
  }
  private free(id: PersonaId) {
    this.drop(id);
    this.jobs = this.jobs.filter((j) => j.id !== id);
    this.fig.delete(id);
    this.bg.delete(id);
    this.mv.delete(id);
    for (const k of [FIG(id), BG(id), MOVE(id)])
      if (this.scene.textures.exists(k)) this.scene.textures.remove(k);
  }
  private plate = ({ id, w, h, px }: PlateAnswer) => {
    this.queue(id, 'bg', () => {
      if (this.bg.get(id) !== 'load') return;
      if (!px) return void this.bg.set(id, 'fail');
      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      cv.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(px), w, h), 0, 0);
      this.scene.textures.addCanvas(BG(id), cv);
      this.bg.set(id, 'ready');
    });
  };
  private ask(m: PlateAsk) {
    if (typeof Worker === 'undefined') return void this.inline(m);
    if (!this.worker) {
      this.worker = new Worker(new URL('../art/stage-worker.ts', import.meta.url), { type: 'module' });
      this.worker.onmessage = (e: MessageEvent<PlateAnswer>) => this.plate(e.data);
      // iş parçacığı açılamadı: bekleyenler ana iş parçacığında, ekran dururken çizilir
      this.worker.onerror = () => {
        for (const id of this.want) {
          const c = this.cell(id);
          if (c && this.bg.get(id) === 'load') void this.inline({ id, v: this.view(id, c).v });
        }
      };
    }
    this.worker.postMessage(m);
  }
  private async inline({ id, v }: PlateAsk) {
    const { STAGE } = await import('../art/stage-look').catch(() => ({ STAGE: {} as never }));
    this.queue(id, 'bg', () => {
      const f = (STAGE as Partial<typeof STAGE>)[id]?.scene(v);
      if (!f) return void this.bg.set(id, 'fail');
      this.plate({ id, w: f.w, h: f.h, px: f.pixels().buffer as ArrayBuffer });
    });
  }
  destroy() {
    this.dead = true;
    this.worker?.terminate();
    this.worker = null;
    for (const id of [...this.fig.keys()]) this.free(id);
  }
}
