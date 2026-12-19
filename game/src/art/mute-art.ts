import type Phaser from 'phaser';
import { Pix, type Ramp } from '../ui/pixelkit';

/**
 * Mute Bey (T31a, Cenk 2026-12-19): Survivor'da öğle arası boss'u; öğle arasına online toplantı koyan, susmayan
 * müdür. Özgün çizim, marka/arayüz taklidi yok. Okuma anahtarı (Kilitçioğlu'ndan ayrılsın diye): başta mikrofonlu
 * kulaklık (bant + kulaklık + ağız önüne uzanan mikrofon), kalın siyah gözlük, açık gri gömlek kolları sıvalı,
 * gevşek bordo kravat, elinde dışa dönük açık dizüstü (ekranda jenerik 2×2 katılımcı ızgarası, yüz/logo yok),
 * göğüs cebinde yanıp sönen kırmızı kayıt noktası. Sağa bakan 3/4 önden.
 *
 * Saha kareleri 56×56 (gm/bedo/m55 ile aynı boyut, `big`: ayak tabanı y=50, gölge elipsi sprite'ın içinde):
 * `mute_0..5` yürüyüş (atlas boss adlandırması: `<id>_<i>`), `muteA_0..3` konuşma/saldırı (dizüstü havada, ağız
 * açık-kapalı, mikrofondan ses dalgası). Maiyet `invite_0..2` 16×16: uçan "toplantı daveti" takvim kartı (dönen
 * kart: tam, 3/4, kenar; yoyo oynatılır). Doku anahtarları `boss_mute` ve `bug_invite`, animasyonlar
 * `mute`, `muteA`, `invite` (buildMute). Oyuna bağlama Engineer'da (iç id `mute`).
 */
const SHIRT: Ramp = ['#5d6370', '#9aa1ad', '#c9ced6', '#e6e9ee'];
const PANTS: Ramp = ['#14161d', '#22252f', '#333744', '#4a4f5e'];
const SHOE: Ramp = ['#0e0c10', '#1c1820', '#2c2630', '#40384a'];
const SKIN: Ramp = ['#6e3f2c', '#b8785a', '#e0a07c', '#f5c6a2'];
const HAIR: Ramp = ['#1e1b22', '#34303a', '#4b4652', '#625c6b'];
const TIE: Ramp = ['#3a0c12', '#6e1a24', '#9a2a34', '#c4505a'];
const SET: Ramp = ['#0f1116', '#1d2029', '#2c303c', '#454a5a'];
const LAP: Ramp = ['#2a2e36', '#555b66', '#8a919d', '#c6ccd6'];
const SHADOW: Ramp = ['#1a1420', '#1a1420', '#1a1620', '#241e2a'];
const INK = '#15171c',
  REC_ON = '#ff3b4a',
  REC_OFF = '#6e1a24',
  WAVE = '#ffcf4a',
  SPEAK = '#7fe0a0';
/** katılımcı kutuları: düz, sessiz tonlar (yüz yok, logo yok) */
const TILES = ['#3d6a8a', '#6a5a8a', '#4a7a5a', '#8a6a4a'];

type P = [number, number];

/** kalın parça: a → b boyunca w×w kareler */
function seg(p: Pix, r: number, a: P, b: P, w: number) {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
  for (let i = 0; i <= n; i++) {
    const x = a[0] + ((b[0] - a[0]) * i) / n,
      y = a[1] + ((b[1] - a[1]) * i) / n;
    p.rect(r, Math.round(x - (w - 1) / 2), Math.round(y - (w - 1) / 2), w, w);
  }
}

/** Dışa dönük açık dizüstü: alt kenarı (x0..x0+12, y0+10), kapakta 2×2 katılımcı ızgarası. */
function laptop(p: Pix, x0: number, y0: number, speak: number) {
  const lid = p.region(LAP, { flat: true });
  p.rect(lid, x0, y0, 12, 10);
  const scr = p.region(['#0b0d14', '#141824', '#141824', '#262d40'], { flat: true });
  p.rect(scr, x0 + 1, y0 + 1, 10, 8);
  // 2×2 kutu (4×3), aralarında 1 px koyu boşluk; konuşan kutunun kenarı yeşil yanar
  TILES.forEach((c, i) => {
    const tx = x0 + 1 + (i % 2) * 5,
      ty = y0 + 1 + Math.floor(i / 2) * 4;
    for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) p.dot(tx + x, ty + y, c);
    p.dot(tx, ty, lighten(c));
    if (i === speak) {
      p.line(SPEAK, tx, ty, tx + 3, ty).line(SPEAK, tx, ty + 2, tx + 3, ty + 2);
      p.dot(tx, ty + 1, SPEAK).dot(tx + 3, ty + 1, SPEAK);
    }
  });
  // klavye tabanı: ince gümüş levha
  const base = p.region(LAP);
  p.rect(base, x0 - 1, y0 + 10, 14, 2);
}

/** kutunun sol üst parıltısı: bir ton açık */
function lighten(c: string) {
  const n = parseInt(c.slice(1), 16),
    f = (v: number) => Math.min(255, v + 48);
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join('')}`;
}

interface Pose {
  /** gövde dikey kayması (adım zıplaması) */
  b: number;
  /** arka/ön bacak x kayması, kalkan ayak */
  bl: number;
  fl: number;
  liftB?: boolean;
  liftF?: boolean;
  /** arka kol eli (dirsekten sonra) */
  bh: P;
  /** ön kol dirseği, eli; dizüstü sol üst köşesi */
  fe: P;
  fh: P;
  lap: P;
  mouth: 'shut' | 'open' | 'wide';
  rec: boolean;
  speak: number;
  /** ses dalgası halkası (0: yok) */
  wave: number;
  /** baş öne eğimi */
  lean?: number;
}

function draw(o: Pose): Pix {
  const p = new Pix(56, 56);
  const b = o.b,
    ln = o.lean ?? 0;
  // ayak altı gölge elipsi
  p.ellipse(p.region(SHADOW, { flat: true }), 27, 52, 17, 2.4);
  // arka kol: sıvalı kol (gömlek) + kıvrım + çıplak ön kol + el
  const bArm = p.region(SHIRT);
  seg(p, bArm, [14, 29 + b], [12, 34 + b], 5);
  p.rect(p.region(['#7d8394', '#bfc5d1', '#e9ecf2', '#ffffff']), 9, 35 + b, 6, 2); // kıvrım
  seg(p, p.region(SKIN), [12, 38 + b], o.bh, 4);
  // bacaklar + ayakkabı
  const leg = (x: number, lift: boolean, dark: boolean) => {
    const r = p.region(dark ? (['#0e1016', '#14161d', '#22252f', '#333744'] as Ramp) : PANTS);
    p.rect(r, x, 43 + b, 6, 6 - (lift ? 1 : 0) - b);
    const s = p.region(SHOE);
    p.rect(s, x, 48 - (lift ? 1 : 0), 7, 3);
  };
  leg(18 + o.bl, !!o.liftB, true);
  leg(28 + o.fl, !!o.liftF, false);
  // gövde: kare, hafif göbekli; kemer
  const shirt = p.region(SHIRT);
  p.poly(shirt, [
    [14, 25 + b],
    [40, 25 + b],
    [43, 30 + b],
    [44, 38 + b],
    [42, 45 + b],
    [13, 45 + b],
    [11, 36 + b],
    [11, 29 + b],
  ]);
  p.line(INK, 13, 44 + b, 42, 44 + b);
  p.dot(34, 44 + b, '#8a919d'); // toka
  // açık yaka: boyunda ten üçgeni + iki yaka ucu
  const neck = p.region(SKIN, { soft: true });
  p.poly(neck, [
    [26, 24 + b],
    [34, 24 + b],
    [30, 29 + b],
  ]);
  p.dots('#ffffff', [
    [25, 25 + b],
    [26, 26 + b],
    [35, 25 + b],
    [34, 26 + b],
  ]);
  // gevşek bordo kravat: düğüm yakadan aşağıda, ucu sağa kaymış
  const tie = p.region(TIE);
  p.rect(tie, 29, 28 + b, 3, 2);
  p.poly(tie, [
    [29.5, 30 + b],
    [32, 30 + b],
    [34, 39 + b],
    [32.5, 41 + b],
    [31, 39 + b],
  ]);
  // göğüs cebi + kayıt noktası
  p.line('#9aa1ad', 35, 31 + b, 39, 31 + b).line('#9aa1ad', 39, 31 + b, 39, 34 + b);
  p.dot(37, 32 + b, o.rec ? REC_ON : REC_OFF);
  if (o.rec) p.dot(36, 32 + b, '#ff9aa2');
  // baş: büyük, kel tepe; yüz sağa
  const hx = 29 + ln,
    hy = 14 + b + Math.abs(ln);
  const head = p.region(SKIN);
  p.ellipse(head, hx, hy, 10, 10);
  p.poly(head, [
    [hx - 6, hy + 4],
    [hx + 10, hy + 2],
    [hx + 10, hy + 7],
    [hx + 6, hy + 10],
    [hx - 4, hy + 10],
  ]);
  // burun
  p.rect(head, hx + 10, hy + 1, 2, 3);
  // kel tepe parlaması
  p.dots('#ffe2c8', [
    [hx - 4, hy - 7],
    [hx - 3, hy - 8],
    [hx - 2, hy - 8],
  ]);
  // yan saç: kulak arkasında kısa, koyu kır
  const hair = p.region(HAIR);
  p.shape(
    hair,
    (x, y) => ((x - hx) / 10) ** 2 + ((y - hy) / 10) ** 2 <= 1 && x < hx - 5 && y > hy - 3 && y < hy + 6,
  );
  p.rect(hair, hx - 1, hy - 2, 2, 3); // favori (kulaklığın önünde kısa)
  // kulaklık: kulak yastığı + kafa bandı + mikrofon kolu
  const set = p.region(SET);
  p.ellipse(set, hx - 4, hy + 1, 2.6, 3.4);
  seg(p, set, [hx - 4, hy - 2], [hx - 3, hy - 8], 2);
  seg(p, set, [hx - 3, hy - 8], [hx + 1, hy - 10], 2);
  p.dot(hx - 4, hy + 1, '#5be37d'); // açık mikrofon ışığı
  p.line('#2c303c', hx - 2, hy + 4, hx + 7, hy + 7);
  p.rect(set, hx + 8, hy + 6, 3, 2); // mikrofon başı ağzın önünde
  p.dot(hx + 9, hy + 6, '#454a5a');
  // kalın siyah gözlük: yakın cam + köprü + sap
  p.line(INK, hx + 2, hy - 2, hx + 8, hy - 2)
    .line(INK, hx + 2, hy + 2, hx + 8, hy + 2)
    .line(INK, hx + 2, hy - 2, hx + 2, hy + 2)
    .line(INK, hx + 8, hy - 2, hx + 8, hy + 2)
    .line(INK, hx + 9, hy - 1, hx + 10, hy - 1)
    .line(INK, hx - 1, hy - 1, hx + 1, hy - 1);
  p.rect(p.region(['#6f9ab4', '#9fc3d6', '#9fc3d6', '#e8f4ff'], { flat: true }), hx + 3, hy - 1, 5, 3);
  p.dot(hx + 3, hy - 1, '#e8f4ff');
  // göz: yarı kapalı, sıkılmış bakış (gözbebeği ve göz kapağı çizgisi)
  p.dot(hx + 6, hy + 1, INK).dot(hx + 5, hy + 1, INK);
  p.line('#4a3a3a', hx + 3, hy, hx + 7, hy);
  // kaş: çerçevenin üstünde düz, iç ucu aşağı
  p.line('#34303a', hx + 2, hy - 4, hx + 6, hy - 4).dot(hx + 7, hy - 3, '#34303a');
  // ağız (mikrofonun hemen arkasında)
  if (o.mouth === 'shut') p.line('#7a3a2c', hx + 4, hy + 6, hx + 7, hy + 6);
  else {
    const h = o.mouth === 'wide' ? 3 : 2;
    p.rect(p.region(['#2a0c10', '#4a1a1a', '#4a1a1a', '#6e2a2a'], { flat: true }), hx + 4, hy + 5, 4, h);
    p.line('#f4f1e8', hx + 4, hy + 5, hx + 7, hy + 5);
  }
  // ön kol: sıvalı kol + kıvrım + ön kol; elde dışa dönük dizüstü
  const fArm = p.region(SHIRT);
  seg(p, fArm, [39, 28 + b], o.fe, 4);
  laptop(p, o.lap[0], o.lap[1], o.speak);
  const fore = p.region(SKIN);
  seg(p, fore, o.fe, o.fh, 3);
  // sıvalı kol kıvrımı (dirsekte açık bant)
  p.rect(p.region(['#7d8394', '#bfc5d1', '#e9ecf2', '#ffffff']), o.fe[0] - 2, o.fe[1] - 1, 4, 2);
  // ses dalgası: mikrofondan sağ üste yayılan yaylar
  for (let k = 0; k < o.wave; k++) {
    const r = 3 + k * 3,
      cx = hx + 11,
      cy = hy - 3;
    for (let a = -85; a <= -15; a += 10) {
      const t = (a * Math.PI) / 180;
      p.dot(cx + Math.round(Math.cos(t) * r), cy + Math.round(Math.sin(t) * r), WAVE);
    }
  }
  return p;
}

/** Yürüyüş: 6 kare; dizüstü önde sallanır, kayıt noktası 3 kare yanar 3 kare söner. */
function walk(f: number): Pix {
  const ph = (f / 6) * Math.PI * 2,
    s = Math.round(2 * Math.sin(ph)),
    b = f % 3 === 1 ? -1 : 0,
    sw = Math.round(Math.sin(ph));
  return draw({
    b,
    bl: -s,
    fl: s,
    liftB: s > 0 && f % 3 !== 0,
    liftF: s < 0 && f % 3 !== 0,
    bh: [11 + sw, 41 + b],
    fe: [43, 34 + b],
    fh: [44, 37 + b],
    lap: [41, 26 + b + (f % 3 === 2 ? 1 : 0)],
    mouth: f % 2 ? 'open' : 'shut',
    rec: f < 3,
    speak: 1,
    wave: 0,
  });
}

/** Konuşma/saldırı: dizüstü havada (kamerayı oyuncuya çevirir), arka el "bir saniye" der; ağız durmaz. */
function talk(f: number): Pix {
  const up = f % 2;
  return draw({
    b: 0,
    bl: -1,
    fl: 1,
    bh: [9, 30 - up],
    fe: [43, 32],
    fh: [45, 28 - up],
    lap: [42, 17 - up],
    mouth: (['wide', 'open', 'wide', 'shut'] as const)[f],
    rec: f % 2 === 0,
    speak: f % 4,
    wave: [3, 2, 3, 1][f],
    lean: 1,
  });
}

/** Maiyet: uçan toplantı daveti (takvim kartı), 3 kare dönüş: tam, 3/4, kenar. */
function invite(f: number): Pix {
  const p = new Pix(16, 16);
  const w = [12, 8, 4][f],
    x0 = 8 - w / 2;
  const card = p.region(['#8f949f', '#c8ccd4', '#eceef2', '#ffffff'], { flat: f === 2 });
  p.rect(card, x0, 4, w, 10);
  const head = p.region(['#4a0f1a', '#8e1f33', '#d63a52', '#ff7d8e']);
  p.rect(head, x0, 4, w, 3);
  // halkalar
  if (w >= 8)
    p.dots(INK, [
      [x0 + 2, 3],
      [x0 + w - 3, 3],
    ]);
  else p.dot(x0 + 1, 3, INK);
  // gün ızgarası: gri noktalar, öğle saati kırmızı dolu
  if (f < 2) {
    for (let y = 8; y <= 12; y += 2)
      for (let x = x0 + 1; x < x0 + w - 1; x += 2)
        p.dot(x, y, y === 10 && x === x0 + 1 + 2 * (f ? 1 : 2) ? '#d63a52' : '#8f949f');
  } else p.line('#8f949f', x0 + 1, 8, x0 + 1, 12);
  // hız çizgisi (arkasında)
  p.dot(Math.max(1, x0 - 3), 9, '#c8ccd4');
  if (x0 >= 5) p.dot(x0 - 4, 11, '#c8ccd4');
  return p;
}

export const MUTE_ANIMS: Record<
  string,
  {
    n: number;
    fps: number;
    repeat: number;
    yoyo?: boolean;
    f: (i: number) => Pix;
    name: (i: number) => string;
  }
> = {
  mute: { n: 6, fps: 8, repeat: -1, f: walk, name: (i) => `mute_${i}` },
  muteA: { n: 4, fps: 8, repeat: -1, f: talk, name: (i) => `muteA_${i}` },
  invite: { n: 3, fps: 10, repeat: -1, yoyo: true, f: invite, name: (i) => `invite_${i}` },
};

/** Kare adı → çizim (saf; testte `pixels()` okunur). */
export const MUTE_FRAMES: Record<string, () => Pix> = Object.fromEntries(
  Object.values(MUTE_ANIMS).flatMap((d) =>
    Array.from({ length: d.n }, (_, i) => [d.name(i), () => d.f(i)] as const),
  ),
);

/** Boot: kareleri `boss_mute` ve `bug_invite` dokularına diz, animasyonları kur (atlas `sp`'de varsa atla). */
export function buildMute(scene: Phaser.Scene) {
  const tex = scene.textures;
  const sheet = (key: string, anims: string[]) => {
    if (tex.exists(key)) return;
    const names = anims.flatMap((a) =>
      Array.from({ length: MUTE_ANIMS[a].n }, (_, i) => MUTE_ANIMS[a].name(i)),
    );
    if (tex.get('sp').has(names[0])) return;
    const pix = names.map((n) => MUTE_FRAMES[n]()),
      fw = pix[0].w,
      fh = pix[0].h;
    const cv = document.createElement('canvas');
    cv.width = fw * names.length;
    cv.height = fh;
    const cx = cv.getContext('2d')!;
    pix.forEach((q, i) => cx.drawImage(q.render(), i * fw, 0));
    const t = tex.addCanvas(key, cv)!;
    names.forEach((n, i) => t.add(n, 0, i * fw, 0, fw, fh));
    for (const a of anims) {
      const d = MUTE_ANIMS[a];
      scene.anims.create({
        key: a,
        frames: Array.from({ length: d.n }, (_, i) => ({ key, frame: d.name(i) })),
        frameRate: d.fps,
        repeat: d.repeat,
        yoyo: d.yoyo,
      });
    }
  };
  sheet('boss_mute', ['mute', 'muteA']);
  sheet('bug_invite', ['invite']);
}
