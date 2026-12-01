---
title: Dinamik plan: her gün farklı
owner: game-designer
status: approved
updated: 2026-12-01
---

# Dinamik plan: her gün farklı, her karakter farklı

Cenk, 2026-12-01: "İnsanlara her gün aynı yemeği vermek istemiyorum. Her karakterin dosyası, dinamiği olmalı; her günü farklı, her karakterle ve her düşmanla ilişkisi farklı olmalı. Karakterin algoritması, olasılıkları farklı. Oyun ve karakterler statik olmamalı."

## İlke

Bir roguelite'ın tekrar oynanma değeri sabit içerikten değil, **olasılık katmanlarının çarpımından** gelir. Her katman küçük olabilir; katmanlar birbirinden bağımsız seçilince bir mesai öncekine benzemez.

Her karakterin bir **karakter dosyası** olur (veri, kod değil). Dosya, ortak bir algoritmaya o karakterin ağırlıklarını verir. Yeni karakter eklemek = yeni dosya; yeni sistem eklemek = her dosyaya bir alan.

## Katmanlar

| # | Katman | Ne değişir | Karakter dosyasındaki alan | Durum |
|---|---|---|---|---|
| 1 | **Sabah varışı** | Araçtan sonra tek panel: çay ocağı, turnike, lobide biriyle karşılaşma, masan. Tür karakterin ağırlıklarıyla seçilir, dünkü tekrar etmez. | `arrive.w`, karaktere özel paneller | **Yapıldı** |
| 2 | **Bağlamlı replikler** | Satır gün, saat, vuran düşman, boss, kritik can ve ilk terfiye göre seçilir. | `quip.json` `durum@etiket` | Canlıda |
| 3 | **Günün ruh hali** | Her mesai başında karaktere özel 3–4 ruh halinden biri tohumlu seçilir (ör. Hale: "Neyse" / "Bugün değil" / "Sessiz mod"). Küçük stat oynaması ve o ruh haline özel replikler (`@mod` etiketi). | `dossier.json` `mood` | **Yapıldı** |
| 4 | **Düşmanla ilişki** | Her karakterin bir **baş belası** düşmanı (daha sık gelir, daha çok laf atar, kahraman daha sert cevap verir) ve bir **zaafı** (o düşmana karşı biraz daha zayıf) olur. Kahramanın cevap verme olasılığı karaktere göre değişir: Serkan geveze (%40), Hale suskun (%10), Timur yalnız durunca. | `dossier.json` `nemesis`, `weak`, `talk` | **Yapıldı** (baş belası dalgada ×1,6 ve iki kat cevap, zaaf +%20 hasar, konuşkanlık %10–40) |
| 5 | **Karakterler arası ilişki** | Diğer personalar ofiste NPC olarak belirir. Ne söyleyeceği ilişkiye göre seçilir: Serkan ↔ Nuri rekabet, Hale ↔ Timur sessiz ittifak, Hüseyin ↔ Mehmet tutanak/kayıt gerilimi, Mahmut ↔ İbrahim eski toprak. Lobi panelleri bu ilişkilerin ilk tohumu. | `rel: {persona: tür}` | Sırada |
| 6 | **Olay sırası** | Gün içi olaylar (yalaka halkası, reply-all fırtınası, Murat Bey ziyareti) sabit zaman çizelgesinden çıkar; her gün havuzdan, karakterin olasılıklarıyla seçilir ve sıralanır. | `events.w` | Sırada |
| 7 | **Murat Bey'in gönlü** | Murat'ın her karaktere hatırı ayrı ve değişken: borç (Serkan), hatır (Nuri), saygı (Timur). Çay sıklığı ve iyileştirme miktarı buna bağlı; twist'ler ve kartlar onu yükseltip düşürür. | `murat: {hatir, start}` | Sırada |

## Kurallar

- **Tohumlu rastgelelik:** gün + run + karakter. Aynı kayıtla aynı gün tekrar edilebilir, test edilebilir. `Math.random` yok.
- **Tekrar hafızası:** "dünküyle aynı tür gelmez" kuralı her katmanda.
- **Etkiler küçük, toplamı belirgin:** tek bir katman dengeyi bozmaz (±%10–15). `npm run game:balance` ile ölçülür.
- **Her katmanın testi:** dağılım testi (ağırlık sırası tutuyor mu), tekrar testi, içerik uzunluğu testi.

## Sıradaki adım önerisi

Katman 3 ve 4 yapıldı. Sırada 5 (ofiste diğer karakterler, ilişkiye göre konuşur) ve 6 (gün içi olayların her gün karakterin olasılıklarıyla seçilmesi).
