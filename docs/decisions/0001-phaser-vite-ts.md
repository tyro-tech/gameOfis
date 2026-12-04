# 0001. Phaser 3 + Vite + TypeScript, mobil paket Capacitor
- Durum: Yerini aldı: 0020 (Phaser 4.2.1, 2026-12-04)
- Tarih: 2026-11 · Karar veren: Cenk

## Bağlam
Prototip tek dosya vanilla JS + canvas. Üretim için tip güvenliği, modülerlik, sahne yönetimi, atlas/animasyon desteği ve iOS/Android paketi gerekiyor.

## Karar
`game/` Phaser 3.90 + Vite 5 + TypeScript 5 (strict). Mağaza paketi Capacitor ile.

## Sonuçlar
- Web'de geliştirilir, telefonda aynı Wi‑Fi'den test edilir; native kod yok.
- Phaser bundle'ı büyük (~1,5 MB); gerekirse kod bölme ile küçültülür.
