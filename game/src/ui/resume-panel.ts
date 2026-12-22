/**
 * Yarıda bırak / devam et ekranları (survivor-mode.md §9.7; metin `approvals/2026-12-18-survivor-stages-3-5.md` §4,
 * CEO onaylı). Başlıkta "Yarım kalan mülakat" paneli (Devam et / Vazgeç → iptal onayı), eski sürüm görüntüsünde ödeme
 * notu, molada "Yarıda bırak" onayı. Kayıt kuralları `systems/run-snap.ts`; bu dosya yalnız çizer ve çağırır.
 */
import Phaser from 'phaser';
import { PERSONA, SURVIVOR, type PersonaId } from '../data';
import { Save } from '../systems/save';
import { cancelSnap, readSnap, resumeOn, snapHour, type RunSnap } from '../systems/run-snap';
import { Flow } from '../systems/flow-director';
import { ivOn } from '../systems/interview';
import { KIT } from './kit-ink';
import { BTN_H, GAP, PAD, boxOf, escTo, sheet } from './lobby-desk';
import { markModal } from './keys';
import { COL, FONT_BODY, FONT_PIX, button } from './theme';
import { view } from '../platform/screen';

/** Onaylı satırlar (approvals §4) + düz işlev etiketleri (onay dosyasında karşılığı olmayan düğmeler). */
export const RESUME_TEXT = {
  head: 'Yarım kalan mülakat',
  info: '{aday} · {kat} · {hh}:00 · Kademe {k}',
  line: "Dosyanız açık. Saat {hh}:00'da durdu.",
  go: 'Devam et',
  no: 'Vazgeç',
  cancelAsk: 'Mülakat iptal edilsin mi? Birikmiş ₺{n} ödenir.',
  /** düz işlev (onay dosyasında düğme adı yok) */
  cancelYes: 'İptal et',
  cancelNo: 'Geri',
  stale: 'Sistem güncellendi, mülakatınız güncellenemedi. ₺{n} hesabınıza geçti.',
  /** düz işlev */
  ok: 'Tamam',
  pauseInfo: 'Son kayıt: {hh}:00',
  pauseBtn: 'Yarıda bırak',
  leaveAsk: "Mülakat {hh}:00'a ertelendi. Mülakatçı bekler. Siz de.",
  leaveYes: 'Bırak',
  leaveNo: 'Vazgeç',
} as const;

const fill = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (m, k) => String(v[k] ?? m));
const hh = (t: number) => String(snapHour(t)).padStart(2, '0');

/** Kat etiketi: mülakat kartı üst satırından ("KAT 24"), yoksa mekân kimliği. */
function floorOf(venue: string): string {
  const top = SURVIVOR.venues?.[venue as keyof typeof SURVIVOR.venues]?.top ?? '';
  return /KAT\s*\d+/i.exec(top)?.[0] ?? venue;
}

/** Bilgi satırı (düz): "Ice Latte Pınar · KAT 24 · 10:00 · Kademe 2". */
export function resumeInfo(s: RunSnap): string {
  const P = PERSONA[s.persona as keyof typeof PERSONA];
  return fill(RESUME_TEXT.info, { aday: P?.lakap ?? s.persona, kat: floorOf(s.venue), hh: hh(s.t), k: s.k });
}

type Box = { x: number; y: number; w: number; h: number };
export interface ResumeProbe {
  kind: 'ok' | 'stale' | 'ask' | null;
  lines: string[];
  go: Box | null;
  no: Box | null;
}

interface Btn {
  label: string;
  primary: boolean | 'danger';
  fn: () => void;
}

/** Ortak kart: başlık + satırlar + alt alta düğmeler (≥ 44 pt). Kök döner (kapatmak için destroy). */
function card(
  scene: Phaser.Scene,
  head: string | null,
  lines: string[],
  btns: Btn[],
  probe: ResumeProbe,
  onEsc: () => void,
): Phaser.GameObjects.Container {
  const { width: W, height: H } = view(scene),
    w = Math.min(W - 32, 360),
    inner = w - PAD * 2,
    texts: Phaser.GameObjects.Text[] = [];
  let hgt = PAD;
  if (head) {
    const t = scene.add.text(0, 0, head, { fontFamily: FONT_PIX, fontSize: '24px', color: COL.paperInk });
    texts.push(t);
    hgt += t.height + GAP;
  }
  for (const [i, s] of lines.entries()) {
    const t = scene.add.text(0, 0, s, {
      fontFamily: FONT_BODY,
      fontSize: i === 0 && head ? '13px' : '15px',
      fontStyle: i === 0 && head ? '800' : 'normal',
      color: i === 0 && head ? KIT.soft : COL.paperInk,
      wordWrap: { width: inner },
      lineSpacing: 3,
    });
    texts.push(t);
    hgt += t.height + GAP;
  }
  hgt += GAP + btns.length * (BTN_H + GAP) + PAD - GAP;
  const sh = sheet(scene, W, H, w, hgt, 'paper');
  let y = sh.y + PAD;
  for (const t of texts) {
    t.setPosition(sh.x + PAD, y);
    y += t.height + GAP;
  }
  sh.root.add(texts);
  y += GAP;
  const made: Phaser.GameObjects.Container[] = [];
  for (const b of btns) {
    const c = button(scene, sh.x + w / 2, y + BTN_H / 2, inner, BTN_H, b.label, b.fn, b.primary);
    made.push(c);
    sh.root.add(c);
    y += BTN_H + GAP;
  }
  probe.lines = [...(head ? [head] : []), ...lines];
  probe.go = made[0] ? boxOf(made[0], inner, BTN_H) : null;
  probe.no = made[1] ? boxOf(made[1], inner, BTN_H) : null;
  markModal(scene, sh.root, made[0]?.list[0] as Phaser.GameObjects.GameObject | undefined);
  escTo(scene, sh.root, onEsc);
  return sh.root;
}

/**
 * Başlık açılışı: kayıtta görüntü varsa panel. Geçerli görüntü → Devam et (`go(snap)`) / Vazgeç (iptal onayı: ödenir,
 * silinir, `changed()`); eski sürüm → hemen ödenir + not. Görüntü yoksa hiçbir şey çizmez, null.
 */
export function resumePanel(
  scene: Phaser.Scene,
  o: { go: (s: RunSnap) => void; changed: () => void; probe: ResumeProbe },
): Phaser.GameObjects.Container | null {
  const r = Save.apply((sv) => readSnap(sv));
  const P = o.probe;
  if (r.kind === 'none') return (P.kind = null);
  if (r.kind === 'stale') {
    const n = Save.apply((sv) => cancelSnap(sv));
    Save.write();
    P.kind = 'stale';
    const root = card(
      scene,
      null,
      [fill(RESUME_TEXT.stale, { n })],
      [{ label: RESUME_TEXT.ok, primary: true, fn: () => close() }],
      P,
      () => close(),
    );
    const close = () => {
      root.destroy();
      P.kind = null;
      o.changed();
    };
    return root;
  }
  const s = r.snap;
  P.kind = 'ok';
  const root = card(
    scene,
    RESUME_TEXT.head,
    [resumeInfo(s), fill(RESUME_TEXT.line, { hh: hh(s.t) })],
    [
      { label: RESUME_TEXT.go, primary: true, fn: () => (root.destroy(), (P.kind = null), o.go(s)) },
      { label: RESUME_TEXT.no, primary: false, fn: () => ask() },
    ],
    P,
    () => ask(),
  );
  const ask = () => {
    if (P.kind === 'ask') return;
    P.kind = 'ask';
    const a = card(
      scene,
      null,
      [fill(RESUME_TEXT.cancelAsk, { n: Math.round(s.pay) })],
      [
        {
          label: RESUME_TEXT.cancelYes,
          primary: 'danger',
          fn: () => {
            Save.apply((sv) => cancelSnap(sv));
            Save.write();
            a.destroy();
            root.destroy();
            P.kind = null;
            o.changed();
          },
        },
        { label: RESUME_TEXT.cancelNo, primary: false, fn: () => back() },
      ],
      P,
      () => back(),
    );
    const back = () => {
      a.destroy();
      P.kind = 'ok';
    };
  };
  return root;
}

/** Mola "Yarıda bırak" onayı: Bırak → `leave()`, Vazgeç / Esc → kapanır (mola kalır). */
export function leaveConfirm(scene: Phaser.Scene, hour: number, leave: () => void, probe: ResumeProbe) {
  probe.kind = 'ask';
  const root = card(
    scene,
    null,
    [fill(RESUME_TEXT.leaveAsk, { hh: String(hour).padStart(2, '0') })],
    [
      {
        label: RESUME_TEXT.leaveYes,
        primary: 'danger',
        fn: () => (root.destroy(), (probe.kind = null), leave()),
      },
      { label: RESUME_TEXT.leaveNo, primary: false, fn: () => back() },
    ],
    probe,
    () => back(),
  );
  const back = () => {
    root.destroy();
    probe.kind = null;
  };
  return root;
}

/**
 * Başlık girişi (tek çağrı): mod açık Mülakat'ta (`modes.json resume`) görüntü varsa panel. `leave(persona)` başlığın
 * çıkış kilidi (false → zaten çıkıyor). Probe `scene.data 'resumeProbe'` (test).
 */
export function resumeOffer(
  scene: Phaser.Scene,
  mode: string | undefined,
  leave: (persona: string) => boolean,
) {
  if (!resumeOn({ mode: 'survivor', iv: ivOn(location.search), daily: null })) return;
  const probe: ResumeProbe = { kind: null, lines: [], go: null, no: null };
  scene.data.set('resumeProbe', probe);
  resumePanel(scene, {
    probe,
    go: (s) => {
      if (!leave(s.persona)) return;
      Flow.send(scene, {
        type: 'pickMode',
        mode: 'survivor',
        persona: s.persona as PersonaId,
        resume: { seed: s.seed },
      });
    },
    changed: () => Flow.refresh(scene, { mode }), // ₺ ödendi: başlık satırı yenilensin
  });
}
