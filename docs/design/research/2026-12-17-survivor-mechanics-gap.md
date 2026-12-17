---
title: Survivor oynanışı — silah nişanı, düşman davranışı ve dalgalar (VS ve türdeşleriyle boşluk analizi)
owner: research-analyst
status: draft
updated: 2026-12-17
---

# Survivor oynanışı: neyi doğru yapıyoruz, ne eksik

Cenk'in sorusu (2026-12-17): VS'de kırbaç, sihir ve bumerang farklı nişan alıyor; isabet ettirmek ve düşmandan kaçmak zor. Bu mekaniği Survivor'a nasıl uyarlarız?

Kaynak: `game/src/data/wd.json` (37 silah), `ed.json` (25 düşman), `survivor.json` (dalga betiği). Kıyas: Vampire Survivors, Brotato, Halls of Torment, Deep Rock Galactic: Survivor (tür sözleşmeleri; ad, karakter ve görsel kullanılmaz). Zorluk ve meta ayrı belgede: [2026-12-17-survivor-meta.md](2026-12-17-survivor-meta.md).

## 1. Doğru yaptıklarımız (korunacak)

| Ne | Bizde | Neden iyi |
|---|---|---|
| Silah arketip çeşitliliği | yörünge (Post-it, Tepsi), aura (Çay, Faks, Sessize Al), zincir (Excel, Gruba Yaz), iz (Legacy Kod), kırbaç (Yaka Kartı), alan (Kariyer Postu), ışın (Lazer), sersemletme (Kaşe) | Türün temel arketiplerinin çoğu var |
| Evrim | 13 evrim + persona silahları | Build hedefi veriyor |
| Kart temposu | T39/T40: ≥20 sn, ilk 60 sn en çok 3 | Türdeşlerden sakin; Cenk'in isteği, korunur |
| Davranışlı düşmanlar | dakika (dondurur), bot/fikir (puan çalar), torpilli (zırh), kıdemli (aura), kseg (segment), sinek (sürü), fikir (kaçar) | Tek tip "kovala" değil |
| Formasyonlar | süpürme, kuşatma halkası, akış; kapıdan 1,2 sn uyarı | Tür sözleşmesi (yarasa sürüsü, çiçek duvarı) bizde var ve okunur |
| Son sınav | 18:00 "Sizi Ararız", uç build'le yenilir | Tür sözleşmesi, ironisi bizim |
| Mizah katmanı | silah açıklamaları, boss sözleri, mülakat çerçevesi | Türdeşlerde yok: farkımız |

## 2. Eksikler ve geliştirilecekler

### A. Nişan çok "en yakına" (en büyük boşluk)
Temel silahların 7'si en yakın düşmana kilitleniyor: Ice Latte, Ataş, "Hallederiz", Lazer, Lodos (koni kuralı geliyor), Gül, Avuç İçi. Kaşe ve Kartvizit rastgele. **Oyuncunun hareketi silahı yönlendirmiyor**; isabet bedava, beceri yalnız kaçmakta.
Türde karışım: baktığın yön (kırbaç, bıçak), yukarı yay çizip düşen (balta), giden-dönen (bumerang), rastgele alan (kutsal su), seken (runetracer), en yakın (sihirli değnek). Hareket = nişan; konum seçimi beceri olur.

Öneri, temel silahlarda hedef dağılım: ~%30 baktığı yön · ~%20 en yakın · ~%20 rastgele/alan · ~%15 yörünge/aura · ~%15 özel yörünge (bumerang, yay, sekme).

| Silah | Bugün | Öneri |
|---|---|---|
| Ataş Tabancası | en yakın | baktığı yöne düz seri (bıçak gibi), deler |
| Kartvizit | rastgele | temelde bumerang: baktığı yöne gider, geri döner (Altın Kartvizit evrimi büyütür) |
| Ice Latte | en yakın | yukarı yay çizip düşer, düştüğü yerde buz saçar (balta gibi) |
| Yaka Kartı Kırbacı | önündeki hat | baktığı yön; korunur, teyit |
| Lodos | en yakın | baktığı yön konisi (Cenk 2026-12-17, T26 sürüyor) |
| Kaşe | rastgele | korunur (rastgele alan rolü) |

Kural: persona imza silahları kimliğe göre kalır; değişiklik denge kapısıyla ölçülür.

### B. Kaçmak yeterince zor değil
Normal düşmanların hiçbiri menzilli değil; tehlike yalnız temas. Türde az sayıda ama kritik "kaçma sınavı" var: düz hat mermi, yere düşen işaret, ekranı kesen hat.

Öneri: 2 yeni düşman davranışı (adlar taslak, metin onayına gider).
- **CC'li mail:** durur, 0,6 sn parlar, düz hatta yavaş mermi atar. Az sayıda, 12:00 sonrası.
- **Takvim daveti:** oyuncunun ayağına 1 sn'lik daire işareti bırakır, sonra patlar ("toplantı odası ayrıldı"). Hareketi zorunlu kılar.

Ölçü: menzilli hasar toplam alınan hasarın ~%15–25'i; işaret her zaman telgrafla (uyarısız hasar yok).

### C. Zemin eşyaları ve kırılabilirler yok
Türde kırılan ışık kaynağından can, ekran temizleme, tüm XP'yi çekme, dondurma düşer. Küçük, sık dopamin ve "riske gir" kararı verir.
Öneri: kırılabilir ofis eşyası (su sebili, fotokopi). Düşenler:
- simit (can)
- "Toplu Silme" (ekrandaki sıradan düşmanları temizler)
- "Ortak Klasör" (tüm puanı çeker)
- "Sistem Bakımda" (düşmanları 3 sn dondurur)
Nadir, haritada sabit noktalarda; boss sahadayken yalnız can.

### D. Zarf anı sönük
Elit ve boss zarfı evrimi taşıyor ama açılış anı yok. Türde sandık açılışı run'ın en büyük dopamin anı.
Öneri: zarf açılışında 1–1,5 sn'lik "kaşe basılıyor" animasyonu ve nadiren 3'lü ödül. T39'a uygun: yeni ekran açmaz, ödül sonraki terfi ekranına eklenir.

### E. Run sonu raporu eksik
Türde ölünce silah başına hasar tablosu görünür; oyuncu build'ini öğrenir ve "bir daha" der.
Öneri: Aday Değerlendirme Formu'na "En verimli silah" (hasar, öldürme) ve "Ölüm nedeni" satırı.

### F. Yoğunluk
Öğlen hedefi 100–220 canlı düşman, türdeşlerde ekran yüzlerce. Telefon performansı sınır.
Öneri: daha düşük canlı, daha çok sayıda sıradan düşman. Önce `game:phone` ile FPS ölçümü; körlemesine artırma yok.

## 3. Öncelik

| Sıra | İş | Neden | Maliyet |
|---|---|---|---|
| 1 | A: 3 silahın nişanı (Ataş, Kartvizit, Latte) | Cenk'in sorusunun özü, en büyük his farkı | orta, denge ölçümü şart |
| 2 | B: 2 kaçma düşmanı | Zorluk işiyle aynı anda; "kaçmak zor" hissi | orta + çizim + metin |
| 3 | C: kırılabilir eşya + 4 zemin ödülü | Run içi dopamin | orta |
| 4 | D: zarf açılış anı | Ucuz, yüksek his | düşük |
| 5 | E: rapor satırları | Ucuz, tekrar motivasyonu | düşük |
| 6 | F: yoğunluk | Performans riski, önce ölçüm | ölçüme bağlı |

Hepsi yalnız Survivor'da başlar; beğenilirse diğer modlara taşınır (kamera kararıyla aynı ilke).

## 4. Açık sorular (Cenk)
- Nişan değişikliği Hikâye'de de olsun mu, yoksa yalnız Survivor'da mı başlasın?
- Menzilli düşman Survivor'a özel mi?
