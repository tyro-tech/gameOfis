---
title: iOS sürüm kontrol listesi
owner: qa-engineer
status: living
updated: 2026-12-01
---

# iOS QA kontrol listesi

Her iOS paketinden önce (TestFlight / mağaza) bu listeyi çalıştır. Otomatik kısım dakikalar sürer; elle kısım ~10 dk.

## 1. Otomatik (Mac'te)

```bash
npm run check            # lint + format + prototip + birim + Chromium tam gün
npm run game:test:ios    # aynı tam gün testi WebKit (Safari motoru) + iPhone 15 Pro öykünmesiyle
```

`game:test:ios` iOS'a özgü şunları da yakalar: ses bağlamı (dokunuştan sonra açılıyor mu), güvenli alan, DPR 3 çizim, eğitim → mesai geçişinde sahne yeniden başlatma.

## 2. Simülatör (temiz kurulum = ilk açılış)

```bash
npm run game:ios                     # web build + cap sync
# Xcode: game/ios/App → iPhone 18 Pro simülatörü → Run   (ya da xcodebuild + simctl install)
xcrun simctl uninstall booted tr.ofis.plazasurvivors   # önce sil: ilk açılış akışı için
```

| # | Adım | Beklenen |
|---|------|----------|
| 1 | Uygulamayı aç | En geç ~1 sn'de "OF!İŞ · Kartal Yuvası açılıyor…", sonra başlık. Temiz kurulumdan sonraki **ilk** açılış simülatörde ~5 sn sürebilir (WebKit soğuk başlangıç), ikinci açılış < 1 sn |
| 2 | Başlık | Logo Dynamic Island'ın altında; 4 kart, düğme, 2×3 seçenek ekrana sığar (SE'de de) |
| 3 | 🔊 Ses: kapalı | Dokununca yazı değişir; sonraki adımlarda ses yok |
| 4 | MESAİYE BAŞLA | Prolog 3 panel (daktilo, Devam), son düğme "Metrobüse bin" |
| 5 | Metrobüs eğitimi | Sürükle → yürü; 7 yolcu; TERFİ kartları; kapı açılır; kapıya varınca "Kapıdan fırlatıldın" + prologun kalanı |
| 6 | Geç → mesai | Saat 09:00'dan **ilerliyor**, karakterler animasyonlu, II düğmesi çalışıyor |
| 7 | Ana ekrana al (5 sn) → geri dön | "Kahve molası" ekranı açık, ses yok; DEVAM ET ile sürer |
| 8 | Telefonu döndür | Dikey kalır |
| 9 | Konsol | `xcrun simctl launch --console-pty booted tr.ofis.plazasurvivors` çıktısında `[error]` yok |

Donma şüphesinde: iki ekran görüntüsü 3 sn arayla birebir aynıysa Phaser döngüsü bir JS hatasıyla durmuş demektir (Phaser hata sonrası yeni kare istemez). Konsolu yakala, aynı yolu `OFIS_BROWSER=webkit` ile Playwright'ta tekrarla.

## 3. Gerçek iPhone (mağaza öncesi)

Simülatörün göstermediği şeyler: titreşim hissi, gerçek ses (sessiz mod anahtarı, kulaklık takıp çıkarma, arama/Siri sonrası ses dönüyor mu), 120 Hz ProMotion akıcılığı, ısınma/pil (10 dk tam mesai), düşük güç modu.

## Son çalıştırma — 2026-11-29 (iPhone 18 Pro simülatörü, iOS 27.2)

- WebKit tam gün testi: tüm kontroller OK.
- Bulunan ve düzeltilen: **eğitim → prolog → mesai geçişinde oyun donuyordu.** `UIScene` yeniden başlarken önceki oturumun yok edilmiş balon yazılarını kullanıyordu → `setText` hatası → Phaser döngüsü durdu. `UIScene.init()` artık tüm referansları sıfırlıyor; `day.mjs`'e regresyon kontrolü eklendi.
- Eklenen: açılışta HTML "yükleniyor" yazısı (JS/atlas/font gelene kadar boş ekran yerine).
- Geçti: başlık yerleşimi, ses kapatma, ilk açılış akışı, arka plan → mola + sessizlik, dikey kilit, konsolda hata yok, titreşim köprüsü çalışıyor.
- Açık: temiz kurulum sonrası ilk açılış simülatörde ~5 sn (WebKit soğuk başlangıç; gerçek cihazda ölçülecek).
