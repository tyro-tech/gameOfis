import Phaser from 'phaser';
import { onBack } from '../ui/keys';
import { uiCamera, view } from '../platform/screen';
import { insets } from '../platform/safearea';
import {
  BOSSC,
  ED,
  EVOS,
  GRADE,
  PERKS,
  PERSONA,
  ROSTER,
  WD,
  careerTitle,
  type AnyPersonaId,
  type PersonaId,
} from '../data';
import { Save, emptyStats } from '../systems/save';
import { clockText, otLines } from '../systems/overtime';
import { CHOICE_LABEL, topTutum } from '../systems/choices';
import { ORDER, UNLOCK, isPlayable, isUnlocked } from '../systems/unlocks';
import { ScrollArea } from '../ui/scroll-area';
import { seenEvos } from '../systems/goals';
import { dashRect, recipeIcons, seenView } from '../ui/recipe-row';
import { faz1Text } from '../systems/hints';
import { faz3On, gradeBest, gradeMax, gradeOpen, gradeText } from '../systems/faz3';
import { HERO_COL } from '../ui/heroArt';
import { bustImage } from '../ui/bust-face';
import { COL, FONT_BODY, FONT_PIX, button } from '../ui/theme';

/**
 * Sicil Dosyası (Cenk 2026-11-30: "istatistik sayfası kuralım"): İK evrakı gibi oyuncu karnesi.
 * Genel sayılar, karakter başına en iyiler ve en çok seçilen özel kart, kilitliler için açılma ilerlemesi
 * (oyuncuya hedef), boss karnesi. Veri Save.data (+ stats; systems/meta.ts recordStats). Başlıktan açılır.
 */
const PAPER = 0xf4f0e6,
  INK = '#1b1724',
  MUTED = '#6b6478',
  RED = '#d63a52';

const fmtTime = (s: number) => {
  const h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60);
  return h ? `${h} sa ${m} dk` : `${m} dk ${Math.round(s % 60)} sn`;
};
const fmtSec = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const tl = (n: number) => '₺' + n.toLocaleString('tr-TR');

export class ServiceRecordScene extends Phaser.Scene {
  constructor() {
    super('Sicil');
  }

  create() {
    uiCamera(this);
    const { width: W, height: H } = view(this),
      sa = insets(),
      cw = Math.min(420, W - 20),
      left = W / 2 - cw / 2;
    this.cameras.main.setBackgroundColor(COL.bg);
    const sv = Save.data,
      st = sv.stats ?? emptyStats();

    // dosya kapağı sekmesi + başlık (sabit, kaydırılmaz)
    const top = sa.top + 10;
    this.add.rectangle(left + 14, top, 150, 22, 0xd8cdb2).setOrigin(0);
    this.add.text(left + 24, top + 4, 'PERSONEL SİCİL DOSYASI', {
      fontFamily: FONT_BODY,
      fontSize: '12px',
      fontStyle: '800',
      color: '#5a4a2e',
    });
    const area = new ScrollArea(this, left, top + 22, cw, H - top - 22 - 70 - sa.bottom);
    const c = area.content;
    const add = <T extends Phaser.GameObjects.GameObject>(o: T) => {
      c.add(o);
      return o;
    };
    const txt = (x: number, y: number, s: string, st: Phaser.Types.GameObjects.Text.TextStyle) =>
      add(this.add.text(x, y, s, { fontFamily: FONT_BODY, color: INK, ...st }));
    const P = 18; // kâğıt iç kenar boşluğu
    let y = 0;
    const bg = add(this.add.rectangle(left, 0, cw, 10, PAPER).setOrigin(0));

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
    y +=
      txt(left + P, y, 'Kartal Yuvası · 24. kat · İnsan Kaynakları. İK her şeyi kaydeder. Sen unutsan da.', {
        fontSize: '12px',
        color: MUTED,
        wordWrap: { width: cw - P * 2 },
      }).height + 14;

    const section = (title: string) => {
      add(this.add.rectangle(left + P, y, cw - P * 2, 1, 0x1b1724, 0.25).setOrigin(0));
      y += 10;
      txt(left + P, y, title.toLocaleUpperCase('tr'), {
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
    const tt = topTutum(sv.tutum);
    if (tt) tiles.push(['Tutum', `${CHOICE_LABEL[tt.ch]} · ${tt.n}`]);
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
    const tw = (cw - P * 2 - 8) / 2;
    tiles.forEach(([k, v], i) => {
      const x = left + P + (i % 2) * (tw + 8),
        ty = y + Math.floor(i / 2) * 52;
      add(this.add.rectangle(x, ty, tw, 46, 0xe9e3d6).setOrigin(0));
      txt(x + 10, ty + 6, k, { fontSize: '12px', fontStyle: '800', color: MUTED });
      txt(x + 10, ty + 21, v, { fontFamily: FONT_PIX, fontSize: '16px' });
    });
    y += Math.ceil(tiles.length / 2) * 52 + 12;

    // --- Karakterler: portre, en iyiler, en çok seçilen özel kart; kilitliye ilerleme
    section('Karakterler');
    for (const id of ORDER as AnyPersonaId[]) {
      const open = isUnlocked(id, sv),
        playable = isPlayable(id),
        Pd = playable ? PERSONA[id as PersonaId] : undefined,
        R = ROSTER[id as keyof typeof ROSTER],
        name = Pd?.lakap ?? R?.lakap ?? id,
        ps = st.per[id],
        col = HERO_COL[id as PersonaId] ?? '#a79fbd',
        y0 = y;
      let rowH = 62;
      const rowBg = add(this.add.rectangle(left + P, y, cw - P * 2, rowH, 0xe9e3d6).setOrigin(0)),
        rowBar = add(this.add.rectangle(left + P, y, 4, rowH, parseInt(col.slice(1), 16)).setOrigin(0));
      if (playable) {
        // büst portresi (ui/bust-face.ts): kafa + omuz, tam sayı ölçek; kilitliyse siluet
        const img = add(bustImage(this, id, left + P + 8, y + 5, 44, 52));
        if (!open) img.setTint(0x2a2438).setAlpha(0.7);
      }
      const x = left + P + 60;
      txt(x, y + 6, open ? name : `${name} · 🔒`, { fontSize: '14px', fontStyle: '800' });
      if (open) {
        const line = ps
          ? `${ps.runs} mesai · ${ps.wins} kazanç · en iyi ${ps.bestKills} ticket · ${tl(ps.bestPay)}`
          : 'Henüz mesaiye çıkmadı.';
        txt(x, y + 25, line, { fontSize: '12px', color: MUTED, wordWrap: { width: cw - P * 2 - 66 } });
        if (ps) {
          const fav = Object.entries(ps.perks).sort((a, b) => b[1] - a[1])[0],
            pk = fav && PERKS[id]?.[fav[0]];
          // unvan ve en çok seçilen özel kart ayrı satırlarda (tek satırda taşıyordu); kutu içeriğe göre uzar
          const t1 = txt(x, y + 41, `Unvan: ${careerTitle(id, ps.bestLv)}`, {
            fontSize: '12px',
            fontStyle: '800',
            wordWrap: { width: cw - P * 2 - 66 },
          });
          let bottom = t1.y + t1.height;
          if (pk) {
            const t2 = txt(x, bottom + 2, `En çok: ${pk.icon} ${pk.name} ×${fav[1]}`, {
              fontSize: '12px',
              fontStyle: '800',
              color: MUTED,
              wordWrap: { width: cw - P * 2 - 66 },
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
                wordWrap: { width: cw - P * 2 - 66 },
              },
            ).setName(`gradeBadge:${id}`);
            bottom = t3.y + t3.height;
          }
          rowH = Math.max(rowH, bottom - y0 + 8);
        }
      } else {
        // açılma ilerlemesi: hedef ver
        const u = UNLOCK[id];
        const have = u ? Math.min(u.have(sv), u.need) : 0,
          need = u?.need ?? 1,
          bw = cw - P * 2 - 70;
        txt(x, y + 25, u?.hint ?? '', { fontSize: '12px', color: MUTED });
        add(this.add.rectangle(x, y + 44, bw, 8, 0xd2cab8).setOrigin(0));
        add(this.add.rectangle(x, y + 44, Math.max(2, (bw * have) / need), 8, 0x5be0a3).setOrigin(0));
        txt(x + bw, y + 40, u?.fmt ? u.fmt(have, sv) : `${have}/${need}`, {
          fontSize: '12px',
          fontStyle: '800',
          color: MUTED,
        }).setOrigin(1, 1);
      }
      rowBg.setSize(cw - P * 2, rowH);
      rowBar.setSize(4, rowH);
      y += rowH + 6;
    }
    y += 8;

    // --- Evrimler (R2.4): yalnız keşfedilenler (kayıt `evoSeen`; eski kayıtta boş); kalan tek kesik çizgili satır.
    // Bölüm adı ve kilitli satır onaylı metin (data/hints.json `sicilEvo`: "Onaylı Prosedürler"); onaysızken nötr.
    {
      const found = seenEvos(sv),
        sy = y,
        F1 = faz1Text();
      section(F1.sicilTitle);
      txt(left + cw - P, sy + 10, `${found.length}/${EVOS.length}`, {
        fontSize: '12px',
        fontStyle: '900',
        color: RED,
      }).setOrigin(1, 0);
      const iw = cw - P * 2;
      for (const v of found) {
        add(this.add.rectangle(left + P, y, iw, 44, 0xe9e3d6).setOrigin(0));
        const ic = recipeIcons(this, left + P + 8, y + 22, seenView(v), 24);
        ic.objs.forEach((o) => add(o));
        const tx = ic.right + 10,
          tw = left + P + iw - 8 - tx;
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
        add(dashRect(this.add.graphics(), left + P, y, iw, 30, 0x6b6478));
        if (F1.sicilLocked)
          txt(left + P + iw - 12, y + 8, `+${rest}`, {
            fontSize: '12px',
            fontStyle: '900',
            color: MUTED,
          }).setOrigin(1, 0);
        txt(left + P + 12, y + 8, F1.sicilLocked ?? `+${rest} keşfedilmedi`, {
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
      add(this.add.rectangle(left + P, y, cw - P * 2, 40, 0xe9e3d6).setOrigin(0));
      add(this.add.rectangle(left + P, y, 4, 40, parseInt(BOSSC[type].slice(1), 16)).setOrigin(0));
      txt(left + P + 12, y + 5, E.name ?? type, { fontSize: '12px', fontStyle: '900', color: INK });
      txt(
        left + P + 12,
        y + 21,
        b ? `${b.kills} kez yenildi · en hızlı ${fmtSec(b.best)}` : 'Henüz yenilmedi.',
        {
          fontSize: '12px',
          color: MUTED,
        },
      );
      if (!b)
        txt(left + cw - P - 10, y + 12, 'AÇIK DOSYA', {
          fontSize: '12px',
          fontStyle: '900',
          color: RED,
        }).setOrigin(1, 0);
      y += 46;
    }
    y += 6;
    txt(left + P, y, 'Bu belge gizlidir. Fotokopisi çekilmişse muhtemelen Hüseyin çekmiştir.', {
      fontSize: '12px',
      fontStyle: '800',
      color: MUTED,
      wordWrap: { width: cw - P * 2 },
    });
    y += 40;
    bg.height = y;
    bg.setSize(cw, y);
    area.setContentHeight(y);

    // geri
    button(this, W / 2, H - sa.bottom - 36, cw, 46, '‹ Geri', () => this.scene.start('Title'), false);
    area.bindKeys(); // PC: oklarla kaydır
    onBack(this, () => this.scene.start('Title')); // PC: Esc
  }
}
