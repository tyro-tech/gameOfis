/**
 * "OF Rakam" rakamları (0–9 ve ":"): elle çizilmiş 4×5 piksel glifler + bunlardan TrueType dosyası üreten saf kurucu.
 *
 * Neden (UX denetimi 2026-12-02 P1, `docs/ux/playtests/2026-12-02-overtime.md`): Tiny5'in rakamları 3×5 piksel;
 * 3, 8 ve 9 tek bir köşe pikseliyle ayrılıyor, telefonda 19:00 "13:00", 09:00 "03:00" okunuyordu. Izgara boyunda da
 * (16/24/32/48, tam sayı ölçek) karışıyordu: sorun ölçek değil glif. Burada rakamlar 4 piksel geniş; 3'ün solu açık
 * ve tepesi düz, 8'in iki gözü kapalı, 9'un alt solu açık (her çift en az 2 piksel farklı; birim testli).
 *
 * Izgara Tiny5 ile aynı: 1 em = 8 sanat pikseli, rakam boyu 5 piksel (Pixelify büyük harfiyle aynı), taban çizgisi
 * 0, ascent 7 / descent 2 piksel. Böylece FONT_PIX'in 16/24/32/48 boyları tam sayı ölçekte kalır ve satır yüksekliği
 * değişmez. Rakam adımı 5 piksel (Tiny5'te 4): saat 32 px'te ≈ 88 px geniş.
 *
 * Dosya: `npm run game:digits` → `game/src/assets/fonts/of-digits.ttf` (main.ts `rakamUrl`). Glif değişirse yeniden
 * üret; birim testi dosyanın bu kurucunun çıktısıyla bayt bayt aynı olduğunu denetler.
 */
export const DIGIT_GLYPHS: Record<string, readonly string[]> = {
  '0': ['.##.', '#..#', '#..#', '#..#', '.##.'],
  '1': ['..#.', '.##.', '..#.', '..#.', '.###'],
  '2': ['###.', '...#', '.##.', '#...', '####'],
  '3': ['###.', '...#', '.##.', '...#', '###.'],
  '4': ['#..#', '#..#', '####', '...#', '...#'],
  '5': ['####', '#...', '###.', '...#', '###.'],
  '6': ['.##.', '#...', '###.', '#..#', '.##.'],
  '7': ['####', '...#', '..#.', '.#..', '.#..'],
  '8': ['.##.', '#..#', '.##.', '#..#', '.##.'],
  '9': ['.##.', '#..#', '.###', '...#', '.##.'],
  ':': ['.', '#', '.', '#', '.'],
};
/** sanat pikseli başına font birimi (unitsPerEm = 8 piksel) */
const PX = 128,
  UPM = 8 * PX,
  CAP = 5,
  ASC = 7,
  DESC = 2;
/** glif adımı (piksel): glif genişliği + 1 boşluk */
export const advanceOf = (rows: readonly string[]) => rows[0].length + 1;

type Pt = [number, number];

/**
 * Piksel maskesinin dış hatları: dolu pikselin boş komşusuna bakan her kenar, dolu taraf sağda kalacak yönde
 * (y yukarı; TrueType dış hat saat yönünde, delik ters) zincirlenir; düz giden ara noktalar atılır.
 */
export function contours(rows: readonly string[]): Pt[][] {
  const on = (c: number, r: number) => rows[r]?.[c] === '#';
  const edges = new Map<string, Pt[]>();
  const put = (a: Pt, b: Pt) => {
    const k = `${a[0]},${a[1]}`;
    (edges.get(k) ?? edges.set(k, []).get(k)!).push(b);
  };
  rows.forEach((row, r) =>
    [...row].forEach((_, c) => {
      if (!on(c, r)) return;
      const x0 = c,
        x1 = c + 1,
        y1 = CAP - r,
        y0 = y1 - 1;
      if (!on(c, r - 1)) put([x0, y1], [x1, y1]); // üst: +x
      if (!on(c + 1, r)) put([x1, y1], [x1, y0]); // sağ: −y
      if (!on(c, r + 1)) put([x1, y0], [x0, y0]); // alt: −x
      if (!on(c - 1, r)) put([x0, y0], [x0, y1]); // sol: +y
    }),
  );
  const out: Pt[][] = [];
  for (;;) {
    const startKey = [...edges.keys()].sort()[0];
    if (startKey === undefined) break;
    const start = startKey.split(',').map(Number) as Pt;
    const loop: Pt[] = [start];
    let cur = start;
    for (;;) {
      const k = `${cur[0]},${cur[1]}`,
        nx = edges.get(k);
      if (!nx?.length) break;
      const next = nx.shift()!;
      if (!nx.length) edges.delete(k);
      if (next[0] === start[0] && next[1] === start[1]) break;
      loop.push(next);
      cur = next;
    }
    // düz giden noktaları at (köşe kalır)
    const n = loop.length,
      pts = loop.filter((p, i) => {
        const a = loop[(i + n - 1) % n],
          b = loop[(i + 1) % n];
        return (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]) !== 0;
      });
    out.push(pts);
  }
  return out;
}

// ---------- TrueType yazıcı (yalnız düz çizgili basit glifler) ----------
class Buf {
  b: number[] = [];
  u8(v: number) {
    this.b.push(v & 255);
    return this;
  }
  u16(v: number) {
    return this.u8(v >> 8).u8(v);
  }
  i16(v: number) {
    return this.u16(v < 0 ? v + 65536 : v);
  }
  u32(v: number) {
    return this.u16(Math.floor(v / 65536) & 0xffff).u16(v & 0xffff);
  }
  bytes(a: ArrayLike<number>) {
    for (let i = 0; i < a.length; i++) this.b.push(a[i] & 255);
    return this;
  }
  pad4() {
    while (this.b.length % 4) this.b.push(0);
    return this;
  }
}
const sum32 = (b: number[]) => {
  let s = 0;
  for (let i = 0; i < b.length; i += 4)
    s = (s + ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3])) >>> 0;
  return s;
};
const utf16 = (s: string) => [...s].flatMap((ch) => [ch.charCodeAt(0) >> 8, ch.charCodeAt(0) & 255]);

/** TrueType (.ttf) baytları: .notdef + DIGIT_GLYPHS, aile "OF Rakam". Saf ve belirlenimci (tarih alanları 0). */
export function buildDigitFont(family = 'OF Rakam'): Uint8Array {
  const chars = Object.keys(DIGIT_GLYPHS).sort(),
    glyphs = [
      { adv: 5 * PX, cs: [] as Pt[][], cp: 0 },
      ...chars.map((ch) => ({
        adv: advanceOf(DIGIT_GLYPHS[ch]) * PX,
        cs: contours(DIGIT_GLYPHS[ch]).map((c) => c.map(([x, y]) => [x * PX, y * PX] as Pt)),
        cp: ch.codePointAt(0)!,
      })),
    ];
  const bb = (cs: Pt[][]) => {
    const p = cs.flat();
    return p.length
      ? [
          Math.min(...p.map((q) => q[0])),
          Math.min(...p.map((q) => q[1])),
          Math.max(...p.map((q) => q[0])),
          Math.max(...p.map((q) => q[1])),
        ]
      : [0, 0, 0, 0];
  };
  // glyf + loca (uzun biçim)
  const glyf = new Buf(),
    loca = new Buf();
  let maxPts = 0,
    maxCs = 0;
  for (const g of glyphs) {
    loca.u32(glyf.b.length);
    if (!g.cs.length) continue;
    const [x0, y0, x1, y1] = bb(g.cs);
    glyf.i16(g.cs.length).i16(x0).i16(y0).i16(x1).i16(y1);
    let end = -1;
    for (const c of g.cs) glyf.u16((end += c.length));
    glyf.u16(0); // talimat yok
    const pts = g.cs.flat();
    maxPts = Math.max(maxPts, pts.length);
    maxCs = Math.max(maxCs, g.cs.length);
    for (let i = 0; i < pts.length; i++) glyf.u8(1); // eğri üstü, x/y int16 fark
    let px = 0,
      py = 0;
    for (const [x] of pts) {
      glyf.i16(x - px);
      px = x;
    }
    for (const [, y] of pts) {
      glyf.i16(y - py);
      py = y;
    }
    glyf.pad4();
  }
  loca.u32(glyf.b.length);
  const all = bb(glyphs.flatMap((g) => g.cs)),
    advMax = Math.max(...glyphs.map((g) => g.adv)),
    n = glyphs.length;
  const head = new Buf()
    .u32(0x00010000)
    .u32(0x00010000)
    .u32(0) // checkSumAdjustment (sonra)
    .u32(0x5f0f3cf5)
    .u16(0x000b)
    .u16(UPM)
    .u32(0)
    .u32(0)
    .u32(0)
    .u32(0)
    .i16(all[0])
    .i16(all[1])
    .i16(all[2])
    .i16(all[3])
    .u16(0)
    .u16(8)
    .i16(2)
    .i16(1) // indexToLocFormat: uzun
    .i16(0);
  const hhea = new Buf()
    .u32(0x00010000)
    .i16(ASC * PX)
    .i16(-DESC * PX)
    .i16(0)
    .u16(advMax)
    .i16(0)
    .i16(Math.min(...glyphs.map((g) => g.adv - (g.cs.length ? bb(g.cs)[2] : 0))))
    .i16(all[2])
    .i16(1)
    .i16(0)
    .i16(0)
    .i16(0)
    .i16(0)
    .i16(0)
    .i16(0)
    .i16(0)
    .u16(n);
  const maxp = new Buf().u32(0x00010000).u16(n).u16(maxPts).u16(maxCs);
  for (let i = 0; i < 11; i++) maxp.u16(i === 2 ? 2 : 0); // compPts, compCs, maxZones=2, … (32 bayt)
  const hmtx = new Buf();
  for (const g of glyphs) hmtx.u16(g.adv).i16(g.cs.length ? bb(g.cs)[0] : 0);
  // cmap: biçim 4, tek bölüt (0x30–0x3A ardışık) + 0xFFFF
  const lo = glyphs[1].cp,
    hi = glyphs[n - 1].cp;
  const sub = new Buf()
    .u16(4)
    .u16(32)
    .u16(0)
    .u16(4)
    .u16(4)
    .u16(1)
    .u16(0)
    .u16(hi)
    .u16(0xffff)
    .u16(0)
    .u16(lo)
    .u16(0xffff)
    .i16(1 - lo) // idDelta: kod noktası → glif no
    .u16(1)
    .u16(0)
    .u16(0);
  const cmap = new Buf().u16(0).u16(2).u16(0).u16(3).u32(20).u16(3).u16(1).u32(20).bytes(sub.b);
  const os2 = new Buf()
    .u16(4)
    .i16(5 * PX)
    .u16(400)
    .u16(5)
    .u16(0)
    .i16(UPM / 2)
    .i16(UPM / 2)
    .i16(0)
    .i16(PX)
    .i16(UPM / 2)
    .i16(UPM / 2)
    .i16(0)
    .i16(3 * PX)
    .i16(PX)
    .i16(2 * PX)
    .i16(0)
    .bytes(new Array(10).fill(0))
    .u32(1)
    .u32(0)
    .u32(0)
    .u32(0)
    .bytes([...'NONE'].map((c) => c.charCodeAt(0)))
    .u16(0x0040)
    .u16(lo)
    .u16(hi)
    .i16(ASC * PX)
    .i16(-DESC * PX)
    .i16(0)
    .u16(ASC * PX)
    .u16(DESC * PX)
    .u32(1)
    .u32(0)
    .i16(CAP * PX)
    .i16(CAP * PX)
    .u16(0)
    .u16(0x20)
    .u16(1);
  const names: [number, string][] = [
    [1, family],
    [2, 'Regular'],
    [3, `${family} Regular`],
    [4, family],
    [5, 'Version 1.000'],
    [6, family.replace(/\s+/g, '') + '-Regular'],
  ];
  const name = new Buf()
      .u16(0)
      .u16(names.length)
      .u16(6 + names.length * 12),
    strs: number[] = [];
  for (const [id, s] of names) {
    const u = utf16(s);
    name.u16(3).u16(1).u16(0x409).u16(id).u16(u.length).u16(strs.length);
    strs.push(...u);
  }
  name.bytes(strs);
  const post = new Buf()
    .u32(0x00030000)
    .u32(0)
    .i16(-PX)
    .i16(PX / 2)
    .u32(0)
    .u32(0)
    .u32(0)
    .u32(0)
    .u32(0);
  const tables: [string, number[]][] = (
    [
      ['OS/2', os2.b],
      ['cmap', cmap.b],
      ['glyf', glyf.b],
      ['head', head.b],
      ['hhea', hhea.b],
      ['hmtx', hmtx.b],
      ['loca', loca.b],
      ['maxp', maxp.b],
      ['name', name.b],
      ['post', post.b],
    ] as [string, number[]][]
  ).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  const nt = tables.length,
    es = Math.floor(Math.log2(nt)),
    sr = 2 ** es * 16;
  const font = new Buf()
    .u32(0x00010000)
    .u16(nt)
    .u16(sr)
    .u16(es)
    .u16(nt * 16 - sr);
  let off = 12 + nt * 16;
  const body = new Buf();
  let headOff = 0;
  for (const [tag, b] of tables) {
    const padded = [...b];
    while (padded.length % 4) padded.push(0);
    font
      .bytes([...tag].map((c) => c.charCodeAt(0)))
      .u32(sum32(padded))
      .u32(off)
      .u32(b.length);
    if (tag === 'head') headOff = off;
    body.bytes(padded);
    off += padded.length;
  }
  const out = [...font.b, ...body.b];
  const adj = (0xb1b0afba - sum32(out) + 2 ** 32) >>> 0;
  out[headOff + 8] = adj >>> 24;
  out[headOff + 9] = (adj >>> 16) & 255;
  out[headOff + 10] = (adj >>> 8) & 255;
  out[headOff + 11] = adj & 255;
  return Uint8Array.from(out);
}
