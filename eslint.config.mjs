// ESLint flat config — game/ (TypeScript) + kök araç script'leri.
// legacy/ (dondurulmuş prototip, sprite motoru, arşiv) ve ara sahne çizimleri bilinçli olarak dışarıda: yoğun tek-dosya stili korunur.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      'legacy/**',
      'game/src/art/cutscenes.js', // prototip stilinde ara sahne çizimleri (ADR 0009, 0011)
      'game/ios/**',
      'game/public/sw.js',
      'Claude outputs/**',
      '.claude/worktrees/**', // diğer oturumların worktree'leri
      'promo/**', // tanıtım videosu: kendi ESLint yapılandırması (promo/eslint.config.mjs, `npm run lint` orada)
    ],
  },
  js.configs.recommended,
  {
    files: ['game/src/**/*.ts'],
    extends: [...tseslint.configs.recommended],
    languageOptions: { globals: globals.browser },
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      '@typescript-eslint/no-non-null-assertion': 'off',
      'no-constant-condition': ['error', { checkLoops: false }],
      eqeqeq: ['error', 'smart'],
    },
  },
  {
    // Playwright testleri: Node'da çalışır, page.evaluate içindeki kod tarayıcıda
    files: ['game/tests/**/*.mjs'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  {
    files: [
      'scripts/**/*.mjs',
      'game/tools/**/*.mjs',
      'studio/**/*.mjs',
      'docs/art/**/*.mjs', // sanat belgesi yanındaki üretim betikleri (ör. docs/art/2026-12-03-painted-icon/build.mjs)
      '*.mjs',
      'game/vite.config.ts',
    ],
    extends: [...tseslint.configs.recommended],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    // docs/ altındaki önizleme/üretim script'leri (mock render, ikon build): Node + tarayıcı, tek seferlik araç
    files: ['docs/**/*.mjs'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
    rules: { 'no-unused-vars': 'warn' },
  },
  prettier,
);
