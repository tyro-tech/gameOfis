import Phaser from 'phaser';
import type { PersonaId } from '../data';
import { uiCamera, uiInsets as insets, view } from '../platform/screen';
import { Flow } from '../systems/flow-director';
import type { HubEntry } from '../systems/flow-machine';
import { layerRng } from '../systems/gen';
import { faz1Text } from '../systems/hints';
import {
  HUB_ARM_MS,
  ROOM,
  ROOM_LABEL,
  leaveLabel,
  muratHere,
  objHit,
  roomEvent,
  roomLayout,
  type Box,
  type RoomObj,
} from '../systems/hub-room';
import { LINES, say, streamOpt } from '../systems/lines/book';
import { STREAM } from '../systems/lines/memory';
import { muratTags, pickMurat } from '../systems/muhabbet';
import { Save } from '../systems/save';
import { bustImage } from '../ui/bust-face';
import { frame } from '../ui/frames';
import { hubTextures } from '../ui/hub-art';
import { focusScope, focusable, onBack } from '../ui/keys';
import { TapGuard } from '../ui/tap-guard';
import { COL, FONT_BODY, FONT_PIX, button } from '../ui/theme';

/** Test kancası (`?test`): nesne kutuları, Devam kutusu, Murat'ın son sözü; mantıksal piksel. */
export interface HubProbe {
  k: number;
  objects: { id: string; act: string; hit: Box }[];
  btn: Box;
  menu: Box;
  line: string | null;
  label: string;
  created: number;
  armAt: number;
}

/**
 * Çay ocağı (F3A, ADR 0019 adım 3): mesai sonu tek durak. Yer tutucu `pixelkit` sanatı (ui/hub-art.ts), tam sayı
 * ölçek. Nesneler bugünkü ekranları açar: Murat Bey (onaylı çay/muhabbet satırı), Özlük (ShopScene), Sicil
 * (ServiceRecordScene; ikisi de "Kapat" ile buraya döner), kapı = Devam (sabah ya da hafta sonu). Devam alt başparmak
 * bölgesinde birincil düğme; açılıştan `HUB_ARM_MS` sonra dokunuşa açık (Enter/Space hemen). Esc = Ana menü.
 * Kayıt değişmez (şema aynı); yalnız satır hafızası (`Save.lines`) yazılır. Karar mantığı `systems/hub-room.ts`.
 */
export class HubScene extends Phaser.Scene {
  private entry: HubEntry = { persona: 'pinar', weekEnd: false, win: true };
  private talks = 0;
  private capText?: Phaser.GameObjects.Text;
  private cap?: Phaser.GameObjects.Container;
  probe: HubProbe | null = null;

  constructor() {
    super('Hub');
  }

  init(d: Partial<HubEntry> = {}) {
    this.entry = {
      persona: (d.persona ?? 'pinar') as PersonaId,
      weekEnd: !!d.weekEnd,
      win: d.win ?? true,
      ...(d.mode ? { mode: d.mode } : {}),
    };
    this.talks = 0;
    this.cap = undefined;
    this.capText = undefined;
  }

  create() {
    uiCamera(this);
    const { width: W, height: H } = view(this),
      L = roomLayout(W, H, insets()),
      e = this.entry,
      k = L.k,
      tx = hubTextures(this),
      guard = new TapGuard(this, () => this.time.now),
      root = this.add.container(0, 0);
    this.cameras.main.setBackgroundColor(COL.bg);
    const A = (x: number, y: number) => ({ x: L.art.x + x * k, y: L.art.y + y * k });

    root.add(
      this.add.text(L.title.x, L.title.y, 'Çay ocağı', {
        fontFamily: FONT_PIX,
        fontSize: '24px',
        color: COL.ink,
      }),
    );
    const quit = () => Flow.send(this, { type: 'quit' });
    root.add(
      button(
        this,
        L.menu.x + L.menu.w / 2,
        L.menu.y + L.menu.h / 2,
        L.menu.w,
        L.menu.h,
        'Ana menü',
        quit,
        false,
      ),
    );
    onBack(this, quit); // PC: Esc = Ana menü (tutanaktaki gibi)

    // --- sahne: arka plan, nesneler, Murat (tezgâhın arkasında), oyuncu ---
    const img = (key: string, x: number, y: number) => {
      const p = A(x, y),
        im = this.add.image(p.x, p.y, key).setOrigin(0).setScale(k);
      root.add(im);
      return im;
    };
    img(tx.bg, 0, 0);
    const byId = new Map<string, RoomObj>(ROOM.objects.map((o) => [o.id, o]));
    const draw = (o: RoomObj) => img(o.tex, o.at?.[0] ?? o.rect[0], o.at?.[1] ?? o.rect[1]);
    for (const id of ['ozluk', 'sicil', 'devam']) {
      const o = byId.get(id);
      if (o) draw(o);
    }
    const here = muratHere(e.persona),
      murat = byId.get('murat');
    if (here && murat) {
      const p = A(murat.rect[0] + 12, murat.rect[1] + 2);
      root.add(this.add.sprite(p.x, p.y, 'sp', 'murat_0').setOrigin(0).setScale(k));
    }
    if (murat) draw(murat); // tezgâh Murat'ın bacaklarını örter
    const heroAnim = this.anims.exists(`${e.persona}_idle`) ? `${e.persona}_idle` : null;
    if (heroAnim) {
      // tezgâhın sağ önü, Murat'a dönük; merkez + ayak tabanı (aynalama merkez etrafında, kayma yok)
      const p = A(90, 118);
      root.add(
        this.add
          .sprite(p.x, p.y, 'sp', `${heroAnim}_0`)
          .setOrigin(0.5, 1)
          .setScale(k)
          .setFlipX(true)
          .play(heroAnim),
      );
    }

    // --- nesneler: dokunma kutusu ≥ 44 pt, etiket (düz işlev adı), klavye odağı ---
    const fire = (o: RoomObj) => () => {
      if (o.act === 'talk') return this.talk();
      if (o.act === 'leave') return leave();
      const ev = roomEvent(o.act, e);
      if (ev) Flow.send(this, ev);
    };
    const leave = () => {
      const ev = roomEvent('leave', e);
      if (ev) Flow.send(this, ev);
    };
    const objs: HubProbe['objects'] = [];
    for (const o of ROOM.objects) {
      if (o.act === 'talk' && !here) continue; // Murat yoksa tezgâh yalnız dekor
      const hb = objHit(o, L),
        z = this.add.zone(hb.x, hb.y, hb.w, hb.h).setOrigin(0).setInteractive({ useHandCursor: true });
      root.add(z);
      guard.add(z, fire(o));
      focusable(this, z, fire(o), { id: `hub:${o.id}` });
      root.add(this.tag(o, L));
      objs.push({ id: o.id, act: o.act, hit: hb });
    }

    // --- Murat'ın sözü (büst + satır; onaylı havuz, yoksa kutu çıkmaz) ---
    if (here) this.caption(L.cap, root);

    // --- Devam: birincil, alt başparmak bölgesi; Enter/Space ---
    const label = leaveLabel(e, faz1Text().retry);
    const main = button(
      this,
      L.btn.x + L.btn.w / 2,
      L.btn.y + L.btn.h / 2,
      L.btn.w,
      L.btn.h,
      label,
      leave,
      true,
      undefined,
      guard,
    );
    root.add(main);
    focusScope(this, root, main, true); // PC: açılışta odak Devam'da

    this.cameras.main.fadeIn(160, 41, 35, 58);
    if (here) this.time.delayedCall(260, () => this.talk(true));
    this.probe = {
      k,
      objects: objs,
      btn: L.btn,
      menu: L.menu,
      line: null,
      label,
      created: this.time.now,
      armAt: this.time.now + HUB_ARM_MS,
    };
  }

  /** Nesne etiketi: koyu pixel şerit, beyaz yazı; nesnenin altında ya da üstünde, sanat içinde kalır. */
  private tag(o: RoomObj, L: ReturnType<typeof roomLayout>) {
    const k = L.k,
      cx = L.art.x + (o.rect[0] + o.rect[2] / 2) * k,
      t = this.add
        .text(0, 0, ROOM_LABEL[o.act], {
          fontFamily: FONT_BODY,
          fontSize: '13px',
          fontStyle: '800',
          color: COL.ink,
        })
        .setOrigin(0.5),
      w = Math.ceil(t.width) + 14,
      h = 22,
      x = Phaser.Math.Clamp(Math.round(cx), L.art.x + w / 2 + 2, L.art.x + L.art.w - w / 2 - 2),
      y =
        o.tag === 'above'
          ? Math.max(L.art.y + h / 2 + 2, Math.round(L.art.y + o.rect[1] * k - h / 2 - 2))
          : Math.min(
              L.art.y + L.art.h - h / 2 - 2,
              Math.round(L.art.y + (o.rect[1] + o.rect[3]) * k + h / 2 + 2),
            );
    const bg = this.add.rectangle(0, 0, w, h, 0x15171c, 0.88).setStrokeStyle(1, 0x5a5270);
    return this.add.container(x, y, [bg, t]);
  }

  /** Söz kutusu (kâğıt): solda Murat büstü, sağda ad + satır. İlk satır gelene kadar gizli. */
  private caption(b: Box, root: Phaser.GameObjects.Container) {
    const c = this.add.container(0, 0).setVisible(false),
      P = 10,
      bust = Math.min(64, b.h - P * 2);
    c.add(frame(this, b.x + b.w / 2, b.y + b.h / 2, b.w, b.h, 'paper'));
    c.add(bustImage(this, 'murat', b.x + P, b.y + (b.h - bust) / 2, bust, bust));
    const tx = b.x + P + bust + 10,
      tw = b.w - (tx - b.x) - P;
    c.add(
      this.add.text(tx, b.y + P, 'Murat Bey', {
        fontFamily: FONT_BODY,
        fontSize: '12px',
        fontStyle: '800',
        color: '#6a5a3e',
      }),
    );
    this.capText = this.add.text(tx, b.y + P + 18, '', {
      fontFamily: FONT_BODY,
      fontSize: '15px',
      color: COL.paperInk,
      wordWrap: { width: tw },
      lineSpacing: 2,
    });
    c.add(this.capText);
    root.add(c);
    this.cap = c;
  }

  /**
   * Murat konuşur: girişte çay verirken hitap (onaylı `hand` havuzu), dokununca muhabbet (`pickMurat`: fısıltı ya da
   * karşılıklının Murat satırı). Seçim katman tohumlu + kalıcı tazelik (aynı satır günler arası tekrar etmez).
   */
  private talk(first = false) {
    const p = this.entry.persona,
      sk = Save.seedKey(),
      rng = layerRng(`hub${this.talks++}`, p, sk.day, sk.runs),
      tags = muratTags({ persona: p, week: Save.weekNo() });
    let text: string | null;
    if (first)
      text =
        say(
          { ch: 'npc', who: 'murat', on: 'hand', persona: p, tags },
          STREAM.hand(p),
          streamOpt('hand'),
          rng.next(),
          undefined,
          LINES,
        )?.text ?? null;
    else {
      const pk = pickMurat(p, tags, () => rng.next());
      text = (pk.item ?? pk.hand)?.text ?? null;
    }
    if (!text || !this.capText || !this.cap) return;
    Save.write(); // satır hafızası (Save.lines)
    this.capText.setText(text);
    this.cap.setVisible(true);
    if (this.probe) this.probe.line = text;
  }
}
