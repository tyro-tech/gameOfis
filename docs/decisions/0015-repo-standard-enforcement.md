# 0015. Repo standardı: adlandırma, belge düzeni ve otomatik denetim
- Durum: Kabul
- Tarih: 2026-12-03 · Karar veren: Cenk ("tüm klasörleri ve repoyu belli best practice standarda oturt … yeniler gelince de bozulmasın, talimatlara öğret")

## Bağlam
ADR 0011 adlandırma kuralını koydu (İngilizce kebab-case, içerik Türkçe) ama kural yalnız belgede yaşıyordu. Paralel çalışan roller kuralı farklı okudu: `game/src/ui/` altında `bossArt.ts` ile `vfx-art.ts` yan yana, `docs/` altında çalıştırılabilir betikler, dizinde olmayan belgeler, linklenmeyen kare klasörleri, Türkçe dosya adları (`of-rakam.ttf`) birikti. Kod kuralı "klasördeki komşuya uy" diyordu; komşu tutarsızsa kural da tutarsız.

## Karar
- **Tek doğru kaynak:** `docs/repo-structure.md` (harita, "nereye ne gider", adlandırma tablosu, belge kuralları, sözlük). CLAUDE.md dosyaları kısa kalır, oraya işaret eder.
- **Tek kod kuralı:** TS/JS modülleri, araçlar, JSON veri, klasörler `kebab-case`; Phaser sahnesi `PascalCaseScene.ts`; Remotion bileşeni `PascalCase.tsx`; ses dosyası adı = ses anahtarı (`mus_boss.mp3`, snake serbest, atlas karesi gibi). "Komşuya uy" kuralı kalktı.
- **Oyun içi özel adlar** (mekanik, persona, boss: `muhabbet`, `tadil`, `hayro`, `murat`) dosya adında ASCII olarak kalabilir (ortak dil); genel Türkçe kelime (`once`, `sonra`, `rakam`, `ayarlar`…) olmaz.
- **docs/ düzeni:** belge disiplin klasöründe, front matter şart, dizin satırı şart (`docs/README.md` ya da klasör README'si), ekler tarihli klasörde ve bir belgeden linkli, `docs/` altında kod yok (betik `game/tools/` ya da `scripts/`).
- **Zorlama:** `scripts/check-naming.mjs` kuralları kodlar; `npm run check` tüm repoda (`repo:naming`), pre-commit hook yalnız commit'e giren dosyalarda (`--staged`) çalışır; kendi birim testi `scripts/check-naming.test.mjs` (`npm run repo:test`). Kural değişirse önce `repo-structure.md`, sonra denetleyici + testi, aynı commit'te.
- **Geçiş:** paralel dalların dokunduğu dosyalar "ikinci dalga"dır; `scripts/naming-allowlist.json`'da nedeniyle durur, dal birleşince yeniden adlandırılıp listeden silinir. Yeni dosya izin listesine eklenmez. Listede olup artık var olmayan yol denetimi kırmızı yapar (liste kendiliğinden küçülür).
- Kapsam dışı: `legacy/` (dondurulmuş, ADR 0010/0011), `game/ios/` (Xcode/Capacitor kendi adları), `docs/generated/`, `docs/production/approvals/` (commit edilmez).

## Sonuçlar
- Yeni dosya kurala uymazsa commit anında kırmızı; oturum değişse de kural aynı kalır (kod + test + belge üçlüsü).
- Ekran görüntüsü adları araç çıktısıdır: küçük harf ASCII yeter (oyun içi ekran adları Türkçe kalabilir), tarihli kayıtlar geriye dönük yeniden adlandırılmaz.
- ADR 0011'i tamamlar (adlandırma ilkesi aynı); `repo-structure.md`'deki eski "camelCase ya da kebab-case, komşuya uy" kod maddesinin yerini alır.
