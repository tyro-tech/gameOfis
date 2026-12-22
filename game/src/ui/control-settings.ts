import type Phaser from 'phaser';
import {
  ACTS,
  ACT_LABEL,
  Controls,
  JOY_MODE_LABEL,
  JOY_MODES,
  SENS_LABEL,
  SENS_STEPS,
  assignKey,
  assignNote,
  isDefaultBinds,
  keyLabel,
  stepSens,
  type Act,
} from '../systems/controls';
import { layout } from '../platform/layout-host';
import type { SettingRow } from './settings-panel';

/** Ayarlar > Kontrol satırlarının sabit açıklamaları (düz işlev; espri yok). */
const KEY_HINT: Partial<Record<Act, string>> = { pause: 'Esc de hep mola' };
export const CAPTURE_HINT = 'Tuşa bas · Esc vazgeç';

/**
 * Ayarlar "Kontrol" sekmesi (T34B; denetim docs/ux/2026-12-20-accessibility-audit.md madde 4–5).
 * - Dokunmatik: Joystick (Sürükle / Sabit), Hassasiyet (Düşük / Normal / Yüksek). Taraf satırı ("Joystick yeri")
 *   çağıranda `ultiSideRow` ile aynı sekmeye konur.
 * - Fare/klavye: altı eylem tuşu + "Varsayılana dön". Satıra tıkla → "Tuşa bas…" → basılan tuş atanır.
 *   Çakışmada iki eylem tuşları yer değiştirir, uyarı satırın açıklamasında ("Çakışma: Sol artık W").
 *   Esc yakalamayı iptal eder (panel kapanmaz); Esc ve oklar atanamaz, her zaman mola / hareket.
 * Yakalama pencere yakalama aşamasında dinlenir; tuş Phaser'a (panelin Esc'i, odak gezintisi, oyun) geçmez.
 * `attach(root)`: panel kapanınca dinleyici kalkar; satır değişince panel `redraw` ile yeniden kurulur.
 */
export function controlRows(
  tab: string,
  touch = layout.current.input === 'touch',
): { rows: SettingRow[]; attach: (root: Phaser.GameObjects.Container) => void } {
  if (touch) return { rows: [joyModeRow(tab), sensRow(tab)], attach: () => {} };
  let capture: Act | null = null,
    note: { act: Act; text: string } | null = null,
    root: Phaser.GameObjects.Container | null = null;
  const redraw = () => (root?.getData('redraw') as (() => void) | undefined)?.();
  const onKey = (e: KeyboardEvent) => {
    if (!capture) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat) return;
    const act = capture;
    capture = null;
    stop();
    if (e.code === 'Escape') note = null;
    else {
      const r = assignKey(Controls.binds, act, e.code);
      if (r.ok) Controls.binds = r.binds;
      const t = assignNote(r, e.code);
      note = t ? { act, text: t } : null;
    }
    redraw();
  };
  const start = () => window.addEventListener('keydown', onKey, true);
  const stop = () => window.removeEventListener('keydown', onKey, true);
  const keyRow = (a: Act): SettingRow => ({
    tab,
    label: ACT_LABEL[a],
    get hint() {
      if (capture === a) return CAPTURE_HINT;
      if (note?.act === a) return note.text;
      return KEY_HINT[a];
    },
    value: () => (capture === a ? 'Tuşa bas…' : keyLabel(Controls.binds[a])),
    onTap: () => {
      const was = capture;
      capture = was === a ? null : a; // aynı satıra yeniden tık: vazgeç
      note = null;
      stop();
      if (capture) start();
      redraw();
    },
  });
  const rows: SettingRow[] = [
    ...ACTS.map(keyRow),
    {
      tab,
      label: 'Varsayılana dön',
      hint: 'WASD · P mola · E ulti',
      value: () => (isDefaultBinds(Controls.binds) ? '✓' : '›'),
      onTap: () => {
        capture = null;
        note = null;
        stop();
        Controls.resetBinds();
        redraw();
      },
    },
  ];
  return {
    rows,
    attach: (r) => {
      root = r;
      r.once('destroy', () => {
        capture = null;
        stop();
      });
    },
  };
}

export function joyModeRow(tab: string): SettingRow {
  const flip = () => (Controls.joyMode = Controls.joyMode === 'fixed' ? 'drag' : 'fixed');
  return {
    tab,
    label: 'Joystick',
    hint: 'Sabit: köşede durur',
    step: {
      get: () => JOY_MODE_LABEL[Controls.joyMode],
      prev: flip,
      next: flip,
      values: JOY_MODES.map((m) => JOY_MODE_LABEL[m]),
    },
  };
}

export function sensRow(tab: string): SettingRow {
  return {
    tab,
    label: 'Hassasiyet',
    hint: 'Yüksek: az sürükle, tam hız',
    step: {
      get: () => SENS_LABEL[Controls.sens],
      prev: () => (Controls.sens = stepSens(Controls.sens, -1)),
      next: () => (Controls.sens = stepSens(Controls.sens, 1)),
      values: SENS_STEPS.map((s) => SENS_LABEL[s]),
    },
  };
}
