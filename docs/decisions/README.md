# Karar kayıtları (ADR)

Önemli teknik/ürün kararları burada, kısa ve değişmez biçimde tutulur. "Neden böyle?" sorusunun cevabı buradadır.

- Dosya adı: `NNNN-kebab-case-english-title.md` (sıradaki numara, dört hane). Başlık ve metin Türkçe.
- Karar değişirse eski dosya silinmez; durumu `Yerini aldı: NNNN` olur, yeni ADR yazılır.
- Şablon:

```markdown
# NNNN. Başlık
- Durum: Önerildi | Kabul | Yerini aldı: NNNN
- Tarih: YYYY-AA-GG · Karar veren: Cenk

## Bağlam
## Karar
## Sonuçlar
```

| # | Karar | Durum |
| --- | --- | --- |
| 0001 | Phaser 3 + Vite + TypeScript, mobil paket Capacitor | Kabul |
| 0002 | Fizik motoru yok: grid + itme | Kabul |
| 0003 | Prototip içerik kaynağı, JSON export ile Phaser'a akış | Yerini aldı: 0010 |
| 0004 | Görsel stil: pixel art | Kabul |
| 0005 | Git yalnızca yerel | Yerini aldı: 0012 |
| 0006 | Kökte npm workspace + tek komutla kontrol | Kabul |
| 0007 | ESLint + Prettier, prototip hariç; yerel pre-commit hook | Kabul |
| 0008 | IT şirketi konsepti, Kartal Yuvası; İbo ve Serkan; gazete silah değil | Kabul |
| 0009 | Ara sahne çizimleri ortak modülde (shared/cutscenes.js) | Kısmen yerini aldı: 0011 |
| 0010 | Prototip donduruldu; JSON + Phaser tek kaynak | Kabul |
| 0011 | Stüdyo tipi repo yapısı; dondurulmuş prototip kendi kopyasıyla | Kabul |
| 0012 | GitHub'da public repo, oyun GitHub Pages'te | Kabul |
