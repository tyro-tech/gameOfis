import { describe, expect, it } from 'vitest';
import {
  ULTI_AUTO_ALPHA,
  ULTI_READY,
  UltiReady,
  ultiButtonLook,
  type UltiEvent,
  type UltiReadyIn,
} from './ulti-ready';

const base: UltiReadyIn = { pct: 100, ready: true, auto: false, overlay: false, bossIntro: false, dt: 0.1 };
/** `sec` oyun saniyesi boyunca 0,1 sn adımla sür; olayları topla */
function run(u: UltiReady, sec: number, o: Partial<UltiReadyIn> = {}) {
  const ev: (UltiEvent & { at: number })[] = [];
  const steps = Math.round(sec / 0.1);
  for (let i = 0; i < steps; i++)
    for (const e of u.update({ ...base, ...o })) ev.push({ ...e, at: u.readyT });
  return ev;
}

describe('ulti-ready: durumlar', () => {
  it('doluyor → yaklaşıyor (%75) → hazır (olay bir kez) → 3 sn sonra sakin', () => {
    const u = new UltiReady();
    u.update({ ...base, ready: false, pct: 40 });
    expect(u.visual).toBe('fill');
    u.update({ ...base, ready: false, pct: 75 });
    expect(u.visual).toBe('near');
    const ev = run(u, 1);
    expect(ev.filter((e) => e.k === 'ready')).toHaveLength(1);
    expect(u.visual).toBe('ready');
    run(u, 2.5);
    expect(u.visual).toBe('calm');
  });
  it('NaN yüzde / negatif dt bir şey bozmaz', () => {
    const u = new UltiReady();
    u.update({ ...base, ready: false, pct: NaN, dt: -1 });
    expect(u.visual).toBe('fill');
    u.update({ ...base, dt: NaN });
    expect(u.readyT).toBe(0);
  });
});

describe('ulti-ready: hatırlatma (20 sn, en çok 3)', () => {
  it('20 / 40 / 60 sn; 4. yok', () => {
    const u = new UltiReady();
    const ev = run(u, 120).filter((e) => e.k === 'remind');
    expect(ev.map((e) => (e.k === 'remind' ? e.n : 0))).toEqual([1, 2, 3]);
    expect(ev.map((e) => Math.round(e.at))).toEqual([20, 40, 60]);
  });
  it('hatırlatma görünümü 1 sn sürer', () => {
    const u = new UltiReady();
    run(u, 20);
    expect(u.visual).toBe('remind');
    run(u, ULTI_READY.remindT + 0.1);
    expect(u.visual).toBe('calm');
  });
  it('overlay açıkken sayaç durur, kapanınca kaldığı yerden sürer', () => {
    const u = new UltiReady();
    run(u, 15);
    expect(run(u, 60, { overlay: true })).toHaveLength(0);
    expect(u.readyT).toBeCloseTo(15, 5);
    const ev = run(u, 5.1).filter((e) => e.k === 'remind');
    expect(ev).toHaveLength(1);
  });
  it('boss intro sırasında düşen hatırlatma +3 sn ertelenir', () => {
    const u = new UltiReady();
    run(u, 19.5);
    expect(run(u, 1, { bossIntro: true })).toHaveLength(0);
    const ev = run(u, 3).filter((e) => e.k === 'remind');
    expect(ev).toHaveLength(1);
    expect(ev[0].at).toBeGreaterThanOrEqual(22.9);
    // sonraki aralık yine en az 20 sn
    const ev2 = run(u, 25).filter((e) => e.k === 'remind');
    expect(ev2[0].at - ev[0].at).toBeGreaterThanOrEqual(19.9);
  });
  it('otomatik ultide hazır olayı ve hatırlatma yok', () => {
    const u = new UltiReady();
    expect(run(u, 90, { auto: true })).toHaveLength(0);
  });
  it('basınca iptal; çubuk boşalıp yeniden dolunca baştan', () => {
    const u = new UltiReady();
    run(u, 5);
    u.press();
    expect(run(u, 60).filter((e) => e.k === 'remind')).toHaveLength(0);
    u.update({ ...base, ready: false, pct: 0 });
    expect(u.visual).toBe('fill');
    const ev = run(u, 21);
    expect(ev.map((e) => e.k)).toEqual(['ready', 'remind']);
  });
});

describe('ulti düğmesi görünüşü (F6R: otomatikte gizlenmez)', () => {
  const b = { auto: false, ready: false, on: false, overlay: false };
  it('otomatik ulti açıkken düğme görünür, soluk, "OTO", süssüz', () => {
    for (const ready of [false, true]) {
      const l = ultiButtonLook({ ...b, auto: true, ready });
      expect(l.show).toBe(true);
      expect(l.alpha).toBe(ULTI_AUTO_ALPHA);
      expect(l.alpha).toBeLessThan(1);
      expect(l.alpha).toBeGreaterThan(0.3);
      expect(l.label).toBe('OTO');
      expect(l.lit).toBe(false);
    }
  });
  it('elle modda: doluyor = ad, hazır = HAZIR + süs, tam opak', () => {
    expect(ultiButtonLook(b)).toEqual({ show: true, alpha: 1, label: 'name', lit: false });
    expect(ultiButtonLook({ ...b, ready: true })).toEqual({
      show: true,
      alpha: 1,
      label: 'HAZIR',
      lit: true,
    });
  });
  it('ulti etkinken (otomatik dahil) tam opak, ad yazar', () => {
    expect(ultiButtonLook({ ...b, auto: true, on: true })).toEqual({
      show: true,
      alpha: 1,
      label: 'name',
      lit: false,
    });
  });
  it('overlay (kart/mola/ara sahne/eğitim) her modda gizler', () => {
    for (const auto of [false, true]) expect(ultiButtonLook({ ...b, auto, overlay: true }).show).toBe(false);
  });
});
