import Phaser from 'phaser';
import { PERSONA, WD, type PersonaId } from '../data';
import { ultiDesc } from '../systems/ulti';
import { hasIcon } from './icons';
import { KIT, num } from './kit-ink';
import { tag } from './kit-parts';
import type { Rect } from './layout';
import { bars } from './persona-info';
import { FONT_BODY, FONT_PIX } from './theme';

/**
 * Karakter seçiminin cam panosundaki künye (docs/ux/layout-system.md §6.1): ad, rol, alıntı · silah, ulti + açıklama ·
 * Can, Hız; kilitlide koşul + ilerleme. Blok içeriğe göre akar: ayırıcı çizgi her zaman alıntının altına gelir, artan
 * yer aralıklara dağılır. Sığmıyorsa sırayla ad küçülür, alıntı, sonra ulti açıklaması düşer (`LEVELS`).
 */
export const PANEL_SOFT = '#cfc8de',
  PANEL_LINE = 0x5a5484,
  CELL_OFF = 0x4a4570;

type Obj = Phaser.GameObjects.GameObject;
export interface PanelInfo {
  id: PersonaId;
  name: string;
  role: string;
  quote: string;
  /** kilitli: koşul, ilerleme (0–1) ve yazısı, çubuk rengi */
  lock: { hint: string; frac: number | null; prog: string | null; col: string } | null;
}
/** denetim kutusu (test: hiçbiri ötekine binmez, panonun içinde kalır) */
export interface PanelBox extends Rect {
  k: string;
}
interface Block {
  k: string;
  h: number;
  /** üstteki en az boşluk ve artan yerden payı */
  gap: number;
  flex: number;
  put: (y: number) => void;
}
interface Level {
  px: number;
  quote: boolean;
  desc: boolean;
  /** kısa pano: aralıklar yarıya iner, Can ve Hız yan yana */
  tight?: boolean;
  /** en kısa pano: rol de düşer (Ayrıntı kâğıdında var) */
  bare?: boolean;
}
const LEVELS: Level[] = [
  { px: 32, quote: true, desc: true },
  { px: 24, quote: true, desc: true },
  { px: 24, quote: true, desc: true, tight: true },
  { px: 24, quote: false, desc: true, tight: true },
  { px: 24, quote: false, desc: false, tight: true },
  { px: 24, quote: false, desc: false, tight: true, bare: true },
];

export function stagePanel(
  scene: Phaser.Scene,
  o: PanelInfo,
  box: Rect,
  /** iki sütunlu düzen: ad tek satır, Can ve Hız yan yana */
  wide: boolean,
  /** cihaz pikseli / mantıksal px (ikon tam sayı ölçekte) */
  k: number,
): { objs: Obj[]; boxes: PanelBox[]; hint: Phaser.GameObjects.Text | null } {
  for (const lv of LEVELS) {
    const r = build(scene, o, box, wide, k, lv);
    if (r.fits || lv === LEVELS[LEVELS.length - 1]) return r;
    for (const q of r.objs) q.destroy();
  }
  return { objs: [], boxes: [], hint: null };
}

function build(scene: Phaser.Scene, o: PanelInfo, box: Rect, wide: boolean, k: number, lv: Level) {
  const P = PERSONA[o.id],
    objs: Obj[] = [],
    boxes: PanelBox[] = [],
    blocks: Block[] = [],
    { x: L, w } = box;
  let hint: Phaser.GameObjects.Text | null = null;
  const text = (s: string, px: number, color: string, style = '800', wrap = w, font = FONT_BODY) => {
    const t = scene.add.text(L, 0, s, {
      fontFamily: font,
      fontSize: `${px}px`,
      fontStyle: style,
      color,
      wordWrap: { width: wrap },
    });
    objs.push(t);
    return t;
  };
  const note = (key: string, x: number, y: number, bw: number, bh: number) =>
    boxes.push({ k: key, x, y, w: bw, h: bh });
  const add = (key: string, t: Phaser.GameObjects.Text, gap: number, flex = 0) =>
    blocks.push({
      k: key,
      h: t.height,
      gap,
      flex,
      put: (y) => {
        t.setY(y);
        note(key, t.x, y, t.width, t.height);
      },
    });
  const rule = (flex: number) => {
    const r = scene.add.rectangle(L, 0, w, 1, PANEL_LINE).setOrigin(0);
    objs.push(r);
    blocks.push({ k: 'rule', h: 1, gap: 6, flex, put: (y) => (r.setY(y), note('rule', L, y, w, 1)) });
  };

  // ad: dar panoda lakap üstte, isim altta; genişte sığarsa tek satır
  {
    const cut = o.name.lastIndexOf(' '),
      two = cut > 0 ? `${o.name.slice(0, cut)}\n${o.name.slice(cut + 1)}` : o.name,
      t = scene.add.text(L, 0, wide ? o.name : two, {
        fontFamily: FONT_PIX,
        fontSize: `${lv.px}px`,
        fontStyle: '700',
        color: o.lock ? PANEL_SOFT : KIT.yellow,
      });
    t.setShadow(2, 2, KIT.ink, 0, true, true);
    if (wide && t.width > w) t.setText(two);
    for (const f of [24, 16]) if (t.width > w + 3) t.setFontSize(f);
    // pixel yazının satır kutusu bol: satırlar birbirine yaklaşır
    t.setLineSpacing(-Math.round(parseInt(String(t.style.fontSize)) * 0.2));
    objs.push(t);
    add('name', t, 0);
  }
  // sayı satır başında tek kalmaz: "hayattan / bıkmış · 31", "3. yıl · 27"
  if (o.role && !lv.bare)
    add(
      'role',
      text(o.role.replace(' · ', '\u00a0·\u00a0').replace(/(\d\.) /, '$1\u00a0'), 13, PANEL_SOFT),
      2,
      1,
    );
  if (lv.quote && o.quote) add('quote', text(`"${o.quote}"`, 13, KIT.paper, '600'), 4, 1);
  rule(2);

  if (o.lock) {
    hint = text(`🔒 ${o.lock.hint}`, 14, KIT.paper);
    add('hint', hint, 8, 2);
    if (o.lock.frac !== null) {
      const { frac, prog, col } = o.lock,
        g = scene.add.graphics(),
        pt = prog ? text(prog, 12, PANEL_SOFT) : null;
      objs.push(g);
      blocks.push({
        k: 'prog',
        h: 14 + (pt ? pt.height + 2 : 0),
        gap: 8,
        flex: 1,
        put: (y) => {
          g.fillStyle(num(KIT.ink)).fillRect(L, y, w, 14);
          g.fillStyle(CELL_OFF).fillRect(L + 2, y + 2, w - 4, 10);
          g.fillStyle(num(col)).fillRect(L + 2, y + 2, Math.round((w - 4) * Math.min(1, frac)), 10);
          pt?.setY(y + 16);
          note('prog', L, y, w, 14 + (pt ? pt.height + 2 : 0));
        },
      });
    }
  } else {
    const LX = L + 52,
      s = Math.max(1, Math.round(1.6 * k)) / k,
      ws = [P.start, P.start2].filter((q): q is string => !!q);
    ws.forEach((id, i) => {
      const t = text(WD[id].name, 14, KIT.paper, '800', w - 52).setX(LX),
        im = hasIcon(scene, id) ? scene.add.image(L + 22, 0, `ic_${id}`).setScale(s) : null,
        h = Math.max(t.height, im ? Math.round(im.displayHeight) - 4 : 0);
      if (im) objs.push(im);
      blocks.push({
        k: 'tool',
        h,
        gap: i ? 0 : 5,
        flex: i ? 0 : 2,
        put: (y) => {
          t.setY(Math.round(y + (h - t.height) / 2));
          im?.setY(Math.round(y + h / 2));
          note('tool', L, y, 52 + t.width, h);
        },
      });
    });
    const ud = ultiDesc(o.id);
    if (ud) {
      const nt = text(ud.name, 14, KIT.paper, '800', w - 52).setX(LX),
        tg = tag(scene, L, 0, 44, 20, KIT.yellow),
        h = Math.max(20, nt.height);
      objs.push(tg); // etiket yazısından önce: kap içinde altta kalır
      const tt = text('ULTİ', 12, KIT.ink)
        .setOrigin(0.5)
        .setX(L + 22);
      blocks.push({
        k: 'ulti',
        h,
        gap: 4,
        flex: 1,
        put: (y) => {
          const c = Math.round(y + h / 2);
          tg.setY(c - 10);
          tt.setY(c);
          nt.setY(Math.round(y + (h - nt.height) / 2));
          note('ulti', L, y, 52 + nt.width, h);
        },
      });
      if (lv.desc && ud.desc) add('desc', text(ud.desc, 12, PANEL_SOFT, '600'), 2, 0);
    }
    // Can / Hız: beşer mürekkep konturlu kutu
    const b = bars(P),
      g = scene.add.graphics(),
      side = wide || !!lv.tight,
      lw = wide || !side ? 36 : 28,
      half = side ? Math.floor((w - (wide ? 12 : 8)) / 2) : w,
      cw = Math.min(22, Math.floor((half - lw) / 5));
    objs.push(g);
    const stat = (lb: string, n: number, c: string, x: number) => {
      const t = text(lb, 13, KIT.paper).setX(x);
      return (y: number) => {
        t.setY(Math.round(y + 7 - t.height / 2));
        for (let i = 0; i < 5; i++) {
          const bx = x + lw + i * (cw - 2);
          g.fillStyle(num(KIT.ink)).fillRect(bx, y, cw, 14);
          g.fillStyle(i < n ? num(c) : CELL_OFF).fillRect(bx + 2, y + 2, cw - 4, 10);
        }
        note(lb, x, y, lw + 5 * (cw - 2) + 2, 14);
      };
    };
    const hp = stat('Can', b.hp, KIT.red, L),
      sp = stat('Hız', b.spd, KIT.blue, side ? L + w - half : L);
    blocks.push({ k: 'hp', h: 14, gap: 8, flex: 3, put: (y) => (hp(y), side && sp(y)) });
    if (!side) blocks.push({ k: 'spd', h: 14, gap: 6, flex: 1, put: sp });
  }
  // son ayırıcı metin kutusunun dibinde durur (altında yüzler)
  const end = scene.add.rectangle(L, box.y + box.h - 1, w, 1, PANEL_LINE).setOrigin(0);
  objs.push(end);
  note('end', L, box.y + box.h - 1, w, 1);

  const gapOf = (b: Block) => (lv.tight ? Math.ceil(b.gap / 2) : b.gap),
    need = blocks.reduce((q, b) => q + b.h + gapOf(b), 0) + (lv.tight ? 4 : 8),
    spare = Math.max(0, box.h - need),
    // aralıklar sınırlı açılır: bol yerde blok üstte toplu kalır
    unit = Math.min(
      7,
      spare /
        Math.max(
          1,
          blocks.reduce((q, b) => q + b.flex, 0),
        ),
    );
  let y = box.y;
  for (const b of blocks) {
    y += gapOf(b) + b.flex * unit;
    b.put(Math.round(y));
    y += b.h;
  }
  return { objs, boxes, hint, fits: need <= box.h };
}
