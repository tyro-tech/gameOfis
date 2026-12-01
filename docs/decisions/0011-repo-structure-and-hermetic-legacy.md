# 0011. Stüdyo tipi repo yapısı; dondurulmuş prototip kendi kopyasıyla
- Durum: Kabul
- Tarih: 2026-12-01 · Karar veren: Cenk ("onay, uygula")

## Bağlam
Repo yama üstüne yama büyüdü: `docs/` kökünde Türkçe, büyük harfli, sahipsiz 12 belge vardı; dondurulmuş prototip, sprite motoru ve arşiv kökte dağınıktı. Üstüne rollere bölünmüş bir ajan takımı (CEO/Producer, Game Designer, Narrative Designer, Artist, Engineer, QA/UX) kurulacak; her rolün sahip olduğu klasör belli olmalı.

Ayrıca ADR 0009'daki ortak ara sahne modülü (`shared/cutscenes.js`) "donmuş" prototipi fiilen dondurmuyordu: oyunda yapılan her sahne değişikliği prototip derlemesini de değiştiriyordu.

## Karar
- Dokümanlar disipline göre: `docs/{design,narrative,art,ux,qa,engineering,production}/`, ortak kararlar `docs/decisions/`. Harita ve adlandırma kuralları: `docs/repo-structure.md`; rol ve sahiplik: `docs/production/team-charter.md`.
- Dosya ve klasör adları İngilizce kebab-case. İstisnalar: kökteki geleneksel büyük harfli dosyalar (`README.md`, `CLAUDE.md`), kod kuralı gereği PascalCase sınıf dosyaları, prototipten gelen veri tablosu adları.
- Dondurulmuş her şey `legacy/` altında: `prototype-v2/`, `sprite-engine/`, `prototype-v1/`, `style-study.html`. Prototipin içi değişmez. `build.py`'nin göreli yolları (`../../sprite-engine`, `../../shared`) bu yüzden `legacy/` içinde aynen çalışır.
- Ara sahne çizimleri ikiye ayrıldı: canlı kaynak `game/src/art/cutscenes.js` (oyun sahibidir, değişebilir); prototipin derlediği dondurulmuş kopya `legacy/shared/cutscenes.js`. Bu, ADR 0009'un "tek kaynak" maddesinin yerini alır; 0009'un diğer maddeleri (env üzerinden sprite erişimi, panel metinleri veri olarak) geçerli.

## Sonuçlar
- Prototip derlemesi hermetik: oyundaki sahne değişikliği `legacy/prototype-v2/index.html`'i değiştirmez; `npm run proto:test` hep aynı şeyi test eder.
- İki kopya ayrışabilir; bu bilinçli. Prototip yalnızca referans ve atlas kaynağıdır (`npm run game:export`).
- Yeni belge nereye gider sorusunun tek cevabı `docs/repo-structure.md`.
