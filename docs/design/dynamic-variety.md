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

## Çekirdek algoritma (2026-12-01)

Cenk: "Oyun momentumu, dinamik üretim, olasılıklara göre farklılık ve benzersiz girişler için sistem kuralım, bir algoritmaya bağlayalım."
Bütün katmanlar aynı üç parçayı kullanır. Yeni bir katman eklemek, bu üç parçayı çağırmak demektir; kendi seçicisini yazmak değil.

### 1. Tohum ağacı (`systems/gen.ts` `layerRng`)

Kök: gün + mesai + persona. Her katman bu köke kendi adını ekleyerek alt tohum türetir (`mood`, `intro`…).

- Katmanlar birbirinden bağımsızdır. Birinin havuzuna satır eklemek ötekinin sonucunu değiştirmez.
- Aynı kayıt aynı günü üretir. Bu yüzden testler deterministiktir.
- `Math.random` kullanılmaz.

### 2. Taze seçim (`freshPick` + `Save.data.hist`)

Seçim kuralı: **etkin ağırlık = veri ağırlığı × tazelik.** Her katmanın son 6 seçimi kayıtta tutulur (`hist['katman:persona']`).

| Ne zaman seçildi | Etkin ağırlık |
|---|---|
| Bir önceki mesaide | hiç gelmez (havuzda başka aday varsa) |
| 2 mesai önce | ≈ %15 |
| 6 mesai önce | ≈ %80 |
| Hiç görülmedi | %100 |

Sonuç: "dünkü gelmez", "geçen hafta görülen az gelir". Ağırlık sırası korunur (birim testli).

| Katman | Bağlandı |
|---|---|
| Günün giriş cümlesi (seçim balonu + cut-in; havuz motto + onaylı `start` satırları) | ✓ |
| Ruh hali (`dossier.json`) | ✓ |
| Sabah durumu (`pickMorning`, araca uygun havuz) | ✓ |
| Varış: tür ve panel metni ayrı katman (`arrive`, `arrive-t`) | ✓ |
| Akşam twist'i (karaktere özel pay ≈ %70, kendi katman tohumu) | ✓ |

### 3. Momentum (`systems/momentum.ts`)

Mesai içi gerilim yönetmeni.

- **Isı:** baskı (can kaybı hızı + kalabalık + düşük can) 0–1 arası bir "ısı"ya çevrilir.
- **Evreler:**
  - **Birikme:** doğma hızı ×0,88'den ×1,05'e ~20 sn'de çıkar (ortalama 1'in biraz altında; denge botunda stres testi 8/24 açık, 11/24 kapalı: gürültü bandında, zorlaştırmasın diye bilinçli düşük).
  - **Doruk:** ısı 0,7'yi geçince başlar, en çok 6 sn sürer.
  - **Nefes:** 6 sn ×0,85; oyuncu toparlanır.
- **Boss:** boss sahnedeyken doruk boss'tur; çarpan en çok 1,0.
- **Günlük eğilim:** üst üste kazanılan her gün +%3, en çok +%9.
- **Bant:** toplam 0,85–1,2.
- **Denge ölçümü:** `npm run game:balance` (`NOMOM=1` momentum kapalıyla karşılaştırır).

### Sıradaki bağlamalar

- **Olay sırası (katman 6):** zaman çizelgesindeki olaylar havuzdan taze seçimle gelir. Momentumun nefes evresinde yeni olay başlamaz.
- **Murat Bey'in gönlü (katman 7):** momentumun doruğundan sonra çay getirme olasılığı yükselir.

## Kurallar

- **Tohumlu rastgelelik:** gün + run + karakter. Aynı kayıtla aynı gün tekrar edilebilir, test edilebilir. `Math.random` yok.
- **Tekrar hafızası:** "dünküyle aynı tür gelmez" kuralı her katmanda.
- **Etkiler küçük, toplamı belirgin:** tek bir katman dengeyi bozmaz (±%10–15). `npm run game:balance` ile ölçülür.
- **Her katmanın testi:** dağılım testi (ağırlık sırası tutuyor mu), tekrar testi, içerik uzunluğu testi.

## Sıradaki adım önerisi

Katman 3 ve 4 yapıldı. Sırada 5 (ofiste diğer karakterler, ilişkiye göre konuşur) ve 6 (gün içi olayların her gün karakterin olasılıklarıyla seçilmesi).
