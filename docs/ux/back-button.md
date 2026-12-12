---
title: Geri düğmesi: tek konum, tek bileşen, Esc (T31)
owner: ux-designer
status: draft
updated: 2026-12-12
---

# Geri düğmesi (T31)

Cenk: "geri tuşu yok menü kısmında onları da koyalım." Kural: **tam ekran her alt ekranda sol üstte görünür bir Geri vardır, her ekranda aynı yerde; PC'de Esc aynı işi yapar.** Telefonda tarayıcı/sistem geri tuşu oyunu kapatabilir, oyuncunun oyun içinde güvenli bir çıkışı olmalı.

## Bileşen ve ölçüler

- Kod: `game/src/ui/back-button.ts` (`backButton(scene, onTap, ad = 'Geri')`), yerleşim saf: `game/src/ui/back-box.ts` (birim testi `back-box.test.ts`).
- Koyu ikincil düğme (`ui/theme.ts` `button`, `btn2`), yazı "‹ Geri"; ad hedefi söylüyorsa "‹ Modlar", "‹ Ana menü".
- Konum: güvenli alan sol üst köşesinden **12 px içeri, 8 px aşağı** (mantıksal px). Telefonda (12, 8), PC'de aynı. Yükseklik **44**, genişlik ≥ 96 (ad uzadıkça 9 px/harf + 28).
- İçerik düğmenin altından başlar (`backBottom` = 60 + güvenli alan üstü). Masaüstünde sayfa düğmenin sağında kalıyorsa (≥ 124 px) yan yana durur, aşağı itilmez; dar pencerede aşağı itilir.
- Esc ve Backspace düğmeyle aynı işi yapar (`ui/keys.ts` `onBack`); açık modal (Ayarlar) varken susar. Sahneler `onBack`'i ayrıca bağlamaz.
- Tab sırasında ilk öğedir; Enter/Space hâlâ sarı ana düğmeye basar.

## Ekran taraması (önce → sonra)

| Ekran | Önce | Sonra |
|---|---|---|
| Özlük (menüden / çay ocağından) | yalnız alt sarı "Kapat" | sol üst "‹ Geri" eklendi, "Kapat" kaldı |
| Sicil (menüden / çay ocağından) | alt "‹ Geri" vardı, sol üstte yok | sol üst "‹ Geri" eklendi (alt satır kaldı) |
| Çay ocağı | sağ üstte "Ana menü" | sol üste "‹ Ana menü" taşındı (başlık yanına kaydı) |
| Personel Dosyası (persona seçimi) | sol üst "‹ Modlar" vardı, konumu kendine özel | ortak bileşene bağlandı, konum standart; sayaç 12 px aşağı |
| Ayarlar paneli | ✕ + alt "Kapat" | alt düğme "‹ Geri" oldu (✕ ve Esc duruyor) |

Geri yok, bilerek: **mod ekranı** (kök; Geri nereye gitsin), **kapak/açılış**, **hafta sonu Özlük** (zincir adımı; tek çıkışı "Pazartesi'ye dön", Esc aynı), **Mesai Kartı** (Esc = lanetsiz başlat, geri değil), **ara sahneler/HeroIntro** (Geç/Devam), **mola** (Devam et; Esc molayı açar/kapatır, değişmedi), **tutanak** ("Ana menü"). Modallar kendi kapatmasını taşır: terfi ayrıntı sayfası "Geri", sözleşme seçici "×", Fazla Mesai kartı "Vazgeç", Kapsam Dışı "Vazgeç".

## Akış düzeltmesi

Özlük "Kapat" menüden açılınca mod ekranına (`quit`) atlıyordu, Sicil ise Personel Dosyası'na dönüyordu. Artık ikisi de oraya döner (`systems/hub-room.ts` `shopClose` → `back`). Çay ocağından açılınca ocağa dönüş aynı.

## Denetim

`node game/tests/back.mjs [--shots klasör]`: her alt ekranda Geri görünür, ≥ 44 pt, sol üstte, tüm ekranlarda aynı (x, y); dokunma ve Esc önceki ekrana götürür; Ayarlar "‹ Geri" ve Esc ile kapanır; mola Esc davranışı bozulmadı. Telefon 390×844 (DPR 2) ve PC 1280×720. Kareler: `t31-*.png`.
