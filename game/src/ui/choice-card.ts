/**
 * Terfi kartı yüzü (Faz D, docs/ux/faz-cd-ulti-promo.md §3): PC (yan yana, §3.1) ve telefon (yığın, §3.2) şablonu,
 * ayrıntı yüzü (§3.9). Veri `systems/card-model.ts`'ten; burada yalnız çizim. Zemin sabit kâğıt, renk = nadirlik
 * (üst bant + 4 elmas, K1); departman rozeti (K2) "İkram" kutusunun yerine; Tadil A/B dal rozeti (K3: A kare
 * turkuaz, B daire mor) ikonu değiştirmeden ayırır. Nesneler kart merkezine göre konumlanır (Container'a eklenir).
 */
import Phaser from 'phaser';
import { RARITY_COL, RARITY_NAME, type DeltaRow, type DeptState, type Rarity } from '../systems/card-model';
import type { Branch } from '../data';
import { TAGS } from '../systems/tags';
import { PICTO } from './tag-picto';
import { keyCap } from './key-hints';
import { Access } from './access';
import { COL, FONT_BODY } from './theme';
import { stampSpot, type Rect } from '../systems/promo-sheet';

/** kart zemini (sabit kâğıt) ve mürekkep */
export const PAPER = 0xefe7d3,
  INK = '#1b1724',
  INK_N = 0x1b1724,
  /** ikon plakası zemini */
  PLATE = 0xd8cdb0,
  GOOD = '#5be0a3',
  BAD = '#ff6b7d',
  MUTED = '#a79fbd',
  /** kâğıt üstünde soluk satır (bonus) */
  SOFT = '#5b5368',
  ORTAK = 0x3a2a5a;
/** Tadil dalı rengi (K3); imza değiştiricinin m3/m4 dalı (Faz D): C amber, D mercan */
export const BRANCH_COL = { a: 0x2ec4b6, b: 0x8a7bff, c: 0xf2b84b, d: 0xff7a8a } as const;

const txt = (
  s: Phaser.Scene,
  x: number,
  y: number,
  t: string,
  size: number,
  color: string,
  weight = '800',
  extra: Phaser.Types.GameObjects.Text.TextStyle = {},
) =>
  s.add.text(x, y, t, { fontFamily: FONT_BODY, fontSize: `${size}px`, fontStyle: weight, color, ...extra });

/** 7×7 pixel simge (tam sayı ölçek), sol üst köşe (x, y) */
export function picto(s: Phaser.Scene, tag: string, x: number, y: number, color: number, k = 2) {
  const g = s.add.graphics().fillStyle(color, 1);
  (PICTO[tag] ?? []).forEach((r, j) => {
    for (let i = 0; i < r.length; i++) if (r[i] === '#') g.fillRect(x + i * k, y + j * k, k, k);
  });
  return g;
}

/** 4 elmas (dolu = nadirlik basamağı + 1), sağ kenar `xr`, dikey orta `y`. Döner: sol kenar */
function diamonds(s: Phaser.Scene, xr: number, y: number, r: Rarity, out: Phaser.GameObjects.GameObject[]) {
  const g = s.add.graphics(),
    d = 7,
    gap = 3;
  for (let k = 0; k < 4; k++) {
    const cx = xr - (3 - k) * (d + gap) - d / 2;
    const pts = [cx, y - d / 2 - 0.5, cx + d / 2 + 0.5, y, cx, y + d / 2 + 0.5, cx - d / 2 - 0.5, y];
    if (k <= r) g.fillStyle(INK_N, 1).fillPoints(toPts(pts), true);
    else g.lineStyle(1.5, INK_N, 1).strokePoints(toPts(pts), true);
  }
  out.push(g);
  return xr - 4 * d - 3 * gap;
}
const toPts = (a: number[]) => {
  const o: Phaser.Math.Vector2[] = [];
  for (let k = 0; k < a.length; k += 2) o.push(new Phaser.Math.Vector2(a[k], a[k + 1]));
  return o;
};

/** Kart yüzü girdisi (UIScene `cardInfo` + `card-model`) */
export interface FaceIn {
  rarity: Rarity;
  /** bant yazısı: "SİLAH · SV 3→4", "YENİ SİLAH", "TADİL · DAL A" … */
  type: string;
  name: string;
  /** tam açıklama (PC ≤ 2 satır sığarsa; ayrıntı) */
  desc: string;
  /** tek satırlık etki (`shortText`) */
  short: string;
  rows: DeltaRow[];
  depts: DeptState[];
  /** ORTAK PROJE (iki departman) */
  ortak: boolean;
  /** bu kart evrimi hazır eder */
  evo: boolean;
  /** Tadil dalı rozeti */
  branch?: Branch;
  /** PC tuş numarası (dokunmatikte yok) */
  key?: number;
  /** ikon: (merkez x, merkez y, hedef px) → nesne */
  icon: (x: number, y: number, px: number) => Phaser.GameObjects.GameObject;
}

/** Bonus durumu satırı: "Çay Ocağı Rotası: 1/2 silah" / "açılır" / "aktif" */
export function bonusLine(d: DeptState): string | null {
  const b = TAGS[d.tag]?.bonus;
  if (!b) return null;
  const st = d.active
    ? 'aktif'
    : d.completes
      ? 'açılır'
      : `${Math.min(d.need, d.have + d.add)}/${d.need} silah`;
  return `${b.name}: ${st}`;
}

/** "ŞU AN → SONRA" satırını parçalı metinle çizer (ad soluk, şu an soluk, sonra yeşil/kırmızı, fark sağda). */
function deltaLine(
  s: Phaser.Scene,
  r: DeltaRow,
  x: number,
  y: number,
  w: number,
  size: number,
  out: Phaser.GameObjects.GameObject[],
  colK: number,
): number {
  const col = r.good ? GOOD : BAD;
  if (!r.k) {
    const t = txt(s, x, y, r.b, size, col, '800', { wordWrap: { width: w, useAdvancedWrap: true } });
    out.push(t);
    return t.height;
  }
  const k = txt(s, x, y, r.k, size, MUTED);
  out.push(k);
  // ad uzunsa (ör. "Toplama menzili") değerler alt satıra iner; fark sığmazsa düşer (renk + işaret zaten sonra'da)
  let cx = x + Math.max(colK, k.width + 8),
    ly = y;
  const aw = r.a !== undefined ? txt(s, 0, 0, `${r.a} →`, size, MUTED) : null,
    bw = txt(s, 0, 0, r.b, size, col),
    need = (aw ? aw.width + 6 : 0) + bw.width;
  if (cx + need > x + w) {
    cx = x + 12;
    ly = y + k.height + 2;
  }
  if (aw) {
    aw.setPosition(cx, ly);
    out.push(aw);
    cx += aw.width + 6;
  }
  bw.setPosition(cx, ly);
  out.push(bw);
  if (r.d) {
    const d = txt(s, x + w, ly, r.d, size, col).setOrigin(1, 0);
    if (d.x - d.width < bw.x + bw.width + 6) {
      if (bw.x + bw.width + 6 + d.width <= x + w) d.setPosition(bw.x + bw.width + 6, ly).setOrigin(0, 0);
      else d.destroy();
    }
    if (d.active) out.push(d);
  }
  return ly - y + Math.max(k.height, bw.height);
}

/** Departman rozeti: koyu çip [piktogram ad ■▨□ ✓]; sol üst (x, y). Döner: genişlik */
export function deptBadge(
  s: Phaser.Scene,
  d: DeptState,
  x: number,
  y: number,
  h: number,
  out: Phaser.GameObjects.GameObject[],
  name = true,
): number {
  const tag = TAGS[d.tag],
    tc = parseInt((tag?.color ?? '#ffd84d').slice(1), 16),
    parts: Phaser.GameObjects.GameObject[] = [];
  let cx = x + 6;
  parts.push(picto(s, d.tag, cx, y + Math.round((h - 14) / 2), tc, 2));
  cx += 14 + 5;
  if (name) {
    const t = txt(s, cx, y + h / 2, tag?.name ?? d.tag, 12, COL.ink).setOrigin(0, 0.5);
    parts.push(t);
    cx += t.width + 6;
  }
  const g = s.add.graphics(),
    bs = 8,
    by = Math.round(y + h / 2 - bs / 2);
  for (let k = 0; k < d.need; k++) {
    const bx = cx + k * (bs + 3);
    if (k < d.have) g.fillStyle(tc, 1).fillRect(bx, by, bs, bs);
    else if (k < d.have + d.add) {
      g.lineStyle(1, tc, 1).strokeRect(bx + 0.5, by + 0.5, bs - 1, bs - 1);
      g.lineBetween(bx + 1, by + bs - 1, bx + bs - 1, by + 1);
    } else g.lineStyle(1, 0x8a83a3, 1).strokeRect(bx + 0.5, by + 0.5, bs - 1, bs - 1);
  }
  parts.push(g);
  cx += d.need * (bs + 3) + 2;
  if (d.active || d.completes) {
    const ck = txt(s, cx, y + h / 2, '✓', 13, GOOD).setOrigin(0, 0.5);
    parts.push(ck);
    cx += ck.width + 4;
  }
  const w = cx - x + 4,
    bg = s.add.rectangle(x, y, w, h, INK_N).setOrigin(0, 0);
  if (d.completes) bg.setStrokeStyle(1.5, 0x5be0a3);
  out.push(bg, ...parts);
  return w;
}

/** Tadil dal rozeti (K3): A kare turkuaz, B daire mor; merkez (x, y), boyut `sz` */
export function branchBadge(s: Phaser.Scene, br: Branch, x: number, y: number, sz: number) {
  const c = s.add.container(x, y),
    col = BRANCH_COL[br],
    h = sz / 2;
  const g = s.add.graphics();
  g.fillStyle(col, 1).lineStyle(2, INK_N, 1);
  // şekil + harf + renk (renk körü güvenli): A kare, B daire, C eşkenar dörtgen, D sekizgen
  if (br === 'a') g.fillRect(-h, -h, sz, sz).strokeRect(-h, -h, sz, sz);
  else if (br === 'b') g.fillCircle(0, 0, h).strokeCircle(0, 0, h);
  else {
    const pts =
      br === 'c'
        ? [0, -h - 2, h + 2, 0, 0, h + 2, -h - 2, 0]
        : [
            -h * 0.42,
            -h,
            h * 0.42,
            -h,
            h,
            -h * 0.42,
            h,
            h * 0.42,
            h * 0.42,
            h,
            -h * 0.42,
            h,
            -h,
            h * 0.42,
            -h,
            -h * 0.42,
          ];
    g.fillPoints(toPts(pts), true).strokePoints(toPts(pts), true);
  }
  c.add([g, txt(s, 0, 0, br.toUpperCase(), Math.round(sz * 0.6), INK).setOrigin(0.5)]);
  return c;
}

/** İkon plakası: 2 px ink çerçeve; Tadil dalında dal rengi 3 px çerçeve + %20 tint + rozet (sağ alt, 8 px taşar) */
function plate(
  s: Phaser.Scene,
  f: FaceIn,
  cx: number,
  cy: number,
  size: number,
  out: Phaser.GameObjects.GameObject[],
) {
  const br = f.branch;
  out.push(
    s.add.rectangle(cx, cy, size, size, PLATE).setStrokeStyle(br ? 3 : 2, br ? BRANCH_COL[br] : INK_N),
  );
  if (br) out.push(s.add.rectangle(cx, cy, size - 3, size - 3, BRANCH_COL[br], 0.2));
  out.push(f.icon(cx, cy, Math.max(18, Math.floor(size / 18) * 18)));
  if (br) {
    const bs = Math.round(size * 0.44);
    out.push(branchBadge(s, br, cx + size / 2 - bs / 2 + 8, cy + size / 2 - bs / 2 + 8, bs));
  }
}

export interface FaceOut {
  objs: Phaser.GameObjects.GameObject[];
  h: number;
}

/** Çip içeriği tek satır (orta sol hizalı, container'a): ad soluk + şu an → sonra + fark. Döner: genişlik */
function chipRow(s: Phaser.Scene, r: DeltaRow, c: Phaser.GameObjects.Container, size = 12): number {
  const col = r.good ? GOOD : BAD,
    seg: [string, string][] = r.k
      ? [
          [`${r.k} `, MUTED],
          ...(r.a !== undefined ? ([[`${r.a} → `, MUTED]] as [string, string][]) : []),
          [r.b, col],
          ...(r.d ? ([[` ${r.d}`, col]] as [string, string][]) : []),
        ]
      : [[r.b, col]];
  let x = 0;
  for (const [t, cl] of seg) {
    const o = txt(s, x, 0, t, size, cl).setOrigin(0, 0.5);
    c.add(o);
    x += o.width;
  }
  return x;
}

/**
 * Ayrıntı içeriği (§3.9): koyu zemin üstü, genişlik `w`; üstten: bant (AYRINTI · nadirlik · tür), plaka + ad +
 * tam açıklama, tüm sayı satırları (en çok 6), departman satırları (rozet + bonus durumu), ORTAK PROJE notu. Sol üst
 * (0, 0) kökenli nesneler ve yükseklik.
 */
export function detailBody(s: Phaser.Scene, f: FaceIn, w: number, maxH = Infinity): FaceOut {
  const out: Phaser.GameObjects.GameObject[] = [],
    bh = 26;
  out.push(s.add.rectangle(0, 0, w, bh, RARITY_COL[f.rarity]).setOrigin(0, 0));
  const dx = diamonds(s, w - 10, bh / 2, f.rarity, out);
  const head = txt(s, 10, bh / 2, `AYRINTI · ${RARITY_NAME[f.rarity]} · ${f.type}`, 12, INK)
    .setOrigin(0, 0.5)
    .setLetterSpacing(0.4);
  // FB4 (Cenk 2.webp): bant yazısı elmaslara binmesin; sığana dek kısalt: nadirlik düşer, AYRINTI düşer, "…"
  const hr = dx - 8 - head.x;
  for (const t of [`AYRINTI · ${f.type}`, f.type]) if (head.width > hr) head.setText(t);
  for (let t = f.type; head.width > hr && t.length > 1;) head.setText((t = t.slice(0, -1).trimEnd()) + '…');
  out.push(head);
  const ps = 56;
  // plaka (sol), ad + açıklama sağında
  const tmp = { ...f, key: undefined };
  plate(s, tmp, 12 + ps / 2, bh + 12 + ps / 2, ps, out);
  const tx = 12 + ps + 14,
    room = w - tx - 12;
  const name = txt(s, tx, bh + 10, f.name, 20, COL.ink);
  for (let fs = 19; name.width > room && fs >= 14; fs--) name.setFontSize(fs);
  out.push(name);
  const d = txt(s, tx, bh + 10 + name.height + 2, f.desc, 14, COL.ink, '600', {
    lineSpacing: 3,
    wordWrap: { width: room, useAdvancedWrap: true },
  });
  out.push(d);
  let y = Math.max(bh + 12 + ps + 8, d.y + d.height + 8) + 4;
  if (f.rows.length) {
    out.push(txt(s, 12, y, 'ŞU AN → SONRA', 12, MUTED).setLetterSpacing(0.8));
    y += 18;
    for (const r of f.rows.slice(0, 6)) {
      if (y + 22 > maxH - 6) break; // PC kart yüzünde yer bitti (sığan satırlar)
      const lh = deltaLine(s, r, 12, y, w - 24, 14, out, 64);
      y += Math.max(22, lh + 4);
    }
    y += 4;
  }
  for (const dd of f.depts.filter((q) => TAGS[q.tag])) {
    if (y + 22 > maxH - 6) break;
    const bw = deptBadge(s, dd, 12, y, 22, out, true),
      bl = bonusLine(dd);
    if (bl) {
      const t = txt(s, 12 + bw + 8, y + 11, bl, 13, COL.ink, '600').setOrigin(0, 0.5);
      if (t.x + t.width > w - 8) t.setWordWrapWidth(w - 8 - t.x, true);
      out.push(t);
    }
    y += 28;
  }
  if (f.ortak && y + 40 <= maxH - 6) {
    const t = txt(
      s,
      22,
      y + 8,
      'ORTAK PROJE: bu kart iki departmanı birden ilerletir.',
      13,
      '#e9dcff',
      '800',
      {
        wordWrap: { width: w - 44, useAdvancedWrap: true },
      },
    );
    out.push(s.add.rectangle(12, y, w - 24, t.height + 16, ORTAK).setOrigin(0, 0), t);
    y += t.height + 16 + 6;
  }
  return { objs: out, h: y + 6 };
}

/**
 * Terfi ekranı H (T30f): performans formu satırı. Soldan: onay kutusu (evrimde altın ★), ikon plakası, metin sütunu
 * (bant "HEDEF n · tür" + elmaslar, ad (+ TERFİ ÖNERİSİ / EVRİME 1 ADIM çipi), açıklama, sayı çipleri, departman
 * rozetleri, evrimde yönetici notu + onay zinciri payı). Telefonda satır ≥ 110, gövde ≥ 13 px; PC'de tuş kapağı
 * bandın solunda. Nesneler satır merkezine göre (Container'a eklenir); hiçbir metin "…" ile kesilmez.
 */
export interface FormIn extends FaceIn {
  /** hedef numarası (1..n) */
  n: number;
  /** "HEDEF {n} · {type}" kalıbı (veri; `rowPrefix`) */
  prefix: (n: number, type: string, fits: boolean) => string;
  /** evrim: yönetici notu (havuzdan; onaysızken yok) */
  note?: string | null;
  notePrefix?: string;
  evoChip?: string;
  /** evrim: mühür sonrası satır (ritüelde zincirin altında; satır yüksekliği buna göre ayrılır) */
  sealLine?: string | null;
}
export interface FormOut extends FaceOut {
  /** onay kutusu merkezi ve boyu (seçimde tik) */
  cb: { x: number; y: number; s: number };
  /** damga yeri (sağ alt) */
  stamp: { x: number; y: number };
  /** evrim: zincir alanının sol üstü ve genişliği (açıklamanın altı: çipler, rozetler, not; ritüelde `detail` gizlenir) */
  foot?: { x: number; y: number; w: number; h: number };
  /** evrim: zincirin yerini alan ayrıntı nesneleri (sayı çipleri, departman rozetleri, yönetici notu) */
  detail?: Phaser.GameObjects.GameObject[];
  chip?: Phaser.GameObjects.Text;
  note?: Phaser.GameObjects.Text;
  /** evrim onay kutusundaki yıldız (işaretlenince söner) */
  star?: Phaser.GameObjects.Text;
}
export const FORM_ROW_MIN = { phone: 110, pc: 100 } as const;
/** KABUL damgasının kutusu (FONT_PIX 20 px + çerçeve; yer arama için, küçük pay dahil) */
const STAMP_BOX = { w: 94, h: 34 } as const;
/**
 * evrim satırında onay zincirinin en az yüksekliği (paraf kutusu + etiket + mühür satırı). Zincir ayrı pay değil:
 * açıklamanın altındaki ayrıntı bloğunun (çip, rozet, not) yerine çizilir; blok kısaysa satır bu kadar uzar.
 */
export const CHAIN_H = { phone: 68, pc: 72 } as const;
export const EVO_PAPER = 0xf7ecc0,
  FORM_LINE = 0xb9ad8d,
  NOTE_RED = '#b3202f',
  EVO_INK = '#7a5a10';

export function formRow(s: Phaser.Scene, f: FormIn, w: number, minH: number, phone: boolean): FormOut {
  const out: Phaser.GameObjects.GameObject[] = [],
    x0 = -w / 2,
    pad = phone ? 10 : 16,
    cbS = phone ? 32 : 40,
    ps = phone ? 48 : 60,
    gap = phone ? 8 : 14,
    big = Access.big ? 1.15 : 1,
    evo = !!f.evoChip,
    soft = evo ? EVO_INK : SOFT,
    tx = x0 + pad + cbS + gap + ps + (phone ? 10 : 14),
    right = w / 2 - pad,
    room = right - tx;
  let y = phone ? 9 : 12;
  // bant satırı: (tuş kapağı) HEDEF n · tür ... elmaslar
  const dl = diamonds(s, right, y + 8, f.rarity, out) - 8;
  let bx = tx;
  if (f.key !== undefined) {
    const k = keyCap(s, tx, y - 1, `${f.key}`, 18);
    out.push(k);
    bx += k.width + 6;
  }
  const bt = txt(s, bx, y + 8, f.prefix(f.n, f.type, true), 12, soft)
    .setOrigin(0, 0.5)
    .setLetterSpacing(0.4);
  if (bt.x + bt.width > dl) bt.setText(f.prefix(f.n, f.type, false));
  if (bt.x + bt.width > dl)
    bt.setWordWrapWidth(dl - bt.x, true)
      .setOrigin(0, 0)
      .setY(y);
  out.push(bt);
  y = Math.max(y + 18, bt.y + (bt.originY ? bt.height / 2 : bt.height) + 2);
  // ad + çip (evrim: TERFİ ÖNERİSİ, yükseltme: ⤴ EVRİME 1 ADIM)
  const name = txt(s, tx, y, f.name, phone ? 18 : 20, INK);
  for (let fs = phone ? 17 : 19; name.width > room && fs >= 14; fs--) name.setFontSize(fs);
  if (name.width > room) name.setWordWrapWidth(room, true);
  out.push(name);
  let chip: Phaser.GameObjects.Text | undefined;
  const chipTxt = evo ? f.evoChip! : f.evo ? '⤴ EVRİME 1 ADIM' : null;
  let ny = y + name.height;
  if (chipTxt) {
    chip = txt(s, 0, 0, chipTxt, 12, evo ? '#ffd84d' : '#ffa24d')
      .setBackgroundColor('#1b1724')
      .setPadding(6, 2, 6, 2)
      .setLetterSpacing(0.6)
      .setOrigin(0, 0.5);
    const nr = tx + (name.style.wordWrapWidth ? room : name.width) + 8;
    if (!name.style.wordWrapWidth && nr + chip.width <= right) chip.setPosition(nr, y + name.height / 2);
    else {
      chip.setPosition(tx, ny + chip.height / 2 + 1);
      ny += chip.height + 4;
    }
    out.push(chip);
  }
  y = ny + 1;
  // açıklama: tam metin ≤ 2 satır, yoksa kısa satır (sarılır, kesilmez; tam metin ayrıntıda)
  const d = txt(s, tx, y, f.desc, Math.round((phone ? 14 : 15) * big), SOFT, '600', {
    lineSpacing: 1,
    wordWrap: { width: room, useAdvancedWrap: true },
  });
  if (d.getWrappedText(d.text).length > 2) d.setText(f.short);
  out.push(d);
  y += d.height + 5;
  const detailY = y,
    di = out.length;
  // sayı çipleri (koyu): sığdığı kadar sarılır (en çok 2 satır); ORTAK PROJE çipi sonda
  const chipH = phone ? 22 : 24,
    csz = 13;
  let cx = tx,
    lines = 0;
  const place = (wd: number) => {
    if (cx > tx && cx + wd > right) {
      if (lines >= 1) return false;
      lines++;
      cx = tx;
      y += chipH + 4;
    }
    return cx + wd <= right || cx === tx;
  };
  let any = false;
  for (const r of f.rows.slice(0, 2)) {
    // tek başına satıra sığmayan çip (Tepsi: "Can yenileme +0,5/sn → +1/sn +0,5/sn") kart dışına taşmaz:
    // önce yazı 12 → 10'a iner, sonra kısa çip ("Ad +fark"), en sonda kapsayıcı ölçeklenir
    const room = right - tx;
    let tmp = s.add.container(0, 0),
      wd = chipRow(s, r, tmp, csz) + 16;
    if (wd > room) {
      for (let sz = csz - 1; sz >= 10 && wd > room; sz--) {
        tmp.destroy();
        tmp = s.add.container(0, 0);
        wd = chipRow(s, r, tmp, sz) + 16;
      }
      if (wd > room && r.d && r.k) {
        tmp.destroy();
        tmp = s.add.container(0, 0);
        wd = chipRow(s, { k: r.k, b: r.d, good: r.good }, tmp, 10) + 16;
      }
      if (wd > room) {
        tmp.setScale((room - 16) / (wd - 16));
        wd = room;
      }
    }
    // satıra sığmazsa önce kısa çip ("Alan +1"; tam satır ayrıntıda), sonra alt satır
    if (cx > tx && cx + wd > right && r.d && r.k) {
      const t2 = s.add.container(0, 0),
        w2 = chipRow(s, { k: r.k, b: r.d, good: r.good }, t2, csz) + 16;
      if (cx + w2 <= right) {
        tmp.destroy();
        tmp = t2;
        wd = w2;
      } else t2.destroy();
    }
    if (!place(wd)) {
      tmp.destroy();
      break;
    }
    out.push(s.add.rectangle(cx, y, wd, chipH, INK_N).setOrigin(0, 0));
    tmp.setPosition(cx + 8, y + chipH / 2);
    out.push(tmp);
    cx += wd + 6;
    any = true;
  }
  if (f.ortak) {
    const t = txt(s, 0, 0, 'ORTAK PROJE', 12, '#e9dcff').setOrigin(0, 0.5).setLetterSpacing(0.6),
      wd = t.width + 16;
    if (place(wd)) {
      out.push(s.add.rectangle(cx, y, wd, chipH, ORTAK).setOrigin(0, 0));
      t.setPosition(cx + 8, y + chipH / 2);
      out.push(t);
      any = true;
    } else t.destroy();
  }
  const chipY = y;
  if (any) y += chipH + 5;
  // departman rozetleri: çip satırının sonuna sığarsa aynı satırda (PC'de satır kısalır), yoksa alt satırda
  // (iki tanesi sığmazsa ikincisi adsız)
  const dep = f.depts.filter((q) => TAGS[q.tag]);
  let inline = false;
  if (dep.length && any) {
    const probe: Phaser.GameObjects.GameObject[] = [];
    const tw = dep.reduce((a, dd) => a + deptBadge(s, dd, 0, 0, 20, probe, true) + 6, 0);
    probe.forEach((o) => o.destroy());
    inline = cx + tw - 6 <= right;
  }
  if (inline) {
    let rx = cx;
    for (const dd of dep) rx += deptBadge(s, dd, rx, chipY + Math.round((chipH - 20) / 2), 20, out, true) + 6;
  } else if (dep.length) {
    let rx = tx;
    for (const dd of dep) {
      const tmp: Phaser.GameObjects.GameObject[] = [];
      const wd = deptBadge(s, dd, rx, y, 20, tmp, true);
      if (rx + wd > right) {
        tmp.forEach((o) => o.destroy());
        rx += deptBadge(s, dd, rx, y, 20, out, false) + 6;
      } else {
        out.push(...tmp);
        rx += wd + 6;
      }
    }
    y += 20 + 5;
  }
  // evrim: yönetici notu; ritüelde ayrıntı bloğu (çip, rozet, not) gizlenir, yerine zincir + mühür satırı
  let note: Phaser.GameObjects.Text | undefined, foot: FormOut['foot'], detail: FormOut['detail'];
  if (evo) {
    const fh = phone ? CHAIN_H.phone : CHAIN_H.pc;
    if (f.note) {
      note = txt(s, tx, y, `${f.notePrefix ?? ''} “${f.note}”`, 13, NOTE_RED, '800', {
        wordWrap: { width: room, useAdvancedWrap: true },
        lineSpacing: 1,
      });
      out.push(note);
      y += note.height + 2;
    }
    // mühür satırı iki satıra sarılırsa zincir payı uzar (satır dışına taşmaz)
    let extra = 0;
    if (f.sealLine) {
      const m = txt(s, 0, 0, f.sealLine, 13, EVO_INK, '800');
      m.setWordWrapWidth(Math.max(80, room), true);
      extra = Math.max(0, Math.ceil(m.height) - 18);
      m.destroy();
    }
    foot = { x: tx, y: detailY, w: room, h: Math.max(fh + extra, y - detailY) };
    detail = out.slice(di);
    y = detailY + foot.h + 2;
  }
  const h = Math.max(minH, Math.ceil(y + (phone ? 6 : 10)));
  // sol sütun: plaka ve onay kutusu satırın üst bloğunda (uzun satırda yukarıda kalır)
  const top = phone ? 14 : 16,
    pcy = top + ps / 2;
  plate(s, { ...f, key: undefined }, x0 + pad + cbS + gap + ps / 2, pcy, ps, out);
  const cbx = x0 + pad + cbS / 2;
  const cb = s.add.rectangle(cbx, pcy, cbS, cbS, evo ? 0xffd84d : 0xffffff).setStrokeStyle(2, INK_N);
  out.push(cb);
  const star = evo ? txt(s, cbx, pcy, '★', phone ? 20 : 24, INK).setOrigin(0.5) : undefined;
  if (star) out.push(star);
  // KABUL damgası: metin sütununda çip/rozet/yazıyla en az örtüşen yer, eşitlikte sağ alt (T30f cilası)
  const occ: Rect[] = [{ x: dl, y: 4, w: right - dl, h: 22 }];
  for (const o of out) {
    const b = (o as unknown as { getBounds?: () => Phaser.Geom.Rectangle }).getBounds?.();
    if (b && b.width > 0 && b.height > 0) occ.push({ x: b.x, y: b.y, w: b.width, h: b.height });
  }
  const sp = stampSpot(occ, { x: tx - 6, y: 4, w: right - tx + 6, h: h - 8 }, STAMP_BOX.w, STAMP_BOX.h);
  for (const o of out) (o as unknown as { y: number }).y -= h / 2;
  if (foot) foot.y -= h / 2;
  return {
    objs: out,
    h,
    cb: { x: cbx, y: pcy - h / 2, s: cbS },
    stamp: { x: sp.x, y: Math.round(sp.y - h / 2) },
    foot,
    detail,
    chip,
    note,
    star,
  };
}

/** Onay kutusu tiki (ink, kalın): merkez (x, y), kutu boyu `sz` */
export function tick(s: Phaser.Scene, x: number, y: number, sz: number) {
  const g = s.add.graphics().lineStyle(Math.max(3, Math.round(sz / 9)), INK_N, 1),
    k = sz / 2 - 5;
  g.beginPath();
  g.moveTo(x - k, y);
  g.lineTo(x - k / 3, y + k * 0.7);
  g.lineTo(x + k, y - k * 0.7);
  g.strokePath();
  return g;
}

/** Yatay kesik çizgi (form satır çizgisi): 8 dolu / 4 boş, 2 px; (x, y) sol üst */
export function dashedH(s: Phaser.Scene, x: number, y: number, w: number, color: number) {
  const g = s.add.graphics().fillStyle(color, 1);
  for (let k = 0; k < w; k += 12) g.fillRect(Math.round(x + k), Math.round(y), Math.min(8, w - k), 2);
  return g;
}
