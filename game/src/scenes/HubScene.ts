import Phaser from 'phaser';
import type { PersonaId } from '../data';
import { uiCamera, uiInsets as insets, view } from '../platform/screen';
import { Flow } from '../systems/flow-director';
import type { HubEntry } from '../systems/flow-machine';
import { layerRng } from '../systems/gen';
import { faz1Text } from '../systems/hints';
import {
  HUB,
  applyHub,
  applyLineFx,
  hubLastDay,
  readClue,
  storyAt,
  visitorOf,
  weekClues,
} from '../systems/hub';
import {
  HUB_ARM_MS,
  ROOM,
  ROOM_LABEL,
  leaveLabel,
  muratHere,
  objHit,
  roomEvent,
  roomLayout,
  sliceOn,
  tagBox,
  type Box,
  type RoomObj,
} from '../systems/hub-room';
import {
  DEFTER,
  HUB_AUTO_PRI,
  clueText,
  hubCtx,
  hubHas,
  hubSay,
  speakerName,
  type HubBase,
} from '../systems/hub-story';
import { LINES, say, streamOpt } from '../systems/lines/book';
import { STREAM } from '../systems/lines/memory';
import type { Line } from '../systems/lines/types';
import { muratTags, pickMurat } from '../systems/muhabbet';
import { Save } from '../systems/save';
import { muratAway } from '../systems/story-arc';
import { bustImage } from '../ui/bust-face';
import { frame } from '../ui/frames';
import { HUB_HERO, HUB_MURAT, HUB_STEAM, hubTextures } from '../ui/hub-art';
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
  /** F4E E4: Murat yok (tezgâhta otomat + açık defter) */
  away: boolean;
  /** aynı dokunuştaki cevap (Pınar, `then`) */
  reply: string | null;
  /** son konuşan (`murat`, ziyaretçi, `bedo`, pano notunda persona) */
  who: string | null;
  /** söylenen ocak satırlarının id'leri (sırayla; eski havuz satırı yazılmaz) */
  said: string[];
  /** ocak günü (son oynanan gün; hafta 1.., gün 0..4) ve ziyaretçi */
  week: number;
  day: number;
  visitor: string | null;
  /** haftanın pano ipuçları (dilim kapalıyken boş) */
  clues: { id: string; have: boolean; fresh: boolean }[];
  label: string;
  created: number;
  armAt: number;
}

/**
 * Çay ocağı (F3A/F3B, ADR 0019 adım 3): mesai sonu tek durak. `pixelkit` sanatı (ui/hub-art.ts), tam sayı ölçek.
 * Nesneler bugünkü ekranları açar: Murat Bey (onaylı çay/muhabbet satırı), Özlük (ShopScene), Sicil
 * (ServiceRecordScene; ikisi de "Kapat" ile buraya döner), kapı = Devam (sabah ya da hafta sonu). Devam tek birincil
 * eylem: kapının etiketi sarı düğme (kapının altında); açılıştan `HUB_ARM_MS` sonra dokunuşa açık (Enter/Space
 * hemen). Esc = Ana menü. Kayıt değişmez (şema aynı); yalnız satır hafızası (`Save.lines`) yazılır. Karar mantığı
 * `systems/hub-room.ts`.
 */
export class HubScene extends Phaser.Scene {
  private entry: HubEntry = { persona: 'pinar', weekEnd: false, win: true };
  private talks = 0;
  private capText?: Phaser.GameObjects.Text;
  private cap?: Phaser.GameObjects.Container;
  private capBox?: Box;
  private capName?: Phaser.GameObjects.Text;
  private capReplyName?: Phaser.GameObjects.Text;
  private capReply?: Phaser.GameObjects.Text;
  private capBust?: Phaser.GameObjects.GameObject;
  /** Hikâye dilimi bağlamı (F4B): ocak günü = son oynanan gün */
  private base!: HubBase;
  private slice = false;
  private visitor: string | null = null;
  /** F4E E4: Murat izinde (kazanılan günün sabit twist'i `away`): tezgâhta otomat + defter */
  private away = false;
  private clueAt = -1;
  private stripDraw?: () => void;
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
    this.capBust = undefined;
    this.stripDraw = undefined;
    this.clueAt = -1;
    const e = this.entry;
    this.base = Save.apply((sv) => ({
      ...(e.mode ? { mode: e.mode } : {}),
      persona: e.persona,
      lastDay: hubLastDay(sv.day, e.win),
      fesih: Number.isFinite(sv.fesih) ? sv.fesih : 0,
      rel: (sv.rel ?? undefined) as Record<string, number> | undefined,
      now: Number.isFinite(sv.runs) ? sv.runs : 0,
    }));
    this.slice = sliceOn(e.mode, e.persona, location.search);
    const last = this.base.lastDay;
    this.visitor = this.slice ? Save.apply((sv) => visitorOf(sv, undefined, last)) : null;
    this.away = muratAway({ slice: this.slice, win: e.win, mode: e.mode, persona: e.persona, lastDay: last });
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
    const here = muratHere(e.persona) && !this.away,
      murat = byId.get('murat');
    if (here && murat) {
      const p = A(HUB_MURAT[0], HUB_MURAT[1]);
      root.add(this.add.sprite(p.x, p.y, 'sp', 'murat_0').setOrigin(0).setScale(k));
    }
    if (this.away) {
      // F4E E4 yer tutucu (Artist sonra): Murat'ın yerinde otomat (atlas `pcoffee` ×2), tezgâhta açık defter (`postit`)
      const p = A(HUB_MURAT[0] + 20, HUB_MURAT[1] + 32);
      root.add(
        this.add
          .image(p.x, p.y, 'sp', 'pcoffee_0')
          .setOrigin(0.5, 1)
          .setScale(k * 2),
      );
    }
    if (murat) draw(murat); // tezgâh Murat'ın bacaklarını örter
    if (this.away) {
      const p = A(HUB_MURAT[0] + 26, HUB_MURAT[1] + 4);
      root.add(this.add.image(p.x, p.y, 'sp', 'postit_0').setOrigin(0).setScale(k));
    }
    this.steam(root, A(HUB_STEAM[0], HUB_STEAM[1]), k);
    // F4B: Hikâye dilimi nesneleri (yalnız söyleyecek sözü varsa): Bedo köşesi, gelen geçen, pano ipucu şeridi
    const shown = (o: RoomObj) => {
      if (o.act === 'talk') return here || this.away; // Murat yokken tezgâh = açık defter (E4)
      if (o.act === 'bedo') return this.slice && hubHas(hubCtx(this.base, 'bedo', 'idle'));
      if (o.act === 'visit') return !!this.visitor && hubHas(hubCtx(this.base, this.visitor, 'visit'));
      if (o.act === 'clues') return this.slice && this.weekClues().length > 0;
      return true;
    };
    const sprite = (o: RoomObj, frame: string, anim: string | null, flip: boolean) => {
      const p = A(o.at?.[0] ?? o.rect[0], o.at?.[1] ?? o.rect[1]),
        sp = this.add.sprite(p.x, p.y, 'sp', frame).setScale(k).setFlipX(flip);
      if (anim && this.anims.exists(anim)) sp.play(anim);
      sp.setOrigin(0.5, 1); // `at` = ayak noktası (atlas pivotu oynatınca kökeni değiştirir; kahramanla aynı)
      root.add(sp);
    };
    for (const o of ROOM.objects) {
      if (!shown(o)) continue;
      if (o.act === 'bedo') sprite(o, 'bedo_0', null, false);
      else if (o.act === 'visit' && this.visitor)
        sprite(o, `${this.visitor}_idle_0`, `${this.visitor}_idle`, true); // kahramana (sola) dönük
      else if (o.act === 'clues') root.add(this.clueStrip(o, L));
    }
    const heroAnim = this.anims.exists(`${e.persona}_idle`) ? `${e.persona}_idle` : null;
    if (heroAnim) {
      // ön zemin solu, tezgâha (sağa) dönük; merkez + ayak tabanı
      const p = A(HUB_HERO[0], HUB_HERO[1]);
      root.add(this.add.sprite(p.x, p.y, 'sp', `${heroAnim}_0`).setOrigin(0.5, 1).setScale(k).play(heroAnim));
    }

    // --- nesneler: dokunma kutusu ≥ 44 pt, etiket (düz işlev adı), klavye odağı ---
    const fire = (o: RoomObj) => () => {
      if (o.act === 'talk') return this.away ? this.defter() : this.talk();
      if (o.act === 'leave') return leave();
      if (o.act === 'visit') return this.visit();
      if (o.act === 'bedo') return this.bedoTalk();
      if (o.act === 'clues') return this.clue();
      const ev = roomEvent(o.act, e);
      if (ev) Flow.send(this, ev);
    };
    const leave = () => {
      const ev = roomEvent('leave', e);
      if (ev) Flow.send(this, ev);
    };
    const objs: HubProbe['objects'] = [];
    for (const o of ROOM.objects) {
      if (!shown(o)) continue; // Murat yoksa tezgâh yalnız dekor; dilim nesneleri yalnız sözü varsa
      const hb = objHit(o, L),
        z = this.add.zone(hb.x, hb.y, hb.w, hb.h).setOrigin(0).setInteractive({ useHandCursor: true });
      root.add(z);
      guard.add(z, fire(o));
      focusable(this, z, fire(o), { id: `hub:${o.id}` });
      if (o.act !== 'leave' && o.tag !== 'none') root.add(this.tag(o, L)); // kapının etiketi = Devam düğmesi
      root.add(this.spark(o, L, objs.length));
      objs.push({ id: o.id, act: o.act, hit: hb });
    }

    // --- söz kutusu (büst + ad + satır + cevap; onaylı havuz, ilk söze kadar gizli) ---
    this.caption(L.cap, root);

    // --- Devam: tek birincil eylem = kapının etiketi (kapının altında, sarı); Enter/Space ---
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
    if (here) this.time.delayedCall(260, () => this.talk(true)); // Murat yokken giriş sözü yok
    this.probe = {
      k,
      objects: objs,
      btn: L.btn,
      menu: L.menu,
      line: null,
      reply: null,
      who: null,
      said: [],
      away: this.away,
      week: storyAt(this.base.lastDay).week,
      day: storyAt(this.base.lastDay).day,
      visitor: objs.some((o) => o.id === 'visitor') ? this.visitor : null,
      clues: this.slice ? this.weekClues() : [],
      label,
      created: this.time.now,
      armAt: this.time.now + HUB_ARM_MS,
    };
  }

  /**
   * Tıklanabilirlik ipucu: nesnenin sağ üst köşesinde yanıp sönen küçük parıltı (sanat pikseli, tam sayı ölçek).
   * Nesneler sırayla parlar (aynı anda değil); dekor değil, yalnız dokunulabilen nesnelerde.
   */
  private spark(o: RoomObj, L: ReturnType<typeof roomLayout>, i: number) {
    const k = L.k,
      [x, y, w] = o.rect,
      s = this.add
        .image(L.art.x + (x + w - 3) * k, L.art.y + (y - 1) * k, 'hub_spark')
        .setScale(k)
        .setAlpha(0);
    this.tweens.add({
      targets: s,
      alpha: { from: 0, to: 0.95 },
      duration: 420,
      yoyo: true,
      hold: 120,
      delay: 600 + i * 700,
      repeatDelay: 2200,
      repeat: -1,
    });
    return s;
  }

  /** Semaver buharı: tek piksel (k×k) kareler yükselip söner; sıcak çay ocağı, oyunu etkilemez. */
  private steam(root: Phaser.GameObjects.Container, at: { x: number; y: number }, k: number) {
    const puff = () => {
      const r = this.add
        .rectangle(at.x + Phaser.Math.Between(-1, 1) * k, at.y, k, k, 0xf4ece0, 0.7)
        .setOrigin(0);
      root.add(r);
      this.tweens.add({
        targets: r,
        y: at.y - 9 * k,
        x: r.x + Phaser.Math.Between(-1, 1) * k,
        alpha: 0,
        duration: 1500,
        onComplete: () => r.destroy(),
      });
    };
    this.time.addEvent({ delay: 520, loop: true, callback: puff });
  }

  /**
   * Nesne etiketi: koyu pixel şerit, beyaz yazı; yeri `tagBox` (nesnenin altı/üstü; ziyaretçide başın üstü ya da
   * sanatın altı, bacakları örtmez).
   */
  private tag(o: RoomObj, L: ReturnType<typeof roomLayout>) {
    const t = this.add
        .text(0, 0, this.tagText(o), {
          fontFamily: FONT_BODY,
          fontSize: '13px',
          fontStyle: '800',
          color: COL.ink,
        })
        .setOrigin(0.5),
      b = tagBox(o, L, Math.ceil(t.width) + 14, 22, view(this).height - insets().bottom);
    const bg = this.add.rectangle(0, 0, b.w, b.h, 0x15171c, 0.88).setStrokeStyle(1, 0x5a5270);
    return this.add.container(b.x + b.w / 2, b.y + b.h / 2, [bg, t]);
  }

  /** Etiket: ziyaretçinin adı, Murat yokken tezgâh "Defter", yoksa düz işlev adı. */
  private tagText(o: RoomObj) {
    if (o.act === 'visit' && this.visitor) return speakerName(this.visitor);
    if (o.act === 'talk' && this.away) return speakerName(DEFTER);
    return ROOM_LABEL[o.act];
  }

  /** Söz kutusu (kâğıt): solda konuşanın büstü, sağda ad + satır, altında cevap (Pınar). İlk söze kadar gizli. */
  private caption(b: Box, root: Phaser.GameObjects.Container) {
    const c = this.add.container(0, 0).setVisible(false);
    c.add(frame(this, b.x + b.w / 2, b.y + b.h / 2, b.w, b.h, 'paper'));
    const name = (color: string) =>
      this.add.text(0, 0, '', { fontFamily: FONT_BODY, fontSize: '12px', fontStyle: '800', color });
    const body = () =>
      this.add.text(0, 0, '', {
        fontFamily: FONT_BODY,
        fontSize: '15px',
        color: COL.paperInk,
        lineSpacing: 2,
      });
    this.capName = name('#6a5a3e');
    this.capText = body();
    this.capReplyName = name('#3e5a6a');
    this.capReply = body();
    c.add([this.capName, this.capText, this.capReplyName, this.capReply]);
    root.add(c);
    this.cap = c;
    this.capBox = b;
  }

  /** Büst yuvası: kutu dikey payı yuttukça (F3D) büst büyür (en çok 2×). */
  private bustBox() {
    const b = this.capBox!,
      P = 10,
      bust = Math.min(b.h - P * 2, Math.max(64, Math.min(128, b.h - P * 2 - 24)));
    return { P, bust, by: b.y + Math.max(P, Math.round((b.h - bust) / 2)) };
  }

  /**
   * Sözü göster: konuşan (persona büstü; Bedo saha karesi), satır, varsa aynı dokunuştaki cevap. Kutuya sığmazsa yazı
   * bir boy küçülür.
   */
  private show(who: string, text: string, reply?: { who: string; text: string } | null) {
    const b = this.capBox,
      c = this.cap;
    if (!b || !c || !this.capText || !this.capName || !this.capReply || !this.capReplyName) return;
    const { P, bust, by } = this.bustBox();
    this.capBust?.destroy();
    const img =
      who === 'bedo' || who === DEFTER
        ? (() => {
            const z = Math.max(1, Math.floor(bust / 56));
            return this.add
              .image(
                b.x + P + Math.round((bust - 56 * z) / 2),
                by + Math.round((bust - 56 * z) / 2),
                'sp',
                who === DEFTER ? 'postit_0' : 'bedo_0',
              )
              .setOrigin(0)
              .setScale(who === DEFTER ? z * 7 : z); // defter yer tutucu (8 px) büst yuvasına
          })()
        : bustImage(this, who as PersonaId, b.x + P, by, bust, bust);
    c.add(img);
    this.capBust = img;
    const tx = b.x + P + bust + 10,
      tw = b.w - (tx - b.x) - P,
      lay = (size: number) => {
        for (const t of [this.capText!, this.capReply!]) t.setFontSize(size).setWordWrapWidth(tw);
        this.capName!.setText(speakerName(who)).setPosition(tx, by);
        this.capText!.setText(text).setPosition(tx, by + 18);
        const y2 = this.capText!.y + this.capText!.height + 8;
        this.capReplyName!.setText(reply ? speakerName(reply.who) : '').setPosition(tx, y2);
        this.capReply!.setText(reply?.text ?? '').setPosition(tx, y2 + 16);
        return (reply ? this.capReply!.y + this.capReply!.height : y2) <= b.y + b.h - P;
      };
    if (!lay(15)) lay(13);
    c.setVisible(true);
    if (this.probe) {
      this.probe.line = text;
      this.probe.reply = reply?.text ?? null;
      this.probe.who = who;
    }
  }

  /** Ocak satırını göster: cevap (`then`) aynı dokunuşta, etki (`fx: hint`) panoya; hafıza kaydı. */
  private said(who: string, got: { line: Line; reply: Line | null }) {
    const add = Save.apply((sv) => applyLineFx(sv, got.line.fx));
    Save.write(); // satır hafızası (Save.lines) + pano
    this.show(who, got.line.text, got.reply ? { who: got.reply.who, text: got.reply.text } : null);
    this.probe?.said.push(got.line.id);
    if (add.length) this.stripDraw?.();
  }

  /** Katman tohumlu zar (aynı gün aynı sıra); `hub` eski havuz, `hubln` ocak satırı (eski seçimi kaydırmaz). */
  private rng(layer = 'hub') {
    const sk = Save.seedKey();
    return layerRng(`${layer}${this.talks++}`, this.entry.persona, sk.day, sk.runs);
  }

  /**
   * Gelen geçen (F4B E3): ilk sahne (`once`) + Pınar'ın cevabı; aynı gün tekrarında kısa satır (`again`, `cd`). İlk
   * sahnenin ilişki etkisi takvimdeki `d` (Designer; yoksa ilişki değişmez), günde bir (`applyHub` idempotent).
   */
  private visit() {
    const v = this.visitor;
    if (!v) return;
    const got = hubSay(hubCtx(this.base, v, 'visit'), this.rng('hubln').next());
    if (!got) return;
    const at = storyAt(this.base.lastDay),
      d = HUB.visitors.find((x) => x.who === v && x.week === at.week && x.day === at.day)?.d;
    if (got.line.once && d !== undefined)
      Save.apply((sv) =>
        applyHub(sv, { act: 'coworker', who: v, d }, { story: this.slice, lastDay: this.base.lastDay }),
      );
    this.said(v, got);
  }

  /** Murat yokken tezgâh (F4E E4): açık defter satırı (`who: defter`) + Pınar'ın cevabı; ipucu `h2-sal` (E6). */
  private defter() {
    const got = hubSay(hubCtx(this.base, DEFTER, 'talk'), this.rng('hubln').next());
    if (got) this.said(DEFTER, got);
  }

  /** Bedo köşesi: şarjda tek satır. */
  private bedoTalk() {
    const got = hubSay(hubCtx(this.base, 'bedo', 'idle'), this.rng('hubln').next());
    if (got) this.said('bedo', got);
  }

  private weekClues() {
    return Save.apply((sv) => weekClues(sv, storyAt(this.base.lastDay).week)).filter(
      (c) => clueText(c.id) !== null,
    );
  }

  /** Pano ipucu şeridi (F4B E2): haftanın ipuçları kadar yuva; kazanılan kart sarı, okunmamışı parlar. */
  private clueStrip(o: RoomObj, L: ReturnType<typeof roomLayout>) {
    const k = L.k,
      [x, y, w, h] = o.rect,
      c = this.add.container(L.art.x + x * k, L.art.y + y * k);
    const draw = () => {
      c.removeAll(true);
      const list = this.weekClues(),
        n = Math.max(1, list.length),
        gap = Math.floor((w - 2) / n),
        cw = Math.max(2, gap - 1),
        ch = h - 3;
      const px = (ax: number, ay: number, aw: number, ah: number, col: number, a = 1) =>
        this.add.rectangle(ax * k, ay * k, aw * k, ah * k, col, a).setOrigin(0);
      c.add(px(0, 0, w, h, 0x15171c));
      c.add(px(1, 1, w - 2, h - 2, 0xe9dcc0));
      list.forEach((q, i) => {
        const cx = 1 + i * gap + Math.floor((gap - cw) / 2);
        if (!q.have) return c.add(px(cx, 2, cw, ch, 0xb8a888, 0.6));
        const card = px(cx, 2, cw, ch, q.fresh ? 0xfff3b0 : 0xf2d16b);
        c.add([card, px(cx + Math.floor(cw / 2), 1, 1, 1, 0xc0392b)]);
        if (q.fresh)
          this.tweens.add({
            targets: card,
            alpha: { from: 1, to: 0.45 },
            duration: 520,
            yoyo: true,
            repeat: -1,
          });
      });
      if (this.probe) this.probe.clues = list;
    };
    draw();
    this.stripDraw = draw;
    return c;
  }

  /** Pano notu: kazanılan ipuçlarını sırayla okut (önce okunmamış); okunan karttan parıltı kalkar. */
  private clue() {
    const have = this.weekClues().filter((c) => c.have);
    if (!have.length) return;
    const f = have.findIndex((c) => c.fresh),
      i = f >= 0 ? f : (this.clueAt + 1) % have.length,
      id = have[i].id,
      text = clueText(id);
    this.clueAt = i;
    if (!text) return;
    Save.apply((sv) => readClue(sv, id));
    Save.write();
    this.show(this.entry.persona, text);
    this.stripDraw?.();
  }

  /**
   * Murat konuşur: girişte çay verirken hitap (onaylı `hand` havuzu), dokununca muhabbet (`pickMurat`: fısıltı ya da
   * karşılıklının Murat satırı). Seçim katman tohumlu + kalıcı tazelik (aynı satır günler arası tekrar etmez).
   */
  private talk(first = false) {
    const p = this.entry.persona,
      sk = Save.seedKey(),
      ln = layerRng(`hubln${this.talks}`, p, sk.day, sk.runs).next(),
      rng = this.rng(),
      tags = muratTags({ persona: p, week: Save.weekNo() });
    // F4B E1: ocak satırı (koşullu, `hub` kanalı); girişte yalnız yüksek bant (pri ≥ 5), dokununca gün satırı
    const got = hubSay(hubCtx(this.base, 'murat', 'talk'), ln, first ? HUB_AUTO_PRI : -Infinity);
    if (got) return this.said('murat', got);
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
    if (!text) return;
    Save.write(); // satır hafızası (Save.lines)
    this.show('murat', text);
  }
}
