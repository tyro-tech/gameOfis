# 0007. ESLint + Prettier, prototip hariç; yerel pre-commit hook
- Durum: Kabul
- Tarih: 2026-11-29 · Karar veren: Cenk

## Bağlam
`game/` büyüyecek; stil tartışması ve basit hatalar otomatik yakalanmalı. Prototip yoğun, tek satırlık bir stilde ve donmaya gidiyor.

## Karar
Kökte ESLint (flat config, typescript-eslint) + Prettier (`singleQuote`, `printWidth 110`). Kapsam: `game/`, `scripts/`. Hariç: `prototype-v2/`, `sprite-engine/`, `archive/`, `*.md`, üretilmiş JSON. `.githooks/pre-commit` değişen dosyalarda prettier + tüm lint + typecheck çalıştırır; `npm run setup` hook'u etkinleştirir (`core.hooksPath`). GitHub Actions yok (ADR 0005).

## Sonuçlar
- `game/` kodu tek seferlik formatlandı (ayrı `style:` commit'i; davranış değişmedi).
- Tam test (`npm run check`) hook'ta değil, elle çalışır; hook birkaç saniyede biter.
