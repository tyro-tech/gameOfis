---
title: Mülakat karnesi sadeleştirme (Aday Değerlendirme Formu, tek ekran)
owner: ux-designer
status: draft
updated: 2026-12-18
---

# Mülakat karnesi: tek ekran, üç katman

Cenk (2026-12-18): karne telefonda üstten ve alttan kesiliyor, fazla kalabalık; "kolay okunur, kolay anlaşılır, kaos yok".

## Sorun (ölçü)

Eski kart tek uzun akıştı: 3 paragraf söz, 4 rakam, prim + döküm, 3 satır ipucu/hedef, Çıkış sebebi + söz, En verimli kalem (3 satır + hasar), Kasa, kadro ikonları, Sicil bandı, Hedef çubuğu. İçerik ekrana sığmayınca `ScrollArea` devreye giriyordu (üst ve alt kenarda yarım satır, "kesik" görüntü). Oyuncu ilk 3 saniyede "ne oldu, ne kazandım, ne yapayım" cevabını bulamıyordu.

## Karar

Tek ekran, kaydırma yok (390×844, 402×874, 375×667). Üç katman:

| Katman | İçerik |
|---|---|
| Üst | form adı, başlık, damga (REDDEDİLDİ / ONAYLANDI), **tek** söz satırı (öldüren sebebin satırı; kapanış paragrafları ayrıntıya) |
| Orta | üç büyük rakam: Çıkış saati · Prim · En iyi (kazanınca: Rekor ticket); ölünce "Çıkış sebebi" satırı (ad; saat zaten ilk rakam) |
| Alt | En verimli kalem: ikon + ad + % (tek satır), **tek** ipucu satırı, varsa tek satır Sicil rozeti |
| Dipte sabit | "Ayrıntılar ▾" satırı (44 px) → gövde Ayrıntılar'a döner, "Özet ▴" ile geri |
| Sabit | TEKRAR BAŞVUR (52 px) + Ana menü (44 px) |

Ayrıntılar (aynı kart, aynı yükseklik, üst kısım ve düğmeler yerinde; açılınca hiçbir şey kaymaz): Seviye · Ticket · Kasa, ilk 3 silah (ikon, ad, hasar · %, pay çubuğu), kadro ikonları, prim dökümü + ilişki satırları, değerlendirilmeyen terfi, karne sözü + kapanış paragrafları, "HEDEF TAMAM" satırları, Sicil başarım bandı (tam metin). Ayrıntılar özetten ~170 px uzunsa kart şişmez: yalnız gövde kayar (fade + tekerlek/sürükleme/PageUp-Down).

### Neden sekme/akordeon değil de gövde değişimi
Akordeon açılınca kart büyür, düğmeler ve "Ayrıntılar" satırı parmağın altından kayar (yanlış dokunuş). Gövdeyi aynı alanda değiştirince kart yüksekliği sabit: parmak devamlılığı bozulmaz, düğmeler hep alt güvenli alanın üstünde.

## Birleştirmeler
- "Değerlendirilmeyen terfi" + "Kartvizit ile Rahat Ayakkabı henüz tanışmadı" + "Sonraki hedef …" aynı ipucunu üç yerde söylüyordu. Kartta tek satır: gizli son > karne ipucu > sonraki hedef (öncelik sırası). "Değerlendirilmeyen terfi: N" Ayrıntılar'a taşındı.
- "Sicile işlendi" bandı (110 px) kartta tek satırlık rozet (28 px, başlık + "+N"); tam metin Ayrıntılar'da. Ayrıntılar satırının üstünde kırmızı sayı rozeti: bu run'da biten hedef sayısı.

## Dokunma ve klavye
- Ayrıntılar satırı 44 px yüksek, tam genişlik; PC: ok tuşlarıyla odak halkası, Enter/Space; Esc = Ana menü (değişmedi).
- Kaza koruması aynı: düğmeler 450 ms soluk ve pasif.
- Ayrıntılar'da kaydırma: gövde alanı (tekerlek, sürükleme, PageUp/PageDown/Home/End).

## Uygulama
- Mod verisi: `modes.json karneRules.iv.layout = "compact"` (+ `text.details`, `text.summary`). Düzen kararında mod adı yok; `layout` yoksa (Hikâye, Fazla Mesai, Vaka, takvimli gün) bugünkü kart pikseli piksele aynı.
- Kabuk `game/src/ui/karne-compact.ts`, içerik toplama `UIScene.showOverCompact`.
- Kare aracı: `game/tools/playtests/2026-12-18-survivor-karne-simplify-shots.mjs` → `docs/generated/survivor-karne-simplify/` (`before-` / `after-`).

## Önce / sonra
Kareler `docs/generated/survivor-karne-simplify/` (commit edilmez): 390×844, 402×874, 375×667 (DPR 3) ve PC 1280×800; ölüm (Deadline Koşucusu 10:07), 18:00 kazanç, sonra: Ayrıntılar açık, önce: kart sonu.

## Açık
- Karne sözü (`karneRules.iv.quip` "Görüşme erken bitti…") ve kapanış paragrafları artık yalnız Ayrıntılar'da: Narrative kartta görünmesini isterse orta katmana tek satır olarak eklenir (şimdi tek söz kuralı).
- `sahmeran` (İK maiyeti) ve `sizi` için `lose.json` satırı yok (öldürürse genel zombi metni, Çıkış sebebi "Belirsiz" ya da yok): Narrative'e devir.
