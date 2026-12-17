import Phaser from 'phaser';
import { ACH } from '../data';
import { achDone, achHint } from '../systems/achievements';
import {
  ackMigrated,
  buyOffer,
  offerView,
  ot,
  refundAll,
  thousands,
  toggleOffer,
  type OfferRow,
} from '../systems/offer';
import { Save } from '../systems/save';
import { Haptic } from '../platform/haptics';
import { frame } from './frames';
import { BTN_H, DEPTH, GAP, PAD, boxOf, escTo, page, scrollKeys, sheet, type PageHooks } from './lobby-desk';
import { markModal } from './keys';
import { ScrollArea } from './scroll-area';
import { COL, FONT_BODY, FONT_PIX, button } from './theme';

/**
 * Teklif Paketi (Survivor 2. aşama, survivor-mode.md §7.2): lobi danışmasından açılan sayfa. Kalem satırı: ad, işlev,
 * rütbe kutucukları, rütbe başı etki; sağda fiyat + Kabul Et (tam rütbede Askıya Al / Devreye Al). Kilitli kalem açan
 * başarımın ipucunu gösterir. Altta "Tümünü İade Et" (onay penceresiyle; ücretsiz, sınırsız). Şema 12 göçü bandı bir kez
 * (`offer.refund` gösterilince silinir). Metin `offer.json text` (onaylı; yoksa offer.ts NEUTRAL). Model saf
 * `systems/offer.ts offerView`; kayıt `Save.apply` + `Save.write` (mandal: bu dosyada `Save.data` yok).
 * Dokunma hedefleri ≥ 44 pt; satır düğmeleri kaydırmada dokunuş saymaz (`ScrollArea.tapOk`).
 */

/** test kancası */
export interface OfferProbe {
  rows: {
    id: string;
    state: string;
    rank: number;
    off: boolean;
    btn: { x: number; y: number; w: number; h: number } | null;
  }[];
  gold: number;
  band: string | null;
  refund: { x: number; y: number; w: number; h: number } | null;
  confirm: boolean;
  area: { x: number; y: number; w: number; h: number } | null;
}
const BTN_W = 124,
  ROW_GAP = 10;

/** Düğme yazısı sığmazsa küçülür (12 px'e kadar) */
function fit(b: Phaser.GameObjects.Container, w: number) {
  const t = b.list[1] as Phaser.GameObjects.Text;
  for (let f = 16; f > 12 && t.width > w - 12; f--) t.setFontSize(f);
}

export function offerPanel(scene: Phaser.Scene, k: PageHooks) {
  const P = page(scene, k, ot('title'), 560),
    { root } = P,
    inner = P.w - 2 * PAD,
    probe: OfferProbe = { rows: [], gold: 0, band: null, refund: null, confirm: false, area: null };
  k.probe.offer = probe;
  k.probe.open = 'offer';
  // kasa (sağ üst, başlık hizası)
  const goldT = scene.add
    .text(P.x + P.w - PAD, P.y + PAD + 2, '', { fontFamily: FONT_PIX, fontSize: '16px', color: COL.postit })
    .setOrigin(1, 0);
  root.add(goldT);
  let y = P.bodyTop;
  const sub = ot('sub');
  if (sub) {
    const t = scene.add.text(P.x + PAD, y, sub, {
      fontFamily: FONT_BODY,
      fontSize: '13px',
      fontStyle: '700',
      color: COL.muted,
      wordWrap: { width: inner, useAdvancedWrap: true },
    });
    root.add(t);
    y += Math.ceil(t.height) + 8;
  }
  // şema 12 göç bandı: bir kez
  const mig = Save.apply((sv) => offerView(sv, []).migrated);
  if (mig) {
    const line = ot('migrate', mig),
      t = scene.add
        .text(P.x + PAD + 10, y + 8, line, {
          fontFamily: FONT_BODY,
          fontSize: '14px',
          fontStyle: '800',
          color: COL.paperInk,
          wordWrap: { width: inner - 20, useAdvancedWrap: true },
          lineSpacing: 1,
        })
        .setDepth(1),
      h = Math.ceil(t.height) + 16;
    root.add([frame(scene, P.x + PAD + inner / 2, y + h / 2, inner, h, 'paper'), t]);
    probe.band = line;
    y += h + 8;
    Save.apply((sv) => ackMigrated(sv));
    Save.write();
  }
  // altta: Tümünü İade Et (Kapat'ın üstü)
  const refY = P.bodyBot - BTN_H / 2 + 2,
    ref = button(
      scene,
      Math.round(P.x + P.w / 2),
      Math.round(refY),
      inner,
      BTN_H,
      ot('refund'),
      () => confirm(),
      false,
    );
  root.add(ref);
  probe.refund = boxOf(ref, inner, BTN_H);
  const top = y,
    areaH = Math.max(60, refY - BTN_H / 2 - GAP - top);
  let area: ScrollArea | null = null,
    first: Phaser.GameObjects.GameObject | undefined;

  const act = (r: OfferRow) => {
    if (r.state === 'full') {
      Save.apply((sv) => toggleOffer(sv, r.id));
      Haptic.select();
    } else if (r.state === 'buy') {
      const ok = Save.apply((sv) => buyOffer(sv, r.id, achDone(sv)).ok);
      if (!ok) return;
      Haptic.medium();
    } else return;
    Save.write();
    paint();
  };

  const paint = () => {
    const keep = area?.scroll ?? 0;
    area?.destroy();
    const v = Save.apply((sv) => offerView(sv, achDone(sv)));
    goldT.setText(`₺${thousands(v.gold)}`);
    probe.gold = v.gold;
    probe.rows = [];
    ref.setAlpha(v.paid > 0 ? 1 : 0.45);
    area = new ScrollArea(scene, P.x + PAD, top, inner, areaH);
    area.content.setDepth(DEPTH + 1);
    probe.area = { x: P.x + PAD, y: top, w: inner, h: areaH };
    const c = area.content,
      a = area,
      lw = inner - BTN_W - 10;
    let yy = 2;
    first = undefined;
    for (const r of v.rows) {
      const dim = r.state === 'locked' ? 0.5 : 1,
        name = scene.add
          .text(0, yy, r.name, {
            fontFamily: FONT_BODY,
            fontSize: '15px',
            fontStyle: '800',
            color: COL.ink,
            wordWrap: { width: lw, useAdvancedWrap: true },
          })
          .setX(a.x)
          .setAlpha(dim);
      let ly = yy + Math.ceil(name.height) + 2;
      const lockDef = r.lock ? ACH.goals.find((g) => g.id === r.lock) : undefined,
        desc = scene.add
          .text(a.x, ly, lockDef ? achHint(lockDef) : r.desc, {
            fontFamily: FONT_BODY,
            fontSize: '13px',
            fontStyle: '700',
            color: lockDef ? COL.postit : COL.muted,
            wordWrap: { width: lw, useAdvancedWrap: true },
            lineSpacing: 1,
          })
          .setAlpha(lockDef ? 0.85 : 1);
      ly += Math.ceil(desc.height) + 5;
      // rütbe kutucukları + rütbe başı etki
      const pips = scene.add.graphics().setAlpha(dim);
      for (let i = 0; i < r.max; i++) {
        const on = i < r.rank;
        pips.fillStyle(on ? (r.off ? 0x6b6478 : 0x5be0a3) : 0x3a3350, 1).fillRect(a.x + i * 13, ly, 10, 10);
      }
      const per = scene.add
        .text(a.x + r.max * 13 + 6, ly + 5, r.per, {
          fontFamily: FONT_BODY,
          fontSize: '12px',
          fontStyle: '800',
          color: COL.mint,
        })
        .setOrigin(0, 0.5)
        .setAlpha(dim);
      ly += 14;
      c.add([name, desc, pips, per]);
      // sağ sütun: fiyat / durum + düğme
      const rh = Math.max(ly - yy, 22 + BTN_H),
        bx = a.x + inner - BTN_W / 2,
        by = yy + rh - BTN_H / 2;
      // askıdaki kalem: durum yine "Tavan" (soluk), düğme "Devreye Al"; düğme etiketi ("Askıya Al") durum olarak
      // yazılınca kalem askıda değilmiş gibi okunuyordu
      const status =
        r.state === 'locked' ? ot('locked') : r.state === 'full' ? ot('max') : `₺${thousands(r.price ?? 0)}`;
      c.add(
        scene.add
          .text(bx, yy + 2, status, {
            fontFamily: r.state === 'buy' || r.state === 'poor' ? FONT_PIX : FONT_BODY,
            fontSize: r.state === 'buy' || r.state === 'poor' ? '16px' : '12px',
            fontStyle: '800',
            color: r.state === 'poor' ? COL.alarm : r.state === 'locked' || r.off ? COL.muted : COL.postit,
          })
          .setOrigin(0.5, 0),
      );
      let btn: OfferProbe['rows'][number]['btn'] = null;
      if (r.state !== 'locked') {
        const label =
            r.state === 'full' ? (r.off ? ot('on') : ot('off')) : r.state === 'poor' ? ot('poor') : ot('buy'),
          b = button(
            scene,
            Math.round(bx),
            Math.round(by),
            BTN_W,
            BTN_H,
            label,
            ((p?: Phaser.Input.Pointer) => (!p || a.tapOk(p)) && act(r)) as () => void,
            r.state === 'buy',
          );
        fit(b, BTN_W);
        if (r.state === 'poor') b.setAlpha(0.45);
        c.add(b);
        first ??= b.list[0] as Phaser.GameObjects.GameObject;
        btn = { x: Math.round(bx - BTN_W / 2), y: Math.round(top + by - BTN_H / 2), w: BTN_W, h: BTN_H };
      }
      probe.rows.push({ id: r.id, state: r.state, rank: r.rank, off: r.off, btn });
      yy += rh + ROW_GAP;
      c.add(scene.add.rectangle(a.x, yy - ROW_GAP / 2, inner, 1, 0x3a3350, 1).setOrigin(0));
    }
    area.setContentHeight(yy);
    area.fades(0x1e1a2b, DEPTH + 2);
    if (keep) area.scrollTo(keep); // alımdan sonra liste yerinde kalır
  };

  // iade onayı (ikinci pencere; Vazgeç/Esc/karartma kapatır)
  const confirm = () => {
    if (probe.confirm) return;
    const paid = Save.apply((sv) => offerView(sv, []).paid);
    if (paid <= 0) return;
    const w = Math.min(k.W - 40, 380),
      txt = ot('confirm'),
      body = scene.add.text(0, 0, txt, {
        fontFamily: FONT_BODY,
        fontSize: '15px',
        fontStyle: '800',
        color: COL.ink,
        wordWrap: { width: w - 2 * PAD, useAdvancedWrap: true },
        lineSpacing: 2,
      }),
      amt = scene.add.text(0, 0, `₺${thousands(paid)}`, {
        fontFamily: FONT_PIX,
        fontSize: '24px',
        color: COL.mint,
      }),
      h = PAD + Math.ceil(body.height) + 10 + 30 + 14 + BTN_H + PAD,
      S = sheet(scene, k.W, k.H, w, h);
    S.root.setDepth(DEPTH + 10);
    body.setPosition(S.x + PAD, S.y + PAD);
    amt.setPosition(S.x + PAD, S.y + PAD + Math.ceil(body.height) + 8);
    S.root.add([body, amt]);
    probe.confirm = true;
    const bw = Math.floor((w - 2 * PAD - GAP) / 2),
      byy = Math.round(S.y + h - PAD - BTN_H / 2),
      shut = () => {
        if (!S.root.active) return;
        S.root.destroy();
        probe.confirm = false;
      },
      no = button(scene, Math.round(S.x + PAD + bw / 2), byy, bw, BTN_H, ot('no'), shut, false),
      yes = button(
        scene,
        Math.round(S.x + w - PAD - bw / 2),
        byy,
        bw,
        BTN_H,
        ot('yes'),
        () => {
          Save.apply((sv) => refundAll(sv));
          Save.write();
          Haptic.medium();
          shut();
          paint();
        },
        'danger',
      );
    fit(no, bw);
    fit(yes, bw);
    S.root.add([no, yes]);
    (S.root.list[0] as Phaser.GameObjects.Rectangle).on('pointerup', shut);
    escTo(scene, S.root, shut);
    markModal(scene, S.root, no.list[0] as Phaser.GameObjects.GameObject);
  };

  scrollKeys(scene, root, () => area);
  root.once('destroy', () => area?.destroy());
  paint();
  markModal(scene, root, first);
  return root;
}
