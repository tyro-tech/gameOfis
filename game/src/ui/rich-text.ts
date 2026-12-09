import Phaser from 'phaser';
import { layout, parse, type Layout, type Parsed } from '../systems/markup';

/**
 * Vurgulu yazı (systems/markup.ts işaretleri): parça başına bir Text, sözcük sarma `layout` ile. Yalnız işaretli
 * satırlarda kullanılır; işaretsiz satır eski tek Text yolunda kalır (görünüm birebir aynı).
 * - {red}: kırmızı · {fade}: soluk · {shake}: ≤ 1 px titreme (kozmetik, Math.random serbest)
 * - `jolt()`: daktilo kesilmesinde tüm kutu kısa süre 1 px sarsılır
 * Konum kutunun sol üstü (origin 0); `setOrigin(0.5)` gibi davranış için `width/height` ile çağıran hizalar.
 */
export class RichText {
  readonly box: Phaser.GameObjects.Container;
  private texts: Phaser.GameObjects.Text[] = [];
  private meas: Phaser.GameObjects.Text;
  private p: Parsed = parse('');
  private L: Layout = { runs: [], lines: 1, widths: [0] };
  private lineH = 0;
  private shown = Infinity;
  private joltT = 0;
  private shakeT = 0;
  private bx = 0;
  private by = 0;
  constructor(
    private scene: Phaser.Scene,
    x: number,
    y: number,
    private style: Phaser.Types.GameObjects.Text.TextStyle,
    private wrap = Infinity,
    private red = '#ff5d73',
    /** {fade} parçasının alfası (mürekkep aynı renk): açık zeminli balonda ≥ 4,5:1 için çağıran yükseltir */
    private fadeA = 0.55,
  ) {
    this.bx = x;
    this.by = y;
    this.box = scene.add.container(x, y);
    const { wordWrap: _w, ...rest } = style;
    this.style = rest;
    this.meas = scene.add.text(0, 0, '', rest).setVisible(false);
  }
  setText(s: string) {
    this.p = parse(s);
    this.relayout();
    return this;
  }
  setFontSize(size: string) {
    this.style = { ...this.style, fontSize: size };
    this.meas.setFontSize(size);
    this.relayout();
    return this;
  }
  setWrap(w: number) {
    this.wrap = w;
    this.relayout();
    return this;
  }
  private relayout() {
    const m = this.meas,
      ls = Number(this.style.lineSpacing ?? 0);
    m.setText('ÇgÜ');
    this.lineH = m.height + ls;
    this.L = layout(this.p, this.wrap, (t) => (m.setText(t), m.width));
    const { runs } = this.L;
    while (this.texts.length < runs.length) {
      const t = this.scene.add.text(0, 0, '', this.style);
      this.texts.push(t);
      this.box.add(t);
    }
    this.texts.forEach((t, i) => {
      const r = runs[i];
      t.setVisible(!!r);
      if (!r) return;
      const seg = this.p.segs[r.seg];
      t.setFontSize(this.style.fontSize as string).setColor(
        seg.red ? this.red : String(this.style.color ?? '#ffffff'),
      );
      t.setText(r.t)
        .setPosition(Math.round(r.x), Math.round(r.line * this.lineH))
        .setAlpha(seg.fade ? this.fadeA : 1)
        .setData('y0', Math.round(r.line * this.lineH))
        .setData('x0', Math.round(r.x));
    });
    this.reveal(this.shown);
  }
  /** Daktilo: işaretsiz metnin ilk `n` karakteri görünür. */
  reveal(n: number) {
    this.shown = n;
    this.L.runs.forEach((r, i) => {
      const k = Math.max(0, Math.min(r.t.length, n - r.start)),
        t = this.texts[i],
        want = r.t.slice(0, k);
      if (t.text !== want) t.setText(want);
    });
    return this;
  }
  /** daktilo yarıda kesildi: kısa sarsıntı */
  jolt(sec = 0.18) {
    this.joltT = sec;
  }
  /** Her kare: titreme ve sarsıntı (gerçek zaman, sn). */
  tick(dt: number) {
    this.shakeT -= dt;
    const step = this.shakeT <= 0;
    if (step) this.shakeT = 0.05;
    if (step)
      this.L.runs.forEach((r, i) => {
        if (!this.p.segs[r.seg].shake) return;
        const t = this.texts[i];
        t.setPosition(
          (t.getData('x0') as number) + Math.round(Math.random() * 2 - 1),
          (t.getData('y0') as number) + Math.round(Math.random() * 2 - 1),
        );
      });
    if (this.joltT > 0) {
      this.joltT -= dt;
      const on = this.joltT > 0;
      this.box.setPosition(
        this.bx + (on ? Math.round(Math.random() * 2 - 1) : 0),
        this.by + (on ? Math.round(Math.random() * 2 - 1) : 0),
      );
    }
  }
  /** işaretsiz metin (uzunluk) */
  get text() {
    return this.p.text;
  }
  get parsed() {
    return this.p;
  }
  /** satır sayısı (sarma sonrası) */
  get lines() {
    return this.L.lines;
  }
  get width() {
    return Math.max(0, ...this.L.widths);
  }
  get height() {
    return this.L.lines * this.lineH - Number(this.style.lineSpacing ?? 0);
  }
  setPosition(x: number, y: number) {
    this.bx = x;
    this.by = y;
    this.box.setPosition(x, y);
    return this;
  }
  get x() {
    return this.bx;
  }
  get y() {
    return this.by;
  }
  setVisible(v: boolean) {
    this.box.setVisible(v);
    return this;
  }
  setAlpha(a: number) {
    this.box.setAlpha(a);
    return this;
  }
  setDepth(d: number) {
    this.box.setDepth(d);
    return this;
  }
  destroy() {
    this.box.destroy();
    this.meas.destroy();
  }
}
