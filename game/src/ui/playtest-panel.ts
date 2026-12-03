import Phaser from 'phaser';
import { COL, FONT_BODY, FONT_PIX, button } from './theme';
import { focusable, markModal } from './keys';
import {
  PT_KEEP,
  SUMMARY_HEAD,
  exportName,
  exportText,
  loadRuns,
  ptFlag,
  ptSetFlag,
  summaryRows,
  type KV,
} from '../systems/playtest-log';

/**
 * Playtest kaydı arayüzü (T23; kayıt `systems/playtest-log.ts`). Gizli anahtar: Ayarlar başlığına 5 dokunuş
 * (2,5 sn içinde) kaydı açar/kapatır; açıkken başlığın yanında "Kayıt ›" çipi bu paneli açar: son 10 mesainin
 * özeti, "Panoya kopyala" (JSON), "JSON indir" (telefonda paylaş sayfası). Hiçbir şey ağa gitmez.
 */
const TAPS = 5,
  TAP_WINDOW = 2500;

const kv = (): KV | null => {
  try {
    return localStorage;
  } catch {
    return null;
  }
};

/**
 * Ayarlar başlığına gizli anahtar + "Kayıt ›" çipi (settings-panel.ts başlığı kurduktan sonra çağırır).
 * `chip`: çipin merkezi · `toast`: geri bildirim şeridinin merkezi (sekme satırının üstünde 2,5 sn).
 */
export function playtestToggle(
  scene: Phaser.Scene,
  root: Phaser.GameObjects.Container,
  title: Phaser.GameObjects.Text,
  at: { chip: { x: number; y: number }; toast: { x: number; y: number }; W: number; H: number },
) {
  let taps: number[] = [];
  const { chip, W, H } = at;
  const chipBg = scene.add
    .rectangle(chip.x, chip.y, 78, 28, 0x1b1724)
    .setStrokeStyle(2, 0x3c3650)
    .setInteractive({
      hitArea: new Phaser.Geom.Rectangle(-4, -8, 86, 44),
      hitAreaCallback: Phaser.Geom.Rectangle.Contains,
      useHandCursor: true,
    });
  const chipT = scene.add
    .text(chip.x, chip.y, 'Kayıt ›', {
      fontFamily: FONT_BODY,
      fontSize: '13px',
      fontStyle: '800',
      color: COL.postit,
    })
    .setOrigin(0.5);
  const open = () => {
    if (chipBg.visible) openPlaytestPanel(scene, root, W, H);
  };
  chipBg.on('pointerup', open);
  focusable(scene, chipBg, open, { id: 'set:ptlog' });
  const paint = () => {
    const on = ptFlag(kv());
    chipBg.setVisible(on);
    chipT.setVisible(on);
    if (on) chipBg.setInteractive();
    else chipBg.disableInteractive();
  };
  paint();
  // geri bildirim şeridi (dokunulmaz, sekmelerin üstünde)
  const toastT = scene.add
    .text(at.toast.x, at.toast.y, '', {
      fontFamily: FONT_BODY,
      fontSize: '14px',
      fontStyle: '800',
      color: COL.postit,
    })
    .setOrigin(0.5);
  const toastBg = scene.add
    .rectangle(at.toast.x, at.toast.y, 10, 32, 0x1b1724)
    .setStrokeStyle(2, COL.postitN);
  const toast = scene.add.container(0, 0, [toastBg, toastT]).setVisible(false);
  let hideT: Phaser.Time.TimerEvent | null = null;
  // başlık dokunma alanı: yazının çevresinde ≥ 44 px (yerleşim değişmez)
  title.setInteractive({
    hitArea: new Phaser.Geom.Rectangle(-10, -10, title.width + 30, Math.max(44, title.height + 20)),
    hitAreaCallback: Phaser.Geom.Rectangle.Contains,
  });
  title.on('pointerup', () => {
    const now = scene.time.now;
    taps = [...taps.filter((t) => now - t < TAP_WINDOW), now];
    if (taps.length < TAPS) return;
    taps = [];
    const store = kv();
    if (!store) return;
    const on = !ptFlag(store);
    ptSetFlag(store, on);
    paint();
    toastT.setText(`Playtest kaydı: ${on ? 'AÇIK' : 'KAPALI'}`);
    toastBg.setSize(toastT.width + 28, 32);
    toast.setVisible(true);
    root.bringToTop(toast); // sekmeler başlıktan sonra eklenir: şerit üstte kalsın
    hideT?.remove();
    hideT = scene.time.delayedCall(2500, () => toast.active && toast.setVisible(false));
  });
  root.add([chipBg, chipT, toast]);
}

/** Son 10 mesai + dışa aktarma. Ayarlar kapanınca bu da kapanır. */
export function openPlaytestPanel(
  scene: Phaser.Scene,
  owner: Phaser.GameObjects.GameObject,
  W: number,
  H: number,
) {
  const runs = loadRuns(kv()),
    rows = summaryRows(runs, 10),
    PW = Math.min(372, W - 12),
    ROW = 21,
    PH = 92 + 24 + Math.max(1, rows.length) * ROW + 30 + 3 * 52 + 8,
    cx = W / 2,
    cy = Math.max(PH / 2 + 8, H / 2),
    top = cy - PH / 2,
    left = cx - PW / 2;
  const root = scene.add.container(0, 0).setDepth(61);
  const shade = scene.add.rectangle(0, 0, W, H, 0x0d0b14, 0.6).setOrigin(0).setInteractive();
  const panel = scene.add
    .rectangle(cx, cy, PW, PH, COL.paper)
    .setStrokeStyle(3, COL.postitN)
    .setInteractive();
  root.add([shade, panel]);
  root.add(
    scene.add
      .text(left + 14, top + 14, 'Playtest kaydı', {
        fontFamily: FONT_PIX,
        fontSize: '20px',
        color: COL.paperInk,
      })
      .setOrigin(0, 0),
  );
  root.add(
    scene.add
      .text(
        left + 14,
        top + 44,
        `${runs.length} mesai kayıtlı (en çok ${PT_KEEP}). Yalnız bu cihazda; hiçbir yere gönderilmez.\n` +
          'Terfi: öğleden sonra terfi aralığı (sn) · Boss: ölüm süresi (sn)',
        {
          fontFamily: FONT_BODY,
          fontSize: '11px',
          color: '#4a4458',
          wordWrap: { width: PW - 28 },
          lineSpacing: 2,
        },
      )
      .setOrigin(0, 0),
  );
  // tablo: sütun genişlikleri karakter ağırlığıyla
  const WTS = [5, 6, 4, 6, 7, 3, 5, 5, 4, 4],
    sum = WTS.reduce((a, b) => a + b, 0),
    avail = PW - 24,
    xs: number[] = [];
  WTS.reduce((acc, w) => (xs.push(left + 12 + (acc / sum) * avail), acc + w), 0);
  const tTop = top + 92;
  const cell = (x: number, y: number, s: string, head: boolean) =>
    scene.add
      .text(x, y, s, {
        fontFamily: FONT_BODY,
        fontSize: '11px',
        fontStyle: head ? '800' : '500',
        color: head ? '#6b6480' : COL.paperInk,
      })
      .setOrigin(0, 0.5);
  root.add(scene.add.rectangle(cx, tTop + 10, PW - 16, 22, 0xe2dbcb));
  SUMMARY_HEAD.forEach((h, i) => root.add(cell(xs[i], tTop + 10, h, true)));
  if (!rows.length)
    root.add(
      cell(left + 14, tTop + 24 + ROW / 2, 'Henüz kayıt yok: bir mesai bitince burada görünür.', false),
    );
  rows.forEach((r, j) => {
    const y = tTop + 24 + j * ROW + ROW / 2;
    if (j % 2) root.add(scene.add.rectangle(cx, y, PW - 16, ROW, 0xe9e3d6));
    r.forEach((s, i) => root.add(cell(xs[i], y, s, false)));
  });
  const status = scene.add
    .text(cx, tTop + 24 + Math.max(1, rows.length) * ROW + 14, '', {
      fontFamily: FONT_BODY,
      fontSize: '12px',
      fontStyle: '800',
      color: '#3c3650',
    })
    .setOrigin(0.5);
  root.add(status);
  const say = (s: string) => status.active && status.setText(s);
  let by = tTop + 24 + Math.max(1, rows.length) * ROW + 30 + 26;
  const copyBtn = button(
    scene,
    cx,
    by,
    PW - 28,
    44,
    'Panoya kopyala',
    () =>
      void copyText(exportText(kv(), new Date())).then((ok) =>
        say(ok ? `Panoya kopyalandı (${runs.length} mesai)` : 'Kopyalanamadı: JSON indir’i dene'),
      ),
  );
  by += 52;
  const dlBtn = button(
    scene,
    cx,
    by,
    PW - 28,
    44,
    'JSON indir',
    () =>
      void saveFile(exportText(kv(), new Date()), exportName(new Date())).then((how) =>
        say(how === 'share' ? 'Paylaşım açıldı' : how === 'download' ? 'İndirildi' : 'İndirilemedi'),
      ),
    false,
  );
  by += 52;
  const close = () => root.destroy();
  root.add([copyBtn, dlBtn, button(scene, cx, by, PW - 28, 44, 'Kapat', close, false)]);
  shade.on('pointerup', close);
  owner.once('destroy', () => root.active && root.destroy());
  markModal(scene, root, copyBtn.list[0] as Phaser.GameObjects.GameObject);
  return root;
}

/** Panoya yaz: Clipboard API (güvenli bağlam), yoksa gizli textarea + execCommand. */
async function copyText(s: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(s);
      return true;
    }
  } catch {
    /* aşağıdaki yola düş */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = s;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

/** Dosya: telefonda paylaş sayfası (Web Share, dosya destekliyse), yoksa indirme bağlantısı. */
async function saveFile(s: string, name: string): Promise<'share' | 'download' | 'fail'> {
  const blob = new Blob([s], { type: 'application/json' });
  try {
    const file = new File([blob], name, { type: 'application/json' });
    const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
    if (nav.share && nav.canShare?.({ files: [file] })) {
      await nav.share({ files: [file], title: name });
      return 'share';
    }
  } catch (e) {
    if ((e as { name?: string })?.name === 'AbortError') return 'share'; // kullanıcı vazgeçti
  }
  try {
    const url = URL.createObjectURL(blob),
      a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return 'download';
  } catch {
    return 'fail';
  }
}
