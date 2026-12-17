import Phaser from 'phaser';
import { focusable } from '../ui/keys';
import { backButton, backBoxOf } from '../ui/back-button';
import { backBottom, backClear } from '../ui/back-box';
import { uiCamera, view } from '../platform/screen';
import { uiInsets as insets } from '../platform/screen';
import {
  BOSSC,
  ED,
  F3_GOALS,
  EVOS,
  GRADE,
  PERKS,
  PERSONA,
  ROSTER,
  SURVIVOR,
  WD,
  careerTitle,
  type AnyPersonaId,
  type GoalCat,
  type PersonaId,
} from '../data';
import { Save, emptyStats, type SaveData } from '../systems/save';
import { achUnseen, at } from '../systems/achievements';
import { ivOn } from '../systems/interview';
import { achBody } from '../ui/ach-ui';
import { clockText, otLines } from '../systems/overtime';
import { CH, CHOICE_LABEL, topTutum, v2On } from '../systems/choices';
import { AXES, activeGifts, giftsOf, nextAt, relOf, signed } from '../systems/rel';
import { HIDDEN, ORDER, isHidden, isPlayable, isUnlocked, unlockGoal } from '../systems/unlocks';
import { ScrollArea } from '../ui/scroll-area';
import {
  GOAL_CATS,
  goalCtxOf,
  goalView,
  goalsOf,
  goalsOn,
  gt,
  markGoalsSeen,
  nextGoals,
  seenEvos,
  syncGoals,
  unseenGoals,
  type GoalCtx,
  type GoalTextKey,
} from '../systems/goals';
import { MUTED2, catBox, chip, goalRow, sealBand } from '../ui/goals-ui';
import { dashRect, recipeIcons, seenView } from '../ui/recipe-row';
import { faz1Text } from '../systems/hints';
import { faz3On, gradeBest, gradeMax, gradeOpen, gradeText } from '../systems/faz3';
import { HERO_COL } from '../ui/heroArt';
import { bustImage } from '../ui/bust-face';
import { COL, FONT_BODY, FONT_PIX, button } from '../ui/theme';
import { layout } from '../platform/layout-host';
import type { SheetGrid } from '../ui/layout';
import { Access } from '../ui/access';
import { keyHintsShown } from '../ui/key-hint-pref';
import { keyHints, type KeyItem } from '../ui/key-hints';
import { Flow } from '../systems/flow-director';
import type { HubEntry } from '../systems/flow-machine';

/**
 * Sicil Dosyası (Cenk 2026-11-30: "istatistik sayfası kuralım"): İK evrakı gibi oyuncu karnesi.
 * Genel sayılar, karakter başına en iyiler ve en çok seçilen özel kart, kilitliler için açılma ilerlemesi
 * (oyuncuya hedef), boss karnesi. Veri Save.data (+ stats; systems/meta.ts recordStats). Başlıktan açılır.
 */
/** R16: Hedefler'e taşınan persona kilitleri (Karne satırı Hedefler'e bağlanır; Mahmut ve İbrahim Karne'de kalır) */
const GOALS_PERSONA = new Set(F3_GOALS.goals.filter((g) => g.cat === 'persona').map((g) => g.unlock.persona));
const PAPER = 0xf4f0e6,
  INK = '#1b1724',
  MUTED = '#6b6478',
  RED = '#d63a52';

const fmtTime = (s: number) => {
  const h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60);
  return h ? `${h} sa ${m} dk` : `${m} dk ${Math.round(s % 60)} sn`;
};
const tabLabel = (k: SicilTab) => (k === 'ach' ? at('tab') : gt(k === 'karne' ? 'karne' : 'tab'));
const fmtSec = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const tl = (n: number) => '₺' + n.toLocaleString('tr-TR');

/** Sicil sekmeleri: Karne hep; Hedefler R16 açıkken; Başarımlar Survivor Mülakat Günü açıkken (Survivor 2) */
export type SicilTab = 'karne' | 'goals' | 'ach';

/** Sahne verisi (R16): açık sekme, açık akordeon, oturumda görülen "YENİ" hedefler (yeniden çizimde korunur) */
export interface SicilData {
  tab?: SicilTab;
  open?: GoalCat | null;
  fresh?: string[];
  /** çay ocağından açıldıysa (F3A) giriş verisi: geri ocağa döner, yeniden çizimde korunur */
  hub?: HubEntry;
  /** T15c: lobi danışmasından açıldı; Geri lobiye döner, yeniden çizimde korunur */
  lobby?: boolean;
}

export class ServiceRecordScene extends Phaser.Scene {
  constructor() {
    super('Sicil');
  }

  create(d: SicilData = {}) {
    uiCamera(this);
    // masaüstü (docs/ux/layout-system.md §6.2): sheet genişliğinde, altta iki sütun; telefon/tablet bugünkü tek kolon
    const sg = layout.current.sheet,
      G = sg && sg.cols === 2 ? sg : null;
    const { width: W, height: H } = view(this),
      sa = insets(),
      cw = G ? G.w : Math.min(420, W - 20),
      left = G ? G.x : W / 2 - cw / 2;
    this.cameras.main.setBackgroundColor(COL.bg);
    const sv = Save.data,
      st = sv.stats ?? emptyStats();
    // R16 Yıllık Hedefler (madde kapalıyken bugünkü tek sayfa): iki sekme KARNE · HEDEFLER
    const q = location.search,
      gOn = goalsOn(q),
      ctx = goalCtxOf(q),
      tabList: SicilTab[] = [
        'karne',
        ...(gOn ? (['goals'] as const) : []),
        ...(ivOn(q) ? (['ach'] as const) : []),
      ],
      tab: SicilTab = d.tab && tabList.includes(d.tab) ? d.tab : 'karne';
    if (gOn && syncGoals(sv, ctx).length) Save.write();
    // sol üst ortak Geri düğmesi (backRow): sayfa düğmenin sağında kalıyorsa (geniş masaüstü) yan yana, değilse altından başlar
    const bb = backBoxOf(),
      top = G
        ? backClear(bb, G.x)
          ? G.top
          : Math.max(G.top, backBottom(bb))
        : backClear(bb, left)
          ? sa.top + 10
          : Math.max(sa.top + 10, backBottom(bb)),
      tabsOn = tabList.length > 1,
      tabH = tabsOn ? 44 : 22;
    if (tabsOn) this.tabs(left, top, cw, tab, d, tabList, sv);
    else {
      // dosya kapağı sekmesi + başlık (sabit, kaydırılmaz)
      this.add.rectangle(left + 14, top, 150, 22, 0xd8cdb2).setOrigin(0);
      this.add.text(left + 24, top + 4, 'PERSONEL SİCİL DOSYASI', {
        fontFamily: FONT_BODY,
        fontSize: '12px',
        fontStyle: '800',
        color: '#5a4a2e',
      });
    }
    const area = new ScrollArea(
      this,
      left,
      top + tabH,
      cw,
      G ? G.btn.y - 16 - top - tabH : H - top - tabH - 70 - sa.bottom,
    );
    const c = area.content;
    const add = <T extends Phaser.GameObjects.GameObject>(o: T) => {
      c.add(o);
      return o;
    };
    const txt = (x: number, y: number, s: string, st: Phaser.Types.GameObjects.Text.TextStyle) =>
      add(this.add.text(x, y, s, { fontFamily: FONT_BODY, color: INK, ...st }));
    const P = 18; // kâğıt iç kenar boşluğu
    let y = 0,
      colX = left + P,
      colW = cw - P * 2;
    const bg = add(this.add.rectangle(left, 0, cw, 10, PAPER).setOrigin(0));
    const back = () =>
      Flow.send(
        this,
        d.hub ? { type: 'back', hub: d.hub } : d.lobby ? { type: 'back', lobby: true } : { type: 'back' },
      );
    if (tab === 'ach') {
      const r = achBody(this, c, left, cw, sv);
      if (r.marked) Save.write();
      bg.setSize(cw, r.h);
      area.setContentHeight(r.h);
      this.backRow(G, W, H, cw, back, [
        [['↑', '↓'], 'Kaydır'],
        [['Esc'], 'Geri'],
      ]);
      return;
    }
    if (tab === 'goals') {
      y = this.goals(area, left, cw, d, ctx, G);
      bg.setSize(cw, y);
      area.setContentHeight(y);
      this.backRow(G, W, H, cw, back, [
        [['↑', '↓', '←', '→'], 'Gez'],
        [['Enter'], 'Seç'],
        [['Esc'], 'Geri'],
      ]);
      return;
    }

    // --- başlık + GİZLİ damgası
    y += 18;
    txt(left + P, y, 'Sicil Dosyası', { fontFamily: FONT_PIX, fontSize: '32px' });
    const stamp = txt(left + cw - P - 6, y + 4, 'GİZLİ', {
      fontSize: '16px',
      fontStyle: '900',
      color: RED,
      padding: { x: 6, y: 2 },
    })
      .setOrigin(1, 0)
      .setAngle(-8);
    add(
      this.add
        .rectangle(stamp.x - stamp.width / 2, stamp.y + stamp.height / 2, stamp.width + 4, stamp.height + 2)
        .setStrokeStyle(2, 0xd63a52)
        .setAngle(-8),
    );
    y += 38;
    // R16: kazanılan mühürler GİZLİ damgasının altında küçük damgalar
    if (gOn) {
      const sb = sealBand(this, sv, left + P, y, cw - P * 2);
      sb.objs.forEach((o) => add(o));
      if (sb.h) y += sb.h + 8;
    }
    y +=
      txt(left + P, y, 'Kartal Yuvası · 24. kat · İnsan Kaynakları. İK her şeyi kaydeder. Sen unutsan da.', {
        fontSize: '12px',
        color: MUTED,
        wordWrap: { width: cw - P * 2 },
      }).height + 14;

    const section = (title: string) => {
      add(this.add.rectangle(colX, y, colW, 1, 0x1b1724, 0.25).setOrigin(0));
      y += 10;
      txt(colX, y, title.toLocaleUpperCase('tr'), {
        fontSize: '12px',
        fontStyle: '900',
        color: MUTED,
      }).setLetterSpacing(1.5);
      y += 22;
    };

    // --- Genel: 2 sütun kutucuk
    section('Genel');
    const tiles: [string, string][] = [
      ['Mesai', String(sv.runs)],
      ['Kazanılan gün', String(sv.wins)],
      ['Fesih', String(sv.fesih)],
      ['Kapatılan ticket', sv.kills.toLocaleString('tr-TR')],
      ['Toplam prim', tl(sv.earned)],
      ['Oynama süresi', fmtTime(st.secs)],
      ['Şu anki seri', `${st.streak} gün`],
      ['En uzun seri', `${st.bestStreak} gün`],
      ['En iyi gün', `${sv.bestKills ?? 0} ticket`],
      ['En yüksek prim', tl(sv.bestPay ?? 0)],
    ];
    // diyalog seçimi (systems/choices.ts): en sık tutum tek satır; nötr ad (tutum cümlesi Narrative onayından sonra)
    if (v2On()) {
      // Faz E: Tutum yerine üç ilişki (−5…+10) ve son açılan hediye (systems/rel.ts)
      const rel = relOf(sv.rel),
        have = giftsOf(sv.gifts),
        V = CH.v2!;
      for (const a of AXES) {
        const got = have
            .map((id) => V.gifts[id])
            .filter((g) => g.axis === a && g.name)
            .sort((x, y) => y.at - x.at)[0],
          cold = activeGifts(rel, have).find((g) => g.axis === a && g.cold),
          nx = nextAt(a, rel[a]);
        tiles.push([
          V.rel.names[a],
          `${signed(rel[a])}${nx != null ? `/${nx}` : ''}${cold?.name ? ` · ${cold.name}` : got?.name ? ` · ${got.name}` : ''}`,
        ]);
      }
    } else {
      const tt = topTutum(sv.tutum);
      if (tt) tiles.push(['Tutum', `${CHOICE_LABEL[tt.ch]} · ${tt.n}`]);
    }
    // Fazla Mesai genel rekoru (systems/overtime.ts recordOt): "23:12 · Pınar"
    const otB = sv.ot?.best;
    if (otB)
      tiles.push([
        otLines('ot.sicil.line')?.[0] ?? 'En geç fazla mesai',
        `${clockText(otB.min)} · ${PERSONA[otB.persona as PersonaId]?.name.split(' ')[0] ?? ''}`,
      ]);
    // Sabahçı rozeti: 09:00'a dayanma sayısı (en üst kademe)
    if (sv.ot?.dawn) tiles.push([otLines('ot.dawn.badge')?.[0] ?? 'Sabahçı', `${sv.ot.dawn} kez · 09:00`]);
    // Faz 3 R20: açık en yüksek Performans Notu (final sonrası; seçim Mesai Kartı'nda)
    const f3 = faz3On(location.search),
      gOpen = f3 ? gradeOpen(sv) : 0;
    if (gOpen) tiles.push(['Performans Notu', `${gOpen}/${gradeMax()}`]);
    // ADR 0022 Mülakat Günü: tamamlanan mülakat + gizli son rozeti (Sizi Ararız devrildi; nötr sistem satırı)
    if (sv.iv?.runs) tiles.push(['Mülakat', `${sv.iv.done}/${sv.iv.runs}`]);
    if (sv.iv?.sizi) tiles.push([SURVIVOR.text.sys.badge, `${sv.iv.sizi} kez`]);
    // masaüstünde (§6.2) kutucuklar tam genişlikte 4 sütun, telefonda 2
    const tc = G ? 4 : 2,
      tw = (colW - 8 * (tc - 1)) / tc;
    tiles.forEach(([k, v], i) => {
      const x = colX + (i % tc) * (tw + 8),
        ty = y + Math.floor(i / tc) * 52;
      add(this.add.rectangle(x, ty, tw, 46, 0xe9e3d6).setOrigin(0));
      txt(x + 10, ty + 6, k, { fontSize: '12px', fontStyle: '800', color: MUTED });
      txt(x + 10, ty + 21, v, { fontFamily: FONT_PIX, fontSize: '16px' });
    });
    y += Math.ceil(tiles.length / tc) * 52 + 12;
    // masaüstü: altta iki sütun; solda Karakterler, sağda Evrimler + Boss karnesi + dipnot
    const colTop = y,
      halfW = G ? Math.floor((colW - 16) / 2) : colW,
      rightX = colX + halfW + 16;
    if (G) colW = halfW;
    let leftEnd = 0;

    // --- Karakterler: portre, en iyiler, en çok seçilen özel kart; kilitliye ilerleme
    section('Karakterler');
    for (const id of ORDER as AnyPersonaId[]) {
      const open = isUnlocked(id, sv),
        playable = isPlayable(id),
        Pd = playable ? PERSONA[id as PersonaId] : undefined,
        R = ROSTER[id as keyof typeof ROSTER],
        name = isHidden(id, sv) ? HIDDEN : (Pd?.lakap ?? R?.lakap ?? id), // gizli persona (FK2)
        ps = st.per[id],
        col = HERO_COL[id as PersonaId] ?? '#a79fbd',
        y0 = y;
      let rowH = 62;
      const rowBg = add(this.add.rectangle(colX, y, colW, rowH, 0xe9e3d6).setOrigin(0)),
        rowBar = add(this.add.rectangle(colX, y, 4, rowH, parseInt(col.slice(1), 16)).setOrigin(0));
      if (playable) {
        // büst portresi (ui/bust-face.ts): kafa + omuz, tam sayı ölçek; kilitliyse siluet
        const img = add(bustImage(this, id, colX + 8, y + 5, 44, 52));
        if (!open) img.setTint(0x2a2438).setAlpha(0.7);
      }
      const x = colX + 60;
      txt(x, y + 6, open ? name : `${name} · 🔒`, { fontSize: '14px', fontStyle: '800' });
      if (open) {
        const line = ps
          ? `${ps.runs} mesai · ${ps.wins} kazanç · en iyi ${ps.bestKills} ticket · ${tl(ps.bestPay)}`
          : 'Henüz mesaiye çıkmadı.';
        const lt = txt(x, y + 25, line, { fontSize: '12px', color: MUTED, wordWrap: { width: colW - 66 } });
        if (ps) {
          const fav = Object.entries(ps.perks).sort((a, b) => b[1] - a[1])[0],
            pk = fav && PERKS[id]?.[fav[0]];
          // unvan ve en çok seçilen özel kart ayrı satırlarda (tek satırda taşıyordu); kutu içeriğe göre uzar
          const t1 = txt(x, Math.max(y + 41, lt.y + lt.height), `Unvan: ${careerTitle(id, ps.bestLv)}`, {
            fontSize: '12px',
            fontStyle: '800',
            wordWrap: { width: colW - 66 },
          });
          let bottom = t1.y + t1.height;
          if (pk) {
            const t2 = txt(x, bottom + 2, `En çok: ${pk.name} ×${fav[1]}`, {
              fontSize: '12px',
              fontStyle: '800',
              color: MUTED,
              wordWrap: { width: colW - 66 },
            });
            bottom = t2.y + t2.height;
          }
          // R20 rozeti: bu personayla zafer alınan en yüksek not (ekip onaylı `grade.badge` + kademe adı)
          const gb = f3 ? gradeBest(sv, id) : 0;
          if (gb) {
            const t3 = txt(
              x,
              bottom + 2,
              `${GRADE.text.badge}: ${gb} · ${gradeText(gb, false)?.name ?? ''}`,
              {
                fontSize: '12px',
                fontStyle: '800',
                color: '#a0642a',
                wordWrap: { width: colW - 66 },
              },
            ).setName(`gradeBadge:${id}`);
            bottom = t3.y + t3.height;
          }
          rowH = Math.max(rowH, bottom - y0 + 8);
        }
      } else if (gOn && GOALS_PERSONA.has(id)) {
        // R16: koşul ve sayaç Hedefler'de (çift yazılmaz); satıra dokun → Hedefler, Persona akordeonu açık
        txt(x, y + 25, gt('karneLink'), { fontSize: '12px', fontStyle: '800', color: MUTED2 });
        const go = () =>
          Flow.refresh(this, {
            tab: 'goals',
            open: 'persona',
            hub: d.hub,
            lobby: d.lobby,
          } satisfies SicilData);
        const z = add(
          this.add.zone(colX, y, colW, rowH).setOrigin(0).setInteractive({ useHandCursor: true }),
        );
        z.on('pointerup', (p: Phaser.Input.Pointer) => area.tapOk(p) && go());
        focusable(this, z, go, { box: rowBg });
      } else {
        // açılma ilerlemesi: hedef ver
        const ug = unlockGoal(id, sv),
          bw = colW - 70;
        txt(x, y + 25, ug.hint, { fontSize: '12px', color: MUTED });
        add(this.add.rectangle(x, y + 44, bw, 8, 0xd2cab8).setOrigin(0));
        add(this.add.rectangle(x, y + 44, Math.max(2, bw * ug.frac), 8, 0x5be0a3).setOrigin(0));
        txt(x + bw, y + 40, ug.text, {
          fontSize: '12px',
          fontStyle: '800',
          color: MUTED,
        }).setOrigin(1, 1);
      }
      rowBg.setSize(colW, rowH);
      rowBar.setSize(4, rowH);
      y += rowH + 6;
    }
    y += 8;
    if (G) {
      leftEnd = y;
      colX = rightX;
      y = colTop;
    }

    // --- Evrimler (R2.4): yalnız keşfedilenler (kayıt `evoSeen`; eski kayıtta boş); kalan tek kesik çizgili satır.
    // Bölüm adı ve kilitli satır onaylı metin (data/hints.json `sicilEvo`: "Onaylı Prosedürler"); onaysızken nötr.
    {
      const found = seenEvos(sv),
        sy = y,
        F1 = faz1Text();
      section(F1.sicilTitle);
      txt(colX + colW, sy + 10, `${found.length}/${EVOS.length}`, {
        fontSize: '12px',
        fontStyle: '900',
        color: RED,
      }).setOrigin(1, 0);
      const iw = colW;
      for (const v of found) {
        add(this.add.rectangle(colX, y, iw, 44, 0xe9e3d6).setOrigin(0));
        const ic = recipeIcons(this, colX + 8, y + 22, seenView(v), 24);
        ic.objs.forEach((o) => add(o));
        const tx = ic.right + 10,
          tw = colX + iw - 8 - tx;
        txt(tx, y + 5, WD[v.to]?.name ?? v.to, { fontSize: '12px', fontStyle: '800' });
        const d = txt(tx, y + 23, v.txt, { fontSize: '12px', color: MUTED });
        if (d.width > tw) {
          let s = v.txt;
          while (s.length > 1 && d.setText(s + '…').width > tw) s = s.slice(0, -1);
        }
        y += 50;
      }
      const rest = EVOS.length - found.length;
      if (rest > 0) {
        add(dashRect(this.add.graphics(), colX, y, iw, 30, 0x6b6478));
        if (F1.sicilLocked)
          txt(colX + iw - 12, y + 8, `+${rest}`, {
            fontSize: '12px',
            fontStyle: '900',
            color: MUTED,
          }).setOrigin(1, 0);
        txt(colX + 12, y + 8, F1.sicilLocked ?? `+${rest} keşfedilmedi`, {
          fontSize: '12px',
          fontStyle: '800',
          color: MUTED,
        });
        y += 36;
      }
      y += 8;
    }

    // --- Boss karnesi
    section('Boss karnesi');
    for (const type of Object.keys(BOSSC)) {
      const b = st.boss[type],
        E = ED[type];
      add(this.add.rectangle(colX, y, colW, 40, 0xe9e3d6).setOrigin(0));
      add(this.add.rectangle(colX, y, 4, 40, parseInt(BOSSC[type].slice(1), 16)).setOrigin(0));
      txt(colX + 12, y + 5, E.name ?? type, { fontSize: '12px', fontStyle: '900', color: INK });
      txt(colX + 12, y + 21, b ? `${b.kills} kez yenildi · en hızlı ${fmtSec(b.best)}` : 'Henüz yenilmedi.', {
        fontSize: '12px',
        color: MUTED,
      });
      if (!b)
        txt(colX + colW - 10, y + 12, 'AÇIK DOSYA', {
          fontSize: '12px',
          fontStyle: '900',
          color: RED,
        }).setOrigin(1, 0);
      y += 46;
    }
    y += 6;
    txt(colX, y, 'Bu belge gizlidir. Fotokopisi çekilmişse muhtemelen Hüseyin çekmiştir.', {
      fontSize: '12px',
      fontStyle: '800',
      color: MUTED,
      wordWrap: { width: colW },
    });
    y += 40;
    if (G) y = Math.max(y, leftEnd);
    bg.height = y;
    bg.setSize(cw, y);
    area.setContentHeight(y);

    // geri
    this.backRow(G, W, H, cw, back, [
      [['↑', '↓'], 'Kaydır'],
      [['Tab'], 'Gez'],
      [['Esc'], 'Geri'],
    ]);
    area.bindKeys(); // PC: oklarla kaydır
  }

  /**
   * Geri: sol üstte ortak düğme (ui/back-button.ts, T31) + alt satırda aynı iş: telefonda tam genişlik "‹ Geri" (46);
   * masaüstünde sağ sütunun altında 44 + solda tuş ipuçları (fare, Ayarlar "Tuş ipuçları" Kapalı değilse). Esc geri.
   */
  private backRow(G: SheetGrid | null, W: number, H: number, cw: number, back: () => void, keys: KeyItem[]) {
    if (!G) button(this, W / 2, H - insets().bottom - 36, cw, 46, '‹ Geri', back, false);
    else {
      const b = G.btn;
      button(this, b.x + b.w / 2, b.y + b.h / 2, b.w, b.h, '‹ Geri', back, false);
      if (G.keys && keyHintsShown(Access.keyHints, 'menu', Save.data.runs ?? 0))
        keyHints(this, keys, G.keys.x, G.keys.y, 'left');
    }
    backButton(this, back); // sol üst ortak Geri + PC: Esc
  }

  /**
   * R16 sekme şeridi (UX §1): 44 px, iki eşit sekme, 2 px ara. Etkin kâğıt rengi, etkin olmayan kraft. HEDEFLER'de
   * `bitti/toplam` çipi; KARNE etkinken görülmemiş biten hedef varsa kırmızı `+N`. ←/→ ile gezilir, Enter açar.
   */
  private tabs(
    left: number,
    top: number,
    cw: number,
    tab: SicilTab,
    d: SicilData,
    list: SicilTab[],
    sv: SaveData,
  ) {
    const n = list.length,
      tw = (cw - 2 * (n - 1)) / n,
      done = goalsOf(sv)?.done.length ?? 0,
      unseen = unseenGoals(sv);
    list.forEach((k, i) => {
      const on = k === tab,
        x = left + i * (tw + 2),
        r = this.add
          .rectangle(x, top, tw, 44, on ? PAPER : 0xd8cdb2)
          .setOrigin(0)
          .setName(`tab:${k}`);
      const label = this.add
        .text(x + tw / 2, top + 22, tabLabel(k).toLocaleUpperCase('tr'), {
          fontFamily: FONT_BODY,
          // üç sekmede (Başarımlar) dar telefonda "HEDEFLER 11/25" sekme sınırına taşıyordu
          fontSize: n > 2 ? '12px' : '13px',
          fontStyle: '900',
          color: on ? INK : '#4d3f27',
        })
        .setOrigin(0.5)
        .setLetterSpacing(n > 2 ? 0.5 : 1.5);
      if (k === 'ach') {
        const un = achUnseen(sv).length;
        if (un && tab !== 'ach') {
          const c = chip(this, 0, top + 22, `+${un}`, '#d63a52').setOrigin(0, 0.5),
            wAll = label.width + 6 + c.width;
          label.setX(x + tw / 2 - wAll / 2 + label.width / 2);
          c.setX(label.x + label.width / 2 + 6);
        }
      }
      if (k === 'goals') {
        const c = chip(this, 0, top + 22, `${done}/${F3_GOALS.goals.length}`).setOrigin(0, 0.5),
          extra =
            tab === 'karne' && unseen
              ? chip(this, 0, top + 22, `+${unseen}`, '#d63a52').setOrigin(0, 0.5)
              : null,
          wAll = label.width + 8 + c.width + (extra ? 4 + extra.width : 0);
        label.setX(x + tw / 2 - wAll / 2 + label.width / 2);
        c.setX(label.x + label.width / 2 + 8);
        extra?.setX(c.x + c.width + 4);
      }
      if (!on) {
        const go = () =>
          Flow.refresh(this, {
            tab: k,
            open: d.open ?? null,
            hub: d.hub,
            lobby: d.lobby,
          } satisfies SicilData);
        r.setInteractive({ useHandCursor: true }).on('pointerup', go);
        focusable(this, r, go);
      } else focusable(this, r, () => {});
    });
  }

  /**
   * R16 Hedefler gövdesi (UX §1): başlık + `bitti/toplam`, alt satır, "Sıradaki 3" (bilgi, dokunulmaz), 6 kategori
   * akordeonu (tek açık; başlık 44 px, ↑/↓ ile gezilir, Enter/dokunuş aç-kapa). Satır hâlleri `ui/goals-ui.ts goalRow`.
   * Sekmeye girince görülmemiş bitenler "YENİ" çipiyle bir kez görünür, sonra görülmüş sayılır (+N sıfırlanır).
   */
  private goals(
    area: ScrollArea,
    left: number,
    cw: number,
    d: SicilData,
    ctx: GoalCtx,
    G: SheetGrid | null = null,
  ) {
    const sv = Save.data,
      c = area.content,
      P = 18,
      iw = cw - P * 2,
      all = F3_GOALS.goals;
    // YENİ çipi: bu oturumda ilk girişte görülmemiş olanlar (yeniden çizimde scene verisinden)
    const fresh = new Set(
      d.fresh ??
        all
          .map((g) => g.id)
          .filter(
            (id) =>
              goalView(
                sv,
                all.find((g) => g.id === id)!,
                ctx,
              ).fresh,
          ),
    );
    if (markGoalsSeen(sv)) Save.write();
    const add = <T extends Phaser.GameObjects.GameObject>(o: T) => {
      c.add(o);
      return o;
    };
    const txt = (x: number, y: number, s: string, st: Phaser.Types.GameObjects.Text.TextStyle) =>
      add(this.add.text(x, y, s, { fontFamily: FONT_BODY, color: INK, ...st }));
    const views = all.map((g) => goalView(sv, g, ctx)),
      doneN = views.filter((v) => v.done).length,
      next = nextGoals(sv, ctx, 3),
      nearIds = new Set(next.map((v) => v.def.id));
    let y = 18;
    txt(left + P, y, 'Hedefler', { fontFamily: FONT_PIX, fontSize: '32px' }).setName('goalsTitle');
    txt(left + cw - P, y + 6, `${doneN}/${all.length}`, { fontFamily: FONT_PIX, fontSize: '24px' }).setOrigin(
      1,
      0,
    );
    y += 40;
    y +=
      txt(left + P, y, gt('sub'), { fontSize: '12px', color: MUTED2, wordWrap: { width: iw } }).height + 12;
    const label = (s: string, x = left + P) => {
      txt(x, y, s.toLocaleUpperCase('tr'), {
        fontSize: '12px',
        fontStyle: '900',
        color: MUTED2,
      }).setLetterSpacing(1.5);
      y += 20;
    };
    // masaüstü (§6.2): solda Sıradaki + kategori listesi, sağda seçili kategorinin hedefleri (hep biri seçili)
    const colW = G ? Math.floor((iw - 16) / 2) : iw,
      lx = left + P,
      rx = lx + colW + 16,
      colTop = y;
    const firstCat = GOAL_CATS.find((k) => views.some((v) => v.def.cat === k)) ?? null;
    const open = d.open ?? (G ? (next[0]?.def.cat ?? firstCat) : null);
    if (next.length) {
      label(gt('next'));
      for (const v of next) {
        const r = goalRow(this, lx, y, colW, v, { near: false });
        r.objs.forEach((o) => add(o));
        y += r.h + 6;
      }
      y += 8;
    }
    label(gt('all'));
    let openY: [number, number] | null = null;
    const rows = (vs: typeof views, x: number, w: number) => {
      for (const v of vs) {
        const r = goalRow(this, x, y, w, v, {
          near: nearIds.has(v.def.id),
          fresh: fresh.has(v.def.id),
        });
        r.objs.forEach((o) => add(o));
        y += r.h + 6;
      }
    };
    for (const cat of GOAL_CATS) {
      const vs = views.filter((v) => v.def.cat === cat);
      if (!vs.length) continue;
      const on = open === cat,
        y0 = y,
        hb = add(this.add.rectangle(lx, y, colW, 44, 0xe9e3d6).setOrigin(0).setName(`acc:${cat}`));
      if (on)
        add(
          this.add
            .rectangle(lx + 1, y + 1, colW - 2, 42)
            .setOrigin(0)
            .setStrokeStyle(2, 0x1b1724),
        );
      add(catBox(this, cat, lx + 7, y + 7, 30));
      txt(lx + 46, y + 13, gt(`cat.${cat}` as GoalTextKey), { fontSize: '14px', fontStyle: '800' });
      txt(lx + colW - 30, y + 14, `${vs.filter((v) => v.done).length}/${vs.length}`, {
        fontSize: '12px',
        fontStyle: '800',
      }).setOrigin(1, 0);
      txt(lx + colW - 12, y + 12, on && !G ? '▾' : '▸', { fontSize: '14px', fontStyle: '900' }).setOrigin(
        1,
        0,
      );
      // telefon: akordeon aç/kapa; masaüstü: sağ sütunda göster (seçili olana basmak bir şey yapmaz)
      const toggle = () => {
        if (G && on) return;
        Flow.refresh(this, {
          tab: 'goals',
          open: on ? null : cat,
          fresh: [...fresh],
          hub: d.hub,
          lobby: d.lobby,
        } satisfies SicilData);
      };
      hb.setInteractive({ useHandCursor: true }).on(
        'pointerup',
        (p: Phaser.Input.Pointer) => area.tapOk(p) && toggle(),
      );
      focusable(this, hb, toggle, { id: `acc:${cat}`, onFocus: () => area.reveal(y0, y0 + 44) });
      y += 48;
      if (on && !G) {
        rows(vs, lx + 8, iw - 8);
        openY = [y0, y];
        y += 4;
      }
    }
    if (G && open) {
      const leftEnd = y;
      y = colTop;
      label(gt(`cat.${open}` as GoalTextKey), rx);
      rows(
        views.filter((v) => v.def.cat === open),
        rx,
        colW,
      );
      y = Math.max(y, leftEnd);
    }
    y += 16;
    if (openY) {
      const [a, b] = openY;
      this.time.delayedCall(0, () => area.reveal(a, Math.min(b, a + area.h - 16), 0));
    }
    return y;
  }
}
