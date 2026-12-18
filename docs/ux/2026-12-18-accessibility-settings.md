---
title: Ekran ayarları (hasar sayıları, yanıp sönmeyi azalt, efekt saydamlığı, kahraman hep üstte)
owner: ux-designer
status: draft
updated: 2026-12-18
---

# Ekran ayarları

Cenk onayı: VS kıyası öneri 6 (`design/research/2026-12-18-vs-pc-mobile-comparison.md`). Dört ayar, tüm modlarda, hepsi varsayılanda bugünkü görünüm (varsayılan oyun bayt bayt aynı). Kayıt şeması değişmez: ayarlar `localStorage` (`ui/access.ts` `Access`, `of_dmgnum`, `of_noflash`, `of_vfxa`, `of_herotop`), kayıt dilimine girmez.

## Yer
Ayarlar → **Ekran** sekmesi (başlıkta Oyun · Ses · Erişim · Ekran · Kayıt; oyun içi molada Ses · Erişim · Ekran). Oyun içi Ekran sekmesi masaüstünde eskisi gibi tam ekran + tuş ipuçlarını da taşır. Satır 54 px (dokunma kutusu 46), seçici okları 44×44 dokunma, 375/390/402 genişlikte panel 340'a sığar. Sekme adı "Ekran" seçildi: 5 sekmede "Görüntü" 320 genişlikte sığmıyordu.

## Ne değiştirir
| Ayar | Varsayılan | Açıkken / seçilince |
|---|---|---|
| Hasar sayıları | Açık | Kapalıyken yalnız vuruş sayıları gizlenir (`GameScene.floatText`, `k` 'num'/'crit'); altın, "TORPİL" gibi bilgi yazıları kalır. Simülasyon aynı (RNG çağıranda tüketilir). |
| Yanıp sönmeyi azalt | Kapalı | Düşman vuruş parlaması beyaz dolgu yerine ezilme + hafif aydınlanma (ADD `0x3a3a3a`); Deadline Koşucusu uyarısı 4–11 Hz yanıp sönme yerine sabit sıcak ton (yerdeki şerit zaten uyarıyı taşır); kahraman hasar sonrası 15 Hz titreme yerine sabit %60, kırmızı dolgu yerine kırmızıya çarpım; tam ekran renk flaşı %32 → %10 ve daha yumuşak sönüş; boss girişi (VS) ve kapak şimşeği sakin yol; ulti hazır disk flaşı, kritik sayı beyaz-sarı yanıp sönmesi, boss çubuğu beyaz vuruş parlaması, kalkan kırılma flaşı, başlıktaki kamera flaşı kalkar. Bilgi kalır (renk, ezilme, zemin şeridi). |
| Efekt saydamlığı | %100 | %100 / %70 / %40: yalnız kahramanın silah efektleri (mermi, post-it/tepsi yörüngesi, ışın, halka, alan, birikinti, kaşe, Excel, isabet kıvılcımı, silah parıltısı). Düşman uyarıları, hasar sayısı, ulti, kahraman ve boss ışığı değişmez. |
| Kahraman hep üstte | Kapalı | Kahraman derinliği `1e6+1.12`: silah efektlerinin, kıvılcımların ve y sırasında önünde duran düşmanların üstü; ton/karanlık ve ışık katmanı yine üstte. |

## Kanıt
Kareler (402×874, DPR 2, `?test`, sessiz): `docs/generated/accessibility-settings/` (`ayarlar-*`, `savas-402-*`); üretim `node game/tools/accessibility-shots.mjs`.

## Narrative'e (espri yeri)
Etiketler düz işlev adı, espri yok. Narrative isterse şu satırlara bir cümle: "Yanıp sönmeyi azalt" alt yazısı ("flaş ve titreme yumuşar") ve "Hasar sayıları" (alt yazı yok, ör. "Performans ölçümü gizli").
