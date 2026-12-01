---
name: gameOffice-dialogue
description: OF!İŞ (ofis oyunu) için mizah/diyalog satırı yaz ya da düzelt (QUIP, REPLY, SAY, dialog.json, ara sahne panelleri). İngiliz kuruluğu + Türk ofis gerçekliği + Türk sosyal medya mizahı kalıpları; persona ses kitabı, düşman sesleri, havuz hedefleri ve punch-up süreci. Yeni replik, ara sahne metni, boss sözü ya da prolog yazılırken kullan.
---

# OF!İŞ replik yazarı

Kaynaklar: `docs/design/content-plan-v3.md` §1–4. Araştırma notları: Valve "AI-driven Dynamic Dialog" (Ruskin, GDC 2012), Hades bark sistemi, West of Loathing (GDC 2018), James Cary'nin gag-pass kuralları, BBC/Game Accessibility altyazı normları.

## 1. Ton: İngiliz kuruluğu × Türk ofis gerçekliği

- **Felaketi küçült** (understatement): 200 zombi → "Biraz yoğun bir gün."
- **Vurucu kelime sonda.** Cümle kurulur, son kelime ters çevirir.
- **Özgül ol:** "toplantı" değil "5 dakikalık toplantı"; "kötü" değil "Excel dondu".
- **Hedef kurum ve sistem** (onay zinciri, performans kotası, reply-all), **kimlik asla** (köken, din, cinsiyet, beden, engellilik, yaş). Mahmut yaşlı görünmez: yaş esprisi yok, kıdem esprisi var.
- **Gerçek kişi ya da marka yok.** Yeni satırlarda platform adı da yok: "profilime yazarım" ve "story" serbest, marka adı değil.
- **Güncel/topikal gönderme yok** (çabuk eskir); genel ofis gerçekliği kalıcıdır.

## 1b. Türk sosyal medya mizahı (kalıplar, meme'ler değil)

Kuruluğun üstüne yerel internet dilinin **yapısını** ekle; tek tek meme ve güncel olaylar çabuk eskir, kalıplar kalır.

| Kalıp | Nasıl kullanılır | Oyundan örnek |
|---|---|---|
| **"kimse: / ben:"** (istenmeyen tepki) | Kimsenin sormadığı bir şeye aşırı tepki; balonda tek satıra sıkıştır | "Kimse sormadı. Ben: 'Yetkinliğim var.'" |
| **"Durum:" (POV kalıbı)** | Oyuncuyu sahnenin içine koy; ara sahne ve banner'da ("POV" yazılmaz) | "Durum: 17:59, laptop kapalı, müdür kapıda." |
| **Abartı ile kuruluk çarpışması** | Felaketi küçümse, önemsizi büyüt (Türk sosyal medyası abartır; biz ters çeviririz) | "Ölüyorum şu an. Mecaz değil." |
| **Kendini ifşa / itiraf** ("itiraf ediyorum…", "benim de bir…") | Personanın küçük, utanç verici gerçeği | "İtiraf: toplantıda sessize alınmayı bekledim." |
| **Yeni korkum / yeni hedefim** | Absürt güncel kaygı | "Yeni korkum: 'kısa bir şey.'" |
| **Ünlem yerine nokta.** | Coşkulu cümleyi noktayla bitir: duygusuzluk espri olur | "Terfi aldım. Harika. Çok mutluyum." |
| **"aşırı", "efsane", "acayip"** (ölçülü) | Pınar ve Serkan'ın ağzında, en çok satır başına bir | "Aşırı verimli bir gün. Hiçbir şey yapmadım." |
| **Resmî dil ile gündelik dilin çarpışması** | Kurum dilini (Sayın, iletilmiştir, bilginize) sıradan duruma uygula | "Sayın çay, varlığınız tarafımıza iletilmiştir." |
| **Tekrarın kırılması** (üçlü kural) | İki normal, üçüncü ters | "Kahve. Kahve. Emeklilik." |

Kurallar:
- Kalıp yalnızca personaya uyuyorsa kullanılır: Pınar ve Serkan sosyal medyacı, Mahmut kalıbı yanlış kullanır (komik), İbo kalıba girmez (teknik kuruluk).
- Argo ve küfür yok, Türkçe karakter doğru (ı, ğ, ş), BÜYÜK HARF bağırma yok (en çok tek kelime).
- Marka ve platform adı yok ("story", "paylaşım", "takip" serbest).

## 2. Uzunluk ve okunabilirlik

- Balon **≤ 40 karakter** (sert sınır 42), ara sahne paneli **≤ 90 karakter**, en çok 2 cümle.
- Süre koddan gelir: `readTime` = 1,2 + 0,3 × kelime (1,8–4 sn). Kısa satır ekranda kısa kalır.
- **Herkes anlar mı?** (Cenk, 2026-12-02) Satırı muhasebedeki çalışan da anlamalı. Ölçü: plazada her masada konuşulan mı, yalnız IT odasında mı?
  - **Ofis İngilizcesi serbest** (Türk plazasının gündelik dili, çevirme): ticket, deadline, meeting/toplantı, mail, CC, FW/RE, onay, rapor, KPI, brief, call, story, network, feedback, target, sunum, excel, update, task.
  - **Ağır teknik IT jargonu çevrilir** ya da bağlamdan anlaşılmıyorsa satırdan çıkar: prod → canlı sistem, staging → test ortamı, PR / merge / commit → kod / değişiklik, root cause → asıl sebep, log → kayıt, rollback → geri alma, hotfix → acil yama, SLA → deadline, uptime → ayakta kalma, legacy → eski kod, deploy → canlıya çıkış / güncelleme.
  - Persona sesi (İbo, Erhan) biraz teknik kalabilir: satır başına en çok bir terim **ve** espri terimi bilmeden de anlaşılmalı (terim süs, vuruş değil).
  - "POV:" yerine "Durum:" (sosyal medya terimi, herkes bilmez).

## 3. Persona ses kitabı

| | Pınar (Ice Latte, yeni mezun) | Mahmut (EYT, geri dönen) | İbo (Gedikli, demirbaş yazılımcı) | Serkan (Hallederiz, kopil danışman) |
|---|---|---|---|---|
| İster | Görünür olmak, sınırlarının korunması | Huzur, çay, kimsenin dokunmaması | Prod ayakta kalsın, kimse kodu ellemesin | Fatura, bağlantı, kısa yol |
| Korkar | Sıradan olmak, "story"siz bir gün | Yeniden emekli olamamak | Dokümantasyon istenmesi | Gerçekten iş yapmak |
| Dünya görüşü | Her şey içerik; kariyer bir performans | Bilmiş ve kaprisli EYT'li: her şeyi gördü, hiçbirini sevmedi; ama perdeleri bir indi mi kedi gibi yumuşar (çaya, güneşe, sıcak bir köşeye) | Şirket benim kodumun üstünde | Her sorun bir sonraki toplantının konusu |
| Ağız | "story", "sınır", "mental", "kariyer hedefi" | "bizim zamanımızda", "ben söylemiştim", "bilirim", "deftere yazdım", faks | "prod", "deploy", "ticket", "root cause", kısa teknik | "abi", "hallederiz", "fatura", "network", "kahve içelim" |
| Asla | Ağlamak, uzun şikâyet | "Evladım" demek; yaşlılık esprisi | Jargon yığını (tek terim yeter) | Bir işi gerçekten halletmek |

### 3b. Açılan 6 persona (kaynak: `persona.json`, `roster.json`, `perks.json`, docs/ux/playtests/2026-11-30-revision-v1.md §D2)

| | Hale (Neyse, 31) | Hüseyin (Kurumsal, birim müdürü 40) | Erhan (Lodos, yazılımcı 34) | Mehmet (Ajan, müdür 45) | Timur (Sensei, direktör 58) | Nuri (Don Juan, çapkın danışman 30) |
|---|---|---|---|---|---|---|
| İster | Sessizlik, 18:00, kimsenin bir şey istememesi | Tutanak, görünürlük, zincirin son halkası olmak | Cuma deploy'u olmasın, prod ayakta kalsın | Her şeyin kaydı, gizlilik | Acele etmemek, sükûnet | Hayranlık, iltifat, sahne |
| Korkar | "Bir dakikan var mı?" | Bilgilendirilmemek | Yeşil monitör (fazla iyi = şüpheli) | Kayıtsız bir olay | Telaş | Fark edilmemek |
| Dünya görüşü | Her şey bir bildirim; sessize alınır | Söz uçar, tutanak kalır | Hava ve sistem önceden haber verir; kimse dinlemez | İç denetim ajanı: herkesin dosyası var | Az hareket, çok sonuç | Çekicilik ekonomisi: ofis bir sahne |
| Ağız | "Neyse.", "sessize aldım", "ruhen", "spoiler" | "Gruba attım", "Bilginize", "tutanak", "CC", "terasta konuşalım", "son mailimde belirttiğim üzere" | "rollback", "log", "uptime", "lodos", "barometre" (hava esprisi en çok yarı yarıya; diğer yarı ops) | "kayıt", "dosya", "denetim", "fotokopi", "gizli" | atasözü yapısı, kısa öğreti; nadiren "evlat" | "hayranlarım", "gül", "karizma", "ayna", "iltifat" |
| Asla | Coşku, ünlem | Kişisel sorumluluk | Cuma deploy'u | "Kaçınılmaz" (D2: film göndermesi gibi okunuyor), "Merkez" yerine "Denetim Kurulu" | Acele, uzun nutuk | Fatura/saatlik ücret dili (o Serkan'ın; D2), cinsiyet esprisi |

## 3c. Kalıp bankası: dizi, film, internet (uyarlama, alıntı değil)

Ünlü bir lafın **kalıbını** al, içini plaza yap; tek satırlık gönderme serbest, uzun alıntı yok. Gerçek kişi sözü (politikacı, tarihî kişi, sporcu) yok; şarkı sözü hiç yok. Her persona aynı kalıbı kullanmasın (aynı film göndermesi oyunda en çok 1 kez).

| Kaynak kalıbı | Oyundaki uyarlama |
|---|---|
| "Houston, bir sorunumuz var" (Apollo 13) | Hüseyin: "Üst yönetim, bir sorunumuz var." |
| "Reddedemeyeceği bir teklif" / "Kişisel değil, iş" (Baba) | Hüseyin: "Reddedemeyeceğiniz bir gündemim var." |
| "Do or do not" (Yoda), "Büyücü geç kalmaz" (Gandalf), "Wax on, wax off" (Karate Kid) | Timur'un ustalık dili |
| "You shall not pass" (Gandalf) | onay: "Geçemezsin! İmza eksik." |
| "One does not simply…" meme'i | Erhan: "Cuma'ya öylece deploy edilmez." |
| "I'll be back" (Terminatör) | bot: "Geri döneceğim. Güncellemeyle." |
| "Come in on Saturday", TPS kapak sayfası (Office Space) | gm, zombi |
| "Bu umut bile yetiyor insana", "Çay Erdal Bakkal'da içilir" (Leyla ile Mecnun) | Hale |
| "Herkese benden çay!" (Çiçek Abbas) | Nuri |
| "Eşkıya dünyaya hükümdar olmaz" (Eşkıya) | Serkan |
| "Nereye gitti bizim İstanbul ha!" (Ezel) | Mahmut |
| "Sen benim kim olduğumu biliyor musun?" | torpilli + kahraman cevapları |
| "Kesin bilgi, yayalım!", "adamın dibi", "ne iş olsa yaparım abi" | wa, yalaka, Serkan |
| Sözlük: "spoiler:", "edit:", "(bkz: …)" | mail, Hale |
| Sosyal medya: "Durum:" (POV), "kimse:/ben:", "unpopular opinion", "red flag", "main character", "NPC", "glow-up", "unboxing" | Pınar, Hale, Nuri |
| Plaza e-postası: "son mailimde belirttiğim üzere", "nazik bir hatırlatma", "buna sonra döneriz", "dışarıda konuşalım", "bant genişliğim yok", "alçak dallı meyve" | Hüseyin, zombi, z_müdür, z_direktör |
| Atasözü kırma: "Söz uçar, yazı kalır", "Sakla samanı…", "Bin bilsen de…", "Acele işe şeytan karışır", "Damlaya damlaya göl olur" | Hüseyin, Mahmut, Serkan, Timur |

Onaya sunulan ilk tur: `docs/production/approvals/2026-12-01-dialogue-02.md`.

## 3d. Bağlam etiketleri (doğru an, doğru satır)

Bir satır belirli bir ana aitse (Cuma, bir boss, bir düşman, can kritik, ilk terfi) genel havuza değil **etiketli havuza** yaz: `quip.json` / `reply.json` anahtarı `durum@etiket`.

- Etiketler: gün `pzt sal car per cum`, saat `sabah ogle aksam`, düşman/boss tipi (`ed.json` anahtarı, ör. `mail`, `gm`, `kuyruk`, `bedo`), `mudur` (gm, can, m55), `kritik` (can <%10), `ilk` (mesainin ilk terfisi).
- `durum@!etiket`: o bağlam yokken çalar ("Cuma değil, değil mi?" → `late@!cum`).
- Durumlar: start, late, lvl, evo, hurt, low, idle, streak, crowd, boss, bossdown, revive, cay, simit, mail, zarf, first, ev_*.
- Genel havuzda "Müdürüm…", "Cuma…", belirli bir düşmanın adı geçen satır bırakma; içerik testi geçersiz etiketi yakalar.
- Kod: `game/src/systems/speech-ctx.ts`.

## 4. Düşman sesleri (tek cümle)

zombi: ofis rutininin kendisi ("Bilginize.") · yalaka: müdüre övgü · wa: grup mesajı/emoji · mail: reply-all · cal: toplantı daveti · dakika: "bir dakikan var mı" · bot: verimlilik dili · torpilli: dayı · kıdemli: "biz böyle yapıyoruz" · fikir: başkasının fikri · onay: imza · hediye: kişi başı para · boss'lar: `ED` adları ve olay sözleri.

## 5. Havuz hedefleri (tekrar en büyük düşman)

- Sık durumlar (`lvl`, `hurt`, `low`, `idle`, `streak`): persona başına 5–8 satır.
- Orta sıklık (`boss`, `cay`, `evo`, `bossdown`, `crowd`): 4–6.
- Düşman lafı (`SAY`): sık düşmanlar 8–12, diğerleri 5–8.
- Kahramanın düşmana cevabı (`REPLY`): her tipe en az 3.
- `dialog.json`: callback tip başına 1–2, banter çifti başına 1 laf ve 1 cevap, boss tepkisi durum başına 2.

## 6. Süreç (punch-up)

1. İlgili JSON'u oku (`game/src/data/`); mevcut tonu, uzunluğu ve tekrarları ölç.
2. Her yeni satır için **3 alternatif** yaz.
3. Her alternatifi kontrol et:
   - vurucu kelime sonda mı?
   - ≤ 40 karakter mi?
   - personanın ağzından mı (başka personaya da uyuyorsa zayıf)?
   - özgül mü?
   - herkes anlar mı (muhasebedeki çalışan; §2)?
   - kimseyi aşağılamıyor mu?
   - sesli okununca akıyor mu?
4. En iyisini seç. Havuz hedefi dolduysa **ekleme, en zayıf satırı değiştir.**
5. Cenk'e tablo hâlinde sun: dosya/anahtar → satır. Cenk "best practice'e göre sen karar ver" dediyse yaz ve özette listele. Son söz her zaman Cenk'te.
6. JSON'a yaz → `npm run check` → commit.
