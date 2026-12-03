---
title: Büst üretim hattı araştırması (AI + elle temizlik)
owner: research-analyst
status: draft
updated: 2026-12-04
---

# Büst üretim hattı araştırması

Kart R2. Cenk'in kararı (2026-12-04): büstler "AI aracı ama gerekirse bunları daha iyi çizmek için skill bul". Bu belge
yalnız öneridir: hiçbir araç kurulmadı, indirilmedi, hesap açılmadı. Kurulum ve ücretli hesap Cenk onayı ister.

**Kapsam:** 128×128 pixel art büst seti: Ice Latte Pınar, Murat Bey ve 5 boss (AI Ajan Bedo, Hayro Şef, Performans
Müdürü Can, Son Dakika Müdürü, Genel Müdür). Kullanım yeri boss girişindeki VS tarzı çapraz bölünmüş ekran. Kurallar:
1 px `#15171c` dış çizgi, ışık sol üst, karakter başına ≤ 16 renk, tam sayı ölçek (`docs/art/pixel-artist-brief.md`,
`docs/art/boss-menace.md`). Görünüm kanonu kök `CLAUDE.md` §6 ve `docs/narrative/story-bible.md`.

**Bugün:** büstler kodla çiziliyor, 64×72 tuvalde (`game/src/ui/heroArt.ts` 1641 satır, `game/src/ui/bossArt.ts` 922
satır, çizim kiti `game/src/ui/pixelkit.ts`). 128×128 tuval 64×72'nin yaklaşık 3,5 katı piksel demek. Kodla bu
ayrıntıyı (saç tutamı, kumaş kıvrımı, yüz ifadesi) koordinat koordinat yazmak hem yavaş hem de "kod çizimi" görünümünde
kalıyor (tahmin; FB4 ve açılış v3 turlarındaki yüz düzeltmelerinin tur sayısından çıkarım).

## Özet (5 satır)

1. **Ana yol:** Retro Diffusion (RD Pro/Core) ile 128 px'te gerçek ızgaralı taslak, bizim 16 renk paletiyle kilitli;
   referans olarak mevcut kodlu büst + kanon tarifi; sonra elle temizlik (outline, ışık, göz) ve PNG olarak atlasa.
2. **Yedek:** genel görsel modeli (Gemini/GPT image, referans görselli) ile yüksek çözünürlüklü taslak, `unfake` /
   `proper-pixel-art` ile ızgaraya oturtma + palet kuantize, sonra aynı elle temizlik.
3. **Skill/MCP:** Claude Code için kullanılabilir olanlar var (PixelLab MCP, Aseprite süren `pixel-plugin`, Pillow ile
   çizen `pixel-art-studio`), ama hiçbiri "temizliği" çözmüyor; kurulacaksa yalnız temizlik/denetim için küçük bir iç
   araç (palet ve outline denetimi) yazmak daha güvenli.
4. **Lisans:** iki ana araç ticari kullanıma izin veriyor; ama saf AI çıktısı ABD'de telif korumasız, Steam'de
   oyuncunun gördüğü AI içeriği beyan ister. Elle temizlik hem kaliteyi hem hak durumunu güçlendirir.
5. **Pilot:** önce yalnız Pınar büstü, 3 taslak → 1 temizlenmiş büst, VS ekranında ×3 önizleme Cenk'e; maliyet
   tahmini 5 USD altı ve 1 gün iş. Onaydan sonra Murat + 5 boss.

## Araç taraması

| Araç | Ne yapar | Izgara / palet | Referans / tutarlılık | Lisans, ticari | Maliyet | Kanıt |
| --- | --- | --- | --- | --- | --- | --- |
| **Retro Diffusion** (web + API + Aseprite eklentisi) | Pixel art'a özel model; RD Pro 256 px'e, Core 512 px'e kadar | Gerçek ızgara; stil paleti kilitlenir; ücretsiz Palette Converter herhangi bir palete çevirir | RD Core/Pro'ya 9'a kadar referans görsel, eğitimsiz; "My Styles" birkaç görselle stil eğitir | Site: çıktılar sizin, kişisel ve ticari projelerde kullanılabilir. Eğitim verisi lisanslı/rızalı (geliştirici beyanı). Tam şartlar Terms sayfasında, okunmadı | Pro 0,18 USD/görsel, Core 0,10; 5 USD'den yükleme, süresiz | [1] [2] [3] |
| **PixelLab** (web + API + **MCP**) | Karakter, 4/8 yön, iskeletle animasyon, stil referansı | Gerçek ızgara (rehber kaynaklar); API bazı uçlarda 256×256, diğerlerinde 320×320'ye kadar | Referans görsele uyum; Claude Code'a `claude mcp add pixellab ...` ile bağlanır | FAQ: ticari kullanım serbest, tek istek çıktılarla model eğitilmemesi | Aylık abonelik; üçüncü taraf listede 12/24/50 USD, resmî fiyat sayfası okunamadı (doğrulanmadı) | [4] [5] [6] [7] |
| **Genel görsel modelleri** (Gemini "Nano Banana", GPT image) | Referanslı, ifade/poz kontrolü güçlü | Sahte ızgara, fazla renk; temizlik şart | Kimlik tutarlılığında üst sıralar (satıcı benchmark'ı) | Sağlayıcı şartlarına bağlı (okunmadı, açık soru) | Görsel başına kuruşlar | [8] [9] [10] |
| **unfake / proper-pixel-art** (Python, açık kaynak) | AI çıktısında ızgara ölçeğini bulur, hizalar, paleti kuantize eder, baskın renkle küçültür | Çözümün kendisi | Yok | unfake MIT; proper-pixel-art PyPI | Ücretsiz | [11] [12] [13] |
| **Aseprite** | Elle temizlik standardı | Palet kilidi, indeksli renk | Yok | Ücretli, kaynağı açık (fiyat bu turda doğrulanmadı) | Tek seferlik | [7] |

**Oyuncu/geliştirici sesi:** itch.io'da bir geliştirici çıktıları (Nano Banana, PixelLab, Retro Diffusion karışık)
önce palet ve outline düzelten bir sonraki işleme, sonra yayın öncesi elle temizliğe soktuğunu yazıyor [7]. Karşılaştırma
rehberleri de aynı sonuçta: her AI sprite oyuna girmeden Aseprite/Piskel'de elle temizlenmeli; ham kalitede Retro
Diffusion öne çıkıyor, PixelLab'in gücü araç seti (animasyon, yön) [7] [14]. Not: rehberlerin bir kısmı satıcıya yakın
olabilir; Reddit'te doğrudan karşılaştırma başlığı bulunamadı (bir r/aigamedev başlığı erişim engeli verdi).

## Claude Code skill ve MCP durumu

| Aday | Ne | Bize faydası | Risk |
| --- | --- | --- | --- |
| PixelLab MCP (resmî) | Claude'dan doğrudan üretim çağrısı | Ajan (Neyse Hale) taslağı kendisi üretebilir | Ücretli hesap + API anahtarı (Cenk açar, anahtar repoya girmez); büst değil saha sprite'ına odaklı |
| `willibrandon/pixel-plugin` (MIT, ~440 yıldız) | Aseprite'ı süren `pixel-mcp`, 40+ araç: palet, dithering, gölge, export | Temizlik adımını yarı otomatik yapar | Aseprite kurulu olmalı; üçüncü taraf kod, SKILL.md önce okunmalı |
| `gamezxz/pixel-art-studio` | Claude Pillow betiğiyle piksel piksel çizer, önizleyip düzeltir; palet kilidi, outline | Bizim `pixelkit.ts` yaklaşımının aynısı | Yeni bir şey getirmiyor; lisans sayfada yok |
| `omer-metin/pixel-art-sprites` vb. | Kural/rehber skill'leri (boyut, ölçek) | Az | Bizim brief zaten daha ayrıntılı |
| `anthropics/skills` | Pixel art'a özel skill yok (yaratıcı grupta genel sanat/tasarım) | Yok | — |

Kaynak: [15] [16] [17] [18] [19]. Sonuç: **skill kurmak darboğazı çözmüyor**; darboğaz taslak kalitesi (model) ve
temizlik disiplini (insan göz + kural denetimi). İleride değer katabilecek tek kurulum PixelLab MCP ya da pixel-plugin;
ikisi de pilot başarılı olursa, Cenk onayıyla.

## Kodla üretim (pixelkit) vs AI + elle temizlik

| Ölçüt | Kod (`pixelkit.ts`) | AI taslak + elle temizlik |
| --- | --- | --- |
| Kural uyumu (outline, ışık, palet) | Garanti, kod üretir | Temizlikte sağlanır; denetim betiği şart |
| Ayrıntı ve "elle çizilmiş" his | 64×72'de yeterli; 128'de zayıf ve pahalı (tahmin) | Güçlü (saç, kumaş, ifade) |
| Tutarlılık (7 büst aynı el) | Yüksek | Orta; referans + aynı palet + aynı temizleyen ile yükselir |
| Revizyon ("kaşı biraz çatık") | Kod düzenleme, birkaç tur | PNG üzerinde elle, hızlı |
| Hak durumu | Tamamen bizim | Saf çıktı ABD'de korumasız; insan düzenlemesi korunur [20] |
| Mağaza beyanı | Yok | Steam'de AI içerik beyanı gerekir [21]; App Store tarafı açık soru |
| Kod tabanına etkisi | Çizim kodu büyür (bugün ~2,5 bin satır) | PNG atlas; büst kodu sadeleşir (Engineer kararı) |

Öneri: saha sprite'ları ve küçük portreler kodda kalsın; 128 px VS büstleri AI + temizlik ile PNG olsun.

## Önerilen ana yol: Retro Diffusion + kilitli palet + elle temizlik

1. **Girdi paketi (Artist):** karakter başına kanon tarifi (story-bible'dan), mevcut kodlu büstün ×2 büyütülmüş hali
   referans olarak, 16 renklik palet (`.gpl`/`.hex`, mevcut rampalardan çıkarılır), boss için `boss-menace.md` duruşu.
2. **Üretim:** RD Pro, 128×128, referans görselli, 3–4 taslak; en iyisi seçilir. Arka plan şeffaf/düz.
3. **Temizlik (elle, Aseprite ya da mevcut araçla):** 1 px `#15171c` dış çizgi, ışık sol üst, iç çizgi yok kuralı,
   göz ve ağız elle, palet ≤ 16, VS ekranındaki çapraz kesime göre kompozisyon (yüz kesilmesin).
4. **Denetim (önerilen iç araç, Engineer):** PNG'yi okuyan küçük betik: renk sayısı, outline rengi, yarı saydam piksel
   yok, tuval 128×128. `npm run check`'e bağlanabilir.
5. **Oyuna giriş:** atlas kare adı `<karakter>_bust_0` (brief adlandırması); ölçek tam sayı.

Neden bu: pixel art'a özel model gerçek ızgara verdiği için temizlik süresi kısalır; palet kilidi bizim ≤ 16 renk
kuralıyla doğrudan örtüşür; ticari kullanım açıkça yazılı; maliyet görsel başına 0,18 USD [1] [2] [3].

## Yedek yol: genel model + otomatik ızgara düzeltme

Retro Diffusion yüz ifadesinde ya da kanona sadakatte zayıf kalırsa: Gemini/GPT image ile referanslı yüksek
çözünürlüklü taslak (ifade ve poz kontrolü daha iyi), sonra `unfake` (MIT) ya da `proper-pixel-art` ile ızgaraya
oturtma + palet kuantize, ardından aynı elle temizlik [8] [9] [11] [12] [13]. Bu yol temizliği uzatır; sağlayıcının
ticari şartları ayrıca okunmalı. İkinci yedek: dış pixel artist (`pixel-artist-brief.md` zaten hazır).

## Pilot planı (önce Pınar)

| Adım | Kim | Çıktı | Süre (tahmin) |
| --- | --- | --- | --- |
| 1. Cenk onayı: Retro Diffusion hesabı + 5 USD yükleme (Cenk açar; anahtar repoya girmez) | Cenk | Hesap | — |
| 2. Pınar girdi paketi: kanon (kıyafet B, topuz, ice latte, pembe telefon; büstte pembe kulaklık + oje), palet, referans | Artist | `docs/art/2026-12-xx-bust-pilot/` | 1 saat |
| 3. 3–4 taslak (RD Pro) + aynı istemle yedek yoldan 2 taslak | Artist | Ham PNG'ler (karşılaştırma için) | 1 saat |
| 4. En iyisini elle temizle | Artist | `pinar_bust_0.png` | 2–4 saat |
| 5. VS ekranı önizlemesi ×3: kodlu büst ile yan yana | Artist/UX | Önizleme PNG | 1 saat |
| 6. Cenk telefonda bakar: geç / düzelt / vazgeç | Cenk | Karar | — |

**Başarı ölçütü:** Cenk önizlemede AI büstü kodlu büste tercih ediyor; kural denetimi yeşil; temizlik ≤ 4 saat. Bu
tutarsa Murat Bey ve 5 boss aynı paketle (toplam tahmin 2–3 gün, 10 USD altı). Tutmazsa yedek yol, o da tutmazsa dış
artist.

## Riskler

- **Kanon kayması:** model "genel ofis kızı" çizer, Pınar'ın ayırt edici detayları (topuz, ice latte, kıyafet B) kaybolur.
  Önlem: referans + kontrol listesi, temizlikte elle zorla.
- **Kopya/çağrışım:** model tanınmış bir karaktere ya da markaya benzer çizebilir (özellikle Bedo'da film robotu
  çağrışımı). Önlem: her büstte "benziyor mu" sorusu, logo/yazı içeren çıktı reddedilir.
- **Stil uyumsuzluğu:** AI büstleri sahadaki kodlu sprite'larla aynı oyundan görünmeyebilir. Önlem: aynı palet; VS
  ekranında yan yana önizleme.
- **Hak ve beyan:** saf AI çıktısı korumasız [20]; Steam beyanı [21]. Önlem: elle anlamlı düzenleme, kayıt (hangi
  araç, hangi taslak, ne düzenlendi) pilot klasöründe tutulur.
- **Topluluk algısı:** AI sanatına tepki türde var (kaynaklı ölçüm bu turda yapılmadı; tahmin). Pazarlama dili Cenk'in.
- **Tedarikçi riski:** fiyat/şart değişebilir. Önlem: çıktılar PNG olarak repoda, araca bağımlı kalınmaz.
- **Gizli veri:** API anahtarı public repoya girmez; MCP kurulursa anahtar yerel ayarda.

## Açık sorular (Cenk)

1. Retro Diffusion hesabı açılsın mı (5 USD), yoksa önce yedek yol mu denensin?
2. AI destekli görsel mağaza beyanında sorun mu? (Steam beyanı, pazarlama dili.)
3. Pilot başarılı olursa PixelLab MCP ya da `pixel-plugin` kurulumu değerlendirilsin mi?
4. Büstler PNG'ye geçerse mevcut kodlu büstler (HUD portresi) de aynı kaynağa mı bağlansın? (Engineer + UX.)

## Devir

- **Artist (Neyse Hale):** pilot girdi paketi ve temizlik, onaydan sonra.
- **Engineer (Demirbaş İbrahim):** PNG büst yükleme + kural denetim betiği önerisi.
- **UX (Lodos Erhan):** VS çapraz kesim için büst kompozisyon payı.

## Kaynaklar

1. Retro Diffusion, fiyat/özellik/ticari kullanım: https://www.retrodiffusion.ai/
2. Scenario yardım, Retro Diffusion palet kontrolü: https://help.scenario.com/en/articles/retro-diffusion-models-the-essentials/
3. Retro Diffusion Aseprite eklentisi (eğitim verisi beyanı): https://astropulse.itch.io/retrodiffusion
4. PixelLab ana sayfa (MCP, referans): https://www.pixellab.ai/
5. PixelLab FAQ (ticari kullanım): https://www.pixellab.ai/docs/faq
6. PixelLab API (boyut sınırları): https://pixellab.ai/pixellab-api
7. Geliştirici sesi ve rehber: itch.io gönderisi https://itch.io/post/15782950 · https://app.cinevva.com/guides/ai-pixel-art-generators · G2 fiyat listesi (üçüncü taraf) https://ai.g2.com/marketplace/tools/pixellab
8. OpenAI topluluk, sprite üretimi: https://community.openai.com/t/developing-sprite-sheets-with-gpt-image-2/1379831
9. img.ly tutarlılık benchmark'ı (satıcı): https://img.ly/ai-benchmarks/findings/consistency/
10. Gemini ile tutarlı görsel: https://towardsdatascience.com/generating-consistent-imagery-with-gemini/
11. AI pixel art temizleme hattı: https://dev.to/jenissimo/how-to-tame-your-ai-pixel-art-3pk5
12. unfake (MIT): https://pypi.org/project/unfake/
13. proper-pixel-art: https://pypi.org/project/proper-pixel-art/
14. AI × Pixel Art bülteni: https://jlw-newsletter.pages.dev/jlw-2026-02-23.html
15. PixelLab MCP: https://npmjs.com/package/pixellab-mcp
16. pixel-plugin (Aseprite MCP): https://github.com/willibrandon/pixel-plugin
17. pixel-art-studio skill: https://skills.cat/skills/gamezxz/pixel-art-studio
18. pixel-art skill dizini: https://skills.sh/omer-metin/skills-for-antigravity/pixel-art
19. Anthropic örnek skill'leri: https://github.com/anthropics/skills
20. ABD Telif Ofisi, AI raporu bölüm 2: https://www.copyright.gov/newsnet/2025/1060.html
21. Steam AI beyanı (2026 güncellemesi): https://www.pcgamer.com/software/ai/steam-updates-ai-disclosure-form-to-specify-that-its-focused-on-ai-generated-content-that-is-consumed-by-players-not-efficiency-tools-used-behind-the-scenes/
