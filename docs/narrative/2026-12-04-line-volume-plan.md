---
title: Satır hacim planı (Faz 1–3) ve Faz 4 öncesi tavan
owner: narrative-designer
status: draft
updated: 2026-12-04
---

# Satır hacim planı

Yol haritası Faz 1 çıktısı (`../production/2026-12-04-vision-roadmap.md`, risk 2 "metin hacmi", açık soru 5). Dayanak: vizyon §5 (çay ocağı satır hedefleri), ADR 0017 (satır şeması, `once`, `cd`, `pri`), story-bible (Murat yayı, Defter, istek/korku). Bu belgede oyun metni yok; yalnız sayılar ve kurallar. Satırlar `docs/production/approvals/` üzerinden onaya gider.

**Hedef:** Hades ölçeği değil Hades mimarisi. Az sayıda tek seferlik hikâye satırı, tekrar hissini önleyecek kadar derin dolgu, CEO'nun bir iş gününde okuyabileceği partiler.

## 1. Bugünkü stok (2026-12-04)

| Kaynak | Satır |
| --- | --- |
| Kimlik defteri (`lines/ids.json`), toplam | 3.139 (1.120 grup) |
| `quip` / `reply` (10 persona + Murat) | 1.051 / 672 |
| Pınar `quip` + `reply` | 138 + 72 = 210 |
| Diğer 9 persona, `quip` + `reply` (her biri) | 145–213 |
| Murat, tüm kanallar (`dialog.murat*`, `muhabbet`, `quip`/`reply`) | ≈ 435 |
| Düşman lafı `say` | 320 |
| Boss girişi `bossq` (5 boss) | 70 |
| Koşullu ilk paket (N4, onayda) | 30 |

Sonuç: saha balonu (bark) ve sahadaki Murat (npc) havuzları zaten derin. Eksik olan koşullu katman ve çay ocağı (hub).

## 2. Kurallar

1. **İki katman.** Hikâye satırı (`once: true`) yalnız tek seferlik olaya bağlanır: ilk kez, eşik geçişi, haftaya özgü ipucu. Geri kalan her şey dolgudur (`once` yok, `cd` var).
2. **Dolgu derinliği maruziyetten hesaplanır**, hikâye sayısından değil. Bir bant bir Hikâye turunda N kez tetikleniyorsa bantta en az ⌈N / 2⌉ satır olur: aynı satır bir turda en çok iki kez duyulur. Varsayım (Game Designer ölçümüyle güncellenir): deneme başına %40 Fesih, tur başına ≈ 17 mesai ve 17 çay ocağı ziyareti.
3. **Bant tabanı.** Turda 3+ kez tetiklenen her koşullu bant en az 3 satır; tek satırlık bant yalnız `once` için. Çay ocağı dolgusu `cd ≥ 3` sabah.
4. **Önce Pınar.** Hikâye tek personalı; koşullu bark yalnız Pınar'a yazılır. Diğer personalara koşullu satır Faz 4 sonrası (Survivor), persona başına en çok 6.
5. **Dolu havuza ekleme yok.** Hedefe ulaşmış bantta yeni satır eklenmez, en zayıf satır değişir (`gameOffice-dialogue` §5). Bugünkü bark, npc ve `say` havuzları Faz 1–3 boyunca dondurulmuştur: yalnız değiştirme.
6. **Onay partisi.** Onay dosyası başına en çok 40 satır, tek kanal ağırlıklı; CEO günde en çok 2 parti (≤ 80 satır). Düz işlev metni (düğme, sayaç, mod adı dışında espri taşımayan sistem metni) onay istemez, partiye sayılmaz.
7. **Uzunluk.** Balon ≤ 40 (sert 42), hub ve panel ≤ 90; kısa boss kartı ≤ 32 hedeflenir (vizyon §7: ≤ 1 sn).

## 3. Kanal hedefleri (Faz 1–3, yeni satır)

Hikâye v1 = 2 hafta + 2. tur. "Hikâye" = `once`, "Dolgu" = tekrar edebilir.

| Kanal | İçerik | Hikâye | Dolgu | Toplam |
| --- | --- | --- | --- | --- |
| `hub` Murat | ilk kez 6 · ölüm nedeni 24 (6 neden × 2 hafta × 2) · ardışık Fesih 6 · ilişki eşiği 8 · Fesih eşiği 8 · gün/hafta 20 · 2. tur 36 | 108 | 30 (ölüm nedeni 12, ardışık 6, gün/hafta 12) | 138 |
| `hub` gelen geçen | 9 iş arkadaşı sahnesi × ≤ 6 satır; dokununca tek satır | 54 | 18 (karakter başı 2) | 72 |
| `hub` Bedo köşesi | 2 hafta × 3 durum | 6 | 4 | 10 |
| `hub` pano | 10 ipucu × 2 (başlık + satır) + 10 defter sayfası | 30 | 0 | 30 |
| `bark` Pınar | yeniden deneme 6 · düşük can 6 · boss intikamı 10 · sık 6 düşmandan intikam 12 · ardışık seri 3 · kalabalık 3 | 0 | 40 | 40 |
| `bossIntro` | 5 boss × (tekrar 4 + son ölüm 2 + Pınar cevabı 2); Kadrolu Pınar 12 | 12 | 40 | 52 |
| `npc` Murat | ipucu motifi: haftada 2 × 2 hafta × 2 tur + 4 yedek | 12 | 0 | 12 |
| `cut` | Defter finali ≤ 10 · gerçek son ≤ 12 · Patronun Oğlu ≤ 6 · 2. tur değişen panel ≤ 20 | 48 | 0 | 48 |
| **Toplam** | | **270** | **132** | **402** |

`ui` (Mesai Sözleşmesi, çay, mod adları) ≈ 40 satır ayrıca; espri içerenler partiye girer.

Dolgu payı %33. Vizyon §5'teki "dolgu her kategoride hikâyenin en az 2 katı" kuralı burada kural 2 ile değiştirilir: çay ocağı ziyaret sayısı (tur başına ≈ 17) hikâye havuzundan (108) azdır, 2× kural 216 dolgu ister ve onay akışını tıkar. Ölçümde tekrar hissi çıkarsa önce dolgu büyür (Game Designer ile, §6).

## 4. Persona hedefleri (Faz 1–3 yeni) ve tavan (Faz 4 öncesi, tüm kanallar toplamı)

| Konuşmacı | Yeni (Faz 1–3) | Nerede | Tavan |
| --- | --- | --- | --- |
| Ice Latte Pınar | ≈ 80 | bark 40, bossIntro cevabı 10, cut ≈ 30 | bark + reply ≤ 260 |
| Murat Bey | ≈ 165 | hub 138, npc 12, cut ≈ 15 | tüm kanallar ≤ 600 |
| AI Ajan Bedo | ≈ 18 | bossIntro 8, hub köşe 10 | `bossq.bedo` ≤ 25 |
| 4 boss (kuyruk, can, gm, m55) | 8'er | bossIntro | boss başı ≤ 25 |
| Kadrolu Pınar (2. tur) | 12 | bossIntro | ≤ 20 |
| 9 iş arkadaşı | 8'er (sahne ≤ 6 + dolgu 2) | hub | bark + reply bugünkü sayı (donuk) |
| Düşmanlar | 0 | — | `say` ≤ 320 (donuk) |

## 5. Faz 4 öncesi tavan

- Faz 1–3'te oyuna giren yeni satır **≤ 450** (yukarıdaki 402 + `ui` ≈ 40). Hikâye payı ≤ %70 (planda %67).
- Kimlik defteri toplamı **≤ 3.600** (bugün 3.139). Göçte silinen satır yeniden sayılmaz.
- Tavan dolunca ekleme durur, değiştirme sürer. Tavanı yükseltmek Cenk kararı.

**Gerekçe.**

- **Onay hızı:** 450 satır ≈ 12 parti ≈ 6 CEO iş günü; Faz 1–3 süresine (yol haritası, ≈ 15–21 gün) yayılınca onay kuyruğu birikmez.
- **Tekrar hissi:** çay ocağında tur başına ≈ 17 ziyaret, 138 Murat satırı: oyuncu bir turda aynı Murat satırını en çok bir kez duyar, iki turda en çok iki kez. Bark tarafı zaten derin; koşullu 40 satır mevcut havuzun önüne bant olarak geçer, onu büyütmez.
- **Kalite:** her yeni satır için 3 aday + punch-up; 450 satır ≈ 1.350 aday. Bundan büyüğü dolgu kalitesini düşürür.

## 6. Ölçüm ve gözden geçirme

- Bot ile bir Hikâye turu (Engineer, `dialog.mjs` / hub testi): çay ocağında aynı satır ≤ 2, koşullu bark aynı mesaide ≤ 1, 48 satırlık günler arası hafıza içinde tekrar 0.
- Faz 3 sonunda bu belge güncellenir: gerçek Fesih oranı, ziyaret sayısı, onay hızı (parti / gün). Tavan bu sayılarla Faz 4 için yeniden önerilir.

## 7. Açık sorular

1. Kural 2'nin vizyon §5'teki 2× kuralının yerine geçmesi (Game Designer onayı).
2. Kısa boss kartı her tekrar karşılaşmada mı, yalnız aynı gün yeniden denemede mi (GD + UX)? Satır sayısı ikisinde de aynı.
3. Diğer personalara koşullu satır (Survivor) Faz 4'te mi açılsın?
