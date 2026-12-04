// Mandal (ratchet; ADR 0016 §4): dağınık sahne geçişleri ve doğrudan `Save.data` kullanımı ARTMAZ. Taban bugünkü
// sayılar (F1 adım 2, 2026-12-04). Kural belgede değil burada yaşar (ADR 0015 deseni).
// - Sayı artınca kırmızı: yeni geçiş akış yönetmenine (systems/flow-director.ts, ADR 0016 §1; o dosya sayılmaz), yeni
//   kayıt erişimi `Save` yöntemine ya da `(sv, …) => void` saf fonksiyona (sv parametre) gider.
// - Sayı düşünce de kırmızı: tabanı aynı commit'te düşür (mandal yalnız aşağı iner). Yeni dosyanın tabanı 0.
// Sayım yorumlar çıkarıldıktan sonra yapılır; sahne yöneticisine takma ad (`const sm = this.scene`) da sayılır.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/** sahne geçişi: scene.start / launch / restart / run / switch (takma adlar dahil) */
const TRANSITIONS: Record<string, number> = {
  'src/main.ts': 2,
  'src/scenes/AgendaScene.ts': 2,
  'src/scenes/BootScene.ts': 1,
  'src/scenes/CoverScene.ts': 1,
  'src/scenes/CutScene.ts': 1,
  'src/scenes/GameScene.ts': 7,
  'src/scenes/ServiceRecordScene.ts': 4,
  'src/scenes/TitleScene.ts': 4,
  'src/scenes/UIScene.ts': 3,
  'src/systems/daily-fx.ts': 1,
  'src/systems/flow.ts': 5,
  'src/ui/overtime-ui.ts': 1,
  'src/ui/title-settings.ts': 5,
};
/** doğrudan `Save.data` (okuma + yazma; `const sv = Save.data` bir sayılır) */
const SAVE_DATA: Record<string, number> = {
  'src/scenes/AgendaScene.ts': 7,
  'src/scenes/CoverScene.ts': 2,
  'src/scenes/CutScene.ts': 1,
  'src/scenes/GameScene.ts': 31,
  'src/scenes/HeroIntroScene.ts': 3,
  'src/scenes/ServiceRecordScene.ts': 4,
  'src/scenes/ShopScene.ts': 10,
  'src/scenes/TitleScene.ts': 17,
  'src/scenes/UIScene.ts': 13,
  'src/systems/boss-lead-fx.ts': 3,
  'src/systems/choices-fx.ts': 13,
  'src/systems/cuts.ts': 15,
  'src/systems/daily-fx.ts': 2,
  'src/systems/faz2-fx.ts': 3,
  'src/systems/flow.ts': 28,
  'src/systems/npcs.ts': 1,
  'src/systems/overtime-fx.ts': 7,
  'src/systems/playtest-fx.ts': 1,
  'src/systems/speech.ts': 1,
  'src/ui/choice-panel.ts': 2,
  'src/ui/contract-sheet.ts': 4,
  'src/ui/daily-ui.ts': 1,
  'src/ui/overtime-ui.ts': 3,
  'src/ui/title-settings.ts': 1,
};
/** yönetmen: geçişlerin tek yeri (henüz yok; ADR 0016 geçiş planı adım 4) */
const DIRECTOR = 'src/systems/flow-director.ts';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const walk = (d: string): string[] =>
  readdirSync(d).flatMap((f) => {
    const p = path.join(d, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
/** yorumları çıkar (blok + satır; `http://` gibi string içi `//` korunur) */
export const stripComments = (src: string) =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');

export function count(src: string) {
  const code = stripComments(src),
    alias = new Set(['scene', 'sm']);
  for (const m of code.matchAll(/(?:\b(?:const|let|var)\s+|,\s*)(\w+)\s*=\s*(?:[\w.]+\.)?scene\s*[,;]/g))
    alias.add(m[1]);
  const re = new RegExp(`\\b(?:${[...alias].join('|')})\\.(?:start|launch|restart|run|switch)\\s*\\(`, 'g');
  return {
    transitions: [...code.matchAll(re)].length,
    saveData: [...code.matchAll(/\bSave\.data\b/g)].length,
  };
}

const files = walk(path.join(ROOT, 'src'))
  .filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts') && !f.endsWith('.d.ts'))
  .map((f) => path.relative(ROOT, f).split(path.sep).join('/'))
  .filter((f) => f !== DIRECTOR)
  .sort();
const now = Object.fromEntries(files.map((f) => [f, count(readFileSync(path.join(ROOT, f), 'utf8'))]));
const pick = (k: 'transitions' | 'saveData') =>
  Object.fromEntries(Object.entries(now).flatMap(([f, c]) => (c[k] ? [[f, c[k]]] : [])));

function verdict(base: Record<string, number>, cur: Record<string, number>) {
  const up: string[] = [],
    down: string[] = [];
  for (const f of new Set([...Object.keys(base), ...Object.keys(cur)])) {
    const b = base[f] ?? 0,
      c = cur[f] ?? 0;
    if (c > b) up.push(`${f}: ${b} → ${c}`);
    if (c < b) down.push(`${f}: ${b} → ${c} (tabanı ${c} yap)`);
  }
  return { up, down };
}

describe('mandal: dağınık sahne geçişi artmaz', () => {
  it('dosya başına tavan', () => {
    const v = verdict(TRANSITIONS, pick('transitions'));
    expect(v.up, 'yeni geçiş akış yönetmenine (ADR 0016 §1)').toEqual([]);
    expect(v.down, 'azaldı: tabanı aynı commit’te düşür').toEqual([]);
  });
});

describe('mandal: doğrudan Save.data artmaz', () => {
  it('dosya başına tavan', () => {
    const v = verdict(SAVE_DATA, pick('saveData'));
    expect(v.up, 'yeni erişim Save yöntemine ya da saf (sv, …) fonksiyona (ADR 0016 §3)').toEqual([]);
    expect(v.down, 'azaldı: tabanı aynı commit’te düşür').toEqual([]);
  });
});

describe('sayaç', () => {
  it('geçiş biçimleri ve takma adlar', () => {
    const src = [
      "this.scene.start('Title');",
      "scene.scene.launch('UI', {});",
      'g.scene.run("Update");',
      'this.scene.restart();',
      'const sm = scene.scene;',
      "sm.start('Cut');",
      'const s = this.scene,',
      "  g = s.get('Game');",
      "s.switch('Shop');",
      "this.start(); audio.start(0); s.isActive('Game');",
      "// this.scene.start('Yorum');",
      "/* Save.data.day */ const u = 'http://x//y';",
    ].join('\n');
    expect(count(src).transitions).toBe(6);
    expect(count('Save.data.day++; const sv = Save.data; Save.dataX;').saveData).toBe(2);
    expect(count(src).saveData).toBe(0);
  });
  it('taban toplamı (rapor için)', () => {
    const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);
    expect(sum(TRANSITIONS)).toBe(37);
    expect(sum(SAVE_DATA)).toBe(173);
  });
});
