---
title: Vizyon yol haritası (3 mod, merkez, boss çerçevesi)
owner: producer
status: draft
updated: 2026-12-11
---

# Vizyon yol haritası

Cenk (2026-12-04): "tüm önerilerini yapalım ama temiz ve sağlam ince işçilik içeren iş çıkaralım ... çelik gibi sağlam temel kuralım ki baştan üstüne ekleme yama geldiğinde bozulmasın."
Girdiler: `docs/design/research/2026-12-04-hades-vs-lessons.md`, story-bible, ADR 0016–0019 (paralel yazılıyor), Bedo'nun vision belgesi (henüz repoda değil). Bu belge **plandır**, kod ve metin içermez.

## 5N1K (üst düzey)

| | |
| --- | --- |
| **Ne** | Hikâye (2 hafta, yalnız Pınar, iki son) + Survivor (tek tempo; Kısa/Tam 2026-12-10'da kalktı) + Fazla Mesai modları; çay ocağı merkezi; koşullu diyalog motoru; boss çerçevesi (VS girişi, telegraph, boss lider); Mesai Sözleşmesi; yeni HUD; büstler. |
| **Neden** | Ölüm ve hikâye bağı (Hades dersi), modlarla tekrar oynama, boss'u olay yapmak. Cenk'in şartı: bir kez sağlam kurulsun, üstüne yama gelmesin. |
| **Kim** | Kod İbrahim; tasarım ve ölçüm Bedo; metin Pınar (onay akışı); ekranlar Erhan; görsel Hale; test Serkan; yayın Mahmut; Ar-Ge Hüseyin (yalnız soru çıkarsa). |
| **Nerede** | Yeni modüller `game/src/systems/` + sahneye ince bağ; veri `game/src/data/*.json`; ADR `docs/decisions/`. |
| **Ne zaman** | Aşağıdaki 6 faz, sıralı kapılarla; Faz 2 ve 3 kısmen paralel. |
| **Nasıl** | Önce ADR + test, özellik bayrakla (kapalıyken oyun bugünkü gibi), her adım yeşil `npm run check`. |

## "Sağlam temel" için ne gerekiyor (benim şartlarım)

| # | Kural | Neden / somut karşılığı |
| --- | --- | --- |
| 1 | **Önce ADR, sonra kod.** 0016–0019 "accepted" olmadan o alana kod girmez. | Çerçeve kararı sonradan değişirse yama olur. |
| 2 | **Sürümlü kayıt + göç testi.** Her kayıt alanı `schemaVersion` altında; her sürüm için "eski kayıt yüklenir" fixture testi. | Hikâye/mod/sözleşme yeni alan ekleyecek; oyuncu ilerlemesi kaybolamaz. En büyük sessiz risk. |
| 3 | **GameScene (3565 satır) ve UIScene (4417 satır) yeni özellik barındırmaz.** Yeni sistem ayrı modül + sahnede ince bağ; her faz bağı bir iki küçük fonksiyona indirir. | Sıcak dosya çakışması ve şişme ana yama kaynağı. Faz 0'da çıkarılacak "bağ noktaları" listesi yazılır. |
| 4 | **Veri güdümlü içerik.** Diyalog, boss saldırıları, mod parametreleri JSON; şema + `content.test.ts` doğrulaması. | Metin ve denge kod değiştirmeden eklenir. |
| 5 | **Özellik bayrağı, varsayılan kapalı.** Açma ayrı karar (Cenk önizleme sonrası). | Bayraklı mevcut işlerle (boss-lead, faz3) çakışmadan birleşir. |
| 6 | **Her adım yeşil check; balance:gate bantları korunur** (kısa %50–60, tam %45–70). Gate elle çalıştırılır (check'e girmez, ~3 dk). | Denge sessizce kaymasın. |
| 7 | **Paralel sınır:** en çok 2–3 worktree, en çok 2–3 Playwright aynı anda (10 çekirdek); ağır bot ölçümü başka koşu varken başlamaz; yayın öncesi son check tek başına. Aynı dosyaya iki yazar yok (faz tablosunda dosya sınırı). | Flaky ve yanlış kırmızıyı önler. |
| 8 | **Skill/kural güncellemesi Faz 0'da:** yeni diyalog, boss, mod kuralları tüzüğe ve ilgili `.claude/` skill'lerine yazılır (tekrar değil, bağlantı). | Ajanlar çerçeveyi bilmeden yama yazmasın. |
| 9 | **Bayraklı mevcut işler önce karara bağlanır** (boss-lead, faz3-flags, faz-a/d/e, bubbles worktree'leri): birleştir, ya da çerçeveye taşı. | Çifte iş ve çakışma (risk 5). |
| 10 | **Kritik görsel Cenk önizlemesi kapı:** büst, boss girişi, çay ocağı, menü. Onaysız yayın yok. | Hafıza: kritik işte Cenk onayı. |

## Faz tablosu

Süre = ajan-gün (toplam çalışma) / takvim (paralel + Cenk onay beklemesi dahil). Aralıklar dürüst: alt sınır her şey sorunsuz gittiğinde.

| Faz | Kapsam | Roller | Bağımlılık | Kabul kriteri | Cenk önizleme | Süre (ajan-gün / takvim) |
| --- | --- | --- | --- | --- | --- | --- |
| **0 Temel** | ADR 0016–0019 accepted; kayıt göçü altyapısı (`schemaVersion`, göç zinciri, fixture testleri); mod durum makinesi iskeleti (bayrak kapalı); tüzük + skill güncellemesi; bayraklı işlerin karara bağlanması | İbrahim, Mahmut (CI), Serkan, Mehmet | — | check yeşil; eski kayıt fixture'ları yükleniyor; bayrak kapalıyken davranış aynı; balance:gate bantlar içinde | Yok (görünmez iş) | 4–6 / 3–5 gün |
| **0b Phaser 4 geçişi** | Phaser 3.90 → 4.2.1 (Cenk 2026-12-04); FB8, D1, BL1, F1 main'e girdikten sonra ayrı dalda; plan `docs/engineering/2026-12-04-phaser4-migration.md` | İbrahim, Serkan (kareler), Hale (piksel keskinliği), Mahmut (iOS) | 0 (F1 dahil) | Her adımda check yeşil; önce/sonra kareleri farksız ya da gerekçeli; iPhone p95 kare süresi ≤ 3.90 × 1,10 | **Evet: kareler + telefonda oynanış** | 6–9,5 / 5–8 gün |
| **1 Diyalog motoru** | Veri güdümlü koşullu motor (durum, persona, ölüm nedeni, ölüm sayısı, boss); iki katman (tek seferlik hikâye + derin dolgu), tekrar önleme; konuşma süresi + dokununca ilerleme; `dialog.json` göçü | İbrahim, Pınar (şema + ilk 20–30 satır), Serkan | 0 (ADR 0017) | Birim testler (koşul, ağırlık, tekrar yok); mevcut QUIP/REPLY davranışı aynı; şema doğrulama testi | Balon/konuşma süresi (zaten çıkıyor) | 4–6 / 4–6 gün |
| **2 Boss çerçevesi** | VS girişi (çapraz bölme, ≤2,5 sn, büst); boss başına 2–3 telegraph saldırı (veri güdümlü); boss lider (saat durur, maiyet/kaçış, süre/öfke); mevcut bayraklı boss-lead birleştirilir; ilk 2 boss ile pilot, sonra diğerleri | İbrahim, Bedo, Hale (büstler), Erhan (giriş zamanlaması), Serkan | 0 (ADR 0018); 1 yalnız boss sözleri için | Telegraph testleri (uyarı süresi, kaçılabilirlik); boss girişi ≤2,5 sn ölçülür; gate: kısa %50–60, tam %45–70 | **Evet: büst + boss girişi** (pilot boss) | 10–15 / 9–14 gün |
| **3 Çay ocağı** | Tek ekran, 4–5 nesne; ölüm/kazanç sonrası tek durak; ADR 0019 sahnesi; mevcut Özlük/Dükkân/Sicil'in nesnelere taşınması (yeni sahne bayrakla, eski ekranlar yedek) | İbrahim, Erhan, Hale, Pınar (nesne satırları), Serkan | 0, 1 (ADR 0019) | Her mesai sonu tek tıkla ocağa; ≤10 sn atlanabilir; eski akış bayrak kapalıyken aynı | **Evet: çay ocağı (ekran + nesneler)** | 6–9 / 6–9 gün |
| **4 Hikâye** | 2 haftalık "deneme süresi" (yalnız Pınar); normal son (karanlık taraf), şartlı gerçek son, kanca (yeni junior, Pınar boss); ara sahneler; karakter başına istek/korku/sahne; Murat ipucu motifi | Pınar (ana yük), Bedo (hafta eğrisi), Hale (ara sahne + büstler), İbrahim, Serkan | 1, 2, 3 | Baştan sona oynanır (tam gün testi); iki son tetiklenir; metin onay dosyası tamam; mevcut 3 hafta modu bozulmaz | **Evet: ilk hafta dikey dilim, sonra iki son** | 12–18 / 10–16 gün |
| **5 Modlar + HUD + Sözleşme** | Mod menüsü (Hikâye / Survivor Kısa-Tam / Fazla Mesai); Mesai Sözleşmesi (kalıcı, katmanlı, puan tavanı düşük); Hades hissinde HUD (yetenek/ulti sol, boss canı üst); mod anahtarlarının açılması | Erhan (tasarım), İbrahim, Bedo, Pınar (sözleşme metni), Serkan | 0, 2; 4 (Hikâye modu girişi) | Her modda gate bantları; kayıt göçü ile eski oyuncu yeni menüye düşer; HUD okunurluk testi (Büyük yazı dahil) | **Evet: mod menüsü, HUD** | 6–9 / 6–9 gün |
| **Toplam** | | | | | | **42–63 ajan-gün / ~5–8 hafta takvim** |

Takvim, Faz 2 ve 3'ün çakışmasıyla (iki ayrı worktree, ayrı dosya sınırı) ve Cenk'in önizleme yanıt süresiyle toplanır. Önizleme beklemesi 1–2 gün/kapı sayıldı; daha uzun beklemede takvim uzar. Faz 4 en belirsiz kalem: metin hacmi onay akışını darboğaz yapabilir.

## Faz başına 5N1K (kısa)

| Faz | Ne / Neden | Dosya sınırı (kim yazar) |
| --- | --- | --- |
| 0 | Kayıt ve mod iskeleti; sonraki her şeyin zemini | `game/src/systems/save*`, `mode*` (İbrahim); `docs/decisions/` (Mehmet numara, ADR yazarları kendi dosyası); tüzük (Mehmet) |
| 1 | Hades tarzı koşullu diyalog; sonraki fazların metin altyapısı | `systems/dialogue*`, `data/dialog.json` şeması (İbrahim); satırlar `approvals/` (Pınar) |
| 2 | Boss'u olay yapmak; en görünür kazanım | `systems/boss*`, `data/boss*.json` (İbrahim); büst atlası (Hale); GameScene bağı yalnız İbrahim |
| 3 | Ölümü sahne geçişi yapmak | yeni merkez sahnesi (İbrahim, Erhan); nesne görselleri (Hale) |
| 4 | Hikâye yayı ve iki son | `data/story*.json`, ara sahneler (Pınar, Hale); akış bağı (İbrahim) |
| 5 | Oyuncunun zorluğu ve modu seçmesi | `TitleScene`/menü (Erhan→İbrahim), sözleşme verisi (Bedo) |

## Metin onay akışı

Narrative yazar, taslak yalnız `docs/production/approvals/` (commit edilmez; repo public), CEO ikinci göz (kural + ton + tekrar), oyuna girer, Cenk'e kısa liste. Kimlik/bölge/beden çağrışımı, gerçek kişi/marka şüphesi, mağaza riski Cenk'e gider. Hades ölçeği hedef değil (hafıza: tuzak 1): hikâye satırı az ve tek seferlik, dolgu derin; hacim planı Faz 1 sonunda Pınar'dan alınır, Faz 4 öncesi tavan konur.

## En büyük 5 risk

| # | Risk | Olasılık / etki | Önlem |
| --- | --- | --- | --- |
| 1 | **Kapsam büyümesi.** 3 mod + merkez + boss çerçevesi + HUD + büst aynı anda. | Yüksek / yüksek | Faz kapıları; her faz dikey dilimle kapanır; yeni istek sonraki faza yazılır, araya girmez. Faz 4 ve 5 Faz 2–3 sonuçlarına göre yeniden boylandırılır. |
| 2 | **Metin hacmi.** Hikâye + karakter sahneleri + diyalog havuzu onay akışını tıkar. | Orta-yüksek / yüksek | Faz 1'de hacim tavanı; tek seferlik satır az, dolgu derin; Pınar paralel yazar, CEO toplu onay; sınır içerik tek listede Cenk'e. |
| 3 | **Büst maliyeti.** Yüksek çözünürlüklü pixel büstler (ana kadro + boss'lar) en pahalı görsel; pixel art üretim yolu hâlâ açık soru (AI aracı / freelance). | Yüksek / orta-yüksek | Faz 2'de tek pilot büst + Cenk onayı sonra seri üretim; büst sayısı pilotta sabitlenir; yer tutucu (mevcut portre) ile kod bağımsız ilerler. |
| 4 | **Kayıt göçü.** Mod, sözleşme, hikâye ilerlemesi eski kaydı bozar. | Orta / çok yüksek | Faz 0'da altyapı + fixture; her faz yeni alanı göç adımıyla ekler; "eski kayıt yüklenir" testi check'te. |
| 5 | **Bayraklı mevcut işlerle çakışma.** boss-lead, faz3-flags/goals/tune, faz-a/d/e, bubbles worktree'leri sıcak dosyalara (GameScene/UIScene) dokunuyor. | Yüksek / orta | Faz 0 başında envanter: her dal birleştir / çerçeveye taşı / kapat; Faz 2 boss-lead'i çerçeveye alır, ikinci kez yazmaz. |

## Cenk'e kararlar

1. **Önizleme kapıları** (büst pilotu, boss girişi, çay ocağı, mod menüsü) tamam mı; her birinde "devam" demeden sonraki faza geçmiyorum.
2. **Pixel art büst üretimi:** AI aracı mı, freelance mı, karışık mı? Büst sayısını (ana kadro + boss'lar) pilot sonrası sabitleyeceğiz; yol açık kalırsa Faz 2 ve 3 görsel kalemi belirsiz kalır.
3. **Sırayı değiştirelim mi?** Öneri: boss çerçevesi (Faz 2) hikâyeden önce, çünkü en görünür kazanım ve Hikâye'nin Pınar boss'u ona dayanıyor. Alternatif: çay ocağını öne almak (hikâyenin sahnesi o).
4. **Bayraklı mevcut işler:** boss-lead ve faz3 dalları çerçeveye taşınsın mı (öneri), yoksa oldukları gibi birleşip sonra mı uyarlansın (daha hızlı, ama sonradan yama riski)?
5. **Metin tavanı:** Hikâye + diyalog için persona başına hedef satır sayısını Pınar'a sorup tavan koyalım mı, yoksa serbest yazsın, onay hızına göre mi kesilsin?
