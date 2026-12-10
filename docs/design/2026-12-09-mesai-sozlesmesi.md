---
title: Mesai Sözleşmesi (Heat) tasarımı
owner: game-designer
status: draft
updated: 2026-12-11
---

# Mesai Sözleşmesi (Heat) tasarımı (F5C)

> **Güncel durum (2026-12-10, Cenk):** tempo seçimi kalktı; modlar Hikâye, Survivor, Fazla Mesai; gün tek tempoda, boss hariç 3 dk. Tasarım tempodan bağımsız; "kısa/tam" geçen ölçüm satırları buna göre sadeleştirildi (satır 2 iptal).

Kaynak: `vision.md` §6 ve §11.3, `docs/production/2026-12-04-vision-roadmap.md` Faz 5 satırı, `agenda.json` `curse`,
`balance.json` `grade` (R20 Performans Notu), `faz3-systems.md` §1 ve §6, ADR 0018, `balance-spec.md` §7. Bu kart
yalnız belgedir: kod yok, bot koşusu yok, JSON'a dokunulmadı. Madde adları **düz çalışma adıdır**; oyuncuya görünen
ad ve açıklama Narrative'in (§9). "Mesai Sözleşmesi" çalışma adı olarak kalır (§11.3).

## 0. 5N1K ve üç çakışma (önce bunlar)

- **Ne:** gönüllü, kalıcı, katmanlı zorluk; 8 madde, her biri 1–3 seviye, puan = seviyeler toplamı, en çok 18.
- **Kim:** finali görmüş oyuncu (Survivor ya da Hikâye). **Nerede:** seçim çay ocağında / mod menüsünde, etkisi
  mesaide. **Ne zaman:** Faz 5. **Neden:** finalden sonra "bir run daha" nedeni; güç enflasyonu yerine unvan +
  kozmetik. **Nasıl:** mevcut lanet eksenleri + R20 eksenleri + ADR 0018 boss evresi; yeni eksen yalnız boss evresi.

Okurken bulunan çakışmalar (karar §8'de):

1. **Dosya adı:** `game/src/data/contract.json` **zaten var**: R19 Sözleşme Tipi (Belirsiz / Proje / Yarı / Danışman).
   Kartın önerdiği `contract.json` adı kullanılamaz. **Öneri: `heat.json`** (iç ad, oyuncu görmez; Hades
   karşılığı, çakışmasız). Kodda `systems/heat.ts`, kayıtta `heat`.
2. **Mod anahtarı:** `modes.json` Fazla Mesai'de `curse: "contract"` değeri var (Fazla Mesai lanet tırmanışı,
   `overtime.json`). Yeni değer `curse: "heat"`; Fazla Mesai'ninki olduğu gibi kalır (yeniden adlandırma isteğe
   bağlı, E10).
3. **İki merdiven:** R20 Performans Notu (`faz3.json` approved: true) bugün oyunda; 5 birikimli kademe, tavan
   prim ×1,5. Sözleşme ile yan yana durursa iki zorluk katmanı aynı anda olur (vizyonun "iki katman aynı anda
   yok" kuralı). **Öneri: Sözleşme açılınca Performans Notu emekli olur**; Not eksenleri Sözleşme maddesine dönüşür
   (§1 tabloda "R20" sütunu), kayıt göçü §6.

## 1. Madde listesi

Puan = seçilen seviye (seviye 1 = 1 puan, 2 = 2, 3 = 3). Tüm maddeler tam seçilirse **18 puan**. Eksen adları
`agenda.json` `fx` ile aynıdır (yeni eksen yalnız `bossPhase`).

| # | id | Çalışma adı | Köken | Sv1 | Sv2 | Sv3 | Eksen | Kod var mı |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `espd` | Düşman hızı | lanet `kamera` | ×1,10 | ×1,20 | ×1,30 | `espd` | var |
| 2 | `hp` | Azaltılmış can | lanet `toplanti` | ×0,85 | ×0,72 | ×0,60 | `hp` | var |
| 3 | `area` | Dar alan | lanet `tekmonitor` | ×0,82 | ×0,65 | — | `area` | var |
| 4 | `heal` | İyileşme kesintisi | lanet `caysiz` | çay/simit ×0,5 | + `regen0` | — | `heal`, `regen0` | var |
| 5 | `ew` | Bildirim yükü | lanet `bildirim` | wa/mail/cal ×2 | ×3 | — | `ew` | var |
| 6 | `ehp` | Dayanıklı düşman | R20 Not 2 + Not 4 | can ×1,10 | can ×1,20 | can ×1,20 + doğma ×1,12 | `ehp`, `spawn` | var |
| 7 | `boss` | Boss evresi | R20 Not 3 + vizyon §6 | boss canı ×1,15 | + her boss'ta R13 maddesi | + %30 canda 3. evre | `boss`, `modAll`, `bossPhase` | sv3 yeni |
| 8 | `revive` | Dirilme yok | R20 Not 5 | Raporlu Gün + persona `revive` kapalı | — | — | `revive: 0` | var |

Toplam: 3+3+2+2+2+3+3+1 = **18**. Kurallar:

- **Tek eksen kuralı (Brotato dersi, R20):** her seviye tek bir şeyi değiştirir; `ehp` sv3 ve `heal` sv2 bilinçli
  istisna (iki eksen, ama aynı "his"). Sv açıklaması tek cümle (Narrative).
- **Persona istisnası:** Hale bildirimlere bağışık (`not.persona: ["hale"]`): Hale ile `ew` maddesi **kilitli** (seçilemez,
  puan vermez). Mahmut + `hp` bedavalığı (2026-12-01 ölçümü) `hp` sv3 ×0,60 ile kapanmalı; ölçümle doğrulanır.
- **Hafta rampası:** puan ≥ 1 iken `weekScale(w)` → `weekScale(min(w, 3))` (R20 `freezeWeek` aynen). Survivor zaten
  3 hafta; Hikâye 2. turda 2 hafta, etkisi yok.
- **Gündem kalır, lanet gider:** Sözleşme puanı ≥ 1 iken sabah lanet seçimi gizlenir; gündem (dünya) sürer. Prim kırpma
  (`PAY_MIN/PAY_MAX`) gündem için aynen; Sözleşme primi ayrı çarpan (§4).

## 2. Hangi modlarda

| Mod | Sözleşme | Gerekçe |
| --- | --- | --- |
| Survivor | **açık** (kilit açıldıktan sonra) | asıl yeri; tek tempo (tempo seçimi 2026-12-10'da kalktı) |
| Hikâye 1. tur | **yok** | anlatı önce; ilk oyuncu hikâyeyi bitirebilmeli |
| Hikâye 2. tur | **açık** | vizyon §5: gerçek son 2. turda; Sözleşme isteğe bağlı, gerçek son puan istemez |
| Fazla Mesai | **yok** | kendi lanet tırmanışı var (`overtime.json`); iki katman olmasın |
| Günlük (daily) | **yok** | herkes aynı tohum + aynı kural; skor karşılaştırılabilir kalmalı |
| Eğitim | yok | — |

## 3. Açılma

- **Sözleşme ekranı:** ilk kazanılan final açar: Survivor 3. hafta Cuma **ya da** Hikâye normal sonu (hangisi önce).
  Bugün Hikâye `enabled: false`; tek koşul Hikâye olursa sistem kimseye açılmaz. Bu, R20'nin `sv.finale` koşuluyla
  aynıdır (göç kolay).
- **Seviyeler:** açılışta her maddenin sv1'i açık. Sv2'ler: herhangi bir Cuma'yı puan ≥ 4 ile kazanınca; sv3'ler
  puan ≥ 8 ile. (Hades gibi hepsini birden açmak yerine iki basamak: yeni oyuncu 18 puanlık listeye boğulmaz.)
- **Seçim kalıcıdır:** değiştirilene kadar kalır; değiştirmek bedava (R19 gibi). Persona başına değil, hesap geneli.

## 4. Ödül

Önce unvan ve kozmetik, güç değil (vizyon §6).

| Puan eşiği (kazanılan Cuma) | Ödül |
| --- | --- |
| 4 | Sicil unvanı 1 (`career.json` yeni `heat` satırı) |
| 8 | Sicil unvanı 2 + kart çerçevesi kozmetiği |
| 12 | Sicil unvanı 3 |
| 16 | Sicil unvanı 4 + büst kozmetiği (Artist; tek parça) |

- **Prim:** yalnız kazanınca, `× min(1 + 0,03 · puan, 1,5)`. 16 puanda ×1,48, 17–18 tavanda ×1,5 (vizyon tavanı;
  R20 Not 5 de ×1,5 idi: göçte ekonomi tavanı değişmez).
- **Ekonomi etkisi:** Özlük fiyatları değişmez. Sözleşme primi R19 tip çarpanıyla çarpılır, sonuç `payFloor` 0,5
  altına inmez (mevcut kural). En kötü durumda bir Cuma ×4,8 (bugünkü tavan) × 1,5 = ×7,2: Özlük tavanına (max sv)
  erken ulaşma riski ölçümde izlenir (§7 ölçü 4). Puan 18'in 16'dan fazla prim vermemesi bilinçli: son 2 puan yalnız
  rozet ("tam sözleşme").
- **Sicil:** persona başına kazanılan en yüksek puan (Hades silah başına Heat gibi); 10 persona × rozet = tekrar
  oynanma nedeni, güç değil.

## 5. Lanetleri önce sertleştir (sayı önerisi)

2026-12-01 ölçümü: 5 lanetin 4'ü botu zorlamıyor, yalnız Çaysız −9..−13 puan. Sözleşme maddesi bedava olamaz
(vizyon §6), bu yüzden önce günlük lanet sertleşir; Sözleşme sv değerleri bunların üstüne kurulur.

| Lanet | Bugün (`agenda.json`) | Öneri | Gerekçe |
| --- | --- | --- | --- |
| `kamera` | espd 1,2 · pay 1,3 | **espd 1,3 · pay 1,2** | 1,2 hiç ceza üretmedi; en cömert lanet (12-01 ek önerisi 1,25'ti, yetmeme riskine 1,3) |
| `toplanti` | hp 0,8 · xp 1,15 | **hp 0,7** · xp 1,15 | Mahmut bedavalığı (16→21/36) |
| `tekmonitor` | area 0,7 · xp 1,15 · pay 1,15 | **area 0,6** · xp 1,1 · pay 1,15 | bot kaçar, alan cezası kurguyu yavaşlatır ama öldürmez; ödül de bir tık iner |
| `bildirim` | ew ×2 · pay 1,15 | **ew ×3** · pay 1,15 | ×2 hissedilmedi; Hale istisnası kalır |
| `caysiz` | regen0 · pay 1,35 · xp 1,1 | değişmez | tek çalışan lanet (−9..−13) |

Hedef (balance-spec ile aynı): her lanet kısa Pzt h1 orta profilde **−5…−10 puan**. Bu değişiklik
`agenda.json`'a ayrı kartta girer (ölçüm + `npm run balance:gate` ile); bu kart yalnız öneridir. Sertleştirme
tutmazsa (özellikle `kamera`: bot kaçarken hız az ölçülür) eksen değiştirilir: `espd` yerine temas hasarı. Bu yeni
eksendir, kod ister (E-yedek).

## 6. Boss evresi maddesi (ADR 0018)

`boss` maddesi sv3, vizyon §6'daki "Extreme Measures" karşılığı. ADR 0018 çerçevesinde boss davranışı veridir
(`ED boss.phases`, `boss.attacks`); madde yeni saldırı **yazmaz**, var olanın evresini öne çeker:

- **Sv3:** her boss `phases` listesine `{ "below": 0.3, "attacks": <boss'un tüm saldırıları> }` eklenir; en son
  evredeki en geç açılan saldırı %30'da açılır ve saldırı `cd` ×0,85.
- **Saldırısı 2'den az boss** (çerçeve taşıması bitmemişse): evre yerine yalnız `cd` ×0,8 (öfke). Kural: hiçbir boss
  sv3'te "değişmez" kalmaz.
- **Çerçeve kuralları bozulmaz:** uyarı tabanı (kısa ≥ 0,6 sn, tam ≥ 0,7 sn), ekranda en çok 2 telegraph, `ring`'de
  `gap` zorunlu. Doğrulayıcı (ADR 0018 §Veri) Sözleşme uygulanmış veriyi de kontrol eder.
- **Kabul:** sv3 açıkken telegraph hasar payı boss başına ≤ %40 (ADR 0018 §7b); boss süresi `balance.json targets`
  bandının üst ucunu en çok %25 aşar.
- Evrenin söz satırı (boss'un %30'da söylediği) ADR 0017 `bossLead` kanalında; satır Narrative'den, yoksa sessiz.

## 7. Veri şeması önerisi (`heat.json`)

Sayılar Game Designer'ın, `text` Narrative'in (aynı R19/R20 deseni). Taslakta `approved: false`, metin yok.

```json
{
  "_": "Mesai Sözleşmesi (docs/design/2026-12-09-mesai-sozlesmesi.md). approved false iken sistem yok, R20 sürer.",
  "approved": false,
  "unlock": { "finale": true, "lv2At": 4, "lv3At": 8 },
  "modes": ["survivor", "story2"],
  "freezeWeek": 3,
  "pay": { "per": 0.03, "cap": 1.5 },
  "ranks": [4, 8, 12, 16],
  "items": [
    { "id": "espd", "lv": [{ "espd": 1.1 }, { "espd": 1.2 }, { "espd": 1.3 }] },
    { "id": "hp", "lv": [{ "hp": 0.85 }, { "hp": 0.72 }, { "hp": 0.6 }] },
    { "id": "area", "lv": [{ "area": 0.82 }, { "area": 0.65 }] },
    { "id": "heal", "lv": [{ "heal": 0.5 }, { "heal": 0.5, "regen0": true }] },
    { "id": "ew", "lv": [{ "ew": { "wa": 2, "mail": 2, "cal": 2 } }, { "ew": { "wa": 3, "mail": 3, "cal": 3 } }], "not": { "persona": ["hale"] } },
    { "id": "ehp", "lv": [{ "ehp": 1.1 }, { "ehp": 1.2 }, { "ehp": 1.2, "spawn": 1.12 }] },
    { "id": "boss", "lv": [{ "boss": 1.15 }, { "boss": 1.15, "modAll": true }, { "boss": 1.15, "modAll": true, "bossPhase": { "below": 0.3, "cd": 0.85, "rageCd": 0.8 } }] },
    { "id": "revive", "lv": [{ "revive": 0 }] }
  ]
}
```

- `lv[i]` **birikimli değil, mutlak**: sv2 seçiliyken yalnız `lv[1]` uygulanır (okuması kolay, test kolay).
- `modAll` R13 (`bossmod.json`) kapalıyken etkisiz; o durumda sv2 = boss canı ×1,25 (kod, tek satır).
- **Kayıt:** `SaveData.heat?: { open: boolean; lvOpen: 1 | 2 | 3; pick: Record<ItemId, number>; best: Record<PersonaId, number> }`,
  `schemaVersion` artışı + "eski kayıt yüklenir" fixture.
- **R20 göçü:** `grade.open ≥ 1` → `heat.open = true`; `grade.best` en yüksek Not N → `lvOpen = N ≥ 4 ? 3 : N ≥ 2 ? 2 : 1`;
  `grade.pick` N → hazır seçim: Not 1 `espd:1, hp:1` · Not 2 + `ehp:1` · Not 3 + `boss:1` · Not 4 `ehp:3` · Not 5 +
  `revive:1` (puan 2/3/4/6/7). `grade.best` Sicil rozetleri silinmez, "eski not" olarak kalır.

## 8. Cenk / CEO kararları (öneri ile)

1. **R20 emekli mi?** Öneri: evet, Sözleşme bayrağı açılınca Not seçici gizlenir, kayıt göçü §7. (Yoksa iki zorluk
   katmanı.)
2. **Veri dosyası adı `heat.json`** (çünkü `contract.json` R19'un). Öneri: evet.
3. **Açılma:** Survivor finali **veya** Hikâye normal sonu. Öneri: ikisi de (Hikâye bugün kapalı).
4. **Hikâye 2. turda Sözleşme** gerçek sonu etkilemesin. Öneri: etkilemez, yalnız Sicil rozeti.
5. **Lanet sertleştirme** (§5) Sözleşme'den ayrı ve önce. Öneri: evet, ayrı denge kartı.
6. **Nihai ad** Narrative'den 3 aday (vizyon §11.3); R19 "Sözleşme Tipi" adını korur.

## 9. Devirler

**Narrative (metin; taslak `approvals/`'a):** sistemin adı (3 aday); 8 madde adı + her seviye için bir cümle (18
cümle; Hale kilidi için bir satır); 4 unvan (`career.json` `heat`); ekran başlığı ve alt satırı; boss %30 evre satırı
(boss başına 1, `bossLead`). Ton: kurumsal sözleşme maddesi dili.

**UX (Erhan):** Sözleşme ekranı: madde satırı başına seviye düğmeleri (≥ 44 pt), toplam puan + prim çarpanı + sonraki
unvan eşiği her an görünür, dikey iPhone'da tek ekran kaydırmasız (8 satır); kilitli seviye görünür ama soluk ("4 puanla
Cuma kazan"); Hale'de `ew` satırı kilitli ve nedeni yazılı. Sabah Mesai Kartı'nda puan rozeti (lanet satırının yerinde);
sonuç ekranında puan + "en yüksek"; Sicil'de persona başına en yüksek puan. Büyük yazı modunda okunurluk testi.

**Artist:** puan 8 kart çerçevesi, puan 16 büst kozmetiği (tek parça, sonra).

**Engineer (kod devri, E listesi; her biri ayrı küçük PR, `npm run check` yeşil):**

| E | İş | Kabul |
| --- | --- | --- |
| E1 | `heat.json` + yükleyici + doğrulayıcı (`content.test.ts`: id tekil, `lv` 1–3, eksenler bilinen, toplam = 18) | doğrulayıcı testi |
| E2 | `systems/heat.ts` saf: seçim → birleşik `fx`, puan, prim çarpanı (`min(1+0,03p, 1,5)`), Hale kilidi | birim test: puan 0 iken fx boş; tavan; Hale |
| E3 | Kayıt alanı + `schemaVersion` + R20 → heat göçü (§7) | eski kayıt fixture'ı yüklenir; göç tablosu testi |
| E4 | `modes.json` `curse: "heat"` (Survivor, Hikâye 2. tur); `mode.ts` tipine ekle | mod testi |
| E5 | `agenda.ts`: puan ≥ 1 iken sabah lanet seçimi yok, gündem sürer; `weekScale` dondurma | birim test |
| E6 | Boss evresi: ADR 0018 makinesinde `bossPhase` (evre ekle / `rageCd` yedeği), doğrulayıcı uygulanmış veride | boss başına evre testi; telegraph tabanı reddi |
| E7 | `approved: false` kapı testi: bayrak kapalıyken R20 aynen, oyun bugünkü gibi | kapı testi |
| E8 | `balance.mjs` `HEAT=espd:2,hp:1,…` ortam değişkeni + `balance.json targets` Sözleşme satırları (§10) | bot `HEAT=` ile çalışır |
| E9 | Sözleşme ekranı + rozetler (UX tasarımı gelince) | ekran görüntüsü denetimi, dokunma hedefi testi |
| E10 | (isteğe bağlı) Fazla Mesai `curse: "contract"` değerini `"overtime"` yap | mod testi |

## 10. Ölçüm planı (bu kart koşturmaz)

Ön koşul: E8 + §5 lanet kartı. Hepsi derlenmiş sürümde (`balance:gate` deseni), 4 persona havuzu (Pınar, Mahmut,
İbrahim, Hale) + Pınar tek başına.

| # | Satır | Profil / gün | N | Hedef |
| --- | --- | --- | --- | --- |
| 1 | her madde-seviye tek başına (18 satır) | orta, Pzt h1 | 64 × 4 persona = 256 | taban − 5…−10 puan / seviye; **0 ceza = KIRMIZI** (bedava madde yok) |
| 2 | ~~aynı, tam tempo (yalnız sv en yüksek)~~ **iptal (2026-12-10): tam tempo kalktı** | — | — | — |
| 3 | hazır seçimler puan 4 / 8 / 12 / 16 | orta + güçlü, Cum h3 | 64 × 4 | zafer oranı puanla tekdüze iner; güçlü profil 16 puanda ≥ %10 (R20 Not 5 ölçütü) |
| 4 | prim | aynı satır 3 | — | Özlük tavanına ulaşma süresi puan 16'da en çok %35 kısalır |
| 5 | `boss` sv3 | güçlü, Pzt + Cum h3 | 32 × 4 | telegraph payı ≤ %40, boss süresi bant üstü ≤ +%25 (§6) |
| 6 | Mahmut + `hp` sv3; Hale + Sözleşme 16 (`ew` kilitli) | orta, Pzt h1 | 64 | Mahmut cezası ≥ −5; Hale diğerlerinden ±10 puan içinde |

- **Gürültü:** N=64 tek personada ±6 puan (1σ), madde başı −5 farkı ayırt edemez; bu yüzden satır 1 havuzda N=256
  (±3). Tek persona satırı yalnız 6'da (bilinen şüpheliler).
- **Kör nokta:** bot kaçarak oynar, boss'u nadiren devirir; `espd` ve `boss` maddelerinin cezası botta düşük çıkabilir.
  Güçlü profil (boss'la dövüşür) + playtest (T23) şart; botta 0 çıkarsa madde eksen değiştirir (§5 son satırı).
- **Kapıya giriş:** satır 1 ve 3 `balance.json targets.heat` altına girer, `balance:gate --full` koşar (hızlı kipe
  girmez: ~18 ek satır, ~9 dk). Nöbetçi (check) değişmez.
- Komut ve sonuç GDD "Güç dengesi" ve `balance-spec.md` yeni bölümüne yazılır.

## 11. Riskler

| Risk | Etki | Önlem |
| --- | --- | --- |
| R20 ile iki merdiven | oyuncu kafa karışıklığı, çift zorluk | §8.1 emeklilik + göç |
| Ad çakışması (R19 `contract.json`, Fazla Mesai `curse:"contract"`, "Sözleşme Tipi") | kodda ve metinde yanlış dosya/anlam | `heat` iç adı; nihai oyuncu adı Narrative'den |
| Bot hız/boss cezasını görmüyor | "bedava madde" ölçümle yakalanmaz | güçlü profil + playtest; eksen değişikliği yedeği |
| Prim enflasyonu (Cuma ×4,8 × 1,5) | Özlük erken biter, meta kısalır | tavan ×1,5, ölçü 4; gerekirse `per` 0,02 |
| Persona eşitsizliği (Mahmut `hp`, Hale `ew`) | puan bazı personada ucuz | Hale kilidi; Mahmut ölçü 6 |
| Seçenek felci (18 düğme) | yeni oyuncu kaçar | sv2/sv3 kademeli açılır; ekran tek bakışta toplam + ödül |
| Boss evresi okunurluğu | haksız ölüm hissi | ADR 0018 tabanı + en çok 2 telegraph + `ptlog` kaynak kaydı |
| Kayıt göçü | ilerleme kaybı | fixture testi check'te (roadmap madde 2) |
