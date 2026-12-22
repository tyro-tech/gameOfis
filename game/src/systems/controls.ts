import { JOY, padJoy, type Joy } from './joystick';

/**
 * Kontrol ayarları (T34B, GAG Basic "kontroller yeniden atanabilsin", "hassasiyet ayarı"; denetim
 * docs/ux/2026-12-20-accessibility-audit.md madde 4–5). Saf çekirdek + tarayıcı belleği (ui/access.ts düzeni, `of_*`).
 *
 * - Tuş atama (PC): yukarı/aşağı/sol/sağ, mola, ulti. Kayıt `KeyboardEvent.code` (fiziksel tuş; klavye dilinden
 *   bağımsız). Atanabilir: A–Z harfleri (F hariç: tam ekran) ve 0–9 rakamları. Sabit (değiştirilemez) güvenlik ağı:
 *   Esc her zaman mola, oklar her zaman hareket; Enter/Space/Tab menülerin.
 * - Çakışma: seçilen tuş başka eylemdeyse iki eylem tuşlarını DEĞİŞTİRİR (hiçbir eylem tuşsuz kalmaz), uyarı döner.
 * - Joystick hassasiyeti: Düşük / Normal / Yüksek; ölü bölge ve tam hız yarıçapı birlikte ölçeklenir. Normal = `JOY`.
 * - Joystick türü (dokunmatik): Sürükle (varsayılan, bugünkü) / Sabit (taban köşede durur, merkez kaymaz).
 */
export const ACTS = ['up', 'down', 'left', 'right', 'pause', 'ulti'] as const;
export type Act = (typeof ACTS)[number];
export type Binds = Record<Act, string>;
export const ACT_LABEL: Record<Act, string> = {
  up: 'Yukarı',
  down: 'Aşağı',
  left: 'Sol',
  right: 'Sağ',
  pause: 'Mola',
  ulti: 'Ulti',
};
export const DEFAULT_BINDS: Readonly<Binds> = Object.freeze({
  up: 'KeyW',
  down: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  pause: 'KeyP',
  ulti: 'KeyE',
});
/** Sabit tuşlar: atanamaz, her zaman bu eylem (Esc güvenlik ağı). */
export const FIXED_KEYS: Readonly<Record<string, Act>> = Object.freeze({
  Escape: 'pause',
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
});

/** Phaser/DOM tuş kodu (keyCode) ya da atanamaz tuşta null: A–Z (F hariç) 65–90, 0–9 48–57. */
export function keyCodeOf(code: string): number | null {
  let m = /^Key([A-Z])$/.exec(code);
  if (m) return m[1] === 'F' ? null : m[1].charCodeAt(0);
  m = /^Digit([0-9])$/.exec(code);
  return m ? 48 + Number(m[1]) : null;
}
/** Ekranda tuşun adı: "W", "7", "Esc", "↑" … */
export function keyLabel(code: string): string {
  const m = /^(?:Key|Digit)(.)$/.exec(code);
  if (m) return m[1];
  const named: Record<string, string> = {
    Escape: 'Esc',
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→',
    Enter: 'Enter',
    Space: 'Boşluk',
    Tab: 'Tab',
    KeyF: 'F',
  };
  return named[code] ?? code;
}

export type AssignResult =
  | { ok: true; binds: Binds; swapped?: { act: Act; code: string } }
  | { ok: false; binds: Binds; reason: 'fixed' | 'reserved' };

/**
 * `act` eylemine `code` tuşunu ata (saf; girdi değişmez). Tuş başka eylemdeyse yer değiştirir (o eylem `act`'in eski
 * tuşunu alır). Sabit tuş (Esc, oklar) `fixed`, atanamaz tuş (F, Enter, Space, Tab, işaretler…) `reserved` ile reddedilir.
 */
export function assignKey(b: Binds, act: Act, code: string): AssignResult {
  const binds = { ...b };
  if (code in FIXED_KEYS) return { ok: false, binds, reason: 'fixed' };
  if (keyCodeOf(code) === null) return { ok: false, binds, reason: 'reserved' };
  if (binds[act] === code) return { ok: true, binds };
  const other = ACTS.find((a) => a !== act && binds[a] === code);
  const old = binds[act];
  binds[act] = code;
  if (!other) return { ok: true, binds };
  binds[other] = old;
  return { ok: true, binds, swapped: { act: other, code: old } };
}

/** Atama sonucunun kısa uyarısı (satır açıklaması); sorunsuz atamada boş. */
export function assignNote(r: AssignResult, code: string): string {
  if (!r.ok)
    return r.reason === 'fixed'
      ? code === 'Escape'
        ? 'Esc sabit: hep mola'
        : 'Oklar sabit: hep hareket'
      : `${keyLabel(code)} atanamaz`;
  return r.swapped ? `Çakışma: ${ACT_LABEL[r.swapped.act]} artık ${keyLabel(r.swapped.code)}` : '';
}

/** Kayıttan oku: eksik/bozuk/yinelenen tuşta varsayılan (bir eylem tuşsuz ya da iki eylem aynı tuşta kalmaz). */
export function parseBinds(raw: string | null): Binds {
  if (!raw) return { ...DEFAULT_BINDS };
  try {
    const o = JSON.parse(raw) as Partial<Record<string, unknown>>;
    const b = {} as Binds;
    for (const a of ACTS) {
      const c = o?.[a];
      b[a] = typeof c === 'string' && keyCodeOf(c) !== null ? c : DEFAULT_BINDS[a];
    }
    return new Set(ACTS.map((a) => b[a])).size === ACTS.length ? b : { ...DEFAULT_BINDS };
  } catch {
    return { ...DEFAULT_BINDS };
  }
}
export const isDefaultBinds = (b: Binds) => ACTS.every((a) => b[a] === DEFAULT_BINDS[a]);
/** Bu tuşun eylemi (atanan ya da sabit); yoksa null. */
export function actOf(b: Binds, code: string): Act | null {
  return FIXED_KEYS[code] ?? ACTS.find((a) => b[a] === code) ?? null;
}

/** Joystick hassasiyeti: Yüksek = daha kısa sürüklemede tam hız. */
export const SENS_STEPS = ['lo', 'n', 'hi'] as const;
export type Sens = (typeof SENS_STEPS)[number];
export const SENS_LABEL: Record<Sens, string> = { lo: 'Düşük', n: 'Normal', hi: 'Yüksek' };
/** yarıçap çarpanı (ölü bölge ve tam hız birlikte) */
export const SENS_MUL: Record<Sens, number> = { lo: 1.4, n: 1, hi: 0.7 };
export const parseSens = (v: string | null): Sens => (v === 'lo' || v === 'hi' ? v : 'n');
export function stepSens(cur: Sens, dir: 1 | -1): Sens {
  const i = SENS_STEPS.indexOf(cur);
  return SENS_STEPS[Math.max(0, Math.min(SENS_STEPS.length - 1, i + dir))];
}
/** Hassasiyete göre ölü bölge ve tam hız yarıçapı (CSS px). Normal = `JOY` birebir. */
export function joyRadii(s: Sens): { dead: number; full: number } {
  const k = SENS_MUL[s];
  return k === 1 ? { dead: JOY.dead, full: JOY.full } : { dead: JOY.dead * k, full: JOY.full * k };
}

/** Joystick türü: Sürükle (varsayılan; taban parmağın altına gelir) / Sabit (taban köşede, merkez kaymaz). */
export const JOY_MODES = ['drag', 'fixed'] as const;
export type JoyMode = (typeof JOY_MODES)[number];
export const JOY_MODE_LABEL: Record<JoyMode, string> = { drag: 'Sürükle', fixed: 'Sabit' };
export const parseJoyMode = (v: string | null): JoyMode => (v === 'fixed' ? 'fixed' : 'drag');

/**
 * Parmak basınca joystick (saf; GameScene `pointerdown`). Görünür taban (`pad`, CSS px) varken tabanın bölgesinde
 * başlayan parmak tabana bağlanır (Sabit kipte merkez kaymaz). Bölge dışında: Sürükle kipinde parmağın altında
 * yeni joystick (bugünkü), Sabit kipte hiçbir şey (null). Taban gizliyken (fare, katman) iki kipte de parmağın altında.
 * `full`: hassasiyete göre tam hız yarıçapı; Normal'de `R` yazılmaz (bugünkü nesneyle birebir).
 */
export function joyStart(o: {
  mode: JoyMode;
  id: number | undefined;
  x: number;
  y: number;
  pad: { cx: number; cy: number; travel: number } | null;
  inPad: boolean;
  full: number;
}): Joy | null {
  if (!Number.isFinite(o.x) || !Number.isFinite(o.y)) return null;
  if (o.pad && o.inPad) return padJoy(o.id, o.x, o.y, o.pad, o.mode === 'fixed');
  if (o.pad && o.mode === 'fixed') return null;
  return { id: o.id, ox: o.x, oy: o.y, x: o.x, y: o.y, ...(o.full !== JOY.full ? { R: o.full } : {}) };
}

const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string | null) => {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {
    /* özel mod */
  }
};

let bindsC: Binds | undefined;
let sensC: Sens | undefined;
let modeC: JoyMode | undefined;
const subs = new Set<() => void>();

/** Cihaz ayarı (tarayıcı belleği): `of_keys` (JSON, varsayılanda yok), `of_joysens`, `of_joymode`. Önbellekli. */
export const Controls = {
  get binds(): Binds {
    return (bindsC ??= parseBinds(read('of_keys')));
  },
  set binds(b: Binds) {
    bindsC = parseBinds(JSON.stringify(b));
    write('of_keys', isDefaultBinds(bindsC) ? null : JSON.stringify(bindsC));
    subs.forEach((f) => f());
  },
  resetBinds() {
    this.binds = { ...DEFAULT_BINDS };
  },
  /** tuşlar değişince (oyun içi Phaser tuşlarını yeniden kur); geri dönüş aboneliği kaldırır */
  onBinds(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  get sens(): Sens {
    return (sensC ??= parseSens(read('of_joysens')));
  },
  set sens(v: Sens) {
    sensC = v;
    write('of_joysens', v);
  },
  get joyMode(): JoyMode {
    return (modeC ??= parseJoyMode(read('of_joymode')));
  },
  set joyMode(v: JoyMode) {
    modeC = v;
    write('of_joymode', v);
  },
  /** birim testleri: önbelleği boşalt */
  _reset() {
    bindsC = sensC = modeC = undefined;
  },
};
