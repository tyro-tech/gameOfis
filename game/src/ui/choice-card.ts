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
import { keyCap } from './key-hints';
import { Access } from './access';
import { COL, FONT_BODY } from './theme';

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

/** Departman piktogramı 7×7 (Hale çizene kadar kod; renk `tags.json`) */
const PICTO: Record<string, string[]> = {
  kirtasiye: ['.####..', '.#..#..', '.#.##..', '.#.#.#.', '.#.#.#.', '.#...#.', '..###..'], // ataş
  dijital: ['#######', '#.....#', '#.....#', '#.....#', '#######', '...#...', '.#####.'], // monitör
  ikram: ['.....#.', '#####..', '#####..', '#####.#', '.###.#.', '..#....', '.###...'], // bardak
  ag: ['#.....#', '.#...#.', '..#.#..', '...#...', '..#.#..', '.#...#.', '#.....#'], // düğüm
  idari: ['..###..', '..###..', '...#...', '...#...', '#######', '#######', '.......'], // damga
};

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

/** Bant: nadirlik dolgusu + (tuş kapağı) + tür + (evrim ipucu) + elmaslar */
function band(s: Phaser.Scene, f: FaceIn, cw: number, bh: number, out: Phaser.GameObjects.GameObject[]) {
  const x0 = -cw / 2;
  out.push(s.add.rectangle(x0, 0, cw, bh, RARITY_COL[f.rarity]).setOrigin(0, 0));
  let lx = x0 + 10;
  if (f.key !== undefined) {
    const k = keyCap(s, x0 + 6, Math.round((bh - 18) / 2), `${f.key}`, 18);
    out.push(k);
    lx = x0 + 6 + k.width + 8;
  }
  let right = diamonds(s, cw / 2 - 10, bh / 2, f.rarity, out) - 8;
  if (f.ortak && bh < 24) {
    // telefon: bant sağında mor etiket (satır sığmaz)
    const t = txt(s, right - 6, bh / 2, 'ORTAK PROJE', 12, '#e9dcff').setOrigin(1, 0.5);
    const bg = s.add.rectangle(right, bh / 2, t.width + 12, bh - 6, ORTAK).setOrigin(1, 0.5);
    out.push(bg, t);
    right -= t.width + 12 + 6;
  }
  if (f.evo) {
    const t = txt(s, right - 6, bh / 2, '⤴ EVRİME 1 ADIM', 12, '#ffa24d').setOrigin(1, 0.5);
    if (right - t.width - 12 < lx + 70) t.setText('⤴ 1 ADIM');
    const bg = s.add.rectangle(right, bh / 2, t.width + 12, bh - 6, INK_N).setOrigin(1, 0.5);
    out.push(bg, t);
    right -= t.width + 12 + 6;
  }
  const tl = txt(s, lx, bh / 2, f.type, 12, INK)
    .setOrigin(0, 0.5)
    .setLetterSpacing(0.4);
  if (tl.x + tl.width > right && f.evo) {
    // tür yazısı sığmıyor: evrim ipucu çipi düşer (yazı 12'nin altına inmez)
    out.splice(out.length - 2, 2).forEach((o) => o.destroy());
  }
  out.push(tl);
}

export interface FaceOut {
  objs: Phaser.GameObjects.GameObject[];
  h: number;
}

/**
 * PC kartı (§3.1, mantıksal px): bant 26 · plaka 64 (kompakt 48) · ad 20 · etki 14/18 ≤ 2 satır · ŞU AN → SONRA
 * kutusu (2 satır) · departman rozetleri + bonus satırı (ya da ORTAK PROJE bandı) en altta. `ch` sabit yükseklik.
 */
/**
 * Yan yana kartın tam yüz için en az yüksekliği (64 plaka + ad + 2 satır etki + ŞU AN → SONRA + rozet); daha kısa
 * kartta sıkı yüz (48 plaka, 1 satır etki) kullanılır (FB4: tarayıcıda 1080p'de kart 256, sayı kutusu düşüyordu).
 */
export const ROW_FULL_H = 300;
export function rowFace(s: Phaser.Scene, f: FaceIn, cw: number, ch: number, compact: boolean): FaceOut {
  const out: Phaser.GameObjects.GameObject[] = [],
    x0 = -cw / 2,
    big = Access.big ? 1.25 : 1,
    bh = 26;
  band(s, f, cw, bh, out);
  const ps = compact ? 48 : 64,
    py = bh + (compact ? 8 : 10);
  plate(s, f, 0, py + ps / 2, ps, out);
  let y = py + ps + 8;
  const name = txt(s, 0, y, f.name, compact ? 17 : 20, INK).setOrigin(0.5, 0);
  for (let fs = compact ? 16 : 19; name.width > cw - 20 && fs >= 15; fs--) name.setFontSize(fs);
  if (name.width > cw - 20) name.setWordWrapWidth(cw - 20, true).setAlign('center');
  out.push(name);
  y += name.height + 2;
  // alttan yukarı: bonus satırı, rozetler; kalan alan etki + sayı kutusu
  const bottom = ch - 10,
    dep = f.depts.filter((d) => TAGS[d.tag]),
    line = f.ortak ? null : dep.map(bonusLine).find(Boolean),
    hasLine = f.ortak || !!line,
    badgeH = 22,
    badgeY = dep.length ? bottom - badgeH - (hasLine ? 24 : 0) : bottom;
  if (dep.length) {
    let bx = x0 + 12;
    dep.forEach((d, k) => {
      // iki rozet sığmazsa ikincisi adsız (piktogram + kutular)
      const tmp: Phaser.GameObjects.GameObject[] = [];
      const w = deptBadge(s, d, bx, badgeY, badgeH, tmp, true);
      if (k && bx + w > cw / 2 - 12) {
        tmp.forEach((o) => o.destroy());
        bx += deptBadge(s, d, bx, badgeY, badgeH, out, false) + 6;
      } else {
        out.push(...tmp);
        bx += w + 6;
      }
    });
  }
  if (f.ortak) {
    const oy = bottom - 22;
    out.push(s.add.rectangle(x0 + 12, oy, cw - 24, 22, ORTAK).setOrigin(0, 0));
    const g = s.add.graphics();
    const [a, b] = dep;
    if (a) g.lineStyle(2, parseInt(TAGS[a.tag].color.slice(1), 16), 1).strokeRect(x0 + 20, oy + 5, 8, 8);
    if (b) g.lineStyle(2, parseInt(TAGS[b.tag].color.slice(1), 16), 1).strokeRect(x0 + 25, oy + 10, 8, 8);
    out.push(
      g,
      txt(s, x0 + 40, oy + 11, 'ORTAK PROJE', 12, '#e9dcff')
        .setOrigin(0, 0.5)
        .setLetterSpacing(0.6),
    );
  } else if (line) out.push(txt(s, x0 + 12, bottom - 18, line, 12, SOFT).setOrigin(0, 0));
  // etki: tam açıklama ≤ 2 satır, yoksa kısa satır
  const room = cw - 24,
    dsz = Math.round(14 * big),
    d = txt(s, 0, y, f.desc, dsz, INK, '600', {
      align: 'center',
      lineSpacing: 4,
      wordWrap: { width: room, useAdvancedWrap: true },
    }).setOrigin(0.5, 0);
  const maxLines = compact ? 1 : 2,
    lines = () => d.getWrappedText(d.text).length;
  if (lines() > maxLines) d.setText(f.short); // kısa satır da uzunsa sarılır (kesilmez)
  out.push(d);
  y += d.height + 6;
  // ŞU AN → SONRA kutusu: rozetlerin üstünde kalan alana sığan satırlar (en çok 2)
  const limit = (dep.length ? badgeY : f.ortak || line ? bottom - 26 : bottom) - 6;
  if (f.rows.length && limit - y >= 44) {
    const bx = x0 + 12,
      bw = cw - 24,
      rowH = Math.round(22 * big),
      tmp: Phaser.GameObjects.GameObject[] = [];
    const head = txt(s, bx + 10, y + 6, 'ŞU AN → SONRA', 12, MUTED).setLetterSpacing(0.8);
    tmp.push(head);
    let ry = y + 6 + 16,
      shown = 0;
    for (const r of f.rows) {
      if (shown >= 2 || ry + rowH > limit - 4) break;
      const objs: Phaser.GameObjects.GameObject[] = [];
      const lh = deltaLine(s, r, bx + 10, ry, bw - 20, Math.round(14 * big), objs, 56);
      if (ry + lh > limit - 4) {
        objs.forEach((o) => o.destroy());
        break;
      }
      tmp.push(...objs);
      ry += Math.max(rowH, lh + 4);
      shown++;
    }
    const boxH = Math.min(limit - y, Math.max(ry - y + 4, compact ? 0 : 74));
    out.push(s.add.rectangle(bx, y, bw, boxH, INK_N).setOrigin(0, 0), ...tmp);
  }
  for (const o of out) (o as unknown as { y: number }).y -= ch / 2;
  return { objs: out, h: ch };
}

/**
 * Telefon kartı (§3.2): bant 20 · plaka 56 solda · ad 18 · etki tek satır · sayı çipleri (en çok 2) · departman
 * rozetleri. Kompakt (SE): 96 yüksek, rozet satırı düşer.
 */
export function stackFace(s: Phaser.Scene, f: FaceIn, cw: number, ch: number, compact: boolean): FaceOut {
  const out: Phaser.GameObjects.GameObject[] = [],
    x0 = -cw / 2,
    bh = 20,
    big = Access.big ? 1.25 : 1;
  band(s, f, cw, bh, out);
  const ps = compact ? 48 : 56;
  plate(s, f, x0 + 10 + ps / 2, bh + 8 + ps / 2, ps, out);
  const tx = x0 + 10 + ps + 12,
    room = cw / 2 - 10 - tx;
  let y = bh + 3;
  const name = txt(s, tx, y, f.name, 18, INK);
  for (let fs = 17; name.width > room && fs >= 14; fs--) name.setFontSize(fs);
  if (name.width > room) name.setWordWrapWidth(room, true);
  out.push(name);
  y += name.height;
  // etki: tam metin ≤ 2 satır sığarsa o, yoksa kısa satır; kesilmez (sarılır, kart esner; tam metin ayrıntıda)
  const d = txt(s, tx, y, f.desc, Math.round(14 * big), INK, '600', {
    lineSpacing: 1,
    wordWrap: { width: room, useAdvancedWrap: true },
  });
  if (d.getWrappedText(d.text).length > (f.rows.length ? 1 : 2)) d.setText(f.short);
  out.push(d);
  y += d.height + 3;
  // sayı çipleri: koyu çip, satır başına sığdığı kadar (en çok 2); kompaktta tek satır
  let cx = tx,
    rowsUsed = 1;
  const chipH = 22,
    maxRows = compact || f.depts.length ? 1 : 2;
  for (const r of f.rows.slice(0, 2)) {
    const parts: Phaser.GameObjects.GameObject[] = [];
    const tmp = s.add.container(0, 0);
    const lw = chipRow(s, r, tmp);
    const w = lw + 16;
    if (cx > tx && cx + w > cw / 2 - 10) {
      if (rowsUsed >= maxRows) {
        tmp.destroy();
        break;
      }
      rowsUsed++;
      cx = tx;
      y += chipH + 4;
    }
    if (cx + w > cw / 2 - 10 && cx === tx) {
      // tek çip bile sığmıyor: kırp
      tmp.destroy();
      break;
    }
    parts.push(s.add.rectangle(cx, y, w, chipH, INK_N).setOrigin(0, 0));
    tmp.setPosition(cx + 8, y + chipH / 2);
    parts.push(tmp);
    out.push(...parts);
    cx += w + 6;
  }
  if (f.rows.length) y += chipH + 3;
  let end = y;
  if (!compact && f.depts.length) {
    let bx = tx;
    const by = Math.max(y, ch - 6 - 20);
    end = by + 20;
    for (const dd of f.depts.filter((q) => TAGS[q.tag])) {
      const tmp: Phaser.GameObjects.GameObject[] = [];
      const w = deptBadge(s, dd, bx, by, 20, tmp, true);
      if (bx + w > cw / 2 - 8) {
        tmp.forEach((o) => o.destroy());
        bx += deptBadge(s, dd, bx, by, 20, out, false) + 6;
      } else {
        out.push(...tmp);
        bx += w + 6;
      }
    }
  }
  const h = Math.max(ch, Math.ceil(end + 6));
  for (const o of out) (o as unknown as { y: number }).y -= h / 2;
  return { objs: out, h };
}

/** Çip içeriği tek satır (orta sol hizalı, container'a): ad soluk + şu an → sonra + fark. Döner: genişlik */
function chipRow(s: Phaser.Scene, r: DeltaRow, c: Phaser.GameObjects.Container): number {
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
    const o = txt(s, x, 0, t, 12, cl).setOrigin(0, 0.5);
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
