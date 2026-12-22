import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ACTS,
  Controls,
  DEFAULT_BINDS,
  actOf,
  assignKey,
  assignNote,
  isDefaultBinds,
  joyRadii,
  joyStart,
  keyCodeOf,
  parseBinds,
  stepSens,
} from './controls';
import { JOY, joyDrag, joyVec } from './joystick';
import { PAD, inPad, padPlace } from '../ui/play-zones';

const mem = () => {
  const m = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  });
  return m;
};

describe('T34B tuş atama (saf)', () => {
  it('serbest tuş atanır, uyarı yok', () => {
    const r = assignKey(DEFAULT_BINDS, 'up', 'KeyI');
    expect(r.ok).toBe(true);
    expect(r.binds.up).toBe('KeyI');
    expect(assignNote(r, 'KeyI')).toBe('');
    expect(DEFAULT_BINDS.up).toBe('KeyW'); // girdi değişmez
  });
  it('çakışma: iki eylem tuşları yer değiştirir, uyarı söyler, tuşsuz eylem kalmaz', () => {
    const r = assignKey(DEFAULT_BINDS, 'up', 'KeyA'); // A = sol
    expect(r.ok && r.swapped).toEqual({ act: 'left', code: 'KeyW' });
    expect(r.binds.up).toBe('KeyA');
    expect(r.binds.left).toBe('KeyW');
    expect(new Set(ACTS.map((a) => r.binds[a])).size).toBe(ACTS.length);
    expect(assignNote(r, 'KeyA')).toBe('Çakışma: Sol artık W');
  });
  it('Esc ve oklar sabit, F/Enter/Space/Tab atanamaz; kayıt değişmez', () => {
    for (const c of ['Escape', 'ArrowUp', 'ArrowLeft']) {
      const r = assignKey(DEFAULT_BINDS, 'pause', c);
      expect(r.ok).toBe(false);
      expect(r.binds).toEqual(DEFAULT_BINDS);
    }
    expect(assignNote(assignKey(DEFAULT_BINDS, 'pause', 'Escape'), 'Escape')).toBe('Esc sabit: hep mola');
    for (const c of ['KeyF', 'Enter', 'Space', 'Tab', 'Comma', 'ShiftLeft']) {
      const r = assignKey(DEFAULT_BINDS, 'ulti', c);
      expect(r.ok || r.reason).toBe('reserved');
    }
    expect(keyCodeOf('KeyW')).toBe(87);
    expect(keyCodeOf('Digit7')).toBe(55);
    expect(keyCodeOf('KeyF')).toBeNull();
  });
  it('Esc her bağlamada mola, oklar hareket (değiştirilemez güvenlik ağı)', () => {
    const b = { ...DEFAULT_BINDS, pause: 'KeyQ', up: 'KeyI' };
    expect(actOf(b, 'Escape')).toBe('pause');
    expect(actOf(b, 'KeyQ')).toBe('pause');
    expect(actOf(b, 'KeyP')).toBeNull();
    expect(actOf(b, 'ArrowUp')).toBe('up');
    expect(actOf(b, 'KeyI')).toBe('up');
  });
  it('bozuk / eksik / yinelenen kayıt varsayılana döner', () => {
    expect(parseBinds(null)).toEqual(DEFAULT_BINDS);
    expect(parseBinds('{bozuk')).toEqual(DEFAULT_BINDS);
    expect(parseBinds(JSON.stringify({ ...DEFAULT_BINDS, up: 'KeyA' }))).toEqual(DEFAULT_BINDS);
    expect(parseBinds(JSON.stringify({ up: 'Escape' })).up).toBe('KeyW');
    expect(parseBinds(JSON.stringify({ ...DEFAULT_BINDS, up: 'KeyI', down: 'KeyK' }))).toMatchObject({
      up: 'KeyI',
      down: 'KeyK',
    });
  });
});

describe('T34B kayıt (of_keys, of_joysens, of_joymode)', () => {
  let m: Map<string, string>;
  beforeEach(() => {
    m = mem();
    Controls._reset();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    Controls._reset();
  });
  it('atama kayda girer, yeniden açılışta okunur; varsayılana dön anahtarı siler', () => {
    const seen: number[] = [];
    const off = Controls.onBinds(() => seen.push(1));
    Controls.binds = assignKey(Controls.binds, 'ulti', 'KeyQ').binds;
    expect(JSON.parse(m.get('of_keys')!).ulti).toBe('KeyQ');
    Controls._reset(); // yeniden açılış
    expect(Controls.binds.ulti).toBe('KeyQ');
    Controls.resetBinds();
    expect(m.has('of_keys')).toBe(false);
    expect(isDefaultBinds(Controls.binds)).toBe(true);
    expect(seen.length).toBe(2);
    off();
    Controls.resetBinds();
    expect(seen.length).toBe(2);
  });
  it('hassasiyet ve joystick türü kayda girer; varsayılan Normal / Sürükle', () => {
    expect(Controls.sens).toBe('n');
    expect(Controls.joyMode).toBe('drag');
    Controls.sens = stepSens(Controls.sens, 1);
    Controls.joyMode = 'fixed';
    Controls._reset();
    expect(Controls.sens).toBe('hi');
    expect(Controls.joyMode).toBe('fixed');
    m.set('of_joysens', 'çöp');
    m.set('of_joymode', 'çöp');
    Controls._reset();
    expect(Controls.sens).toBe('n');
    expect(Controls.joyMode).toBe('drag');
  });
});

describe('T34B joystick hassasiyeti', () => {
  it('Normal bugünkü değerlerle birebir (ölü 4, tam 22)', () => {
    expect(joyRadii('n')).toEqual({ dead: JOY.dead, full: JOY.full });
    expect(joyRadii('n')).toEqual({ dead: 4, full: 22 });
  });
  it('Düşük daha uzun, Yüksek daha kısa sürüklemede tam hız; ölü bölge aynı oranda', () => {
    const lo = joyRadii('lo'),
      hi = joyRadii('hi');
    expect(lo.full).toBeGreaterThan(22);
    expect(hi.full).toBeLessThan(22);
    expect(lo.dead / lo.full).toBeCloseTo(JOY.dead / JOY.full);
    expect(hi.dead / hi.full).toBeCloseTo(JOY.dead / JOY.full);
    const j = { ox: 0, oy: 0, x: hi.full, y: 0 };
    expect(Math.hypot(...Object.values(joyVec(j, hi.dead, hi.full)))).toBeCloseTo(1);
    expect(Math.hypot(...Object.values(joyVec(j, lo.dead, lo.full)))).toBeLessThan(0.8);
    expect(stepSens('lo', -1)).toBe('lo');
    expect(stepSens('hi', 1)).toBe('hi');
  });
  it('Sürükle + Normal: parmak altındaki joystick bugünkü nesneyle aynı (R yok)', () => {
    const j = joyStart({ mode: 'drag', id: 3, x: 50, y: 60, pad: null, inPad: false, full: JOY.full });
    expect(j).toEqual({ id: 3, ox: 50, oy: 60, x: 50, y: 60 });
    expect(joyStart({ mode: 'drag', id: 3, x: 50, y: 60, pad: null, inPad: false, full: 30 })!.R).toBe(30);
  });
});

describe('T34B sabit joystick', () => {
  const safe = { t: 0, r: 0, b: 34, l: 0 };
  it('taban solak/sağlak ayarına uyar: varsayılan sağ alt, ulti sağdaysa sol alt', () => {
    const W = 390,
      H = 844,
      right = padPlace(W, H, safe, 'L'),
      left = padPlace(W, H, safe, 'R');
    expect(right.cx).toBeGreaterThan(W / 2);
    expect(left.cx).toBeLessThan(W / 2);
    expect(right.cy).toBe(left.cy);
    expect(right.cy + PAD.d / 2).toBeLessThanOrEqual(H - safe.b);
  });
  it('Sabit kipte tabanda başlayan parmak tabana bağlanır, başka yerde joystick yok', () => {
    const p = padPlace(390, 844, safe, 'L'),
      pad = { cx: p.cx, cy: p.cy, travel: PAD.travel };
    const out = joyStart({ mode: 'fixed', id: 1, x: 100, y: 300, pad, inPad: inPad(p, 100, 300), full: 22 });
    expect(out).toBeNull();
    const j = joyStart({
      mode: 'fixed',
      id: 1,
      x: p.cx + 5,
      y: p.cy,
      pad,
      inPad: inPad(p, p.cx + 5, p.cy),
      full: 22,
    })!;
    expect(j.fix).toBe(true);
    expect([j.ox, j.oy]).toEqual([p.cx, p.cy]);
    // parmak tabanın çok dışına çıksa da merkez kaymaz; yön + tam hız sürer
    joyDrag(j, p.cx - 200, p.cy);
    expect([j.ox, j.oy]).toEqual([p.cx, p.cy]);
    expect(joyVec(j).x).toBeCloseTo(-1);
    // taban gizliyken (fare/katman) iki kipte de parmağın altında (kilitlenme yok)
    expect(joyStart({ mode: 'fixed', id: 1, x: 9, y: 9, pad: null, inPad: false, full: 22 })).toMatchObject({
      ox: 9,
    });
  });
  it('Sürükle kipinde taban bölgesi bugünkü gibi: tabana bağlanır ama merkez parmağı izler', () => {
    const p = padPlace(390, 844, safe, 'L'),
      pad = { cx: p.cx, cy: p.cy, travel: PAD.travel };
    const j = joyStart({ mode: 'drag', id: 1, x: p.cx, y: p.cy, pad, inPad: true, full: 22 })!;
    expect(j.fix).toBeUndefined();
    joyDrag(j, p.cx - 200, p.cy);
    expect(j.ox).toBeLessThan(p.cx);
    // tabanın dışında parmak altında
    expect(joyStart({ mode: 'drag', id: 1, x: 100, y: 300, pad, inPad: false, full: 22 })).toMatchObject({
      ox: 100,
      oy: 300,
    });
  });
});
