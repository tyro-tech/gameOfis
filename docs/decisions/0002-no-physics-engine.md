# 0002. Fizik motoru yok: grid + itme
- Durum: Kabul
- Tarih: 2026-11 · Karar veren: Cenk

## Bağlam
Ekranda yüzlerce düşman olacak. Arcade/Matter fizik motoru bu ölçekte mobilde pahalı ve deterministik değil.

## Karar
Prototipteki uzaysal grid + basit itme (separation) mantığı TypeScript'e birebir taşınır; Phaser yalnızca render, input, sahne ve kamera için kullanılır.

## Sonuçlar
- Davranış prototiple aynı kalır, port kolaylaşır.
- Çarpışma şekilleri daire; karmaşık geometri gerekirse yeniden değerlendirilir.
