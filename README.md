<div align="center">

# OF!İŞ: Plaza Survivors

**Beyaz yaka paça hayatta kal.**

Ataşehir'de bir plazanın 24. katında, sabah 09:00'dan akşam 18:00'e kadar süren bir mesaide hayatta kalmaya çalıştığın pixel art bir roguelite.

[**▶ Tarayıcıda oyna**](https://tyro-tech.github.io/gameOfis/) · telefonda dikey, PC'de klavyeyle

<img src=".github/readme/hero.png" alt="OF!İŞ ekranları: kapak, karakter seçimi, oynanış, terfi kartları, boss girişi" width="100%">

![Phaser 3](https://img.shields.io/badge/Phaser-3.90-8b5cf6?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square)
![Vite](https://img.shields.io/badge/Vite-5-646cff?style=flat-square)
![Platform](https://img.shields.io/badge/platform-web%20%C2%B7%20iOS-ffd84d?style=flat-square)
![Dil](https://img.shields.io/badge/dil-T%C3%BCrk%C3%A7e-ff5d73?style=flat-square)

</div>

---

## Oyun

Zombileşmiş iş arkadaşları, reply-all fırtınaları, beş dakikalık toplantılar ve onay zincirleri üstüne geliyor. Sen yürürsün, saldırı kendiliğinden gider. Ticket kapattıkça terfi alırsın ve üç karttan birini seçersin: yeni bir ofis silahı, bir güçlendirme ya da yalnız senin karakterine özel bir hak.

Bir run tek bir mesai: varsayılan kısa mesai 5 dakika, tam mesai 10 dakika. Pazartesiden Cumaya giden haftalar, hafta sonu dükkânı ve üç haftalık bir hikâye var.

Ton kara, kuru ve İngiliz usulü bir ofis mizahı. Hedef sistem ve kurum (toplantılar, performans eğrisi, torpil), kimlik değil.

> *EN:* A Vampire Survivors–style pixel-art roguelite set in a Turkish corporate tower. Survive the 9-to-5, collect office weapons and outlast meetings, reply-alls and the boss. Turkish only for now.

### Kontroller

| | Telefon | PC |
| --- | --- | --- |
| Yürü | Ekranda parmağını sürükle | WASD / oklar |
| Terfi kartı seç | Karta dokun | Oklar + Enter, ya da 1 / 2 / 3 |
| Mola | Sağ üstteki ⏸ | Esc / P |
| Menüler | Dokun | Oklar, Tab, Enter, Esc |

### Öne çıkanlar

- **10 karakter**, her birinin kendi silahı, sesi ve özel terfi kartları var.
- **Silahlar:** 11 ofis silahı ve 6 evrim. Örnekler: Ice Latte, Faks Makinesi, Legacy Kod, Kartvizit, Pivot Tablo, Projeksiyon.
- **5 boss**, her biri giriş kartıyla gelir: Yemekhane Kuyruğu, Performans Müdürü, AI Ajan Bedo, Genel Müdür ve saati durduran Son Dakika Müdürü.
- **Her gün farklı:** sabah yolu, ruh hali, gün kuralları, akşam twist'leri. Çaycı Murat Bey'in hikâyesi hafta hafta ilerler; 3. haftanın Cuması final.
- **Erişilebilirlik:** büyük yazı, ekran sarsıntısını kapatma, ses ve titreşim ayarları, tam klavye desteği, kayıt yedeği.

<table>
<tr>
<td><img src=".github/readme/play.png" alt="Oynanış"></td>
<td><img src=".github/readme/levelup.png" alt="Terfi kartları"></td>
<td><img src=".github/readme/bossfight.png" alt="Boss savaşı"></td>
</tr>
<tr>
<td align="center">Mesai</td>
<td align="center">Terfi</td>
<td align="center">Boss</td>
</tr>
</table>

### Kadro

| Karakter | Silahı | Sözü |
| --- | --- | --- |
| **Ice Latte Pınar** · yeni mezun | Ice Latte | "Bu toplantı neden mail değil?" |
| **Hallederiz Serkan** · danışman | Kartvizit | "Abi sen hiç dert etme, hallederiz." |
| **EYT Mahmut** · emekli, geri dönen | Faks Makinesi | "Bizim zamanımızda faks vardı. Daha iyiydi." |
| **Demirbaş İbrahim** · kıdemli yazılımcı | Legacy Kod | "Ben demirbaşım. Zimmetimde bütün şirket var." |
| **Neyse Hale** · hayattan bıkmış | Sessize Al | "Toplantıdayım. Ruhen değil." |
| **Kurumsal Hüseyin** · birim müdürü | Gruba Yaz | "Gruba attım. Bilginize." |
| **Lodos Erhan** · yazılımcı | Lodos | "Cuma günü prod'a deploy edilmez." |
| **Ajan Mehmet** · müdür | Kopyalar | "Kaçınılmaz olan, hafta sonu mesaisidir." |
| **Sensei Timur** · direktör | Avuç İçi | "Evlat, maile cevap vermemeyi öğren." |
| **Don Juan Nuri** · çapkın danışman | Gül | "Saatim 4.000 TL, bu cümle 2 dakika sürdü." |

Başta Pınar ve Serkan açık; diğerleri oynadıkça "İK onayı"yla açılır.

---

## Stüdyo: Kartal Yuvası

Oyunu sanal bir stüdyo geliştiriyor. Ekip, rollere ayrılmış Claude Code ajanlarından oluşuyor ve oyunun kendi karakterleriyle çizilmiş bir ofiste çalışıyor.

<img src=".github/readme/office.png" alt="Sanal ofis: Ataşehir 24. kat, departmanlar, toplantı odası, çay ocağı" width="100%">

- İş CEO'ya `/gameOffice-ceo <iş>` komutuyla verilir.
- CEO işi kartlara böler, gerekirse toplantı yapar ve kartları rollere dağıtır: Producer, Game Designer, Narrative Designer, Pixel Artist, Engineer, UX, QA, Release, Marketing.
- Sonucu `npm run check` ile kendisi doğrular.
- Ekip `npm run office` ile canlı izlenir.
- Ayrıntı: [`docs/production/team-charter.md`](docs/production/team-charter.md), [ADR 0013](docs/decisions/0013-virtual-studio-and-office.md).

---

## Geliştirme

```bash
npm run setup      # bir kez: bağımlılıklar + Playwright + pre-commit (Node 24)
npm run game:dev   # http://localhost:5173
npm run check      # lint + format + prototip + birim testleri + build + tam gün testi
npm run office     # sanal ofis: http://localhost:4321
```

| Klasör | İçerik |
| --- | --- |
| [`game/`](game/) | Oyun: Phaser 3 + Vite + TypeScript + Capacitor (iOS). Veri `game/src/data/*.json` |
| [`docs/`](docs/README.md) | Stüdyo belgeleri: tasarım, anlatı, sanat, UX, QA, mühendislik, prodüksiyon, kararlar (ADR) |
| [`studio/office/`](studio/office/) | Sanal ofis: canlı ekran, hook'lar, ajan konuşmaları |
| [`promo/`](promo/) | Tanıtım videosu (Remotion) |
| [`legacy/`](legacy/) | Dondurulmuş prototip, sprite motoru, stil çalışması (değiştirilmez) |
| `.claude/` | Ajan ekibi (`agents/`), komutlar, skill'ler, ofis hook'ları |

- Repo haritası ve adlandırma: [`docs/repo-structure.md`](docs/repo-structure.md)
- Mimari: [`game/CLAUDE.md`](game/CLAUDE.md)
- Oyun tasarımı: [`docs/design/gdd.md`](docs/design/gdd.md)
- Geliştirici ve AI asistanı için tüm bağlam: [`CLAUDE.md`](CLAUDE.md)

Her push'ta oyun derlenir ve GitHub Pages'e yayınlanır. Testler yerelde koşar (`npm run check`).

<sub>Karakterler ve kurumlar kurgudur. Ses kaynakları ve lisansları: [`game/src/assets/audio/SOURCES.md`](game/src/assets/audio/SOURCES.md).</sub>
