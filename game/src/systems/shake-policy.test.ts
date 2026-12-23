// Sarsıntı kuralı (F5S, Cenk 2026-12-10: "latteyi atarken ekran çok titriyor sallanıyor"). Kök neden: GameScene
// `hitFeel` her ağır (≥ HEAVY_DMG) ve kritik vuruşta kamerayı sarsıyordu; latte'nin sıçrama vuruşları (alan, çok
// hedef, 3 bardak) eşiği geçince her inişte sarsıntı zinciri oluyordu. Kural: sıradan atış ve isabet ekranı sarsmaz;
// sarsıntı yalnız büyük olayda (boss girişi/saldırısı/öfkesi/ölümü, oyuncu hasarı ≤ 3 px, evrim töreni, mesai sonu).
// Denetim kaynak koddan: `shakeCss` çağrısı yalnız izinli dosyalarda ve tavanı aşmadan; silah/mermi/vuruş yolunda yok.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import ATK from '../data/boss-attacks.json';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
/** izinli dosyalar ve çağrı tavanı (büyük olaylar); listede olmayan dosyada sarsıntı yok */
const ALLOW: Record<string, number> = {
  'src/scenes/GameScene.ts': 2, // boss ölümü, oyuncu hasarı
  'src/scenes/UIScene.ts': 3, // mesai sonu damgası, evrim töreni, Survivor evrimli zarf kaşesi (G/D, töreninin yerine)
  'src/scenes/HeroIntroScene.ts': 1, // kahraman tanıtımı
  'src/systems/bosses.ts': 2, // boss girişi, boss saldırısı (veri `fx.shake`)
  'src/systems/boss-lead-fx.ts': 1, // boss öfkesi
  'src/ui/vs-intro.ts': 1, // boss VS kartı
};
/** oyuncu hasarında en çok CSS px (Cenk/CEO F5S: kısa, ≤ 3) */
const HURT_MAX_PX = 3;

const strip = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
const walk = (d: string): string[] =>
  readdirSync(d).flatMap((f) => {
    const p = path.join(d, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
const src = (f: string) => strip(readFileSync(path.join(ROOT, f), 'utf8'));
const calls = (code: string) => [...code.matchAll(/\bshakeCss\s*\(/g)].length;

describe('sarsıntı kuralı (F5S)', () => {
  const files = walk(path.join(ROOT, 'src'))
    .filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts') && !f.endsWith('.d.ts'))
    .map((f) => path.relative(ROOT, f).split(path.sep).join('/'))
    .filter((f) => f !== 'src/platform/screen.ts');

  it('shakeCss yalnız izinli dosyalarda, tavanı aşmadan', () => {
    const bad: string[] = [];
    for (const f of files) {
      const n = calls(src(f));
      if (n > (ALLOW[f] ?? 0)) bad.push(`${f}: ${n} > ${ALLOW[f] ?? 0}`);
    }
    expect(bad, 'sıradan atış/isabet sarsmaz; büyük olaysa ALLOW’a gerekçesiyle ekle').toEqual([]);
  });

  it('silah, mermi ve vuruş yolu sarsmaz', () => {
    for (const f of ['src/systems/weapons.ts', 'src/systems/projectiles.ts', 'src/systems/vfx.ts'])
      expect(calls(src(f)), f).toBe(0);
    const g = src('src/scenes/GameScene.ts'),
      body = (name: string) => {
        const i = g.search(new RegExp(`\\n  (?:private )?${name}\\(`));
        expect(i, name).toBeGreaterThan(0);
        const j = g.slice(i + 1).search(/\n {2}(?:private |get |async )?\w+\(/);
        return g.slice(i, j > 0 ? i + 1 + j : undefined);
      };
    expect(calls(body('hitFeel')), 'hitFeel').toBe(0);
    expect(calls(body('hit')), 'hit').toBe(0);
  });

  it('oyuncu hasarı kısa: ≤ 3 CSS px', () => {
    const g = src('src/scenes/GameScene.ts'),
      i = g.indexOf("Sound.event('hurt')");
    expect(i).toBeGreaterThan(0);
    const m = g.slice(i, i + 400).match(/shakeCss\([^,]+,\s*(\d+),\s*(\d+(?:\.\d+)?)\)/);
    expect(m, 'hasar sarsıntısı').not.toBeNull();
    expect(+m![2]).toBeLessThanOrEqual(HURT_MAX_PX);
  });

  it('boss saldırı sarsıntıları ≤ 4 CSS px', () => {
    const px: number[] = [];
    JSON.stringify(ATK, (k, v) => {
      if (k === 'shake' && Array.isArray(v)) px.push(v[1]);
      return v;
    });
    expect(px.length).toBeGreaterThan(0);
    for (const p of px) expect(p).toBeLessThanOrEqual(4);
  });
});
