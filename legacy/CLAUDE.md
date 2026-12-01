# legacy/ — Claude talimatları

Kök `CLAUDE.md` geçerli. Bu klasör **dondurulmuştur** (ADR 0010, 0011): referans ve atlas kaynağı olarak durur, içindeki dosyalar değiştirilmez (taşınabilir).

| Yol | Ne |
| --- | --- |
| `prototype-v2/` | tek HTML prototip v2.5. `index.html` build çıktısı; `npm run proto:build` aynı dosyayı üretmeli, `npm run proto:test` yeşil kalmalı. `npm run game:export` atlası buradan çıkarır. |
| `prototype-v2/CLAUDE.md` | prototipin tarihsel talimatları; içindeki `shared/…`, `sprite-engine/…` yolları bu klasöre (`legacy/`) görelidir. |
| `sprite-engine/` | prototipin gömdüğü pixel sprite motoru (tarayıcıda açınca sprite vitrini). |
| `shared/cutscenes.js` | prototipin derlediği ara sahne çizimlerinin dondurulmuş kopyası. Canlısı `game/src/art/cutscenes.js`; oyundaki değişiklik buraya taşınmaz. |
| `prototype-v1/` | ilk prototip. |
| `style-study.html` | 9 stil karşılaştırması (karar: pixel art, ADR 0004). |

`build.py` göreli yollar kullanır (`../../sprite-engine`, `../../shared`): bu üç klasör kardeş kalmalı.
