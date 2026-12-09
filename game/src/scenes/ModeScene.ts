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
  menuEvent,
  menuFaces,
  menuFocus,
  menuLayout,
  type Box,
  type MenuMode,
} from '../systems/mode-menu';
import { otName } from '../systems/overtime-fx';
import { Save } from '../systems/save';
import { ORDER, isUnlocked } from '../systems/unlocks';
import { bustImage } from '../ui/bust-face';
import { focusScope, focusable } from '../ui/keys';
import { titleSettings } from '../ui/title-settings';
import { COL, FONT_BODY, FONT_PIX, button } from '../ui/theme';
import { DARK } from './TitleScene';

/** Test kancası (`?test`): kutular mantıksal pikselde, `s` = arayüz ölçeği (CSS px / mantıksal). */
export interface ModeProbe {
  /** F5B marka bloğu (logo + slogan birleşik kutusu); yoksa null */
  brand: Box | null;
  cards: (Box & { mode: MenuMode })[];
  pace: Box;
  row: Box[];
  focus: MenuMode;
  W: number;
  H: number;
}

const OT_RED = { edge: 0xe0364f, text: '#ff8d9c', sub: '#c9667a', fill: 0x2a1219 };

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
      L = menuLayout(W, H, insets()),
      root = this.add.container(0, 0),
      focus = menuFocus(Save.prefs.mode),
      last = Save.prefs.persona,
      unlocked = Save.apply((sv) => (ORDER as PersonaId[]).filter((id) => isUnlocked(id, sv)));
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
        .text(W - L.logo.x, L.logo.y + 5, `Hafta ${Save.weekNo()} · ${Save.dayName()} · ₺${gold}`, {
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
    MENU_MODES.forEach((m, i) => {
      const hit = this.card(
        root,
        m,
        L.cards[i],
        L.faces[i],
        L.landscape,
        menuFaces(m, unlocked, last),
        m === focus,
      );
      hit.on('pointerup', pick(m));
      focusable(this, hit, pick(m), { id: `mode:${m}` });
      if (m === focus) first = hit;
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
      pace: L.pace,
      row: L.row,
      focus,
      W,
      H,
    };
  }

  /** Mod kartı: koyu panel, büst(ler), ad + tek satır olgu; dokunma alanı kartın tamamı. */
  private card(
    root: Phaser.GameObjects.Container,
    m: MenuMode,
    b: Box,
    f: Box,
    landscape: boolean,
    faces: PersonaId[],
    on: boolean,
  ) {
    const ot = m === 'overtime',
      c = this.add.container(b.x + b.w / 2, b.y + b.h / 2),
      bg = this.add
        .rectangle(0, 0, b.w, b.h, ot ? OT_RED.fill : DARK.panel, 1)
        .setStrokeStyle(2, on ? COL.postitN : ot ? OT_RED.edge : 0x4a4262, 1)
        .setInteractive({ useHandCursor: true });
    c.add(bg);
    root.add(c);
    // büstler (yan yana, aynı yuva boyu); sahne koordinatında, kartla birlikte bastırılmaz (tam sayı ölçek korunur)
    const n = faces.length,
      fw = f.w,
      step = landscape ? Math.min(fw, Math.floor((b.w - 16) / Math.max(1, n))) : Math.round(fw * 0.62),
      fx0 = landscape ? Math.round(b.x + b.w / 2 - ((n - 1) * step + fw) / 2) : f.x;
    faces.forEach((id, k) => root.add(bustImage(this, id, fx0 + k * step, f.y, fw, f.h)));
    const lbl = MENU_LABEL[m],
      name = ot ? otName() : lbl.name,
      tx = landscape ? 0 : fx0 + (n - 1) * step + fw + 14 - (b.x + b.w / 2),
      ty = landscape ? f.y + f.h + 10 - (b.y + b.h / 2) : -11,
      ox = landscape ? 0.5 : 0;
    const t1 = this.add
      .text(tx, ty, name, {
        fontFamily: FONT_PIX,
        fontSize: '22px',
        fontStyle: '700',
        color: ot ? OT_RED.text : on ? COL.postit : DARK.text,
      })
      .setOrigin(ox, landscape ? 0 : 0.5);
    const t2 = this.add
      .text(tx, ty + (landscape ? 30 : 22), lbl.sub, {
        fontFamily: FONT_BODY,
        fontSize: '13px',
        fontStyle: '800',
        color: ot ? OT_RED.sub : DARK.dim,
      })
      .setOrigin(ox, landscape ? 0 : 0.5);
    c.add([t1, t2]);
    bg.on('pointerdown', () => c.setScale(0.98));
    bg.on('pointerout', () => c.setScale(1));
    bg.on('pointerup', () => c.setScale(1));
    return bg;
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
