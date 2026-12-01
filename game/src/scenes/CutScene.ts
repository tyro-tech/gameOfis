import Phaser from 'phaser';
import { onBack } from '../ui/keys';
import { DPR, uiCamera, view } from '../platform/screen';
import { insets } from '../platform/safearea';
import { makeScenes, type Frame, type SceneFn } from '../art/cutscenes.js';
import { storyScenes } from '../art/storyScenes';
import { commuteScenes, weather } from '../art/commuteScenes';
import { PERSONA, type CutPanel, type PersonaId } from '../data';
import { cutQuote, cutText } from '../systems/cuts';
import { Crash } from '../systems/crash';
import { COL, FONT_BODY, FONT_PIX, button } from '../ui/theme';
import { Access } from '../ui/access';

/**
 * Ara sahne oynatıcı — prototipteki playCut/renderCutText/cutNext/cutEnd/drawCut.
 * Çizim kodu art/cutscenes.js (dondurulmuş prototipteki kopyadan ayrıldı, ADR 0011); burada aynı SP/FR biçimi sprite atlasından üretilir
 * ve 160×90 CanvasTexture'a her karede çizilir. Metin 24 ms'de 2 harf daktilo; dokununca tamamlanır, sonra ilerler.
 */
export interface CutData {
  list: CutPanel[];
  persona: PersonaId;
  /** akşam sahnesi mi (prototipte bazı sahneler akşam sürümü çizer) */
  ev?: boolean;
  /** son panelin düğme yazısı */
  last?: string;
  /** bitince: başka sahneyi başlat ya da geri çağır */
  next?: { scene: string; data?: object };
  onDone?: () => void;
}

const CW = 160,
  CH = 90;

export class CutScene extends Phaser.Scene {
  private d!: CutData;
  private i = 0;
  private t = 0;
  private SC!: Record<string, SceneFn>;
  private tex!: Phaser.Textures.CanvasTexture;
  private meta!: Phaser.GameObjects.Text;
  private body!: Phaser.GameObjects.Text;
  private dots!: Phaser.GameObjects.Graphics;
  private nextBtn!: Phaser.GameObjects.Container;
  /** alıntı bloğu: gövdenin altında, sol kenarda renkli çizgi, eğik (anlatıcı etiketi yok) */
  private quote!: Phaser.GameObjects.Text;
  private qbar!: Phaser.GameObjects.Graphics;
  private fullQ = '';
  private typedQ = 0;
  private full = '';
  private typed = 0;
  private typing = false;
  private typeAcc = 0;
  private finished = false;

  constructor() {
    super('Cut');
  }
  init(d: CutData) {
    this.d = d;
    this.i = 0;
    this.t = 0;
    this.finished = false;
  }

  create() {
    uiCamera(this); // CSS piksel yerleşim, cihaz çözünürlüğünde çizim
    const { width: W, height: H } = view(this);
    const env = atlasEnv(this, this.d.persona);
    this.SC = { ...makeScenes(env), ...commuteScenes(env), ...storyScenes(env) };
    this.tex = (
      this.textures.exists('cutCanvas')
        ? this.textures.get('cutCanvas')
        : this.textures.createCanvas('cutCanvas', CW, CH)
    ) as Phaser.Textures.CanvasTexture;
    this.add.rectangle(0, 0, W, H, 0x0e0c16, 0.97).setOrigin(0).setInteractive();
    // ölçek cihaz pikselinde tam sayı (keskin), CSS'te kesirli olabilir: iPhone'da ×7/3 (eskiden ×2, panel ekranın
    // yarısındaydı; denetim 2026-11-30). Yazıya yer kalsın diye yükseklik %40 ile sınırlı.
    const sc = Math.max(1, Math.floor(Math.min(((W - 12) * DPR) / CW, (H * 0.4 * DPR) / CH))) / DPR,
      sa = insets(),
      // resim + yazı bloğu (~150 px yazı payı) düğmenin üstündeki alanda dikeyde ortalanır (denetim: altta ~400 px boşluk)
      top = sa.top + Math.max(40, (H - sa.top - sa.bottom - 130 - (CH * sc + 150)) / 2);
    const img = this.add
      .image(W / 2, top, 'cutCanvas')
      .setOrigin(0.5, 0)
      .setScale(sc)
      .setInteractive({ useHandCursor: true });
    img.on('pointerup', () => this.next());
    // yazı sütunu resimden bağımsız: küçük ekranda resim küçülse de satırlar dar kalmasın
    const bw = Math.min(420, W - 32),
      left = W / 2 - bw / 2,
      y0 = top + CH * sc + 14;
    this.meta = this.add.text(left, y0, '', { fontFamily: FONT_PIX, fontSize: '15px', color: COL.postit });
    // okunabilirlik (Cenk): gövde 17 px, geniş satır aralığı; alıntı düz (eğik değil) ve kalın
    this.body = this.add.text(left, y0 + 26, '', {
      fontFamily: FONT_BODY,
      fontSize: Access.fs(17),
      color: COL.ink,
      lineSpacing: 6,
      wordWrap: { width: bw },
    });
    this.qbar = this.add.graphics();
    this.quote = this.add.text(left + 14, y0 + 26, '', {
      fontFamily: FONT_BODY,
      fontSize: Access.fs(17),
      fontStyle: '700',
      color: '#ffd98a',
      lineSpacing: 6,
      wordWrap: { width: bw - 14 },
    });
    this.dots = this.add.graphics();
    this.nextBtn = button(this, W / 2, H - 70 - sa.bottom, Math.min(380, W - 32), 50, 'Devam', () =>
      this.next(),
    );
    this.add
      .text(W - 16, 14 + sa.top, 'Geç ›', {
        fontFamily: FONT_BODY,
        fontSize: '14px',
        fontStyle: '700',
        color: '#b9b3d0',
      })
      .setOrigin(1, 0)
      .setInteractive({ useHandCursor: true })
      .on('pointerup', () => this.end());
    onBack(this, () => this.end()); // PC: Esc ile geç
    this.showPanel();
  }

  private panel() {
    return this.d.list[this.i];
  }

  private showPanel() {
    const c = this.panel();
    this.t = 0;
    this.meta.setText(c.meta);
    this.full = cutText(c, this.d.persona);
    this.fullQ = cutQuote(c, this.d.persona);
    this.typed = 0;
    this.typedQ = 0;
    this.typing = true;
    this.typeAcc = 0;
    // alıntının yeri gövdenin son yüksekliğine göre (bir kez ölç); düğmenin üstüne sığmazsa yazı bir kademe küçülür
    const limit = view(this).height - 112 - insets().bottom - 14;
    let qy = 0,
      qh = 0;
    for (const size of ['17px', '15px']) {
      this.body.setFontSize(size);
      this.quote.setFontSize(size);
      this.body.setText(this.full);
      qy = this.body.y + (this.full ? this.body.height + 14 : 0);
      this.quote.setText(this.fullQ).setY(qy);
      qh = this.fullQ ? this.quote.height : 0;
      if (qy + qh <= limit) break;
    }
    this.body.setText('');
    this.quote.setText('');
    this.qbar.clear();
    if (this.fullQ) this.qbar.fillStyle(0xffd84d, 1).fillRect(this.body.x, qy + 2, 4, qh - 4);
    this.qbar.setAlpha(0);
    const lastLabel = this.d.last ?? (this.d.ev ? 'Yarına' : 'Kartını bas');
    (
      this.nextBtn.list.find((o) => o instanceof Phaser.GameObjects.Text) as
        Phaser.GameObjects.Text | undefined
    )?.setText(this.i === this.d.list.length - 1 ? lastLabel : 'Devam');
    const { width: W } = view(this),
      n = this.d.list.length,
      gap = 12;
    this.dots.clear();
    for (let j = 0; j < n; j++)
      this.dots
        .fillStyle(j <= this.i ? 0xffd84d : 0x4a4560, 1)
        .fillCircle(W / 2 - ((n - 1) * gap) / 2 + j * gap, view(this).height - 112 - insets().bottom, 3);
  }

  /** Daktilo sürüyorsa metni tamamla; değilse sonraki panel; sonuncuysa bitir. */
  next() {
    if (this.typing) {
      this.typing = false;
      this.typed = this.full.length;
      this.typedQ = this.fullQ.length;
      this.body.setText(this.full);
      this.quote.setText(this.fullQ);
      this.qbar.setAlpha(1);
      return;
    }
    this.i++;
    if (this.i >= this.d.list.length) this.end();
    else this.showPanel();
  }

  end() {
    if (this.finished) return;
    this.finished = true;
    const { next, onDone } = this.d;
    if (next) this.scene.start(next.scene, next.data);
    else {
      this.scene.stop();
      onDone?.();
    }
  }

  update(_: number, ms: number) {
    if (Crash.test) return this.frame(ms);
    try {
      this.frame(ms);
    } catch (err) {
      // bozuk panel ara sahneyi kilitlemesin: kaydet ve sahneyi bitir (onDone → oyun sürer)
      Crash.report(err, 'Cut.update');
      this.end();
    }
  }
  private frame(ms: number) {
    const dt = Math.min(0.05, ms / 1000);
    this.t += dt;
    if (this.typing) {
      this.typeAcc += ms;
      // önce gövde, sonra (kısa bir duraksamayla) alıntı
      while (this.typeAcc >= 24 && this.typed < this.full.length) {
        this.typeAcc -= 24;
        this.typed += 2;
      }
      if (this.typed >= this.full.length && this.typeAcc >= (this.typedQ ? 24 : 260)) {
        while (this.typeAcc >= 24 && this.typedQ < this.fullQ.length) {
          this.typeAcc -= 24;
          this.typedQ += 2;
        }
      }
      this.body.setText(this.full.slice(0, this.typed));
      if (this.typedQ > 0) {
        this.qbar.setAlpha(1);
        this.quote.setText(this.fullQ.slice(0, this.typedQ));
      }
      if (this.typed >= this.full.length && this.typedQ >= this.fullQ.length) this.typing = false;
    }
    const c = this.panel();
    if (!c) return;
    this.drawPanel(c, this.t);
  }

  /** 160×90 tuvale sahneyi çiz (testler de çağırır). */
  drawPanel(c: CutPanel, t: number) {
    const g = this.tex.getContext();
    g.imageSmoothingEnabled = false;
    g.save();
    g.clearRect(0, 0, CW, CH);
    this.SC[c.sc](g, t, { ev: this.d.ev, alarm: c.alarm, clk: c.clk, walk: c.walk, wx: c.wx });
    weather(g, t, c.wx);
    g.restore();
    g.fillStyle = 'rgba(0,0,0,.35)';
    g.fillRect(0, 0, CW, 3);
    g.fillRect(0, 87, CW, 3);
    this.tex.refresh();
  }
}

/** Prototipteki SP/FR biçimi ({n, k} tuvalleri) sprite atlasından, tembel ve önbellekli. */
export function atlasEnv(scene: Phaser.Scene, persona: PersonaId) {
  const tex = scene.textures.get('sp'),
    src = tex.getSourceImage() as HTMLImageElement;
  const canvases = new Map<string, Frame>();
  const frame = (name: string): Frame => {
    let f = canvases.get(name);
    if (f) return f;
    const fr = tex.get(name),
      n = document.createElement('canvas');
    n.width = fr.cutWidth;
    n.height = fr.cutHeight;
    n.getContext('2d')!.drawImage(
      src,
      fr.cutX,
      fr.cutY,
      fr.cutWidth,
      fr.cutHeight,
      0,
      0,
      fr.cutWidth,
      fr.cutHeight,
    );
    let k: HTMLCanvasElement | null = null;
    f = {
      n,
      get k() {
        if (!k) {
          k = document.createElement('canvas');
          k.width = n.width;
          k.height = n.height;
          const x = k.getContext('2d')!;
          x.drawImage(n, 0, 0);
          x.globalCompositeOperation = 'source-in';
          x.fillStyle = '#08060c';
          x.fillRect(0, 0, k.width, k.height);
        }
        return k;
      },
    };
    canvases.set(name, f);
    return f;
  };
  const list = (prefix: string) => {
    const out: Frame[] = [];
    for (let i = 0; tex.has(`${prefix}_${i}`); i++) out.push(frame(`${prefix}_${i}`));
    return out;
  };
  const cache = new Map<string, Frame[]>();
  const get = (prefix: string) => {
    let l = cache.get(prefix);
    if (!l) cache.set(prefix, (l = list(prefix)));
    return l;
  };
  const SP = new Proxy({} as Record<string, Frame[]>, { get: (_, k: string) => get(k) });
  const FR = new Proxy({} as Record<string, Record<string, Frame[]>>, {
    get: (_, ch: string) =>
      new Proxy({} as Record<string, Frame[]>, { get: (__, an: string) => get(`${ch}_${an}`) }),
  });
  const spr = PERSONA[persona].spr;
  return {
    SP,
    FR,
    personaFr: (an: string, t: number, dt = 0.1) => {
      const fr = get(`${spr}_${an}`);
      return fr[Math.floor(t / dt) % fr.length].n;
    },
  };
}
