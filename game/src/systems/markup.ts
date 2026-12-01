/**
 * Vurgulu diyalog metni (Ar-Ge T2 kart 4, Katana Zero usulü): balon ve ara sahne metninde işaretler.
 *
 *   {red}..{/red}      kırmızı (boss, öfke)
 *   {shake}..{/shake}  ≤ 1 px titreme
 *   {fade}..{/fade}    soluk + yavaş daktilo (Hale'nin "neyse"si)
 *   satır sonu "—"     daktilo yarıda kesilmiş gibi: kısa duraklama + hafif sarsıntı
 *
 * Saf modül (Phaser yok): ayrıştırma, işaretsiz düz metin (uzunluk/okuma süresi), satır sarma ve daktilo maliyeti.
 * Çizim `ui/rich-text.ts`'te. İşaretsiz metin `rich: false` döner; çağıran eski düz yazı yolunu kullanır.
 * Bilinmeyen süslü parantez ({HITAP}, {GUN} …) olduğu gibi kalır.
 */
export interface Seg {
  t: string;
  red?: boolean;
  shake?: boolean;
  fade?: boolean;
}
export interface Parsed {
  segs: Seg[];
  /** işaretsiz düz metin */
  text: string;
  /** kesilme noktaları: satır sonundaki "—" karakterinin `text` içindeki sırası */
  cuts: number[];
  /** işaret ya da kesilme var mı (yoksa düz yazı yolu yeter) */
  rich: boolean;
}
type Tag = 'red' | 'shake' | 'fade';

const TAG = /\{(\/?)(red|shake|fade)\}/g;
export const DASH = '—';
/** {fade} karakteri normalin kaç katı sürede yazılır */
export const FADE_SLOW = 2.5;
/** kesilmeden sonra daktilonun duraklaması (ms) */
export const CUT_PAUSE = 320;

/** Metinde vurgu işareti ya da kesilme var mı (ucuz ön kontrol). */
export function hasMarkup(s: string): boolean {
  TAG.lastIndex = 0;
  return TAG.test(s) || cutsOf(plain(s)).length > 0;
}

/** İşaretleri temizle (uzunluk, okuma süresi, ölçüm için). */
export function plain(s: string): string {
  return s.replace(TAG, '');
}

/** Satır sonundaki "—" (ardında yalnız boşluk, sonra satır sonu ya da metin sonu). */
function cutsOf(text: string): number[] {
  const out: number[] = [];
  for (let i = text.indexOf(DASH); i >= 0; i = text.indexOf(DASH, i + 1)) {
    let j = i + 1;
    while (j < text.length && (text[j] === ' ' || text[j] === '\t')) j++;
    if (j >= text.length || text[j] === '\n') out.push(i);
  }
  return out;
}

export function parse(s: string): Parsed {
  const depth: Record<Tag, number> = { red: 0, shake: 0, fade: 0 },
    segs: Seg[] = [];
  const push = (t: string) => {
    if (!t) return;
    const seg: Seg = { t };
    if (depth.red) seg.red = true;
    if (depth.shake) seg.shake = true;
    if (depth.fade) seg.fade = true;
    const last = segs[segs.length - 1];
    if (last && !!last.red === !!seg.red && !!last.shake === !!seg.shake && !!last.fade === !!seg.fade)
      last.t += t;
    else segs.push(seg);
  };
  let at = 0;
  TAG.lastIndex = 0;
  for (let m = TAG.exec(s); m; m = TAG.exec(s)) {
    push(s.slice(at, m.index));
    at = m.index + m[0].length;
    const k = m[2] as Tag;
    if (m[1])
      depth[k] = Math.max(0, depth[k] - 1); // eşsiz kapanış yok sayılır
    else depth[k]++; // kapanmayan işaret metin sonuna dek sürer
  }
  push(s.slice(at));
  const text = segs.map((x) => x.t).join(''),
    cuts = cutsOf(text);
  return { segs, text, cuts, rich: cuts.length > 0 || segs.some((x) => x.red || x.shake || x.fade) };
}

/** Düz metinde her karakterin ait olduğu parça. */
function segIndexOf(p: Parsed): number[] {
  const out: number[] = [];
  p.segs.forEach((g, i) => {
    for (let k = 0; k < g.t.length; k++) out.push(i);
  });
  return out;
}

/**
 * Daktilo maliyeti (ms): her karakterin görünmeden önce beklediği süre. Normal `base`, {fade} ×FADE_SLOW;
 * kesilme ("—") sonrası ilk karakter +CUT_PAUSE.
 */
export function charCosts(p: Parsed, base: number): number[] {
  const si = segIndexOf(p),
    cut = new Set(p.cuts.map((i) => i + 1));
  return si.map((s, i) => base * (p.segs[s].fade ? FADE_SLOW : 1) + (cut.has(i) ? CUT_PAUSE : 0));
}

/** Daktilo ilerlet: `acc` ms birikimle kaç karakter açılır. */
export function advance(costs: number[], typed: number, acc: number): { typed: number; acc: number } {
  while (typed < costs.length && acc >= costs[typed]) {
    acc -= costs[typed];
    typed++;
  }
  return { typed, acc };
}

/** Yerleşimde bir yazı parçası: aynı stil, aynı satır, düz metinde kesintisiz. */
export interface Run {
  t: string;
  seg: number;
  line: number;
  x: number;
  /** düz metindeki ilk karakterin sırası (daktilo açığı için) */
  start: number;
}
export interface Layout {
  runs: Run[];
  lines: number;
  /** satır genişlikleri (en uzunu kutu genişliği) */
  widths: number[];
}

/**
 * Sözcük sarma: parçalar sözcük/boşluk/satır sonu olarak bölünür, `maxW`'yi aşan sözcük alt satıra iner (satır başı
 * boşlukları atlanır). `measure` aynı yazı tipinde genişlik verir (Phaser'da gizli bir Text; testte karakter sayısı).
 */
export function layout(p: Parsed, maxW: number, measure: (s: string) => number): Layout {
  const runs: Run[] = [],
    widths: number[] = [];
  let line = 0,
    x = 0,
    idx = 0;
  const put = (t: string, seg: number, w: number) => {
    const last = runs[runs.length - 1];
    if (last && last.line === line && last.seg === seg && last.start + last.t.length === idx) last.t += t;
    else runs.push({ t, seg, line, x, start: idx });
    x += w;
    widths[line] = x;
  };
  const newLine = () => {
    widths[line] ??= x;
    line++;
    x = 0;
  };
  // boşluk bekletilir: ardından gelen sözcük aynı satıra sığarsa çizilir, sarılırsa atlanır
  let pend: { t: string; seg: number; w: number; idx: number } | null = null;
  p.segs.forEach((g, si) => {
    for (const tok of g.t.split(/(\n|[ \t]+)/)) {
      if (!tok) continue;
      if (tok === '\n') {
        pend = null;
        newLine();
        idx += 1;
        continue;
      }
      if (/^[ \t]+$/.test(tok)) {
        if (x > 0) pend = { t: tok, seg: si, w: measure(tok), idx };
        idx += tok.length;
        continue;
      }
      const w = measure(tok),
        sp: { t: string; seg: number; w: number; idx: number } | null = pend;
      pend = null;
      if (x > 0 && x + (sp?.w ?? 0) + w > maxW) newLine();
      else if (sp) {
        const at = idx;
        idx = sp.idx;
        put(sp.t, sp.seg, sp.w);
        idx = at;
      }
      put(tok, si, w);
      idx += tok.length;
    }
  });
  widths[line] ??= x;
  return { runs, lines: line + 1, widths };
}
