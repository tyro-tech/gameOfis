---
title: Karar kayıtları (ADR) dizini
owner: producer
status: living
updated: 2026-12-04
---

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
| 0001 | Phaser 3 + Vite + TypeScript, mobil paket Capacitor | Yerini aldı: 0020 |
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
| 0013 | Sanal stüdyo: ajan ekibi + Kartal Yuvası canlı ofisi | Kabul |
| 0014 | Platform stratejisi: tek kod tabanı + ince platform katmanı; PC = web tarayıcı | Kabul |
| 0015 | Repo standardı: adlandırma, belge düzeni ve otomatik denetim | Kabul |
| 0016 | Oyun akışı ve mod mimarisi: tek akış durum makinesi, mod = yapılandırma, sürümlü kayıt + göç | Kabul edildi (Cenk 2026-12-04) |
| 0017 | Veri güdümlü diyalog motoru: tek satır şeması, tek seçici, tek konuşma kuyruğu | Kabul edildi (Cenk 2026-12-04) |
| 0018 | Boss karşılaşma çerçevesi: aşama makinesi, saldırı = veri, tek saat kilidi | Kabul edildi (Cenk 2026-12-04) |
| 0019 | Merkez sahnesi (çay ocağı): tek ekran, nesneler veriyle, saf görünüm + etki | Kabul edildi (Cenk 2026-12-04) |
| 0020 | Phaser 4.2.1 (tam sürüm sabit): piksel yuvarlama nesne başına, kırpma makas/filtre, geri dönüş tek merge revert | Kabul edildi (Cenk 2026-12-04) |
| 0021 | Dinamik diyalog kuralları: Gün Defteri, "dün" koşulları, özgüllük + öncelik, son kullanma (T12) | Kabul edildi (Cenk 2026-12-12) |
| 0022 | Survivor = Mülakat Günü: tek run, takvimsiz; takvime bağlı her şeyin eşlemesi | Kabul edildi (Cenk 2026-12-17) |
