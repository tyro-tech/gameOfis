// scripts/check-naming.mjs birim testi (node:test; npm run repo:test). Kural değişirse bu tablo da değişir (ADR 0015).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  EXTERNAL_SKILLS,
  allowed,
  check,
  checkDocs,
  checkPath,
  frontMatter,
  tokens,
} from './check-naming.mjs';

const rules = (p) => checkPath(p).map((v) => v.rule);
const FM = (owner = 'engineer', status = 'living') =>
  `---\ntitle: X\nowner: ${owner}\nstatus: ${status}\nupdated: 2026-12-03\n---\n\n# X\n`;

test('geçerli adlar temiz', () => {
  for (const p of [
    'game/src/ui/vfx-art.ts',
    'game/src/systems/agenda.qa.test.ts',
    'game/src/art/cutscenes.d.ts',
    'game/src/scenes/HeroIntroScene.ts',
    'game/vite.config.ts',
    'game/src/assets/audio/mus_boss.mp3',
    'game/src/art/sprites/pinar/pinar_walk_0.png',
    'game/src/data/evening-friday.json',
    'promo/src/scenes/ColdOpen.tsx',
    'promo/src/lib/clip.tsx',
    '.claude/commands/gameOffice-check.md',
    '.claude/skills/gameOffice-dialogue/SKILL.md',
    '.github/workflows/pages.yml',
    'game/THIRD_PARTY_NOTICES.md',
    'docs/ux/playtests/2026-12-03-layout/after-pc1920-08-onay-0.3.png',
    'docs/ux/playtests/2026-12-03-layout/mock.html',
    'docs/art/2026-12-03-painted-icon.md',
    'docs/decisions/0014-platform-strategy.md',
    'legacy/prototype-v2/src/Anything Goes.js',
    'game/ios/App/App/AppDelegate.swift',
  ])
    assert.deepEqual(rules(p), [], p);
});

test('camelCase / snake_case TS modülü ve veri dosyası', () => {
  assert.deepEqual(rules('game/src/ui/bossArt.ts'), ['file-name']);
  assert.deepEqual(rules('game/src/data/evening_fri.json'), ['file-name']);
  assert.deepEqual(rules('game/tools/makeIcons.mjs'), ['file-name']);
});

test('atlas kare kaynağı = kare anahtarı (snake_case .png)', () => {
  assert.deepEqual(rules('game/src/art/sprites/pinar/pinar-walk-0.png'), ['file-name']);
  assert.deepEqual(rules('game/src/art/sprites/pinar/Pinar_walk_0.png'), ['file-name']);
  assert.deepEqual(rules('game/src/art/sprites/pinar/pinar_walk_0.webp'), ['file-name']);
});

test('sahne PascalCaseScene.ts olmalı', () => {
  assert.deepEqual(rules('game/src/scenes/game-scene.ts'), ['file-name']);
  assert.deepEqual(rules('game/src/scenes/Game.ts'), ['file-name']);
});

test('Türkçe karakter ve genel Türkçe kelime', () => {
  assert.ok(rules('docs/ux/ekran-akışı.md').includes('ascii'));
  assert.ok(rules('game/src/assets/fonts/of-rakam.ttf').includes('tr-word'));
  assert.ok(rules('game/tools/once-sonra-shots.mjs').includes('tr-word'));
  assert.ok(rules('docs/ux/playtests/2026-12-03-yeni-ekran/a.png').includes('tr-word'));
  // oyun içi özel ad serbest
  assert.deepEqual(rules('game/src/systems/muhabbet.ts'), []);
  assert.deepEqual(rules('game/src/systems/weapons-tadil.test.ts'), []);
});

test('tarihli ad biçimi', () => {
  assert.ok(rules('docs/qa/2026-13-01-bugs.md').includes('date'));
  assert.ok(rules('docs/qa/2026-12-1-bugs.md').includes('date'));
  assert.deepEqual(rules('docs/qa/2026-12-02-dialog-bugs.md'), []);
});

test('docs/ yerleşimi: kök, alan, kod, ek klasörü', () => {
  assert.ok(rules('docs/notes.md').includes('docs-place'));
  assert.ok(rules('docs/misc/a.md').includes('docs-place'));
  assert.ok(rules('docs/ux/playtests/2026-12-03-x/render.mjs').includes('docs-code'));
  assert.ok(rules('docs/art/shots/a.png').includes('docs-place'));
  assert.deepEqual(rules('docs/art/reviews/2026-12-03-vfx/vfx-sheet.png'), []);
  assert.deepEqual(rules('docs/ux/playtests/2026-12-03-layout/assets/hud.png'), []);
  assert.ok(rules('docs/ux/playtests/2026-12-03-layout/Shot 1.PNG').includes('ascii'));
});

test('ADR ve komut adları', () => {
  assert.ok(rules('docs/decisions/14-platform.md').includes('file-name'));
  assert.ok(rules('.claude/commands/check.md').includes('file-name'));
});

test('tokens: kebab, snake, camel', () => {
  assert.deepEqual(tokens('onceSonra_shot-1.png'), ['once', 'sonra', 'shot', '1']);
});

test('front matter ayrıştırma ve doğrulama', () => {
  assert.equal(frontMatter('# yok'), null);
  assert.equal(frontMatter(FM()).owner, 'engineer');
  const files = ['docs/README.md', 'docs/engineering/a.md'];
  const read = (p) =>
    p === 'docs/README.md' ? FM('producer') + '[a](engineering/a.md)' : FM('ceo', 'final');
  const v = checkDocs(files, read).map((x) => x.msg);
  assert.ok(v.some((m) => m.includes('owner "ceo"')));
  assert.ok(v.some((m) => m.includes('status "final"')));
});

test('dizin satırı: docs/README.md ya da klasör README.md', () => {
  const files = [
    'docs/README.md',
    'docs/design/research/README.md',
    'docs/design/research/2026-12-01-x.md',
    'docs/qa/y.md',
  ];
  const read = (p) =>
    p === 'docs/design/research/README.md'
      ? FM('research-analyst') + '2026-12-01-x.md'
      : p === 'docs/README.md'
        ? FM()
        : FM();
  const v = checkDocs(files, read).filter((x) => x.rule === 'docs-index');
  assert.deepEqual(
    v.map((x) => x.path),
    ['docs/qa/y.md'],
  );
});

test('ADR dizini numarayla, ek klasörü bir belgeden linkli', () => {
  const files = [
    'docs/decisions/README.md',
    'docs/decisions/0001-a.md',
    'docs/decisions/0002-b.md',
    'docs/ux/playtests/README.md',
    'docs/ux/playtests/2026-12-03-a/x.png',
    'docs/ux/playtests/2026-12-03-b/y.png',
  ];
  const read = (p) =>
    p === 'docs/decisions/README.md'
      ? FM('producer') + '| 0001 | A | Kabul |'
      : p === 'docs/ux/playtests/README.md'
        ? FM('qa-engineer') + '[a](2026-12-03-a/)'
        : '# ADR';
  const v = checkDocs(files, read).map((x) => `${x.rule} ${x.path}`);
  assert.ok(v.includes('docs-index docs/decisions/0002-b.md'));
  assert.ok(!v.includes('docs-index docs/decisions/0001-a.md'));
  assert.ok(v.includes('docs-attach docs/ux/playtests/2026-12-03-b/'));
  assert.ok(!v.includes('docs-attach docs/ux/playtests/2026-12-03-a/'));
  assert.ok(!v.some((x) => x.startsWith('front-matter docs/decisions/0001')));
});

test('izin listesi: tam yol ve klasör öneki; check tekrar yazmaz', () => {
  assert.ok(allowed({ path: 'game/src/ui/bossArt.ts' }, { 'game/src/ui/bossArt.ts': 'x' }));
  assert.ok(allowed({ path: 'docs/x/a.md' }, { 'docs/x/': 'x' }));
  assert.ok(!allowed({ path: 'game/src/ui/heroArt.ts' }, { 'game/src/ui/bossArt.ts': 'x' }));
  const v = check(['game/src/ui/bossArt.ts', 'game/src/ui/bossArt.ts'], () => null);
  assert.equal(v.length, 1);
});

test('dış skill: skills-lock.json kaydı varsa önek muaf, yoksa kırmızı', () => {
  const lockOk = [...EXTERNAL_SKILLS][0];
  if (lockOk) assert.equal(checkPath(`.claude/skills/${lockOk}/SKILL.md`).length, 0);
  const bad = checkPath('.claude/skills/not-in-lock-xyz/SKILL.md').map((x) => x.rule);
  assert.ok(bad.includes('dir-name'));
});
