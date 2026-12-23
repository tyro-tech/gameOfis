---
title: Yükleme ekranı "Asansör" (Y2) ve logo L1
owner: artist
status: approved
updated: 2026-12-23
---

# Yükleme ekranı: Asansör (Y2)

**Karar:** Cenk 2026-12-23, "K1, L1, Y2". Sarı kapaklı yükleme ekranının (`2026-12-03-opening-v3/loading.html`, arşiv) yerine geçer.

**Fikir:** Kat göstergesi 1'den 24'e çıkar, kapı camlarından katlar geçer. 24'te kapı açılır: mesai arkadaşları telefon ve dosya uzatıyordur. Sonra dokunuş beklemeden park.

**Kaynak:** `2026-12-23-brand/loading/`

- `loading.html`: bütün çizim (SVG, süzgeçli) + örnek akış. Tarayıcıda `?p=60` sabit kare, `?p=100&ready` bitiş, `?ms=5000` akış. `data-layer` işaretli gruplar oyuna giden parçalardır.
- `wall-tile.svg`: duvarın dikişsiz karosu (312×312 birim).

**Oyuna geçiş:** çizim değişince `node game/tools/sync-boot.mjs`. Parçaları `game/public/icons/boot-*.webp` katmanlarına basar, `game/index.html` içindeki bloğu yazar. Canlı süzgeç oyuna girmez (iPhone'da kare hızı 2'ye düşüyordu).

**Örnekten farkı:** "Devam için dokun" yok (ekran kendisi geçer, onaylı sistem satırları döner); PC'de asansör biraz küçük, logo biraz sağda (dosya logoya değmesin); duvar noktaları dikişsiz döngü için çok az sıklaştı.
