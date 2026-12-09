import Phaser from 'phaser';
import type { PersonaId } from '../data';
import { Haptic } from '../platform/haptics';
import { uiCamera, uiInsets as insets, view } from '../platform/screen';
import { Audio } from '../systems/audio';
import { Flow } from '../systems/flow-director';
import { MetaSettings, pace } from '../systems/meta';
import {
  MENU_HEAD,
  MENU_LABEL,
  MENU_TAGLINE,
  MENU_MODES,
  chipsWidth,
  menuEvent,
  menuFaces,
  menuFocus,
  menuLayout,
  menuProgress,
  type Box,
  type CardInner,
  type MenuMode,
} from '../systems/mode-menu';
import { otName } from '../systems/overtime-fx';
import { Save } from '../systems/save';
import { ORDER, isUnlocked } from '../systems/unlocks';
import { bustImage } from '../ui/bust-face';
import { focusScope, focusable } from '../ui/keys';
import { ART_K, modeArt } from '../ui/mode-art';
import { titleSettings } from '../ui/title-settings';
import { COL, FONT_BODY, FONT_PIX, button } from '../ui/theme';
import { DARK } from './TitleScene';

/** Test kancası (`?test`): kutular mantıksal pikselde, `s` = arayüz ölçeği (CSS px / mantıksal). */
export interface ModeProbe {
  /** F5B marka bloğu (logo + slogan birleşik kutusu); yoksa null */
  brand: Box | null;
  cards: (Box & { mode: MenuMode })[];
  /** F5H: kart içi yerleşim ve çizilen metin/çip kutuları (ölçülmüş) */
  inner: CardInner[];
  drawn: { text: Box; chips: Box }[];
  /** vurgulu kart (klavye odağıyla değişir) ve basılı kartların iniş payı (px) */
  on: MenuMode;
  lift: number[];
  pace: Box;
  row: Box[];
  focus: MenuMode;
  W: number;
  H: number;
}

/** F5H kart vurgusu: Hikâye sıcak, Survivor sarı, Fazla Mesai kırmızı */
const ACCENT: Record<MenuMode, { edge: number; text: string; fill: number }> = {
  story: { edge: 0xf0a35a, text: '#ffc58a', fill: 0x2b1d16 },
  survivor: { edge: COL.postitN, text: COL.postit, fill: 0x232836 },
  overtime: { edge: 0xe0364f, text: '#ff8d9c', fill: 0x2a1219 },
};
type CardState = { on: boolean; hover: boolean; down: boolean };

/**
 * Mod menüsü (F5A; bayrak `modes.json menu.on`, yerel `?modes`): Hikâye · Survivor · Fazla Mesai, altta Kısa/Tam
 * (mevcut tempo ayarı) ve Ayarlar. Karar ve yerleşim saf modülde (`systems/mode-menu.ts`); sahne yalnız çizer ve
 * olay yollar (`Flow.send`). Dokunma ≥ 44 pt; PC: oklarla gezilir, Enter seçer (açılışta odak son seçilen modda).
 */
export class ModeScene extends Phaser.Scene {
  probe: ModeProbe | null = null;
  private leaving = false;
  constructor() {
    super('Modes');
  }

  create(data?: { from?: 'cover' }) {
    uiCamera(this);
    this.leaving = false;
    const { width: W, height: H } = view(this),
      root = this.add.container(0, 0),
      focus = menuFocus(Save.prefs.mode),
      last = Save.prefs.persona,
      unlocked = Save.apply((sv) => (ORDER as PersonaId[]).filter((id) => isUnlocked(id, sv))),
      faces = MENU_MODES.map((m) => menuFaces(m, unlocked, last)),
      L = menuLayout(
        W,
        H,
        insets(),
        faces.map((f) => f.length),
        MENU_MODES.map((m) => chipsWidth(MENU_LABEL[m].chips)),
      ),
      progress = Save.apply((sv) => MENU_MODES.map((m) => menuProgress(m, sv)));
    this.cameras.main.setBackgroundColor(DARK.bg);
    if (data?.from === 'cover') this.cameras.main.fadeIn(280, 0x22, 0x26, 0x2e);
    Audio.loadMusic(this);
    const music = this.time.addEvent({ delay: 500, loop: true, callback: () => Audio.loop('title') });
    this.events.once('shutdown', () => {
      music.remove();
      Audio.stopMusic();
    });

    // --- üst: logo | hafta · gün · ₺ (Personel Dosyası'yla aynı); F5B: yer varsa büyük logo + slogan ortada ---
    const B = L.brand;
    root.add(
      this.add
        .text(B ? B.x : L.logo.x, B ? B.y : L.logo.y, 'OF!İŞ', {
          fontFamily: FONT_PIX,
          fontSize: `${B ? B.size : 24}px`,
          fontStyle: '700',
          color: DARK.gold,
          stroke: '#15171c',
          strokeThickness: B ? (B.size === 48 ? 8 : 6) : 5,
        })
        .setOrigin(B ? 0.5 : 0, 0)
        .setName('logo'),
    );
    if (B)
      root.add(
        this.add
          .text(B.x, B.tagY, MENU_TAGLINE, {
            fontFamily: FONT_BODY,
            fontSize: '13px',
            fontStyle: '800',
            color: DARK.soft,
          })
          .setOrigin(0.5, 0)
          .setName('tagline'),
      );
    const gold = Save.apply((sv) => sv.gold);
    root.add(
      this.add
        .text(W - L.logo.x, L.logo.y + 5, `₺${gold}`, {
          fontFamily: FONT_BODY,
          fontSize: '13px',
          fontStyle: '800',
          color: DARK.soft,
        })
        .setOrigin(1, 0),
    );
    root.add(
      this.add
        .text(L.head.x, L.head.y, MENU_HEAD.toLocaleUpperCase('tr'), {
          fontFamily: FONT_BODY,
          fontSize: '12px',
          fontStyle: '800',
          color: COL.muted,
        })
        .setOrigin(0.5)
        .setLetterSpacing(2),
    );

    // --- mod kartları ---
    const pick = (m: MenuMode) => () => {
      if (this.leaving) return;
      this.leaving = true;
      Haptic.medium();
      Audio.sfx('lvl');
      Save.prefs.mode = m; // menünün açılış odağı (schema 5 `prefs.mode`, `story` zaten geçerli)
      Save.write();
      Flow.send(this, menuEvent(m));
    };
    let first: Phaser.GameObjects.GameObject | undefined;
    const cards = MENU_MODES.map((m, i) => this.card(root, m, L.cards[i], L.inner[i], faces[i], progress[i]));
    const setOn = (m: MenuMode) => {
      cards.forEach((c) => c.set({ on: c.m === m }));
      if (this.probe) this.probe.on = m;
    };
    setOn(focus);
    cards.forEach((c) => {
      c.hit.on('pointerup', pick(c.m));
      focusable(this, c.hit, pick(c.m), { id: `mode:${c.m}`, onFocus: () => setOn(c.m) });
      if (c.m === focus) first = c.hit;
    });

    // --- Kısa/Tam (mevcut tempo ayarı, her modda geçerli) ---
    this.paceSwitch(root, L.pace);

    // --- Ayarlar ---
    const r = L.row[0];
    root.add(
      button(
        this,
        r.x + r.w / 2,
        r.y + r.h / 2,
        r.w,
        r.h,
        'Ayarlar',
        () => titleSettings(this, W, H, () => (last ?? 'pinar') as PersonaId),
        false,
        'gear',
      ),
    );
    focusScope(this, root, first, true);

    const logoT = root.getByName('logo') as Phaser.GameObjects.Text,
      tagT = root.getByName('tagline') as Phaser.GameObjects.Text | null;
    this.probe = {
      brand:
        B && tagT
          ? {
              x: Math.min(logoT.x - logoT.width / 2, tagT.x - tagT.width / 2),
              y: logoT.y,
              w: Math.max(logoT.width, tagT.width),
              h: tagT.y + tagT.height - logoT.y,
            }
          : null,
      cards: L.cards.map((b, i) => ({ ...b, mode: MENU_MODES[i] })),
      inner: L.inner,
      drawn: cards.map((c) => c.drawn),
      on: focus,
      lift: cards.map((c) => c.lift()),
      pace: L.pace,
      row: L.row,
      focus,
      W,
      H,
    };
  }

  /** sahne dokusu (sanat pikseli; aynı boy tekrar üretilmez) */
  private artKey(m: MenuMode, cols: number, rows: number, side: 'left' | 'bottom') {
    const key = `modeart_${m}_${cols}x${rows}_${side}`;
    if (!this.textures.exists(key)) {
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, cols);
      cv.height = Math.max(1, rows);
      const g = cv.getContext('2d');
      if (g)
        for (const p of modeArt(m, cols, rows, side)) {
          g.fillStyle = p.c;
          g.fillRect(p.x, p.y, p.w, p.h);
        }
      this.textures.addCanvas(key, cv);
    }
    return key;
  }

  /**
   * Mod kartı (F5H): pixel sahne (karartılmış) + büstler önde; ad büyük, tanıtım orta, çipler küçük rozet, devam
   * bilgisi varsa. Seçili kart kalın renkli çerçeve + hafif parıltı, diğerleri sakin. Basınca 3 px iner (tam sayı,
   * büstler keskin kalır), fareyle üstüne gelince aydınlanır. Dokunma alanı kartın tamamı.
   */
  private card(
    root: Phaser.GameObjects.Container,
    m: MenuMode,
    b: Box,
    q: CardInner,
    faces: PersonaId[],
    progress: string | null,
  ) {
    const A = ACCENT[m],
      lbl = MENU_LABEL[m],
      c = this.add.container(b.x, b.y),
      cols = Math.floor(b.w / ART_K),
      rows = Math.floor(b.h / ART_K);
    const glow = this.add
        .rectangle(-3, -3, b.w + 6, b.h + 6)
        .setOrigin(0)
        .setStrokeStyle(4, A.edge, 0.35),
      bg = this.add.rectangle(0, 0, b.w, b.h, A.fill, 1).setOrigin(0).setInteractive({ useHandCursor: true }),
      art = this.add
        .image(0, 0, this.artKey(m, cols, rows, q.kind === 'side' ? 'left' : 'bottom'))
        .setOrigin(0)
        .setScale(ART_K),
      dim = this.add.rectangle(0, 0, b.w, b.h, 0x0e0c14, 0).setOrigin(0),
      edge = this.add.rectangle(0, 0, b.w, b.h).setOrigin(0);
    c.add([glow, bg, art, dim, edge]);
    root.add(c);
    const pulse = this.tweens.add({
      targets: glow,
      alpha: { from: 0.55, to: 1 },
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
      paused: true,
    });

    // --- metin: ad (+ sönük alt satır) · tanıtım · devam ---
    const X = q.text.x - b.x,
      Y = q.text.y - b.y,
      TW = q.text.w;
    const name = this.add
      .text(X, Y, m === 'overtime' ? otName() : lbl.name, {
        fontFamily: FONT_PIX,
        fontSize: '22px',
        fontStyle: '700',
        color: DARK.text,
        stroke: '#15171c',
        strokeThickness: 4,
      })
      .setOrigin(0, 0);
    c.add(name);
    let y = Y + Math.round(name.height) + 2;
    const subStyle = { fontFamily: FONT_BODY, fontSize: '12px', fontStyle: '800', color: DARK.dim };
    let subLate = false;
    if (lbl.sub) {
      const sub = this.add.text(0, 0, lbl.sub, subStyle).setOrigin(0, 1);
      if (name.width + 10 + sub.width <= TW)
        sub.setPosition(X + Math.round(name.width) + 10, Y + name.height - 5);
      else {
        sub.destroy();
        subLate = true;
      }
      if (!subLate) c.add(sub);
    }
    const blurb = this.add
      .text(X, y, lbl.blurb, {
        fontFamily: FONT_BODY,
        fontSize: '13px',
        fontStyle: '700',
        color: '#e6e3ee',
        wordWrap: { width: TW, useAdvancedWrap: true },
        lineSpacing: 1,
      })
      .setShadow(1, 1, '#0e0c14', 0, false, true)
      .setOrigin(0, 0);
    c.add(blurb);
    y += Math.round(blurb.height) + 3;
    const tail = [subLate ? lbl.sub : null, progress].filter((t): t is string => !!t);
    let tailT: Phaser.GameObjects.Text | null = null;
    if (tail.length) {
      tailT = this.add
        .text(X, y, tail.join(' · '), { ...subStyle, fontSize: '11px', color: progress ? A.text : DARK.dim })
        .setShadow(1, 1, '#0e0c14', 0, false, true)
        .setOrigin(0, 0);
      c.add(tailT);
      y += Math.round(tailT.height);
    }

    // --- çipler (küçük rozet) ---
    let cx = q.chips.x - b.x;
    const cy = q.chips.y - b.y,
      chipObjs: Phaser.GameObjects.GameObject[] = [];
    for (const t of lbl.chips) {
      const tt = this.add
          .text(0, 0, t, { fontFamily: FONT_BODY, fontSize: '11px', fontStyle: '800', color: A.text })
          .setOrigin(0, 0.5),
        w = Math.ceil(tt.width) + 14;
      const r = this.add
        .rectangle(cx, cy, w, q.chips.h, A.edge, 0.16)
        .setOrigin(0)
        .setStrokeStyle(1, A.edge, 0.7);
      tt.setPosition(cx + 7, cy + q.chips.h / 2);
      chipObjs.push(r, tt);
      cx += w + 6;
    }
    c.add(chipObjs);

    // --- büstler: sahnenin önünde, sahne koordinatında (tam sayı ölçek) ---
    const busts = faces.map((id, k) => {
      const im = bustImage(this, id, q.faces.x + k * q.step, q.faces.y, q.fs, q.fs);
      root.add(im);
      return { im, y: im.y };
    });

    const st: CardState = { on: false, hover: false, down: false };
    const paint = () => {
      const lift = st.down ? 3 : 0;
      c.y = b.y + lift;
      if (this.probe) this.probe.lift[MENU_MODES.indexOf(m)] = lift;
      for (const s of busts) s.im.y = s.y + lift;
      glow.setVisible(st.on);
      if (st.on) pulse.resume();
      else pulse.pause();
      dim.setFillStyle(0x0e0c14, st.on ? 0 : st.hover ? 0.12 : 0.3);
      edge.setStrokeStyle(st.on ? 3 : 2, A.edge, st.on ? 1 : st.hover ? 0.75 : 0.45);
      name.setColor(st.on ? A.text : DARK.text);
    };
    bg.on('pointerover', () => ((st.hover = true), paint()));
    bg.on('pointerdown', () => ((st.down = true), paint()));
    bg.on('pointerout', () => ((st.hover = false), (st.down = false), paint()));
    bg.on('pointerup', () => ((st.down = false), paint()));
    this.events.once('shutdown', () => pulse.remove());

    const last = chipObjs[chipObjs.length - 2] as Phaser.GameObjects.Rectangle | undefined;
    const drawn = {
      text: {
        x: q.text.x,
        y: q.text.y,
        w: Math.ceil(Math.max(name.width, blurb.width, tailT?.width ?? 0)),
        h: y - Y,
      },
      chips: {
        x: q.chips.x,
        y: q.chips.y,
        w: last ? Math.ceil(last.x + last.width) - (q.chips.x - b.x) : 0,
        h: q.chips.h,
      },
    };
    return {
      m,
      hit: bg,
      drawn,
      lift: () => c.y - b.y,
      set: (o: Partial<CardState>) => {
        Object.assign(st, o);
        paint();
      },
    };
  }

  /** Kısa Mesai · 5 dk | Tam Mesai · 10 dk: `prefs.pace` (MetaSettings.quick); mod seçimini değiştirmez. */
  private paceSwitch(root: Phaser.GameObjects.Container, b: Box) {
    const c = this.add.container(b.x + b.w / 2, b.y + b.h / 2),
      sides = [true, false],
      sw = b.w / 2;
    c.add(this.add.rectangle(0, 0, b.w, b.h).setStrokeStyle(2, 0x4a4262));
    const segs = sides.map((quick, i) => {
      const x = -b.w / 2 + sw * (i + 0.5),
        p = pace(quick),
        bg = this.add.rectangle(x, 0, sw - 4, b.h - 4, 0x000000, 0).setInteractive({ useHandCursor: true }),
        t = this.add
          .text(x, -7, p.label, {
            fontFamily: FONT_BODY,
            fontSize: '14px',
            fontStyle: '800',
            color: COL.muted,
          })
          .setOrigin(0.5),
        st = this.add
          .text(x, 9, `${p.min} dk`, {
            fontFamily: FONT_BODY,
            fontSize: '11px',
            fontStyle: '700',
            color: COL.muted,
          })
          .setOrigin(0.5);
      const set = () => {
        if (MetaSettings.quick !== quick) Haptic.select();
        MetaSettings.quick = quick;
        paint();
      };
      bg.on('pointerup', set);
      focusable(this, bg, set, { id: `pace:${quick ? 'quick' : 'full'}` });
      c.add([bg, t, st]);
      return { quick, bg, t, st };
    });
    const paint = () =>
      segs.forEach((s) => {
        const on = s.quick === MetaSettings.quick;
        s.bg.setFillStyle(on ? 0x3a3352 : 0x000000, on ? 1 : 0).setStrokeStyle(2, COL.postitN, on ? 1 : 0);
        s.t.setColor(on ? COL.postit : COL.muted);
        s.st.setColor(on ? COL.postit : COL.muted);
      });
    paint();
    root.add(c);
  }
}
