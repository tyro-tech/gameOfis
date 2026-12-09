# 0019. Merkez sahnesi (çay ocağı): tek ekran, nesneler veriyle, saf görünüm + saf etki

- Durum: Kabul edildi (Cenk 2026-12-04)
- Tarih: 2026-12-04 · Karar veren: Cenk (Faz 0; koordinatör aktarımı, "evet onaylı") · Yazan: Engineer
- İlgili: vizyon `docs/design/vision.md` §5; ADR 0016 (akış `hub` durumu), 0017 (`hub` kanalı)
- Dayanak (skill): `game-ui-ux` (güvenli alan, ölçek, klavye/gamepad odağı, olayla güncellenen arayüz, erişilebilirlik tabanı), `save-systems` (güvenli sınırda otomatik kayıt), `phaser-core` (kurallar sahne dışında)

## Bağlam

Vizyon Hikâye'de mesailer arasına Hades merkezinin karşılığını koyuyor: Murat'ın çay ocağı, tek ekran, 4–5 dokunulabilir nesne (tezgâh: diyalog + hediye; çay seçimi: küçük güç; dedikodu panosu: katalog + ipuçları; iş arkadaşları: ilişki; şarjdaki Bedo: durum). Kabul ölçütleri: tutanaktan 09:00'a dokunuş sayısı bugünkü kadar ya da az; satır seçimi saf; hedefler ≥ 44 pt, dikey iPhone'da kaydırma yok; çay yalnız sonraki mesaide; `approved: false` iken nötr metin.

Bugün bu işlevler beş ayrı yere dağılmış:

- **Murat:** sabah varış paneli ve Pazartesi/Çarşamba akşamı çay ocağı paneli (`cuts.ts`), 10:30 gün içi seçim sahnesi (`choices.ts` v2: ilişki, hediye, dedikodu; `CutScene` + `ui/choice-panel.ts`), sahada çay bırakan NPC (`npcs.ts`, `muhabbet.ts`).
- **İlerleme:** Özlük Hakları (`ShopScene`: primle kalıcı haklar; menüden ve hafta sonu), Sicil Dosyası (`ServiceRecordScene`: karne, hedefler), oyun kataloğu yalnız araç olarak (`codex/build`, `npm run game:catalog`, testte).
- **Akış:** tutanak (UIScene) → akşam ara sahnesi → Title ya da hafta sonu Shop → MESAİYE BAŞLA → HeroIntro → sabah ara sahnesi → Mesai Kartı → mesai.

## Karar

**1. `HubScene` = akışın `hub` durumu.** `scenes/HubScene.ts`, tek ekran, kaydırma yok, dikey telefon birincil (PC'de aynı sahne `L` düzeniyle ortalı). Yalnız `hub: true` modlarda (Hikâye); Survivor ve Fazla Mesai'de sonuç → menü (ADR 0016). Hikâye'de menüdeki "Devam" doğrudan merkeze açılır (persona seçimi yok: yalnız Pınar).

**2. Nesneler veriyle.** `data/hub.json`:

```json
{
  "approved": false,
  "objects": [
    {
      "id": "counter",
      "act": "talk",
      "who": "murat",
      "rect": [40, 96, 48, 40],
      "badge": { "hasLine": "hub.murat" }
    },
    { "id": "tea", "act": "tea" },
    { "id": "board", "act": "board", "badge": { "newClue": true } },
    { "id": "visitor", "act": "coworker", "when": { "visitorToday": true } },
    { "id": "bedo", "act": "bedo", "state": [{ "when": { "week": [2, 2] }, "frame": "hub_bedo_1" }] }
  ]
}
```

- `rect` sanat pikseli (tam sayı ölçekle büyür); dokunma kutusu en az 44 pt'ye genişler (çizim değil hedef büyür).
- Eylem türleri **kapalı küme**: `talk | tea | board | coworker | bedo`; her biri saf karar + ince UI. Yeni nesne çoğunlukla yalnız veri; yeni eylem türü kod ister.
- Görsel durum (`state`) koşulla kare seçer (Bedo'nun kablosu/ışığı haftaya göre); koşul söz dizimi ADR 0017 `Cond` ile aynı.

**3. Saf görünüm + saf etki: ilerlemenin okunduğu ve yazıldığı tek nokta.**

- `hubView(save, lastResult, cfg) → HubView`: hangi nesne görünür/rozetli, Murat'ın açılış satırı (`pickLine`, `hub` kanalı, vizyon §5 öncelik bantları), bugünkü ziyaretçi, Hikâye ilerlemesi (hafta/gün, Fesih denemesi, gerçek son şart ilerlemesi). Aynı kayıt → aynı görünüm.
- `applyHub(save, action) → void`: ilişki ±, hediye teslimi, ipucu ekleme, çay seçimi, satır `seen`. Merkezde kaydı değiştiren tek yol; idempotent (aynı hediye iki kez verilmez).
- Arayüz olayla güncellenir (`game-ui-ux` §5): `applyHub` sonucu yeni `HubView` yayınlar, sahne yalnız değişen nesneyi yeniden çizer; her karede kayıt okunmaz.
- Merkeze girişte kayıt diske yazılır (`save-systems`: güvenli sınırda otomatik kayıt; kontrol noktası: çökme ya da sekme kapanması sonrası "Devam" merkeze döner).

**PC ve klavye.** Nesneler `ui/keys.ts focusable` sırasıyla oklar/Enter ile gezilir, Esc `onBack` (menü); odak halkası görünür, açılışta odak "Mesaiye dön"de. Dokunma ve klavye aynı eylemi çağırır (tüzük: mobil + PC birlikte).

**4. Dokunuş bütçesi.** "Mesaiye dön ›" birincil düğme, her zaman aynı yerde (alt başparmak bölgesi). Murat'ın yüksek öncelikli satırı (ilk kez / ölüm nedeni bandı) varsa girişte kendiliğinden balonda söylenir; dokunmak zorunlu değil. Hızlı oyuncu: tutanak → (akşam twist'i "Geç") → merkez → "Mesaiye dön" → sabah ("Geç") → mesai. Bugünkü yol (tutanak → akşam → Title → MESAİYE BAŞLA → HeroIntro → sabah → Mesai Kartı) ile aynı ya da daha az; ölçüm testte (aşağıda).

**5. Çay seçimi güç sistemine yeni yan yol açmaz.** `data/tea.json` (3 çay; sayılar Designer'ın) → `save.story.tea` → `RunConfig.tea` (ADR 0016) → GameScene'in bugünkü etki birleştiricisi (`mergeFx`/`DayFx`: gündem, lanet, hediye zaten oradan geçiyor). Çay yalnız sonraki tek mesai; `applyResult` sıfırlar. Murat'ın Torpili (her yenilgide alınan hasar −%5, tavan −%25; CEO kararı, Cenk bıraktı, 2026-12-04) aynı yoldan, yalnız Hikâye, varsayılan açık, ayarlardan kapanır; ayar kapalıyken etkisiz.

**6. Dedikodu panosu = katalog.** `systems/catalog.ts` saf `catalogView(save)`: görülen düşman/boss/silah/evrim (`seenBoss`, `evoSeen`, yeni `seen.enemy`) + ipuçları (`save.clues`, metin `data/clues.json`, Narrative, `approved`). `npm run game:catalog` aracı aynı fonksiyonu "her şey görüldü" girdisiyle çağırır: pano ve katalog tek kaynak. Gerçek son şartı (b) (ipucu 8/10) burada görünür ilerleme olur.

**7. Mevcut sahnelerle ilişki.**

| Bugün                              | Merkezden sonra                                                                                                                                                  |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Özlük (`ShopScene`)                | aynen kalır; merkezde üst çubukta ikincil "Özlük" düğmesi (5 nesne sınırını bozmaz), geri dönüş merkeze (`back` olayı). Hikâye'de hafta sonu dükkânı H1 sonunda. |
| Sicil (`ServiceRecordScene`)       | aynen kalır (sayılar: karne, hedefler); üst çubukta "Sicil". Pano dünya bilgisini (kim kimdir, ipucu) gösterir, Sicil sayıları; çakışmaz.                        |
| 10:30 Murat seçimi (`choices` v2)  | merkezin tezgâhına taşınır (`talk` + `fx`); sahadaki Murat yalnız çay bırakır + tek satır (vizyon: "Murat yorgunluğu").                                          |
| Akşam çay ocağı paneli (`cuts.ts`) | Hikâye'de merkez onun yerini alır; akşam twist'i kısa ara sahne olarak kalır. Survivor'da bugünkü kapanış.                                                       |
| Sabah varış paneli (çay ocağı)     | Hikâye'de kısalır (merkez az önce görüldü); Survivor'da aynen.                                                                                                   |

F3C (2026-12-09): çay ocağı bayrağı (`hub.json room.on`) açıkken Survivor da mesai sonu ocağa uğradığı için kısa sabah her moda uygulanır: ocaktan gelen oyuncunun sabahı varış panelleri olmadan doğrudan Mesai Kartı (`flow.planMorning short`; "Yolda oyna" açıksa yolculuk kalır, panel yok); hafta sonunda Özlük'ten Pazartesi'ye de kısa. İlk gün (prolog/eğitim) kısalmaz. Bayrak kapalıyken sabah aynen. Dokunuş: kapalı = açık (hafta içi 3, hafta sonu 4), `tap-budget.test.ts` gerçek akışı yürür, `tests/hub.mjs` headless sayar.

## Seçenekler

| Seçenek                                      | Neden reddedildi                                                                                                                  |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Merkez = Title'ın bir sekmesi                | Menü her moddan ortak ve "yer" değil; Hades hissi bir mekân ister. Title Hikâye'de "Devam" ile merkeze açılır.                    |
| Yürünebilir küçük harita (karakteri sürükle) | Dikey telefonda dokunuş bütçesi ve süre artar; tek ekran + 44 pt kuralı. Nesne verisi aynı kaldığı için ileride genişletilebilir. |
| Merkez = CutScene panel dizisi + seçim       | Nesneler arasında serbest sıra yok; rozet ve görsel durum (Bedo, ziyaretçi) taşınamaz; her mesai aynı sıra = tekrar hissi.        |

## Sonuçlar / riskler

- Hikâye'nin ilerleme okuması tek ekranda; ilişki, hediye, ipucu, çay tek saf yoldan yazılır.
- 10:30 seçim sahnesi ve akşam çay ocağı paneli Hikâye'de emekliye ayrılır; Survivor'da bugünkü içerik kalır (vizyon: persona içeriği silinmez).
- **Risk:** dokunuş bütçesi aşılır. Önlem: dokunuş sayacı testte, bugünkü değer taban.
- **Risk:** sanat yükü (sahne + 5 nesne × durum + 128×128 büstler; büstler AI aracıyla üretilir, Cenk 2026-12-04; Artist son düzeltme). Önlem: yer tutucu `pixelkit` çizimi, nesne verisi sanattan bağımsız; büst gelene kadar bugünkü `heroArt`/`bossArt` büstleri.
- **Risk:** metin yükü (~72 Murat satırı + ipuçları; Narrative). Önlem: hafta 1 satırları önce; `approved: false` iken nötr metinle sahne yine çalışır.
- **Risk:** Özlük merkezde düğme olunca 6. "nesne" gibi okunur. Önlem: üst çubuk ikincil stil; UX denetimi.

## Test kapsamı

- **Birim:** `hubView` (aynı girdi → aynı görünüm; rozet koşulları; günde en çok bir ziyaretçi; `approved: false` → nötr metin), `applyHub` (çay yalnız sonraki mesai; Torpil yalnız Hikâye ve ayar açıkken; hediye idempotent; ilişki sınırları −5…+10), `catalogView` (görülmemiş "???"; araç girdisinde hepsi açık), klavye odak sırası (her nesneye ulaşılır, Esc geri), dokunma hedefleri ≥ 44 pt ve taşma yok (`layout.test.ts` profil matrisi: telefon, tablet, 1366, 1080p, 4K).
- **Kapı:** `hub.json`, `clues.json`, `tea.json` `approved` kapıları (ADR 0017 tek tip kapı testi).
- **Entegrasyon:** yeni `game/tests/hub.mjs` (headless, `game:test`'e girer): Hikâye gün sonu → merkez → her nesneye dokun → mesai; dokunuş sayacı (tutanak → mesai başı) ≤ taban; çay etkisi sonraki mesaide var, ondan sonrakinde yok.
- **Eski kayıt:** v1 fixture'larında (`rel`, `gifts`, `giftsNew`, `secim`) merkez doğru rozet ve hediye durumunu gösterir; açılmış hediye tekrar verilmez.
- **balance:gate:** çay ve Torpil ayrı satır (vizyon: her çay hayatta kalma +2…+4 puan, çaylar arası fark ≤ 3); Survivor yolu değişmez → tam gün testleri aynı.

## Geçiş planı (her adım yeşil `check` ile birleşir)

1. **S** — `catalog.ts` saf; `game:catalog` aracı ona geçer (çıktı aynı).
2. **S** — `hub.json` şeması + `hubView` / `applyHub` + testler (sahne yok).
3. **M** — `HubScene` yer tutucu sanatla, Hikâye bayrağı arkasında; akışta `result → hub → prep` (ADR 0016 adım 4'ten sonra).
4. **M** — tezgâh = ADR 0017 `hub` kanalı; 10:30 seçimi merkeze taşınır (Designer + Narrative); sahadaki ikinci Murat teması kalkar.
5. **S** — çay (`DayFx` kaynağı) + Torpil + gate ölçümü (Designer).
6. **M** — pano ipuçları, ziyaretçi (`rel.<persona>`, dossier istek/korku), Bedo durumları; Artist sanatı gelince yer tutucular değişir.

## Açık sorular

1. Özlük merkezde üst çubuk düğmesi mi, yoksa ayrı bir nesne (İK panosu) mu? (Öneri: düğme; 5 nesne sınırı korunur.)
2. Survivor'da da isteğe bağlı merkez olsun mu (yalnız pano + çay)? (Öneri: v1'de hayır.)
3. Ziyaretçi sahnesi her gün mü, yoksa yalnız o personanın günü mü (10 gün, gün başına en çok bir)? (Vizyon ikincisini diyor; Designer kesinleştirir.)
4. Merkez müziği / ambiyansı (Audio; test sessiz kuralı geçerli) kimde?
