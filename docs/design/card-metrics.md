---
title: Terfi kartı ölçümü (teklif/seçim ve evrim oranı)
owner: game-designer
status: draft
updated: 2026-12-11
---

Not: tempo seçimi (kısa/tam mesai) 2026-12-10'da kaldırıldı; gün tek tempo, boss hariç 3 dk; Öğle Arası yok. Bu belge tarihî kayıttır.

# Terfi kartı ölçümü

Yol haritası R1. `npm run game:balance` artık her koşunun sonunda kart tablosu basar. Sayım bot tarafında yapılır
(`game/tools/balance.mjs`, `G.options` okunur); oyun kodu değişmedi.

## Tablo nasıl okunur

| Sütun      | Anlamı                                                               |
| ---------- | -------------------------------------------------------------------- |
| teklif     | kartın göründüğü terfi sayısı (3 karttan biri olarak)                |
| seçim      | botun o kartı seçtiği terfi sayısı                                   |
| seçim%     | seçim / teklif (bot rastgele seçer: beklenen ~%33; sapma = gürültü)  |
| teklif/run | koşu başına ortalama teklif                                          |
| run%       | kartın en az bir kez teklif edildiği koşu oranı                      |
| tür        | silah (`w`), pasif (`p`), özel kart (`perk`), evrim (`evo`) toplamı  |
| evrim K=…  | evrim kartını en az bir kez **gören** ve **alan** koşu oranı, K başı |

Kart anahtarı `tür:id` (`w:latte`, `p:espresso`, `perk:fatura`, `evo:venti`, `heal:40`).

## İlk ölçüm (2026-12-01, kısa mesai, kısa doğrulama)

`N=3 K=1 npm run game:balance` — Pınar, Mahmut, İbrahim, Serkan; 12 koşu, hepsi mesaiyi bitirdi, `ERR []`.

- **Evrim:** 12 koşunun 1'inde görüldü ve alındı (%8; yalnız Pınar, `evo:venti`). Denetimdeki %1,5'ten yukarıda,
  EVO_LV=4 hedefi olan ≥%25'in çok altında.
- **Tür payı:** silah teklifi 212 (seçim 66), pasif 106 (37), özel kart 65 (24), evrim 1 (1).
- **En çok teklif:** `p:espresso` (2,08/run), `w:atas` (1,92), `p:ayakkabi` (1,75). Persona silahları
  (`w:hallederiz` 1,08, `w:lazer` 0,75) ve özel kartlar (persona başı 0,2–0,8/run) seyrek.
- İbrahim koşu başı sv 5,7'de kalıyor (diğerleri 9,7–16,7): az terfi = az kart; evrim penceresi neredeyse kapalı.

N=3 gürültülüdür; karar için en az `N=16`, tercihen tüm personalar. Sonraki adım: EVO_LV/ağırlık ayarından önce
N=16 kısa mesai tabanı, ardından İbrahim'in düşük terfi hızının kökü.
