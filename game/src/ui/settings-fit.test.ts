import { describe, expect, it } from 'vitest';
import {
  HINT_PX,
  HIT_MIN,
  LABEL_PX,
  STEP_BTN,
  TEXT_GAP,
  fitRowText,
  stepLeft,
  stepValueW,
  touchRect,
  wrapWords,
} from './settings-fit';
import { sideSetting, sideLabel } from './ulti-place';
import { KEY_HINT_LABEL } from './key-hint-pref';
import { BUBBLE_LABEL, SHAKE_LABEL } from './access';

// Rubik benzeri ölçü (mantıksal px, temkinli: gerçekten biraz geniş): dar harf 0,3 em, boşluk 0,28 em, kalın harf
// 0,62 em, ince 0,55 em (SE ekran görüntüsünde "ulti karşı köşeye geçer" 14 px ≈ 143 px, bu ölçü 155 der)
const measure = (t: string, px: number, bold: boolean) =>
  [...t].reduce(
    (w, c) => w + px * (/[iılIj.,:;!'|]/.test(c) ? 0.3 : c === ' ' ? 0.28 : bold ? 0.62 : 0.55),
    1,
  );

// settings-panel.ts ile aynı geometri: panel min(340, W − 32), satır yazısı sol + 22 (ikon sütununda + 46), kontrol
// sağ kenarı panel sağı − 22
const VIEWS = [
  ['iPhone 17', 402],
  ['iPhone 8', 375],
  ['iPhone SE', 320],
  ['PC 1280×800', 640],
] as const;

describe('settings-fit: satır yazısı kontrolün soluna sığar (T16)', () => {
  for (const [name, W] of VIEWS)
    for (const icon of [false, true]) {
      const PW = Math.min(340, W - 32),
        left = (W - PW) / 2,
        tx = left + (icon ? 46 : 22),
        rx = left + PW - 22;
      it(`${name} (${W}), ikon sütunu ${icon ? 'var' : 'yok'}: Joystick seçicisi`, () => {
        const s = sideSetting(true),
          vw = stepValueW([s.show('L'), s.show('R')], measure),
          ctrl = stepLeft(rx, vw),
          f = fitRowText(s.label, s.hint, ctrl - TEXT_GAP - tx, measure);
        // etiket ve her açıklama satırı seçicinin sol kenarından TEXT_GAP önce biter
        expect(tx + measure(s.label, f.labelPx, true)).toBeLessThanOrEqual(ctrl - TEXT_GAP);
        for (const l of f.hint) expect(tx + measure(l, f.hintPx, false)).toBeLessThanOrEqual(ctrl - TEXT_GAP);
        // metin aynen, en çok iki satır, punto alt sınırın üstünde
        expect(f.hint.join(' ')).toBe(s.hint);
        expect(f.hint.length).toBeLessThanOrEqual(2);
        expect(f.hintPx).toBeGreaterThanOrEqual(12);
        // dikeyde 46 px dokunma kutusunun içinde: etiket üstü ile son açıklama satırı altı
        const top = f.labelDy - f.labelPx / 2,
          bottom = f.hintDy + (f.hint.length - 1) * f.hintPitch + f.hintPx / 2;
        expect(top).toBeGreaterThanOrEqual(-23);
        expect(bottom).toBeLessThanOrEqual(23);
        // etiket ile açıklama dikeyde kesişmez
        expect(f.labelDy + f.labelPx / 2).toBeLessThanOrEqual(f.hintDy - f.hintPx / 2 + 1);
      });
      it(`${name} (${W}), ikon ${icon ? 'var' : 'yok'}: açıklamasız seçici etiketi kontrolün altına girmez (T34A)`, () => {
        for (const [label, vals] of [
          ['Balon süresi', Object.values(BUBBLE_LABEL)],
          ['Ekran sarsıntısı', Object.values(SHAKE_LABEL)],
        ] as const) {
          const ctrl = stepLeft(rx, stepValueW(vals, measure)),
            f = fitRowText(label, undefined, ctrl - TEXT_GAP - tx, measure),
            lines = f.label ?? [label];
          expect(lines.join(' ')).toBe(label);
          expect(lines.length).toBeLessThanOrEqual(2);
          for (const l of lines)
            expect(tx + measure(l, f.labelPx, true)).toBeLessThanOrEqual(ctrl - TEXT_GAP);
        }
      });
      // "Tuş ipuçları" yalnız masaüstü düzeninde (mantıksal en ≥ 640); telefonda satır yok
      if (W >= 640)
        it(`${name} (${W}), ikon ${icon ? 'var' : 'yok'}: Tuş ipuçları seçicisi`, () => {
          const vals = Object.values(KEY_HINT_LABEL),
            vw = stepValueW(vals, measure);
          for (const v of vals) expect(measure(v, 13, true)).toBeLessThanOrEqual(vw - 4);
          const ctrl = stepLeft(rx, vw),
            f = fitRowText('Tuş ipuçları', undefined, ctrl - TEXT_GAP - tx, measure);
          expect(tx + measure('Tuş ipuçları', f.labelPx, true)).toBeLessThanOrEqual(ctrl - TEXT_GAP);
        });
    }

  it('geniş yerde yazı değişmez (15/14 px, tek satır, eski dikey konum)', () => {
    const f = fitRowText('Pil tasarrufu', '30 fps, daha az ısınma', 400, measure);
    expect(f).toMatchObject({ labelPx: LABEL_PX[0], hintPx: HINT_PX[0], labelDy: -9, hintDy: 10, ok: true });
    expect(f.hint).toEqual(['30 fps, daha az ısınma']);
    expect(fitRowText('Ses', undefined, 400, measure)).toMatchObject({ labelDy: 0, hint: [], ok: true });
  });

  it('seçici değer alanı: bilinen değerlere göre daralır, sınırlarda kalır', () => {
    expect(stepValueW(undefined, measure)).toBe(104);
    expect(stepValueW([sideLabel('L'), sideLabel('R')], measure)).toBe(44);
    expect(stepValueW(['Çok çok çok uzun bir değer adı'], measure)).toBe(104);
    expect(stepLeft(300, 44)).toBe(300 - 2 * STEP_BTN - 44);
  });

  it('sözcük sarma metni aynen korur', () => {
    const m = (s: string) => s.length * 7;
    const L = wrapWords('ulti karşı köşeye geçer', m, 60);
    expect(L.join(' ')).toBe('ulti karşı köşeye geçer');
    for (const l of L) expect(l.includes(' ') ? m(l) <= 60 : true).toBe(true);
  });

  it("dokunma alanı: küçük kutu 44×44'e tamamlanır (merkez sabit), yeterli kutu aynen kalır (T33)", () => {
    expect(HIT_MIN).toBe(44);
    expect(touchRect(30, 30)).toEqual({ x: -7, y: -7, w: 44, h: 44 }); // düzey − / + düğmesi
    expect(touchRect(120, 30)).toEqual({ x: 0, y: -7, w: 120, h: 44 }); // sekme: genişlik yeterli, yükseklik tamamlanır
    expect(touchRect(60, 46)).toEqual({ x: 0, y: 0, w: 60, h: 46 });
    expect(touchRect(STEP_BTN, STEP_BTN)).toMatchObject({ w: 44, h: 44 });
  });
});
