---
name: replik-yazari
description: OF!İŞ için mizah/diyalog satırı yaz ya da düzelt (QUIP, REPLY, SAY, dialog.json, ara sahne panelleri). Persona ses kitabı, düşman sesleri, havuz hedefleri ve punch-up süreci. Yeni replik, ara sahne metni, boss sözü ya da prolog yazılırken kullan.
---

# Replik yazarı (OF!İŞ)

Kaynaklar: `docs/PLAN-ICERIK-V3.md` §1–4. Araştırma notları: Valve "AI-driven Dynamic Dialog" (Ruskin, GDC 2012), Hades bark sistemi, West of Loathing (GDC 2018), James Cary'nin gag-pass kuralları, BBC/Game Accessibility altyazı normları.

## 1. Ton: İngiliz kuruluğu × Türk ofis gerçekliği

- **Felaketi küçült** (understatement): 200 zombi → "Biraz yoğun bir gün."
- **Vurucu kelime sonda.** Cümle kurulur, son kelime ters çevirir.
- **Özgül ol:** "toplantı" değil "5 dakikalık toplantı"; "kötü" değil "Excel dondu".
- **Hedef kurum ve sistem** (onay zinciri, performans kotası, reply-all), **kimlik asla** (köken, din, cinsiyet, beden, engellilik, yaş). Mahmut yaşlı görünmez: yaş esprisi yok, kıdem esprisi var.
- **Gerçek kişi ya da marka yok.** Yeni satırlarda platform adı da yok: "profilime yazarım" ve "story" serbest, marka adı değil.
- **Güncel/topikal gönderme yok** (çabuk eskir); genel ofis gerçekliği kalıcıdır.

## 2. Uzunluk ve okunabilirlik

- Balon **≤ 40 karakter** (sert sınır 42), ara sahne paneli **≤ 90 karakter**, en çok 2 cümle.
- Süre koddan gelir: `readTime` = 1,2 + 0,3 × kelime (1,8–4 sn). Kısa satır ekranda kısa kalır.

## 3. Persona ses kitabı

| | Pınar (Ice Latte, yeni mezun) | Mahmut (EYT, geri dönen) | İbo (Gedikli, demirbaş yazılımcı) | Serkan (Hallederiz, kopil danışman) |
|---|---|---|---|---|
| İster | Görünür olmak, sınırlarının korunması | Huzur, çay, kimsenin dokunmaması | Prod ayakta kalsın, kimse kodu ellemesin | Fatura, bağlantı, kısa yol |
| Korkar | Sıradan olmak, "story"siz bir gün | Yeniden emekli olamamak | Dokümantasyon istenmesi | Gerçekten iş yapmak |
| Dünya görüşü | Her şey içerik; kariyer bir performans | Her şeyi gördü, hiçbirini sevmedi | Şirket benim kodumun üstünde | Her sorun bir sonraki toplantının konusu |
| Ağız | "story", "sınır", "mental", "kariyer hedefi" | "evladım", "bizim zamanımızda", "deftere yazdım", faks | "prod", "deploy", "ticket", "root cause", kısa teknik | "abi", "hallederiz", "fatura", "network", "kahve içelim" |
| Asla | Ağlamak, uzun şikâyet | Yaşlılık, sağlık sızlanması | Jargon yığını (tek terim yeter) | Bir işi gerçekten halletmek |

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
   - kimseyi aşağılamıyor mu?
   - sesli okununca akıyor mu?
4. En iyisini seç. Havuz hedefi dolduysa **ekleme, en zayıf satırı değiştir.**
5. Cenk'e tablo hâlinde sun: dosya/anahtar → satır. Cenk "best practice'e göre sen karar ver" dediyse yaz ve özette listele. Son söz her zaman Cenk'te.
6. JSON'a yaz → `npm run check` → commit.
