---
title: Yükleme ekranı "Kapanan asansör" (kapak sahnesi) ve logo L1
owner: artist
status: approved
updated: 2026-12-23
---

# Yükleme ekranı: kapaktaki asansör

**Karar:** Cenk 2026-12-23, kapak görseliyle: "bunu loadingede uyarlayamazmıyız". Aynı gün seçilen Y2'nin (Pınar arkadan, "K1, L1, Y2") yerine geçer; Y2 alternatiflerde durur.

**Fikir:** Kapağın bir an öncesi. Kapı kapalı, Pınar kulaklığıyla müziğe sallanır, gösterge 1'den 24'e çıkar, kapının üstünden kat ışıkları süzülür. 24'te kapı aralanır, mesai arkadaşları telefon, not, takvim ve dosya uzatır, Pınar ısrarla "kapat"a basar. Son kare kapağın kendisi. Sonra dokunuş beklemeden plaza.

**Kaynak:** kapakla ortak, ayrı çizim yok.

- `game/tools/brand-cover/boot.mjs`: kapağın parçalarını (`scene.mjs`, `girl.mjs`) telefon kapağının ölçüsünde katmanlara ayırır; kapalı kapı, kat rakamları, oklar ve yanlara uzayan oda burada.
- Logo: `2026-12-23-brand/logo/logo-survivors-dark-bg.svg` (kapaktaki sarı şeritli).

**Oyuna geçiş:** kapak ya da logo çizimi değişince `node game/tools/sync-boot.mjs`. Parçaları `game/public/icons/boot-*.webp` katmanlarına basar, `game/index.html` içindeki bloğu yazar. Canlı süzgeç oyuna girmez (iPhone'da kare hızı 2'ye düşüyordu). Hareketin CSS'i `index.html`'de elle tutulur.

**Kapaktan farkı:** ad biraz küçük (altında slogan ve sistem satırı var), çanta ve kot ekranın altında kalır, yatayda asansör solda, ad sağ duvarda.
