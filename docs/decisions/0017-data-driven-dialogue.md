# 0017. Veri güdümlü diyalog motoru: tek satır şeması, tek seçici, tek konuşma kuyruğu

- Durum: Kabul edildi (Cenk 2026-12-04)
- Tarih: 2026-12-04 · Karar veren: Cenk (Faz 0; koordinatör aktarımı, "evet onaylı") · Yazan: Engineer
- İlgili: vizyon `docs/design/vision.md` §5 (Murat'ın koşullu satırları), §7; ADR 0016, 0018, 0019; metin onayı `docs/production/team-charter.md`
- Dayanak (skill): `dialogue-systems` (satır kimliği ilk günden + dil tablosu, değişkenler UI dışında tek depoda, bedel geçişte, çizge doğrulama, yeni betik dili yok, `eval` yok)

## Bağlam

Vizyon Hades tarzı koşullu diyalog istiyor: çay ocağında Murat'ın ~72 satırı (ilk kez olaylar, son ölüm nedeni, ardışık Fesih, ilişki eşiği…), boss girişinde iki laf, konuşma okuma süresi ve dokununca ilerleme. Bugün satır seçimi dağınık:

- **En az 8 ayrı seçici:** `speech.ts` (QUIP/REPLY, son 24 satır, günler arası 48, 8/12 sn bekleme), `speech-ctx.ts` (`durum@etiket`, `@!etiket`, %75), `muhabbet.ts` (Murat: etiket ifadeleri, %80, 12 yasak, 24 hafıza), `bugs.ts BugTalk` (≤ 1 balon, 6 sn), `bosses.ts hayroSay`, `intro-line.ts`, `overtime.ts otLine`, `cuts.ts midFor`; dalda bekleyen `boss-lead` konuşma sırası dokuzuncusu.
- **4 etiket söz dizimi** (`durum@etiket`, `hand@persona:pinar`, `bossLead.join.bedo`, `ot.mode.name`) ve **3 tazelik hafızası** (`recent` dizisi, `Save.data.hist`, `sayMem`).
- **Satır kimliği metnin özeti** (`gen.lineId = hash(text)`): bir virgül düzeltilince satır "yeni" olur, günler arası hafıza ve "görüldü" bilgisi kaybolur.
- Altı diyalog dosyasında (quip, reply, say, dialog, muhabbet, bossq) ~2.800 satır; `approved` bayrağı 17 dosyada, her biri kendi kapı testiyle.
- İyi olan ve korunacaklar: okuma süresi tek formül (`speech.readTime`), ekrandaki balonlara tek kabul otoritesi (`ui/bubble-art.ts admitBubble`, FB6: boss > kahraman > NPC > düşman, toplam 3), tazelik çekirdeği (`gen.freshPick`), metin onay akışı.

## Karar

**1. Tek satır şeması.** Satırlar `game/src/data/lines/<kanal>.json`; her dosya başında `approved` ve grup alanları.

```ts
interface Line {
  id: string; // kararlı metin anahtarı: "hub.murat.firstFesih.1"; metin düzeltilince değişmez (i18n anahtarı da bu)
  ch: Channel; // kanal (aşağıda)
  who: string; // konuşmacı: persona, boss, 'murat', 'enemy:zombie'
  text: string; // TR metin (EN gelirse ayrı tablo, aynı id)
  when?: Cond; // koşulların hepsi (VE)
  pri?: number; // öncelik bandı, büyük önce (varsayılan 0)
  once?: boolean; // kayıtta görüldüyse bir daha gelmez
  w?: number; // bant içi ağırlık (varsayılan 1)
  cd?: number; // tekrar beklemesi, kanal biriminde (bark: sn, hub: sabah)
  then?: string[]; // karşılık satırları (REPLY, banter, boss girişinde kahraman cevabı)
  fx?: Effect[]; // yalnız hub/cut: ilişki ±, ipucu ekle, bayrak koy, hediye ver
}
interface Cond {
  mode?: string[];
  persona?: string[];
  tour?: Range;
  week?: Range;
  day?: Range;
  fesih?: Range;
  fesihToday?: Range;
  rel?: Record<string, Range>;
  lastDeath?: string[];
  lastBoss?: string[];
  seen?: string[];
  notSeen?: string[];
  flag?: string[];
  tags?: string[]; // mesai içi bağlam: '@pzt', '@ogle', '!@mudur' (bugünkü speech-ctx etiketleri)
}
```

**Dallı seçim sahneleri** (bugün `choices.json` v2: 10:30 Murat, müdür, boss öncesi) küçük JSON çizgesi olarak kalır (`dialogue-systems` deseni 1–2): düğüm = satır id, seçenek = `{ text: id, to, when, fx }`, koşucu tek adım fonksiyonu (`systems/lines/runner.ts`). `fx` **seçeneğin geçişinde** uygulanır, yeniden ziyaret edilebilen düğümde değil (bedel iki kez ödenmez). Koşullar yapısal alanlardır, metin ifadesi `eval` edilmez.

**2. Tek seçici (saf).** `systems/lines/pick.ts` `pickLine(pool, ctx, mem, rng) → Line | null`:

1. kanal + konuşmacı (önceden indeksli havuz, sıcak döngüde ayırma yok),
2. `when` koşulları,
3. `once` görülmüşler ve `cd` içindekiler düşer,
4. en yüksek `pri` bandı (boşsa bir alt bant),
5. bant içinde `freshPick` (ağırlık × tazelik, bir önceki gelmez).

Tek hafıza: kayıtta `lines { hist: {"kanal:konuşmacı": id[]}, seen: id[] }`. Rastgelelik katman tohumundan (`layerRng('line:'+kanal, …)`): aynı girdi → aynı satır (vizyon kabul ölçütü 2). Sonuç yoksa `null` (susar); `approved: false` grupta yalnız kanalın nötr `fallback` metni döner.

**3. Tek konuşma kuyruğu.** `systems/lines/queue.ts` (saf) satırı sahneye "söyle" demeden önce **`admitBubble`'a sorar**; kabul otoritesi tek kalır (aynı anda en çok 3 balon, öncelik FB6). Kanal politikası:

| Kanal       | Nerede                                                            | Gösterim                  | Kabul edilmezse            |
| ----------- | ----------------------------------------------------------------- | ------------------------- | -------------------------- |
| `bark`      | mesai içi: QUIP, REPLY, SAY, kapanış, banter, boss tepkisi, böcek | süreli (`readTime`)       | düşer                      |
| `npc`       | sahadaki Murat (hitap, fısıltı)                                   | süreli                    | ≤ 2 sn bekler, sonra düşer |
| `bossLead`  | maiyet / kaçış lafları (ADR 0018)                                 | süreli, sıralı, en çok 1  | sırada bekler              |
| `bossIntro` | boss giriş kartı: boss lafı + kahraman cevabı (`then`)            | kart içi, dokunuşla geçer | — (kart kendi katmanı)     |
| `hub`       | çay ocağı (ADR 0019)                                              | dokununca ilerler         | —                          |
| `cut`       | ara sahne metni (panel çizimi panelde kalır, metin satır olur)    | dokununca ilerler         | —                          |

- **Okuma süresi:** `readTime` tek formül (0,3 sn/kelime + 1,2; 1,8–4 sn; boss +0,4). Dokunuşlu kanallarda ilk dokunuş daktiloyu bitirir, ikincisi ilerletir; `readTime` dolmadan ikinci dokunuş da ilerletir (oyuncu hızlı okuyorsa beklemez). Mesai içinde dokunuş joystick'indir; `bark` dokunuşla geçmez.
- Bugünkü kurallar kuyruğa taşınır: boss konuşurken böcek susar, ekranda en çok 1 böcek / 1 ortam düşman balonu.

**4. Metin onayı korunur.** Narrative taslağı `docs/production/approvals/`'a yazar (commit edilmez), CEO ikinci göz onaylar, satır JSON'a girer, Cenk'e rapor. Değişen tek şey satırın alanları (`id`, `when`, `pri`…). Onay grup başına (`approved`); tek kapı testi `lines.qa.test.ts` her grup için "kapalıyken oyuna yalnız fallback çıkar" diye doğrular. Doğrulayıcı (`content.test.ts` genişler; `dialogue-systems` `validate_graph` karşılığı): id benzersiz, `then`/`to` hedefleri var, çıkışsız (çıkmaz) düğüm yok, ulaşılamayan düğüm yok, koşul alanı bilinir, konuşmacı var, etiket bilinir, `once` + `cd` çelişmez, metin uzunluk sınırı (kanal başına).

**5. Tetikleyici ile seçici ayrı.** "Ne zaman konuşulur" (can düştü, kalabalık, boss geldi) sistemde kalır ve kuyruğa sinyal yollar; "ne söylenir" yalnız `pickLine`. `Speech` sınıfı tetikleyici olarak kalır, seçicisi devredilir.

## Seçenekler

| Seçenek                                                          | Neden reddedildi                                                                                                                                                                                                                                                                                                 |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bugünkü yol: her yeni kanal için yeni seçici                     | Çay ocağı + boss girişi + boss lider = 3 seçici daha; tekrar/tazelik kuralları birbirinden ayrışır, Narrative her kanalda başka söz dizimi öğrenir.                                                                                                                                                              |
| Ink / Yarn Spinner                                               | Skill'e göre yazarların gerçek akış denetimine ihtiyacı varsa seçilir; bizde yok. Dallı anlatı için yapılmış; bizim ihtiyacımız koşullu havuzdan seçim (Hades modeli). Derleyici + paket yükü, seed'li determinizm ve onay dosyası okunurluğu zor. Dallı tek sahne gerekirse `then` + `fx` yeter. |
| Satır başına kod koşulu (JS predicate) ya da kendi ifade dilimiz | Skill kuralı: yeni betik dili kurulmaz. Veri değil kod; Narrative yazamaz, onay dosyasında okunmaz, içerik testleri koşulu doğrulayamaz.                                                                                                                                                                         |

## Sonuçlar / riskler

- Yeni kanal = politika satırı + JSON dosyası; yeni koşul = `Cond` alanı + doğrulayıcı + test (tek yer).
- Çay ocağının öncelik listesi (vizyon §5: ilk kez → ölüm nedeni → ardışık Fesih → ilişki eşiği → Fesih eşiği → gün/hafta → 2. tur) doğrudan `pri` bantları olur; "3 sabah tekrar etmez" = `cd: 3`.
- **Risk:** ~2.800 satırın göçü. Önlem: önce okuma anında çeviren adaptör, satır sayısı ve kanal dağılımı testle eşitlenir; kalıcı dönüşüm tek seferlik araçla, en sonda.
- **Risk:** kayıttaki günler arası hafıza `hash(text)` kimlikleriyle tutuluyor. Önlem: göçte mevcut satırın `id`'si bugünkü hash olur (hafıza geçerli kalır); yalnız yeni satırlar okunur id alır.
- **Risk:** bark sıklığı değişirse oyun hissi değişir. Önlem: aynı seed'le `dialog.mjs` ve `day.mjs` konuşma sayaçları (`said`, `stats`) önce/sonra ±%10.
- `seen` dizisi kayıtta büyür (1.000 id ≈ 20 KB); `once` satırlarla sınırlı.

## Test kapsamı

- **Birim:** şema doğrulama; `pickLine` öncelik bandı, alt banda düşme, `once`, `cd`, tazelik, determinizm (aynı girdi → aynı id); hub için "aynı satır 3 sabah gelmez"; kuyruk: `admitBubble` sınırı, kanal öncelikleri, `bossLead` sırası, dokunuş ilerletme, `readTime`; `fx` uygulama saf (ilişki ±, ipucu) ve idempotent.
- **Kapı:** her `approved: false` grup → yalnız fallback (tek tip test, dosya başına ayrı test yazılmaz).
- **İçerik:** tüm satırlar şemaya uygun; göç adaptörü eski her satırı tam bir kez karşılar (sayı eşit).
- **Entegrasyon:** `dialog.mjs` (kanal başına en az bir satır sahnede görünür), `day.mjs` konuşma sayaçları, yeni `hub.mjs` (ADR 0019) dokunuşla ilerleme.
- **Eski kayıt:** v1 fixture'larındaki `hist` kimlikleri göç sonrası aynı satırları "yakın geçmiş" sayar.
- **balance:gate / tam gün:** diyalog dengeye dokunmaz ama böcek laf sokması (Moral bozuk) ve kahraman cevabı süresi `Speech.answer`'a bağlı; gate çıktısı önce/sonra aynı.

## Geçiş planı (her adım yeşil `check` ile birleşir)

1. **S** — `Line`/`Cond` tipleri, `pickLine`, kuyruk, testler (henüz kullanan yok).
2. **S** — adaptör: bugünkü JSON'lar okuma anında `Line[]`'a; içerik testi satır sayısını eşitler.
3. **M** — `bossIntro` ve `bossLead` kanalları motora (ADR 0018 ile; boss-lead dalının konuşma sırası kuyruğa).
4. **M** — `bark`: `Speech` seçicisi `pickLine`'a devreder, tetikleyiciler yerinde; böcek ve Murat (`npc`) aynı kuyruğa.
5. **M** — `hub` kanalı (ADR 0019) ve `cut` metni.
6. **S** — kalıcı JSON dönüşümü (`game/tools/lines-migrate.mjs`, tek seferlik), eski seçicilerin ve 4 söz diziminin silinmesi; onay dosyası şablonu yeni alanlarla (Producer + Narrative'e devir).

## Açık sorular

1. Dil: EN gelecek mi? (Şema hazır: `id` = metin anahtarı; karar gelmeden EN tablo yazılmaz.)
2. Ayarlara "Okuma hızı" (yavaş / normal / hızlı, `readTime` çarpanı) eklensin mi? (Öneri: evet, erişilebilirlik; Büyük yazı ile birlikte.)
3. Narrative satırları JSON'da mı yazmak ister, yoksa tablo (CSV) → JSON aracı mı? (Öneri: JSON + doğrulayıcı; araç gerekirse sonra.)

## Uygulama notları: adım 1–2 (F3, 2026-12-04)

Kararın özü değişmedi; uygularken netleşen ayrıntılar:

- **Şemaya iki alan eklendi:** `on` (tetik / durum: `hurt`, `reply:zombie`, `whisper`, `intro`; yalnız `then` ile ulaşılan karşılık satırında `then`) ve `group` (kaynak grubu, kimlik defterinin anahtarı). Tetik ile seçici ayrı kalır (§5): sistem `on` sinyalini yollar, satırı `pickLine` seçer. İndeks anahtarı `kanal|konuşmacı|tetik`; `who: '*'` kanalın her konuşmacısı (boss-lead genel kaçış satırları).
- **Yedinci kanal `ui`:** Fazla Mesai sistem metni (kart, bant, düğme; `otLine`). Balon değil, yalnız taze seçim.
- **Satır kimliği (riskteki "id = bugünkü hash" önleminin yerine):** kalıcı id `grup.sıra` (`quip.pinar.hurt.2`, `dialog.murat.hand.pinar.1`). Kimlik defteri `game/src/data/lines/ids.json` her grubun satır özetlerini sırayla tutar; aynı zamanda **eski id → yeni id eşleme tablosudur**. `gen.lineId(metin)` artık kalıcı id döner (defterde olmayan metin eski özet kalır); kayıt şema 4 göçü (`save-migrate.ts` 3 → 4; F5 şema 3 çay ocağıydı) `hist`'in satır katmanlarını (`hero`, `murat`, `murat-hand`, `murat-sr`, `ot`, `lead.join`, `lead.flee`) çevirir; sıra (yakın geçmiş) korunur. Fixture: `v2-line-hist.json` (2 → 3 → 4) → `v4-line-ids.json`. Metin düzeltilince `npm run game:lines-ids` yeni özeti aynı yere yazar (id kalır); yeni satır grubun sonuna, silinen `null` (id yeniden kullanılmaz). Bilinen açık: `intro` katmanı kimlik yerine metnin kendisini tutuyor (bugün de böyle); adım 4'te.
- **Hafıza:** `pickLine(indeks, bağlam, hafıza, r)`; hafızayı (`recent`, `seen`, `at`) çağıran verir ve yazar. Kayıttaki `lines { hist, seen }` alanı ilk kullanıcıyla (adım 4–5) gelir; bu adımda yeni kayıt alanı yok (flow-ratchet).
- **Eşlik kanıtı (`parity.test.ts`):** düz taze seçim yapan seçicilerde (otLine, boss-lead konuşma sırası, Murat hitabı, bossReact, hayroSay/bossDeath, düşman lafının ilk seçimi) aynı tohum + aynı geçmiş → aynı satır, adım adım. Etiket tercihini olasılıkla yapanlarda (speech-ctx `TAG_P` %75, muhabbet `TAG_P` %80 + tür ağırlıkları) eşlik aday kümesi düzeyindedir: etiketli adaylar = `pri: 1` bandı. Bant katı tercihtir; %75'lik yumuşak tercih adım 4'te `bark` geçişinde ya kanal politikasına (bant tercih olasılığı) taşınır ya da bırakılır: karar `dialog.mjs` / `day.mjs` sayaçları ±%10 ile.
- **Onay kapısı:** tek test `systems/lines/lines.qa.test.ts`; satır okuyan ve `approved` alanı olan her kaynak (bugün `muhabbet.json`, `overtime.json`) adaptörde `gate(...)` ile kayıtlı. Kapalıyken seçici susar (null), çağıran kendi nötr metnini kullanır; bu adımda yeni fallback metni yazılmadı.
- **Onay dosyası şablonu:** repoda şablon yok (`docs/production/approvals/` gitignore'da; biçimi `/gameOffice-line` komutu tarif ediyor). Not: taslak satır hedef grubunu yazsın (`quip.pinar.hurt`, `dialog.murat.whisper@day:cum`); JSON'a girince `npm run game:lines-ids`. Adım 6'da (kalıcı JSON) taslak `id`, `when`, `pri`, `once`, `cd` alanlarını da taşır. Komut metnine bu adımı eklemek Producer + Narrative'e devir.

## Uygulama notları: D2 (Faz 1, 2026-12-04): bütün seçiciler motorda

Adım 3–4 ve 6'nın seçici kısmı tamam; oyundaki her diyalog seçicisi `systems/lines/book.ts` üzerinden `pickLine`'a gelir, hangi balonun ekrana çıkacağına yalnız kuyruk (`queue.ts` → `admitBubble`) karar verir.

- **Geçen seçiciler:** QUIP/REPLY ve kapanış (`Speech`, bark), düşman lafı ve banter, Fitne cevabı, boss tepkisi, Hayro saldırı lafı / son söz, boss-lead konuşması (`bossLead`), Fazla Mesai metni (`ui`), Murat muhabbeti (hitap, fısıltı, karşılıklı, Serkan'a laf; `npc`), günün giriş cümlesi (`cut motto` + `bark start`), boss girişi (`bossIntro`), gün içi sahne sürümü (`midFor`, görüldü işareti `mid:<sahne>`). Silinenler: `speech-ctx` `pools`/`pickCtx`/`TAG_P`, muhabbet `entries`/`muratPool`/`KIND_W`/`BAN`/`MURAT_CAP`/`tagSpec`, `otLine`, boss-lead `linePool`/`pickLine`, `introPool`, `pHash`, `pick.topBand`, `Speech` iç hafızası (`recent`, `HERO_CAP`), düşman `sayMem`. Eski kurallar `parity.test.ts`'te kahin olarak durur.
- **Yumuşak tercih veride (CEO kararı: katı banda geçilmez):** satır alanı `soft` (0–1): bant zarla seçilir, tutmazsa alt bant; zar aynı `r`'den bölünerek çıkar (determinizm). Değerler `data/lines/policy.json soft` (bark 0,75, npc 0,8); adaptör etiketli satırlara yazar. Murat'ta tür ruleti (`policy.json kinds`) zar tutmazsa ya da bağlamlı satır yoksa çalışır; tür dağılımı eski seçiciyle aynı (kahin testi, 4 persona × 600 ziyaret).
- **Tek hafıza (`memory.ts`, kayıt şema 6):** akış başına son satır id'leri (`bark:<persona>`, `bark:enemy:<anahtar>`, `npc:murat`, `npc:murat:hand:<persona>`, `ui:ot:<anahtar>`, `bossLead:<boss>:<tür>`, `cut:<persona>:intro`, `bossIntro:<boss>`); politika (`cap`, `block`, `ban`, `persist`, `flat`) `policy.json streams`. Kalıcı akışlar `Save.data.lines.hist`, görülenler `lines.seen`; mesai içi bilgi (bu mesaide söylenenler, `cd` anları, kalıcı olmayan akışlar) bellekte. 5 → 6 göçü `hist` satır katmanlarını ve `seenMid`'i taşır; `intro` katmanı artık metin değil id tutar. `ban` paylaşılan akışta (Murat'ın türleri) en eski adayı bırakır. `flat`: bant yok (günün giriş cümlesi; eski düz havuz korunur).
- **Satır seçimi sim'i bozmaz:** seçim zarı run akışından değil `lineRng` (`streamRng(seed,'line')`) ya da katman tohumundan; tetik zarları `s.rng`'de kalır. Sonuç: diyalog değişikliği bundan sonra oynanışı (düşman, terfi) değiştirmez. Bu geçiş bir kez run akışını kaydırdı: aynı tohumla run'lar farklıdır, dağılım aynıdır (bot ölçümü raporda).
- **Koşul sözlüğü (ilk):** durum etiketleri (`tags`), persona, gün/hafta, ilişki (`rel`), son Fesih nedeni (`lastDeath`), Fesih sayıları (`fesih`, `fesihToday`) ve yeni `tries` (bugünün kaçıncı denemesi, ilk 1) ile `deathStreak` (aynı nedenle ardışık Fesih; yalnız neden tetiğin bağlamındaysa sayılır). Tetiğin konusu verilince (`runCtx(tags, about)`: boss giriş kartı, boss düşüşü) `lastDeath` ve `deathStreak` yalnız konu son Fesih nedeniyse görünür; sahada başka boss varken onun intikam satırı yanlış karta çıkmaz. Kaynak: `lines.fesih` (gün kuralı mesai sonunda `noteShift`; Vaka ve Fazla Mesai yazmaz), okuma `book.ts runCtx`. Yeni koşul `Cond` + `COND_KEYS`'e girer; doğrulayıcı bilinmeyeni reddeder.
- **Yeni biçim paket:** `data/lines/conditional.json` (ADR şemasında satırlar, dosyada `approved`; kapı tek testte). `then` aynı paketteki satırın id'si; bark'ta bağlamlı satır kanal `soft` değerini alır, `bossIntro` katı bant. Boss girişinin `then`'i kartta kahraman cevabı olur (yalnız o persona söylüyorsa). Faz 1 paketi (30 satır) bu dosyada; `hub` satırları `mode: story` (seçici Faz 3–4).
- **Açık:** sabah varış paneli (`arrive.ts`) kendi taze seçimini yapıyor (Murat `talk` ve `ARRIVE`; `cut` kanalına D3); `hub` seçicisi ve `fx` uygulaması (adım 5); Faz 1 vizyonundaki "kısa kart" (≤ 1 sn) görseli yok, bugün aynı kart koşullu satırla açılır.
