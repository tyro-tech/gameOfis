---
title: Fazla Mesai uzantı olarak (ayrı mod değil) — öneri
owner: game-designer
status: draft
updated: 2026-12-18
---

# Fazla Mesai = uzantı

Cenk kararı (2026-12-18): Fazla Mesai ayrı mod olmaktan çıkar, Hikâye ve Survivor koşusunun uzantısı olur. Bu belge öneri ve önizlemedir. Kod ve veri, Cenk onayından sonra değişir. Kaynak: `overtime-mode.md`, `survivor-mode.md` §3, `modes.json`, `overtime.ts` (`stayOk`, `recordOt`), `TitleScene`/`ModeScene`, `goals.json` `c_ot`, `balance-gate.mjs`, `tests/overtime.mjs`.

**Bugün kodda olan:** gün sonu "Kal?" kartı zaten var (`stayOk`: kazanılan gün, final/eğitim/Vaka hariç; `startOvertime('stay')`, can `hpT.stay` 800). Başlıktan giriş ayrıca var (`startOvertime('title')`, `hpT.title` 300, 12+ uyarı kartı `ot.warned`). Survivor'da 18:00 "Sizi Ararız" ile biter, "Kal?" kartı oraya hiç gelmez. Yani işin çoğu: başlık girişini kaldırmak ve Survivor'a giriş kapısı açmak.

## 1. Nasıl tetiklenir

| Seçenek | Artı | Eksi |
| --- | --- | --- |
| **A. 18:00 "Kal?" kartı** (iki modda da, kazanılan günde) | Kod hazır (Hikâye); build boşa gitmez; karar oyuncunun, o anda | Survivor'da Sizi Ararız ile çakışır, sıra kuralı gerekir |
| B. Mülakat'ta Sizi Ararız'dan sonra devam | Survivor'un "kaçınılmaz son" çerçevesine dokunmaz | Sizi Ararız ölümle biter; sonrası mantıksız. Ölümden sonra oyun = çerçeve çelişkisi |
| C. Koşu öncesi zorluk anahtarı ("Fazla Mesai açık") | Tek kayıt, ölçmesi kolay | Ayrı mod gibi hissettirir; 18:00 anındaki gerilim (kal mı git mi) kaybolur |

**Öneri: A.** Survivor'da sıra: 18:00 → "Kal?" kartı → **Kal**: Sizi Ararız ertelenir, fazla mesai saatleri başlar; son saatin kapanışında Sizi Ararız gelir (kaçınılmaz son yine onun). **Git**: bugünkü gibi Sizi Ararız → karne. Böylece Survivor'un sonu bozulmaz, yalnız ertelenir.

## 2. Oyuncu akışı

```
Lobi (2 mod: Hikâye · Survivor; FM plakası yok)
  └─ koşu 09:00 ─────────── 18:00 (gün kazanıldı)
                              │
                     [Kal?] kartı  (ilk seferde 12+ uyarısı burada)
                     ├─ Git ─────► Hikâye: akşam ara sahnesi
                     │             Survivor: Sizi Ararız → karne
                     └─ Kal ─────► 18:00 → 24:00 saat = horde + boss
                                    ├─ "Eve git" (nefeste) ─► FM primi + karne
                                    ├─ ölüm ────────────────► günün primi korunur, FM primi kısmi
                                    └─ son saat:
                                         Hikâye   → final boss → akşam ara sahnesi
                                         Survivor → Sizi Ararız → karne
```

- **Ödül:** günün primi 18:00'de kesinleşir (bugünkü kural). FM primi (`pay`) üstüne eklenir; ölümde kısmi, "Eve git"te tam.
- **Karne:** Survivor karnesine tek blok: ulaşılan saat, FM primi, rekor. Hikâye'de bugünkü FM sonuç kartı.
- **Rekor:** `ot.best`, `ot.per` aynen kalır (Sicil).

## 3. Etki listesi

| Alan | Değişiklik | Rol | Efor |
| --- | --- | --- | --- |
| Menü/lobi | `MENU_MODES`'tan `overtime` çıkar; `ModeScene` FM plakası, `TitleScene` "FAZLA MESAİYE BAŞLA" ve `startOvertime('title')` kalkar; `modes.json` `overtime` profili kalır (motor profili), `enabled:false` | Engineer, UX | M |
| Survivor 18:00 | `stayOk` Survivor'a açılır; Sizi Ararız "Kal"da son saate ertelenir; `survivor-mode.md` §3 kenar durumu (4) yeniden yazılır | Engineer, Game Designer | M |
| Kayıt göçü | `prefs.mode === 'overtime'` → `'survivor'` (`save-migrate.ts`, mevcut eşlemenin yanına); `ot.*` alanları aynen kalır, şema sürümü artmaz | Engineer | S |
| Başarım | `c_ot` ("09:00'a dayan", `req: ot`) geçerli kalır, giriş yolu değişir; açıklama metni gerekirse [satır: c_ot ipucu, giriş "Kal" ile] → Narrative | Narrative | S |
| 12+ uyarı | `ot.warned` kartı başlıktan ilk "Kal"a taşınır | Engineer, UX | S |
| Denge | `hpT.title` kalkar; yalnız "stay" girişi (tam build) → FM kolaylaşır. Q1/`qStep` yeniden ölçülür | Game Designer | M |
| Gate FM satırları | `balance-gate.mjs` `ENTRY:'title'` → `ENTRY:'stay'` (Survivor günü + Kal); koşu ~7,5 dk + FM ≈ 2× süre, `--full` bütçesi büyür | Engineer, Game Designer | M |
| Overtime testleri | `tests/overtime.mjs` başlık girişi bölümü (kırmızı düğme, mod hatırlama) silinir, "Kal" girişiyle yeniden yazılır; `mode-menu`, `flow-machine`, `run-config` birim testleri güncellenir | QA, Engineer | M |
| El Kitabı | `lobby-desk.json` FM maddesi "mod" değil "uzantı" anlatır [satır: El Kitabı FM maddesi] | Narrative | S |
| Belge | `overtime-mode.md` başına "uzantı" notu, §5N1K "Nerede" güncellenir; `gdd.md` mod listesi 2'ye iner | Game Designer | S |

Toplam: ~1 Engineer günü + bir ölçüm turu.

## 4. Cenk'e önizleme

| # | Konu | Öneri |
| --- | --- | --- |
| 1 | Tetik | 18:00 "Kal?" kartı, Hikâye ve Survivor'da, yalnız kazanılan günde |
| 2 | Lobi | Fazla Mesai plakası ve kırmızı düğme kalkar; 2 mod kalır |
| 3 | Survivor sonu | "Kal" → Sizi Ararız son saate ertelenir; "Git" → bugünkü gibi |
| 4 | Ödül | Günün primi 18:00'de kesin; FM primi üstüne, ölümde kısmi |
| 5 | Kayıt | Rekor ve başarım korunur; eski "FM seçili" tercihi Survivor'a döner |
| 6 | Denge | FM artık tam build ile başlar → yeniden ölçüm (Q1, saat sayısı) |
| 7 | Gate/test | FM satırları "Kal" girişiyle; koşu süresi ~2× |
| 8 | Efor | ~1 Engineer günü + 1 ölçüm turu |

Akış şeması: §2.

## 5. Açık kararlar

1. **Survivor'da FM uzunluğu:** 6 saat (≈ +10 dk, koşu ≈ 17 dk) mı, 3 saat (≈ +5 dk) mı? Metro "10 dk" sözüyle çelişebilir. Öneri: 3 saat, sonra Sizi Ararız.
2. **Vaka (Günlük) koşusu:** "Kal" yok (bugünkü kural) kalsın mı? Öneri: kalsın, skor karşılaştırması bozulmasın.
3. **Hikâye'de FM sonu:** final boss sonrası "Sabahla" (09:00, `c_ot`) yolu Hikâye'de açık kalsın mı? Öneri: evet, Survivor'da yok (son Sizi Ararız).
4. **Hesap kartı kaybı:** Başlıktan "taze build ile FM" meydan okuması tamamen kalkıyor. Mesai Sözleşmesi maddesi olarak geri dönsün mü? Öneri: şimdilik hayır.
