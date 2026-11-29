# 0003. Prototip içerik kaynağı, JSON export ile Phaser'a akış
- Durum: Kabul (port bitince gözden geçirilecek)
- Tarih: 2026-11 · Karar veren: Cenk

## Bağlam
Mekanik ve mizah hızlı denenmeli; Cenk prototipi telefonda oynayıp onaylıyor. İki yerde ayrı ayrı metin/denge tutmak tutarsızlık yaratır.

## Karar
Metin, denge ve sprite'lar prototipte değişir. `npm run game:export` prototipi headless açar; atlası ve veri tablolarını `game/public/assets` ve `game/src/data/*.json`'a yazar. Bu JSON'lar elle düzenlenmez.

## Sonuçlar
- Tek kaynak, tek yönlü akış.
- Port tamamlanınca prototip donar; o andan sonra JSON + Phaser kaynak olur (yeni ADR ile).
