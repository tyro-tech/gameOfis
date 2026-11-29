---
description: Donmuş prototipten sprite atlasını yenile (ADR 0010) ve farkı özetle
---
1. `npm run game:export` (yalnızca atlas; `--data` veri tablolarını prototipten EZER, kullanma).
2. `git diff --stat game/public/assets` ile neyin değiştiğini göster.
3. `npm run game:build` ile her şeyin tuttuğunu doğrula.
