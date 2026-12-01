# OF!İŞ: Plaza Survivors

*Beyaz yaka paça hayatta kal.* — Türk plaza hayatında geçen, Vampire Survivors tarzı mobil roguelite.

Oyna: https://tyro-tech.github.io/gameOfis/

| Klasör | Ne |
| --- | --- |
| `game/` | Üretim oyunu, tek kaynak: Phaser 3 + Vite + TypeScript + Capacitor (iOS) |
| `docs/` | Stüdyo belgeleri: tasarım, anlatı, sanat, oyuncu deneyimi, QA, mühendislik, prodüksiyon, kararlar (ADR) — dizin: [`docs/README.md`](docs/README.md) |
| `promo/` | Tanıtım videosu (Remotion) |
| `legacy/` | Dondurulmuş prototip v2, sprite motoru, ilk prototip, stil çalışması (değiştirilmez) |
| `scripts/` | Repo geneli araçlar |

Repo haritası ve adlandırma kuralları: [`docs/repo-structure.md`](docs/repo-structure.md). Roller ve sahiplik: [`docs/production/team-charter.md`](docs/production/team-charter.md).

## Başlangıç

```bash
npm run setup      # bir kez (Node 24)
npm run game:dev   # http://localhost:5173
npm run check      # lint + format + prototip + birim + build + tam gün testi
```

Geliştirici/AI asistanı için bütün bağlam: **`CLAUDE.md`**.
