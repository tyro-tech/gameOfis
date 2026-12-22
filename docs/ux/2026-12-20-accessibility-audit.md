---
title: Erişilebilirlik denetimi (Game Accessibility Guidelines, Basic + Intermediate)
owner: ux-designer
status: living
updated: 2026-12-20
---

# Erişilebilirlik denetimi (T33)

Kaynak: [Game Accessibility Guidelines, tam liste](https://gameaccessibilityguidelines.com/full-list/) (Basic + Intermediate; Advanced kapsam dışı). Kanıt koddan; yer göstermeyen satırlar "var olan davranış" olarak koda bakılarak doğrulandı. Mobil = iPhone dikey, tek parmak; PC = tarayıcı, klavye + fare. Durum: **var** / **kısmen** / **yok** / **bize uymaz**. Boyut: S (veri ya da birkaç satır), M (bir ekran ya da sistem, ≤ 1 gün), L (yeni ekran ya da sistem, gün+).

Bu belge yaşar: bir madde kapanınca satırı güncelle, `updated` tarihini çek.

## En önemli 5 eksik

1. **Oyun hızı ve zorluk seçeneği yok** (GAG Basic: "oyun hızını ayarla", "geniş zorluk seçimi", Intermediate: "oyun sırasında zorluk değişsin"). Üç mod var ama mod içinde kolay/yardım ayarı yok; yalnız otomatik ulti ve otomatik saldırı yardım sayılır. Boyut L (denge kapısı gerekir, Game Designer).
2. **Renk körü paleti ve yüksek kontrast seçeneği yok** (Basic "yalnız renkle bilgi verme", Intermediate "kontrast ayarı", "yazı rengi seçimi"). Kritik bilgiler şekil/hareket/yazıyla da gidiyor (aşağıda), ama düşman tipi ve hasar sayısı rengi tek taşıyıcı. Boyut M (palet tablosu) – L (tam seçenek).
3. **Küçük yazılar ve "Büyük yazı"nın kapsamı** (Basic "okunur varsayılan yazı boyutu", Intermediate "arayüzü büyüt"). `fontSize` ≤ 12 px olan 116 yer var, en küçüğü 8 px (`ui/wave-warn.ts:52`); "Büyük yazı" yalnız balon, kart ve ara sahneyi ×1,25 yapıyor, HUD, Özlük ve Sicil dışında. Boyut M.
4. **Tuş yeniden atama yok** (Basic "kontroller yeniden atanabilsin"). PC'de oklar + WASD, Esc/P mola, E ulti sabit (`GameScene.ts:1641`, `:1655`). Mobilde tek parmak sürükleme sabit; hassasiyet/ölü bölge ayarı da yok (`systems/joystick.ts:10`). Boyut M (hassasiyet S/M, remap L).
5. **Mobilde "basılı tutarak sürükle" tek yol; alternatifi yok** (Intermediate "basılı tutmaya alternatif", "tek dokunuşlu yürüme"). Hareket sürekli sürükleme; kart seçimi ve ulti tek dokunuş ama bilgi balonu basılı tutmaya bağlı (`ui/hover-tip.ts`, F6I). Motor kısıtı olan oyuncu için "dokun-git" ya da sabit joystick kipi yok. Boyut L.

Bu turda kapatılanlar (S): ekran sarsıntısı şiddeti (Tam/Hafif/Kapalı), Ayarlar sekme ve −/+ düğmelerinin dokunma alanı 44×44 (aşağıda "Yapılanlar"). Daha önce kapananlar (Hasar sayıları, Yanıp sönmeyi azalt, Efekt saydamlığı, Kahraman hep üstte): [2026-12-18-accessibility-settings.md](2026-12-18-accessibility-settings.md), burada "var" sayıldı.

## Madde madde

### Motor

| Madde | Mobil | PC | Kanıt | Düzeltme |
|---|---|---|---|---|
| Oyun hızı ayarı (Basic) | yok | yok | Sabit adımlı simülasyon; hız çarpanı yok | L: Game Designer + Engineer (denge kapısı, `balance.json`) |
| Titreşim anahtarı/kaydırıcı (Basic) | var (anahtar) | bize uymaz | `ui/title-settings.ts` `soundRows` "Titreşim", `platform/haptics.ts` | Kaydırıcı istenirse S |
| Dokunma hedefleri büyük ve aralıklı (Basic) | var (≥ 44 px, ayrıca düzeltildi) | var | `ui/layout.ts:42` `TOUCH_MIN = 44`; geri 44 (T31); seçici okları 44×44 (`settings-panel.ts` stepRow); Ayarlar sekmeleri 30 px ve düzey −/+ 30 px idi, 44×44'e çıktı (`settings-fit.ts touchRect`) | Kapandı. Kalan: sekme görünür yüksekliği 30 (yalnız dokunma alanı 44) |
| Kontrol hassasiyeti ayarı (Basic) | yok | bize uymaz | `systems/joystick.ts:10` sabit `JOY` (ölü bölge 4, tam hız 22 px) | S/M: "Joystick hassasiyeti" Ayarlar adımı (yavaş/normal/hızlı), joystick testleri korunur |
| Arayüz oyunla aynı girdiyle erişilir (Basic) | var | var | Menüler dokunuş + klavye (`ui/keys.ts`: oklar, Tab, Enter/Space, Esc, odak çerçevesi) | – |
| Kontroller basit ya da basit alternatif (Basic) | var | var | Tek parmak sürükle, saldırı otomatik, ulti tek düğme, otomatik ulti seçeneği (`ui/access.ts:117`) | – |
| Kontroller yeniden atanabilir (Basic) | yok | yok | `GameScene.ts:1641` sabit W,A,S,D + oklar; `:1655` Esc/P; E ulti | M: ulti ve mola için tek tuş seçimi; L: tam remap |
| Arayüzü yeniden boyutlandır (Int.) | kısmen | kısmen | "Büyük yazı" ×1,25 (`access.ts:107`) yalnız balon/kart/ara sahne; masaüstünde arayüz ölçeği otomatik (`layout.ts` uiScale) | M: HUD'a da uygula; kullanıcı ölçeği L |
| Arayüzü yeniden düzenle (Int.) | kısmen | kısmen | Ulti düğmesi/joystick tarafı sol-sağ seçilir (`ui/ulti-place.ts`, `ultiSideRow`) | Yeterli; tam düzen L |
| Basılı tutmaya alternatif (Int.) | kısmen | var | Hareket sürekli sürükleme (doğası gereği); kart ayrıntısı basılı tutma ama tek dokunuşla da seçilir; "tek dokunuşla okut" ayarı vardı (kart seçimi tek dokunuş) | L: dokun-git ya da kilitli joystick kipi |
| Tuş ezme / zamanlı kısa olay yok (Int.) | var | var | Seçimler zamansız (oyun donar), tuş ezme yok | – |
| Aynı anda çoklu eylem gerekmez (Int.) | var | var | Yürüme tek parmak; saldırı otomatik; ulti ayrı dokunuş (ikinci parmak, ama zorunlu değil: otomatik ulti) | – |
| Doğruluk gerektiren hedefler durağan (Int.) | var | var | Menü ve kartlar sabit; hareketli hedefe dokunma yok | – |
| Birden fazla girdi aygıtı (Int.) | var | var | Dokunma + klavye + fare aynı kodda (ADR 0014); oyun kumandası yok | Kumanda L (Phaser gamepad, odak sistemi hazır) |
| Pencereli mod / ekran klavyesi uyumu (Int.) | bize uymaz | var | Tarayıcıda çalışır, `Scale.RESIZE`, tam ekran isteğe bağlı (`fullscreenRow`) | – |

### Bilişsel

| Madde | Mobil | PC | Kanıt | Düzeltme |
|---|---|---|---|---|
| Titreşen görüntü ve tekrarlı desen yok (Basic) | var | var | "Yanıp sönmeyi azalt" (`access.ts:155`, `visualRows`); atılan düşman uyarısı 4–11 Hz sabit tona iner; zaaf halkası 2 Hz (≤ 3 Hz): `GameScene.ts` zaaf penceresi; hasar flaşı %32 → %10 | Boss girişi şimşeği ve kapak flaşı varsayılanda açık (kapatma: Yanıp sönmeyi azalt); varsayılan akışın 3 flaş/sn altında olduğunun ölçümü yapılmadı: QA flaş ölçümü S |
| Metin kendi hızında ilerler (Basic) | kısmen | kısmen | Ara sahne ve boss kartı dokununca geçer (`ui/vs-intro.ts`), terfi kartı zamansız; konuşma balonu süresi sabit (`systems/speech.ts:39`), oyuncu uzatamaz | M: "Balon süresi" ayarı (Normal/Uzun/Çok uzun). Bu turda yapılmadı: balon ömrü `GameScene`'de, Mute Bey çalışmasıyla çakışmamak için dokunulmadı; konuşma kuyruğunun zamanlamasıyla birlikte düşünülmeli |
| Etkileşimli öğretici (Basic) | var | var | Metrobüs eğitimi `systems/tutorial.ts:197`; Ayarlar → Erişim "Metrobüs eğitimi" ile yeniden | – |
| Basit, açık dil (Basic) | var | var | Kısa Türkçe etiketler; terfi çipleri artı/eksi işaretli | – |
| Oyun az menüyle başlar (Basic) | var | var | Kapak → Başlık → oyun; tek dokunuşla "Başla" | – |
| Basit, açık yazı biçimi (Basic) | var | var | Piksel başlık + Rubik gövde, büyük/küçük harf karışık | – |
| Okunur varsayılan yazı boyutu (Basic) | kısmen | kısmen | Gövde 13–15 px; 116 yerde ≤ 12 px, `wave-warn.ts:52` 8 px | M: ≤ 11 px'leri 12–13'e yükselt, ekran görüntüsüyle (3 sayfa) |
| Önemli kelimeleri vurgula (Int.) | var | var | Vurgu işareti sistemi `systems/markup.ts` | – |
| Yazı rengi / kontrast seçimi (Int.) | yok | yok | Tek tema (`ui/theme.ts`) | M: "Yüksek kontrast" anahtarı (paper/ink çifti) |
| Kayıtta ekran görüntüsü (Int.) | yok | yok | Kayıt tek yuva; Devam Et satırı gün ve mesaiyi yazar | S: gerek yok; kayıt slotu yok |
| Önemli bilgi yalnız yazıyla verilmez (Int.) | var | var | Kart şekil + harf (`ui/choice-card.ts:211`), terfi çipi +/−; HUD ikonlar | – |
| Anlatı özeti (Int.) | kısmen | kısmen | Sicil ve günlük akış, "prolog izle" (`Prologu izle`); uzun anlatı yok | – |
| Başarısızlıksız pratik (Int.) | var | var | Metrobüs eğitimi, Hikâye modu, Survivor | – |
| Kontrolleri hatırlat (Int.) | var | var | Tuş ipuçları Hep / İlk 3 mesai / Kapalı (`keyHintRow`), basılı tutma ipucu | – |
| Hedefi hatırlat (Int.) | var | var | HUD'da saat, terfi çubuğu; Sicil hedefleri (`ui/goals-ui.ts`) | – |
| Bağlamsal ipucu (Int.) | var | var | İlk-kez ipuçları (R3), `ui/hover-tip.ts` (hover / basılı tut) | – |
| Etkileşimli öğe belli (Int.) | var | var | Düğme çerçevesi + odak çerçevesi (`ui/keys.ts`), anahtar pixel çizim | – |
| Arka plan hareketini kapat (Int.) | kısmen | kısmen | "Hareketi azalt" ve OS `prefers-reduced-motion` yalnız ulti nabzında (`ui/ulti-ready-view.ts:24`); zemin/kalabalık hareketi kapatılamaz | S: OS tercihini sarsıntı varsayılanına bağla; M: arka plan |
| Ses/müzik her önemli olaya ayrı (Int.) | kısmen | kısmen | Efekt seti var, ayrıştırma ölçülmedi | QA dinleme S |
| Ayrı ses düzeyleri: efekt / konuşma / müzik (Basic/Int.) | var | var | Müzik ve Efekt ayrı düzey, Ses anahtarı (`audio.ts:145,153`, `soundRows`); konuşma sesi yok (balon yazı) | Konuşma için **bize uymaz** |
| Oyun hızı (Int.) | yok | yok | bkz. Motor | L |

### Görme

| Madde | Mobil | PC | Kanıt | Düzeltme |
|---|---|---|---|---|
| Yazı/arayüz ile zemin arasında yüksek kontrast (Basic) | var | var | Koyu kâğıt/mürekkep çiftleri `ui/theme.ts`, çip 6,5:1 (`docs/ux/faz2-screens.md`); balonlar kâğıt zemin | Ölçüm tablosu (yazı × zemin) S, yüksek kontrast anahtarı M |
| Renk tek başına bilgi taşımaz (Basic) | kısmen | kısmen | Boss: çift nabız halkası + büyük sprite + isim plakası + ekran dışı ok ve mesafe (`GameScene.ts` boss halkası, `ui/boss-bar.ts`); kırılabilir eşya: nabız halkası (`systems/loot-fx.ts:64`); kart: şekil+harf; terfi çipi +/−. Zayıf: öfke halkası renk (kırmızı) + nabız aynı, düşman tipi büyük ölçüde renk/sprite, hasar sayısı rengi | M: renk körü paleti; boss/öfke halkasına çizgi stili farkı S/M |
| Büyük, aralıklı dokunma hedefleri (Basic) | var | var | bkz. Motor | – |
| Gözün dışındaki geçici bilgi (Int.) | kısmen | var | Boss ekran dışı ok + mesafe, balonlar karaktere yakın; telefonda üst HUD başparmak dışında, mola üstte, ulti alt köşede | Balonlar dünya içinde konuşanın başında; ekran görüntüsüyle başparmak altı denetimi yapılmadı (S) |
| Kılavuz/site ekran okuyucu uyumlu (Int.) | yok | yok | Tuval tabanlı, DOM yok | Mağaza metni + ayrı erişilebilirlik sayfası S (Marketing) |
| Ekran okuyucu (mobil) (Int.) | yok | yok | Phaser tuvali; erişilebilir ağaç yok | L (DOM ayna), gerçekçi değil; belgeye "desteklenmiyor" yaz |
| Düşman/imleç rengi/tasarımı seçimi (Int.) | yok | yok | Kahraman altın halka, tek tasarım | M: renk körü paletiyle birlikte |
| Kontrast ayarı (Int.) | yok | yok | bkz. Bilişsel | M |
| Arka plan hareketini gizle (Int.) | kısmen | kısmen | "Efekt saydamlığı" ve "Hasar sayıları" var (`visualRows`) | – |
| Arayüzü büyüt (Int.) | kısmen | kısmen | bkz. Motor | M |
| Kamera/denetleyici hareketi farkı (Int.) | bize uymaz | bize uymaz | Üstten bakış 2D, kamera hareketi sabit takip | – |
| FOV, VR (Basic/Int.) | bize uymaz | bize uymaz | 2D | – |
| Sarsıntı azaltma (GAG Basic "mide bulantısı tetikleyicileri" mantığı) | var (bu tur) | var (bu tur) | Kapalı / Hafif / Tam (`ui/access.ts shakeLevel`, `platform/screen.ts shakeCss`); sarsıntı kuralı aynen (`systems/shake-policy.test.ts`) | Kapandı. OS reduced-motion varsayılanı S |

### İşitme

| Madde | Mobil | PC | Kanıt | Düzeltme |
|---|---|---|---|---|
| Altyazı açık seçilir (Basic) | var | var | Tüm konuşma balon/kart olarak yazıyla; sesli konuşma yok | – |
| Altyazı okunur, süre yeterli (Basic) | var | var | `systems/speech.ts:39` okuma normu (kelime 0,41 sn + 1,65, 2,5–5,5 sn; D1 ile %37 uzatıldı) | Uzatma ayarı yukarıdaki M madde |
| Önemli bilgi yalnız sesle verilmez (Basic) | kısmen | kısmen | Boss girişi kartı, ulti hazır halkası, hasar kırmızı görsel; ses-only bilgi taraması yapılmadı | QA ses kapalı tur (tam gün, sessiz) S |
| Ayrı ses düzeyi/kapatma (Basic) | var | var | bkz. Bilişsel | – |
| Altyazıyı özelleştir (Int.) | kısmen | kısmen | Yalnız "Büyük yazı" | M: balon kontrastı/boyutu, balon süresi |
| Kimin konuştuğu görünür (Int.) | var | var | Balon karakterin başında, stil rengi kahraman/NPC/boss; ad plakası | – |
| Önemli arka plan sesine görsel (Int.) | kısmen | kısmen | Boss ekran dışı ok; düşman yaklaşma sesi yok; telegraph şeritleri görsel | QA doğrulama S |
| Altyazı sesten önce açık (Int.) | var | var | Balon yazı varsayılan | – |
| Mono/stereo (Int.) | yok | yok | Web Audio çıkışı tek yönlü karışım (ses konumlandırma yok) | Gerçek ihtiyaç yok; **bize uymaz** sayılabilir |
| Çok oyunculu maddeleri | bize uymaz | bize uymaz | Çok oyunculu yok | – |

### Konuşma

| Madde | Mobil | PC | Kanıt | Düzeltme |
|---|---|---|---|---|
| Ses girişi gerekmez (Basic) | var | var | Ses girişi yok | – |

### Genel

| Madde | Mobil | PC | Kanıt | Düzeltme |
|---|---|---|---|---|
| Geri bildirim topla (Basic) | yok | yok | Oyun içi geri bildirim yolu yok; playtest kaydı gizli anahtarla (T23, `ui/playtest-panel.ts`) | S: Ayarlar'a "Geri bildirim" bağlantısı (Marketing/Release karar) |
| Ayarlar hatırlanır (Basic) | var | var | Tüm erişim ayarları `localStorage` (`ui/access.ts`); özel modda varsayılana düşer | – |
| Erişilebilirlik özellikleri oyunda anlatılır (Basic) | kısmen | kısmen | Ayarlar → Erişim sekmesi var, açıklamalı; ilk açılışta yönlendirme yok | S: Başlık'ta Ayarlar hint |
| Özellikler pakette/sitede (Basic) | yok | yok | Mağaza metni henüz yok | Marketing, S |
| Geniş zorluk seçimi (Basic) | yok | yok | Mod seçimi var; her modda tek zorluk (hafta primi 🌶️ yalnız gösterge, `meta.ts`) | L: Game Designer |
| Oyun değişkenlerini aç (Int.) | kısmen | kısmen | Otomatik ulti, hasar sayıları, tuş ipuçları, ara sahneler, yolda oyna | – |
| Otomatik kayıt (Int.) | var | var | Gün sonu ve mesai kaydı, "Devam Et" (`resumeLeave`) | – |
| Elle kayıt (Int.) | kısmen | kısmen | Yedekle/geri yükle kodu (Kayıt sekmesi); kayıt yuvası yok | – |
| Yardım kipleri (otomatik nişan vb.) (Int.) | var | var | Saldırı tamamen otomatik, otomatik ulti | Zorluk kolaylaştırıcı L |
| Çekirdek olmayan öğeyi atla (Int.) | var | var | Ara sahneler kapatılır; prolog ve açılış atlanır; boss giriş kartı dokunuşla geçer | – |
| Engelli oyuncuyla test (Int.) | yok | yok | Playtest listesinde yok | Producer: oturum planla, S/M |
| Oyun sırasında zorluk değişir (Int.) | kısmen | kısmen | Gerilim yönetmeni (`balance.json` momentum) ritmi ayarlar; oyuncu seçimi yok | L |
| Her an duraklat (Basic benzeri) | var | var | Mola düğmesi (≥ 44 px, `UIScene.ts` pauseButton), Esc/P, uygulama arka plana geçince otomatik mola (`GameScene.ts:1660` onVis). Duraklatılamayan anlar: kart seçimi/ara sahne/ölüm (zaten oyun donuk) | – |

## Yapılanlar (S, risksiz)

Tüm varsayılanlar bugünkü görünüm (eski kayıt anahtarları geçerli, ek şema yok).

| Değişiklik | Dosya | Test |
|---|---|---|
| Ekran sarsıntısı: açık/kapalı yerine **Kapalı · Hafif · Tam** (Hafif ×0,5; `of_shake` '1' Tam, '0' Kapalı, 'h' Hafif). Sarsıntı kuralının çıktısı çarpılır, kural ve `shake-policy.test.ts` aynı | `ui/access.ts`, `platform/screen.ts`, `ui/title-settings.ts` `shakeRow` (başlık ve mola paneli) | `ui/access.test.ts`, `platform/screen-shake.test.ts` |
| **Dokunma alanı 44×44**: Ayarlar sekmeleri (görünür 30 px) ve düzey −/+ düğmeleri (görünür 30 px); görünüm değişmedi | `ui/settings-fit.ts touchRect`, `ui/settings-panel.ts` | `ui/settings-fit.test.ts` |

Dokunulmayanlar: `shake-policy.test.ts`, denge ve diyalog dosyaları, `survivor.json`, `weapons.ts`.

## Önerilen sıra (CEO için)

1. S: OS `prefers-reduced-motion` açıksa sarsıntı varsayılanı Hafif (Engineer, 1 satır + test).
2. S: ≤ 11 px yazıları tara, 12–13 px'e çıkar; üç ekran görüntüsüyle (UX + Engineer).
3. M: "Yüksek kontrast" + "Renk körü" paleti (UX tablo, Artist doğrular, Engineer tema).
4. M: Joystick hassasiyeti + ulti/mola tuşu seçimi (Engineer).
5. L: Zorluk ve oyun hızı (Game Designer, `balance:gate` ile).
6. L: Sabit joystick ya da dokun-git kipi (Game Designer + UX).
