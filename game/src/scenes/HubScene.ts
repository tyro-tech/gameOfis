import Phaser from 'phaser';
import {
  HUB_MURAT_COUNTER_ROW,
  HUB_OUT,
  type HubAnim,
  type HubStation,
  type HubStationId,
  type Pt,
  hubRoomPixels,
} from '../art/hub-room-art';
import { heroTex } from '../art/hero-look';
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
  PANO_SLOT,
  PANO_SLOTS,
  ROOM,
  ROOM_LABEL,
  artPt,
  boxOverlap,
  bubbleLanes,
  charArt,
  leaveLabel,
  muratHere,
  objArt,
  objHit,
  placeBubble,
  roomEvent,
  roomLayout,
  sliceOn,
  tagBox,
  type Box,
  type RoomLayout,
  type RoomObj,
} from '../systems/hub-room';
import {
  DEFTER,
  HUB_AUTO_PRI,
  clueText,
  hubCtx,
  hubHas,
  hubNow,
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
import { CHAT_STRIP, CHAT_TAIL, chatRuns, chatTagInk, chatTailAt, type ChatPaint } from '../ui/chat-bubble';
import { HERO_COL } from '../ui/heroArt';
import { HUB_LAYOUT, HUB_ROOM_TEX, addHubRoomTexture, hubFloorDepth, hubRoomTexMs } from '../ui/hub-art';
import { backButton } from '../ui/back-button';
import { focusScope, focusable } from '../ui/keys';
import { TapGuard } from '../ui/tap-guard';
import { KIT, num } from '../ui/kit-ink';
import { desk, panel, tag } from '../ui/kit-parts';
import { COL, FONT_BODY, FONT_PIX, button } from '../ui/theme';
import { balancedWidth } from '../ui/vs-layout';

/** Test kancası (`?test`): nesne kutuları, Devam kutusu, Murat'ın son sözü; mantıksal piksel. */
export interface HubProbe {
  /** sanat düzeni (T32c): `pc` geniş ekran, `phone` dikey */
  form: string;
  k: number;
  objects: { id: string; act: string; hit: Box }[];
  btn: Box;
  /** telefon: alt şeritteki diyalog paneli (PC'de null) */
  panel: Box | null;
  /** ocak dokusunun son kurulum süresi (ms; ilk girişte ölçülür, sonra önbellek) */
  texMs: number;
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
  /** açık konuşma balonları (konuşan, varsa cevap; mantıksal piksel) */
  bubbles: Box[];
  /** istasyon hâlleri (idle / hover / active) */
  states: Record<string, string>;
  label: string;
  created: number;
  armAt: number;
}

type StState = 'idle' | 'hover' | 'active';
/** Sahnedeki istasyon: kare oynatıcı + üstünde mi (fare) / klavye odağında mı / basılı mı. */
interface StView {
  st: HubStation;
  sp: Phaser.GameObjects.Sprite;
  state: StState;
  ptr: boolean;
  busy: boolean;
}
/** Basılı (active) karenin görünme süresi: sahne değiştiren eylem bu kadar sonra gider (ms, oyun saati). */
const PRESS_MS = 160;
/** Konuşan istasyonun active karesinde kalma süresi (ms). */
const TALK_MS = 420;
/** Balon: iç pay (mantıksal px), metin boyu, PC'de en geniş balon. */
const PADX = 14,
  PADY = 10,
  BUB_FONT = 15,
  BUB_MAX_PC = 400,
  CHAT_INK = num(KIT.ink),
  CHAT_PAPER = num(KIT.paper);
/** Ad sekmesi yazısı: balon gövdesiyle aynı aile (piksel yazı 13 px'te ızgaraya oturmuyordu, "B" ile "G" karışıyordu) */
const NAME_FONT = { fontFamily: FONT_BODY, fontSize: '13px', fontStyle: '800' };
/** Konuşanın rengi (balonun şeridi + ad sekmesi): persona rengi; Bedo camgöbeği, defter sarı. */
const speakerCol = (who: string) =>
  HERO_COL[who as PersonaId] ?? (who === 'bedo' ? '#2fd0ff' : who === DEFTER ? '#e3bf55' : '#c9d1de');
const hexN = (h: string) => parseInt(h.slice(1), 16);

/**
 * Çay ocağı (F3A/F3B, ADR 0019 adım 3; T32c sahnesi B "panorama camı", Cenk 2026-12-12): mesai sonu tek durak. Sanat
 * `art/hub-room-art.ts` (T32b; `HUB_LAYOUT` iki form: geniş ekran `pc`, dikey `phone`), tam sayı ölçek, ekrana
 * `ofs + p * k`. İstasyonlar (Murat Bey, Özlük, Pano, Sicil, asansör, Bedo, Timur) idle / hover (fare ya da klavye
 * odağı) / active (basılı) kareleriyle oynar; dokunma kutusu görünen kutudan ≥ 44 pt. Kahraman ve ziyaretçi atlastan,
 * düzenin `hero` / `visitor` ayak noktasında, gölgeli. Söz, konuşanın başındaki balonda (`bubble` noktası); aynı
 * dokunuştaki cevap kahramanın balonunda. Devam tek birincil eylem: asansörün etiketi (sarı düğme, `tag` noktası);
 * açılıştan `HUB_ARM_MS` sonra dokunuşa açık (Enter/Space hemen). Esc = Ana menü. Kayıt değişmez (şema aynı); yalnız
 * satır hafızası (`Save.lines`) yazılır. Karar ve yerleşim mantığı `systems/hub-room.ts`.
 */
export class HubScene extends Phaser.Scene {
  private entry: HubEntry = { persona: 'pinar', weekEnd: false, win: true };
  private talks = 0;
  private L!: RoomLayout;
  private root!: Phaser.GameObjects.Container;
  /** istasyon görünümleri (nesne kimliğiyle; ziyaretçi Timur ise `visitor` → kanepedeki Timur) */
  private views = new Map<string, StView>();
  private bubbles: Phaser.GameObjects.Container[] = [];
  /** klavye odağındaki istasyon (ok/Tab sonrası `focusable.onFocus`), tuş sırası */
  private kbdId: string | null = null;
  private kbdSeq = 0;
  private focusSeq = -1;
  private leaving = false;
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
    this.views = new Map();
    this.bubbles = [];
    this.kbdId = null;
    this.kbdSeq = 0;
    this.focusSeq = -1;
    this.leaving = false;
    this.stripDraw = undefined;
    this.clueAt = -1;
    const e = this.entry;
    this.base = Save.apply((sv) => ({
      ...(e.mode ? { mode: e.mode } : {}),
      persona: e.persona,
      lastDay: hubLastDay(sv.day, e.win),
      fesih: Number.isFinite(sv.fesih) ? sv.fesih : 0,
      rel: (sv.rel ?? undefined) as Record<string, number> | undefined,
      now: hubNow(sv),
    }));
    this.slice = sliceOn(e.mode, e.persona, location.search);
    const last = this.base.lastDay;
    this.visitor = this.slice ? Save.apply((sv) => visitorOf(sv, undefined, last)) : null;
    this.away = muratAway({ slice: this.slice, win: e.win, mode: e.mode, persona: e.persona, lastDay: last });
  }

  create() {
    uiCamera(this);
    const { width: W, height: H } = view(this),
      L = (this.L = roomLayout(W, H, insets())),
      A = HUB_LAYOUT[L.form],
      e = this.entry,
      k = L.k,
      guard = new TapGuard(this, () => this.time.now),
      root = (this.root = this.add.container(0, 0).setDepth(1000));
    this.cameras.main.setBackgroundColor(COL.bg);
    addHubRoomTexture(this);
    const P = (p: Pt) => artPt(L, p);
    // arayüz v3: oda, masanın üstünde duran konturlu bir fotoğraf (sert gölge sağ altta)
    desk(this, W, H).setDepth(-3);
    for (const [d, z] of [
      [6, -2],
      [0, -1],
    ])
      this.add
        .rectangle(L.art.x - 3 + d, L.art.y - 3 + d, L.art.w + 6, L.art.h + 6, num(KIT.ink))
        .setOrigin(0)
        .setDepth(z);

    // --- sanat: katmanlar (arka plan, cam, saat, tezgâh, buhar) + istasyonlar, derinlik sırasıyla ---
    for (const l of A.layers) {
      const p = P(l.at);
      this.add
        .sprite(p.x, p.y, HUB_ROOM_TEX, l.anim.frames[0])
        .setOrigin(0)
        .setScale(k)
        .setDepth(l.depth)
        .play(this.anim(`hub:${L.form}:${l.id}`, l.anim));
    }
    const here = muratHere(e.persona) && !this.away,
      timurVisits = this.visitor === 'timur';
    // görünen istasyonlar: Murat yerindeyse; Bedo yalnız dilimde sözü varsa (bugünkü mantık); Timur oyuncu değilse
    const bedoOn = this.slice && hubHas(hubCtx(this.base, 'bedo', 'idle')),
      cluesOn = this.slice && this.weekClues().length > 0,
      visitOn = !!this.visitor && hubHas(hubCtx(this.base, this.visitor, 'visit'));
    const showSt: Record<HubStationId, boolean> = {
      ozluk: true,
      pano: true, // dilim kapalıyken boş pano (dekor)
      sicil: true,
      elevator: true,
      murat: here,
      bedo: bedoOn,
      timur: e.persona !== 'timur',
    };
    const stView = (id: HubStationId) => {
      const st = A.stations[id],
        p = P(st.at),
        sp = this.add
          .sprite(p.x, p.y, HUB_ROOM_TEX, st.idle.frames[0])
          .setOrigin(0)
          .setScale(k)
          .setFlipX(st.flip)
          .setDepth(st.depth);
      const v: StView = { st, sp, state: 'idle', ptr: false, busy: false };
      this.play(v, 'idle');
      return v;
    };
    const stViews = new Map<HubStationId, StView>();
    for (const id of Object.keys(showSt) as HubStationId[]) if (showSt[id]) stViews.set(id, stView(id));
    this.panoSlots(A.stations.pano);

    if (this.away) {
      // F4E E4 yer tutucu (Artist sonra): Murat'ın yerinde otomat (atlas `pcoffee` ×2), tezgâhta açık defter (`postit`)
      const m = A.stations.murat,
        top = m.at[1] + HUB_MURAT_COUNTER_ROW,
        cx = m.box[0] + Math.floor(m.box[2] / 2),
        p = P([cx, top + 2]);
      this.add
        .image(p.x, p.y, 'sp', 'pcoffee_0')
        .setOrigin(0.5, 1)
        .setScale(k * 2)
        .setDepth(m.depth);
      const q = P([cx + 8, top - 4]);
      this.add.image(q.x, q.y, 'sp', 'postit_0').setOrigin(0).setScale(k).setDepth(60);
    }

    // --- kahraman ve ziyaretçi: atlas karakteri, ayak noktası, gölgeli; ziyaretçi kahramana dönük ---
    this.person(e.persona, A.hero, false);
    if (visitOn && this.visitor && !timurVisits) this.person(this.visitor, A.visitor, true);

    // --- başlık + Ana menü (Esc) ---
    // kapı tabelası: siyah şerit, krem yazı (camın ve duvarın üstünde okunur)
    const tp = L.title.right ? 8 : 12,
      sign = this.add
        .text(L.title.x + (L.title.right ? -tp : tp), L.title.y, 'Çay ocağı', {
          fontFamily: FONT_PIX,
          fontSize: L.title.right ? '16px' : '24px', // telefon: sağ üstte, asansörün yanındaki cama sığar
          color: KIT.paper,
        })
        .setOrigin(L.title.right ? 1 : 0, 0),
      sb = sign.getBounds();
    root.add([
      panel(
        this,
        'strip',
        Math.round(sb.x - tp),
        Math.round(sb.y - 4),
        Math.ceil(sb.width + 2 * tp),
        Math.ceil(sb.height + 8),
      ),
      sign,
    ]);
    // sol üst ortak Geri düğmesi (ui/back-button.ts; hedef adı "Ana menü") + Esc; konum L.menu (hub-room.ts) ile aynı hesap
    root.add(backButton(this, () => Flow.send(this, { type: 'quit' }), 'Ana menü').c);

    // --- nesneler: dokunma kutusu ≥ 44 pt, etiket (düz işlev adı), klavye odağı, hover/active kareleri ---
    const shown = (o: RoomObj) => {
      if (o.act === 'talk') return here || this.away; // Murat yokken tezgâh = açık defter (E4)
      if (o.act === 'bedo') return bedoOn;
      if (o.act === 'visit') return visitOn;
      if (o.act === 'clues') return cluesOn;
      return true;
    };
    const viewOf = (o: RoomObj): StView | null => {
      if (o.station === 'visitor') return timurVisits ? (stViews.get('timur') ?? null) : null;
      return stViews.get(o.station) ?? null;
    };
    const leave = () => this.go(this.views.get('devam') ?? null, roomEvent('leave', e));
    const fire = (o: RoomObj) => () => {
      if (this.leaving) return;
      const v = this.views.get(o.id) ?? null;
      if (o.act === 'leave') return leave();
      if (o.act === 'shop' || o.act === 'record') return this.go(v, roomEvent(o.act, e));
      this.press(v, TALK_MS);
      if (o.act === 'talk') return this.away ? this.defter() : this.talk();
      if (o.act === 'visit') return this.visit();
      if (o.act === 'bedo') return this.bedoTalk();
      if (o.act === 'clues') return this.clue();
    };
    const depthOf = (o: RoomObj) =>
      viewOf(o)?.st.depth ?? (o.station === 'visitor' ? hubFloorDepth(A.visitor[1]) : 0);
    const objs: HubProbe['objects'] = [];
    const list = ROOM.objects.filter(shown).sort((a, b) => depthOf(a) - depthOf(b)); // öndeki üstte (dokunuş)
    for (const o of list) {
      const v = viewOf(o);
      if (v) this.views.set(o.id, v);
      const hb = objHit(o, L, this.visitor),
        z = this.add.zone(hb.x, hb.y, hb.w, hb.h).setOrigin(0).setInteractive({ useHandCursor: true });
      root.add(z);
      guard.add(z, fire(o));
      z.on('pointerover', () => this.hover(o.id, true));
      z.on('pointerout', () => this.hover(o.id, false));
      focusable(this, z, fire(o), {
        id: `hub:${o.id}`,
        onFocus: () => {
          this.focusSeq = this.kbdSeq;
          this.kbd(o.id);
        },
      });
      if (o.act !== 'leave') root.add(this.label(o));
      objs.push({ id: o.id, act: o.act, hit: hb });
    }
    // klavye odağı istasyondan çıkınca (oklar/Tab başka öğeye: Devam, Ana menü) hover söner; dokunuş/fare çerçeveyi gizler
    const kb = this.input.keyboard;
    if (kb) {
      const onKey = (ev: KeyboardEvent) => {
        if (!/^(Arrow|Tab$)/.test(ev.key)) return;
        if (this.focusSeq !== this.kbdSeq) this.kbd(null);
        this.kbdSeq++;
      };
      kb.on('keydown', onKey);
      this.events.once('shutdown', () => kb.off('keydown', onKey));
    }
    this.input.on('pointerdown', () => this.kbd(null));
    list.forEach(
      (o, i) => o.act !== 'leave' && root.add(this.spark(objArt(o, L.form, this.visitor).spark, i)),
    );

    // --- Devam: tek birincil eylem = asansörün etiketi (sarı); Enter/Space; üstüne gelince asansör kapısı aralanır ---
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
    const bg = main.list[0];
    bg?.on('pointerover', () => this.hover('devam', true));
    bg?.on('pointerout', () => this.hover('devam', false));
    focusScope(this, root, main, true); // PC: açılışta odak Devam'da

    this.cameras.main.fadeIn(160, 41, 35, 58);
    if (here) this.time.delayedCall(260, () => this.talk(true)); // Murat yokken giriş sözü yok
    this.probe = {
      form: L.form,
      k,
      objects: objs,
      btn: L.btn,
      panel: L.panel,
      texMs: hubRoomTexMs,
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
      bubbles: [],
      states: {},
      label,
      created: this.time.now,
      armAt: this.time.now + HUB_ARM_MS,
    };
    this.syncStates();
  }

  /** Sanat karelerinden Phaser animasyonu (oyun geneli, bir kez). */
  private anim(key: string, a: HubAnim) {
    if (!this.anims.exists(key))
      this.anims.create({
        key,
        frames: a.frames.map((frame) => ({ key: HUB_ROOM_TEX, frame })),
        frameRate: a.fps,
        repeat: a.loop ? -1 : 0,
      });
    return key;
  }

  private play(v: StView, s: StState) {
    v.state = s;
    v.sp.play(this.anim(`hub:${this.L.form}:${v.st.id}:${s}`, v.st[s]));
    this.syncStates();
  }
  /** idle ↔ hover: fare üstünde ya da klavye odağında; basılıyken (active) dokunulmaz. */
  private refresh(v: StView | undefined | null, id?: string) {
    if (!v || v.busy || !v.sp.active) return;
    const want: StState = v.ptr || (id !== undefined && this.kbdId === id) ? 'hover' : 'idle';
    if (want !== v.state) this.play(v, want);
  }
  private hover(id: string, on: boolean) {
    const v = this.views.get(id);
    if (!v) return;
    v.ptr = on;
    this.refresh(v, id);
  }
  private kbd(id: string | null) {
    if (this.kbdId === id) return;
    const old = this.kbdId;
    this.kbdId = id;
    if (old) this.refresh(this.views.get(old), old);
    if (id) this.refresh(this.views.get(id), id);
  }
  /** Basılı karesi (`ms` sonra idle/hover'a döner). */
  private press(v: StView | null, ms: number) {
    if (!v || !v.sp.active) return;
    v.busy = false;
    this.play(v, 'active');
    v.busy = true;
    this.time.delayedCall(ms, () => {
      v.busy = false;
      const id = [...this.views].find(([, x]) => x === v)?.[0];
      this.refresh(v, id);
      if (v.state === 'active') this.play(v, 'idle');
    });
  }
  /** Sahne değiştiren eylem: önce basılı karesi (kapı aralanır, çekmece açılır), kısa süre sonra olay; çift dokunuş yok. */
  private go(v: StView | null, ev: ReturnType<typeof roomEvent>) {
    if (this.leaving || !ev) return;
    this.leaving = true;
    this.press(v, PRESS_MS * 4);
    this.time.delayedCall(PRESS_MS, () => Flow.send(this, ev));
  }
  private syncStates() {
    if (!this.probe) return;
    this.probe.states = Object.fromEntries([...this.views].map(([id, v]) => [id, v.state]));
  }

  /** Karakter ayak noktasında (köken karenin çapası; atlas ya da art/hero-look.ts), altında yumuşak zemin gölgesi; `flip` sola dönük. */
  private person(who: string, foot: Pt, flip: boolean) {
    const anim = `${who}_idle`;
    if (!this.anims.exists(anim)) return;
    const L = this.L,
      k = L.k,
      d = hubFloorDepth(foot[1]),
      p = artPt(L, foot),
      g = this.add.graphics().setDepth(d - 0.5);
    // gölge: 3 satırlık piksel elips (orta satır geniş), zemine koyu yarı saydam
    g.fillStyle(0x0b0910, 0.42);
    for (const [dy, hw] of [
      [-1, 5],
      [0, 7],
      [1, 5],
    ])
      g.fillRect(p.x - hw * k, p.y + dy * k, hw * 2 * k, k);
    this.add
      .sprite(p.x, p.y, heroTex(this, who), `${anim}_0`)
      .setScale(k)
      .setFlipX(flip)
      .setDepth(d)
      .play(anim);
  }

  /**
   * Pano yuvaları (F4B E2): haftanın ipuçları sanattaki 5 yuvanın üstüne (kazanılan kart sarı, okunmamışın köşeleri
   * parlar, boş yuva gri). Dilim kapalıyken pano boş (dekor).
   */
  private panoSlots(st: HubStation) {
    const L = this.L,
      k = L.k,
      g = this.add.graphics().setDepth(st.depth + 0.5);
    let blink = false;
    const D = (c: string) => hexN(c);
    const box = (x: number, y: number, r: [string, string, string]) => {
      const S = PANO_SLOT,
        p = artPt(L, [st.at[0] + x, st.at[1] + y]),
        px = (ax: number, ay: number, w: number, h: number, c: string) =>
          g.fillStyle(D(c), 1).fillRect(p.x + ax * k, p.y + ay * k, w * k, h * k);
      px(0, 0, S, S, HUB_OUT);
      px(1, 1, S - 2, S - 2, r[1]);
      px(1, 1, S - 2, 1, r[2]);
      px(1, 1, 1, S - 2, r[2]);
      px(1, S - 2, S - 2, 1, r[0]);
      px(S - 2, 1, 1, S - 2, r[0]);
      return px;
    };
    const YEL: [string, string, string] = ['#8a6d00', '#e3bf55', '#ffd84d'],
      LAMI: [string, string, string] = ['#a79fbd', '#c9d1de', '#eceef2'];
    const draw = () => {
      g.clear();
      const list = this.slice ? this.weekClues() : [];
      PANO_SLOTS.forEach(([x, y], i) => {
        const q = list[i];
        if (!q?.have) return box(x, y, LAMI);
        const px = box(x, y, YEL);
        if (q.fresh && blink)
          for (const [dx, dy] of [
            [-1, -1],
            [PANO_SLOT, -1],
            [-1, PANO_SLOT],
            [PANO_SLOT, PANO_SLOT],
          ])
            px(dx, dy, 1, 1, '#ffffff');
      });
      if (this.probe) this.probe.clues = list;
    };
    draw();
    this.stripDraw = draw;
    if (this.slice)
      this.time.addEvent({
        delay: 520,
        loop: true,
        callback: () => {
          blink = !blink;
          draw();
        },
      });
  }

  /**
   * Tıklanabilirlik ipucu: nesnenin `spark` noktasında yanıp sönen küçük parıltı (sanat pikseli, tam sayı ölçek).
   * Nesneler sırayla parlar (aynı anda değil); dekor değil, yalnız dokunulabilen nesnelerde.
   */
  private spark(at: Pt, i: number) {
    if (!this.textures.exists('hub_spark')) {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 5;
      const c = cv.getContext('2d')!;
      c.fillStyle = '#fff0a0';
      c.fillRect(2, 0, 1, 5);
      c.fillRect(0, 2, 5, 1);
      c.fillStyle = '#ffffff';
      c.fillRect(2, 2, 1, 1);
      this.textures.addCanvas('hub_spark', cv);
    }
    const p = artPt(this.L, [at[0] - 2, at[1] - 2]),
      s = this.add.image(p.x, p.y, 'hub_spark').setOrigin(0).setScale(this.L.k).setAlpha(0);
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

  /** Nesne etiketi: krem etiket, mürekkep yazı (sarı yalnız Devam'da); nesnenin `tag` noktasında (taşarsa başın üstünde, `tagBox`). */
  private label(o: RoomObj) {
    const t = this.add
        .text(0, 0, this.tagText(o), {
          fontFamily: FONT_BODY,
          fontSize: '13px',
          fontStyle: '800',
          color: KIT.ink,
        })
        .setOrigin(0.5),
      b = tagBox(o, this.L, Math.ceil(t.width) + 14, 22, this.visitor);
    // tam sayı köşe: 9 parçalı zemin yarım piksele düşmesin
    t.setPosition(Math.round(b.w / 2), b.h / 2);
    return this.add.container(b.x, b.y, [tag(this, 0, 0, b.w, b.h, KIT.paper), t]);
  }

  /** Etiket: ziyaretçinin adı, Murat yokken tezgâh "Defter", yoksa düz işlev adı. */
  private tagText(o: RoomObj) {
    if (o.act === 'visit' && this.visitor) return speakerName(this.visitor);
    if (o.act === 'talk' && this.away) return speakerName(DEFTER);
    return ROOM_LABEL[o.act];
  }

  /**
   * Konuşanın balon ucu ve ayağı (sanat pikseli → mantıksal): istasyonun `bubble` noktası (ayak: görünen kutunun altı);
   * persona ve diğerleri kahramanın başı.
   */
  private tipOf(who: string) {
    const L = this.L,
      A = HUB_LAYOUT[L.form],
      vis = ROOM.objects.find((o) => o.act === 'visit'),
      a =
        who === 'murat' || who === DEFTER
          ? A.stations.murat
          : who === 'bedo'
            ? A.stations.bedo
            : who === this.visitor && vis
              ? objArt(vis, L.form, this.visitor)
              : charArt(A.hero),
      p = artPt(L, a.bubble);
    return { x: p.x, y: p.y, foot: artPt(L, [0, a.box[1] + a.box[3]]).y };
  }

  /** Balon alanı: güvenli alan, üst şerit (başlık + Ana menü) hariç. */
  private bubbleArea(): Box {
    const L = this.L,
      top = L.menu.y + L.menu.h + 6;
    return { x: L.safe.x + 6, y: top, w: L.safe.w - 12, h: L.safe.y + L.safe.h - 6 - top };
  }

  /**
   * Konuşma balonu ("kurumsal sohbet", ui/chat-bubble.ts; VS kartıyla aynı dil): kâğıt kart, konuşanın renginde sol
   * şerit + üst kenarda ad sekmesi, kuyruk konuşanın başına. Piksel ızgarası sanat pikseli (`k`), kart sanatın
   * ızgarasına oturur. Metin dengeli kırılır (tek kelime alt satıra düşmez).
   */
  private bubble(
    who: string,
    text: string,
    tip: { x: number; y: number; foot: number },
    lane: Box,
    avoid: Box[] = [],
  ) {
    const L = this.L,
      PX = L.k,
      STRIP_W = (CHAT_STRIP + 1) * PX,
      col = hexN(speakerCol(who)),
      maxW = Math.min(lane.w, L.form === 'pc' ? BUB_MAX_PC : lane.w);
    const name = this.add
        .text(0, 0, speakerName(who), {
          ...NAME_FONT,
          color: chatTagInk(col) ? '#15171c' : '#ffffff',
        })
        .setOrigin(0.5),
      body = this.add.text(0, 0, text, {
        fontFamily: FONT_BODY,
        fontSize: `${BUB_FONT}px`,
        color: COL.paperInk,
        lineSpacing: 2,
      });
    const wrapMax = Math.max(40, maxW - PADX * 2 - STRIP_W - PX * 2),
      lines = (w: number) => (body.setWordWrapWidth(w, false), body.getWrappedText(text).length);
    body.setWordWrapWidth(balancedWidth(lines, wrapMax, wrapMax * 0.45), false);
    const tw = Math.ceil((name.width + 10) / PX),
      th = Math.ceil(name.height / PX) + 2, // yazı + üst/alt kontur (k = 4'te kontur yazıyı yemesin)
      over = Math.round(th * 0.6) * PX, // ad sekmesinin kartın üstüne taşan kısmı
      wL = Math.max(tw + 8, Math.ceil((body.width + PADX * 2 + STRIP_W) / PX)),
      hL = Math.ceil((body.height + PADY * 2 + over / 2) / PX),
      w = wL * PX,
      h = hL * PX,
      gap = (CHAT_TAIL + 1) * PX,
      area = { ...lane, y: lane.y + over, h: lane.h - over },
      // Devam örtülmez; ad sekmesi kartın üstüne taştığı için engel o kadar aşağı uzatılır
      b = placeBubble(
        tip,
        w,
        h,
        area,
        gap,
        [L.btn, ...avoid].map((o) => ({ ...o, h: o.h + over })),
        tip.foot + over,
      ),
      // sanat ızgarasına oturt (alan içinde kalarak)
      snap = (v: number, o: number, lo: number, hi: number) =>
        Math.max(lo, Math.min(hi, o + Math.round((v - o) / PX) * PX)),
      x = snap(b.x, L.art.x, area.x, area.x + area.w - w),
      y = snap(b.y, L.art.y, area.y, area.y + area.h - h),
      card = { w: wL, h: hL, tail: b.down ? ('down' as const) : ('up' as const), at: 0, strip: true };
    card.at = chatTailAt(card, { x: (tip.x - x) / PX, y: (tip.y - y) / PX });
    const g = this.add.graphics(),
      paint = (p: ChatPaint, c: number, fill: number) =>
        p === 'ink' || p === 'shadow' ? CHAT_INK : p === 'strip' ? c : fill;
    for (const r of chatRuns(card))
      g.fillStyle(paint(r.paint, col, CHAT_PAPER), 1).fillRect(x + r.x * PX, y + r.y * PX, r.w * PX, PX);
    const tg = this.add.graphics(),
      tx = x + 4 * PX,
      ty = y - over;
    for (const r of chatRuns({ w: tw, h: th, tail: null, at: 0, strip: false }))
      tg.fillStyle(paint(r.paint, col, col), 1).fillRect(tx + r.x * PX, ty + r.y * PX, r.w * PX, PX);
    name.setPosition(tx + Math.round((tw * PX) / 2), ty + Math.round((th * PX) / 2));
    body.setPosition(x + STRIP_W + PADX, y + Math.round((h - body.height) / 2 + over / 4));
    const c = this.add.container(0, 0, [g, body, tg, name]).setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, duration: 120 });
    return { c, box: { x, y: ty, w, h: y + h - ty } as Box };
  }

  /** Konuşanın sahnedeki gövdesi + Murat'ın tezgâhı (mantıksal piksel): balon bunları örtmez. */
  private speakerAvoid(who: string): Box[] {
    const L = this.L,
      A = HUB_LAYOUT[L.form],
      P = (r: [number, number, number, number]): Box => ({
        x: L.art.x + r[0] * L.k,
        y: L.art.y + r[1] * L.k,
        w: r[2] * L.k,
        h: r[3] * L.k,
      });
    if (who === 'murat' || who === DEFTER) {
      const m = A.stations.murat,
        c = A.layers.find((l) => l.id === 'counter'),
        g = c ? hubRoomPixels(c.anim.frames[0]) : null,
        top = m.at[1] + HUB_MURAT_COUNTER_ROW,
        out = [P(m.box)];
      if (c && g) out.push(P([c.at[0], top, g.w, c.at[1] + g.h - top])); // tezgâhın önü
      return out;
    }
    if (who === 'bedo') return [P(A.stations.bedo.box)];
    return [];
  }

  /**
   * Sözü göster. PC: konuşanın başında balon, varsa aynı dokunuştaki cevap kahramanın balonunda; iki balon üst üste
   * binerse alan ikiye bölünür. Balon konuşanın gövdesini ve Murat'ın tezgâhını örtmez. Telefon: alt şeritteki ortak
   * diyalog paneli (`dialogPanel`).
   */
  private show(who: string, text: string, reply?: { who: string; text: string } | null) {
    if (!this.L) return;
    for (const b of this.bubbles) b.destroy();
    this.bubbles = [];
    let boxes: Box[];
    if (this.L.panel) {
      const p = this.dialogPanel(who, text, reply ?? null);
      this.root.add(p.c);
      this.bubbles.push(p.c);
      boxes = [p.box];
    } else {
      const area = this.bubbleArea(),
        tipA = this.tipOf(who),
        tipB = reply ? this.tipOf(reply.who === who ? this.entry.persona : reply.who) : null,
        avA = this.speakerAvoid(who);
      let a = this.bubble(who, text, tipA, area, avA),
        b = reply && tipB ? this.bubble(reply.who, reply.text, tipB, area, [a.box, ...avA]) : null;
      if (b && tipB && boxOverlap(a.box, b.box)) {
        a.c.destroy();
        b.c.destroy();
        const [la, lb] = bubbleLanes(tipA, tipB, area, 8);
        a = this.bubble(who, text, tipA, la, avA);
        b = this.bubble(reply!.who, reply!.text, tipB, lb, avA);
      }
      for (const x of [a, b])
        if (x) {
          this.root.add(x.c);
          this.bubbles.push(x.c);
        }
      boxes = [a.box, ...(b ? [b.box] : [])];
    }
    if (this.probe) {
      this.probe.line = text;
      this.probe.reply = reply?.text ?? null;
      this.probe.who = who;
      this.probe.bubbles = boxes;
    }
  }

  /**
   * Telefon diyalog paneli (T32c): alt şeritte, Devam'ın hemen üstünde, tam genişliğe yakın tek kâğıt kart (VS kartıyla
   * aynı dil). Kuyruk konuşana döner (kartın üst kenarından, konuşanın x'ine), ad sekmesi kuyruğun yanında; cevap aynı
   * kartta, kahramanın renginde ad çipiyle. Kart panelin altına oturur; metin sığmazsa yukarı büyür.
   */
  private dialogPanel(who: string, text: string, reply: { who: string; text: string } | null) {
    const L = this.L,
      P = L.panel!,
      PX = L.k,
      STRIP_W = (CHAT_STRIP + 1) * PX,
      col = hexN(speakerCol(who)),
      tip = this.tipOf(who),
      wL = Math.floor(P.w / PX),
      w = wL * PX,
      x = P.x + Math.floor((P.w - w) / 2),
      wrap = w - STRIP_W - PADX * 2 - PX * 2,
      body = (t: string, ww: number) =>
        this.add
          .text(0, 0, t, {
            fontFamily: FONT_BODY,
            fontSize: `${BUB_FONT}px`,
            color: COL.paperInk,
            lineSpacing: 2,
          })
          .setWordWrapWidth(ww, false),
      tagText = (wh: string, c: number) =>
        this.add
          .text(0, 0, speakerName(wh), {
            ...NAME_FONT,
            color: chatTagInk(c) ? '#15171c' : '#ffffff',
          })
          .setOrigin(0.5),
      chip = (t: Phaser.GameObjects.Text, c: number, cx: number, cy: number, cw: number, ch: number) => {
        const g = this.add.graphics();
        for (const r of chatRuns({ w: cw, h: ch, tail: null, at: 0, strip: false }))
          g.fillStyle(r.paint === 'ink' || r.paint === 'shadow' ? CHAT_INK : c, 1).fillRect(
            cx + r.x * PX,
            cy + r.y * PX,
            r.w * PX,
            PX,
          );
        t.setPosition(cx + Math.round((cw * PX) / 2), cy + Math.round((ch * PX) / 2));
        return g;
      };
    const name = tagText(who, col),
      tw = Math.ceil((name.width + 10) / PX),
      th = Math.ceil(name.height / PX) + 2,
      over = Math.round(th * 0.6) * PX,
      line = body(text, wrap);
    // cevap: kahramanın ad çipi + metin (çipin sağında, aynı satırdan)
    let rName: Phaser.GameObjects.Text | null = null,
      rLine: Phaser.GameObjects.Text | null = null,
      rCol = 0,
      rw = 0,
      rh = 0;
    if (reply) {
      rCol = hexN(speakerCol(reply.who));
      rName = tagText(reply.who, rCol);
      rw = Math.ceil((rName.width + 10) / PX);
      rh = Math.ceil(rName.height / PX) + 2;
      rLine = body(reply.text, wrap - rw * PX - 8);
    }
    const RGAP = 6,
      contentH = line.height + (rLine ? RGAP + Math.max(rLine.height, rh * PX) : 0),
      bottom = P.y + P.h,
      minTop = P.y + over, // kart üstü (sekme ve kuyruk panelin içinde kalır)
      hL = Math.max(Math.ceil((bottom - minTop) / PX), Math.ceil((contentH + PADY * 2) / PX) + 1),
      h = hL * PX,
      y = bottom - h,
      card = { w: wL, h: hL, tail: 'up' as const, at: 0, strip: true };
    card.at = chatTailAt(card, { x: (tip.x - x) / PX, y: (tip.y - y) / PX });
    const g = this.add.graphics();
    for (const r of chatRuns(card))
      g.fillStyle(
        r.paint === 'ink' || r.paint === 'shadow' ? CHAT_INK : r.paint === 'strip' ? col : CHAT_PAPER,
        1,
      ).fillRect(x + r.x * PX, y + r.y * PX, r.w * PX, PX);
    // ad sekmesi kuyruğun yanında (kuyruk soldaysa sağında, sağdaysa solunda)
    const tailX = card.at + Math.floor(CHAT_TAIL / 2),
      tx0 = tailX < wL / 2 ? tailX + CHAT_TAIL + 2 : tailX - CHAT_TAIL - 2 - tw,
      tx = x + Math.max(2, Math.min(wL - tw - 2, tx0)) * PX,
      ty = y - over,
      tg = chip(name, col, tx, ty, tw, th);
    const tx1 = x + STRIP_W + PADX,
      ty1 = y + Math.max(PADY + Math.round(over / 3), Math.round((h - contentH) / 2));
    line.setPosition(tx1, ty1);
    const parts: Phaser.GameObjects.GameObject[] = [g, line, tg, name];
    if (rName && rLine) {
      const ry = ty1 + line.height + RGAP,
        rg = chip(
          rName,
          rCol,
          tx1,
          ry + Math.round((rLine.height > rh * PX ? 0 : (rh * PX - rLine.height) / 2) - 1),
          rw,
          rh,
        );
      rLine.setPosition(tx1 + rw * PX + 8, ry + Math.max(0, Math.round((rh * PX - rLine.height) / 2)));
      parts.push(rLine, rg, rName);
    }
    // ok: konuşanın başının üstünde, onun renginde küçük piksel ok (panel sahneden uzak; kim konuşuyor bir bakışta)
    const mk = this.add.graphics(),
      ROWS: [number, number, boolean][] = [
        [0, 7, false],
        [1, 7, false],
        [2, 5, false],
        [3, 3, false],
        [4, 1, false],
        [1, 5, true],
        [2, 3, true],
        [3, 1, true],
      ];
    for (const [ry, rw, fill] of ROWS)
      mk.fillStyle(fill ? col : CHAT_INK, 1).fillRect(
        tip.x - Math.floor(rw / 2) * PX,
        tip.y - (5 - ry) * PX,
        rw * PX,
        PX,
      );
    this.tweens.add({
      targets: mk,
      y: PX,
      duration: 260,
      yoyo: true,
      repeat: -1,
      hold: 120,
      repeatDelay: 120,
    });
    mk.once('destroy', () => this.tweens.killTweensOf(mk));
    parts.push(mk);
    const c = this.add.container(0, 0, parts).setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, duration: 120 });
    return { c, box: { x, y: ty, w, h: bottom - ty } as Box };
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
