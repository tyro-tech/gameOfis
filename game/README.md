# OF!İŞ: Plaza Survivors — Phaser 3 iskeleti

Prototipin (`../prototype-v2`, tek HTML) üretime gidecek sürümünün başlangıcı.
**Phaser 3.90 + Vite 5 + TypeScript 5**. iPhone Safari'de ve masaüstünde çalışır, Capacitor ile App Store / Google Play paketine sarılmaya hazır.

## Çalıştırma

```bash
# repo kökünden (npm workspace)
npm run setup
npm run game:dev       # http://localhost:5173 — aynı Wi‑Fi'deki iPhone'dan bilgisayarın IP'si:5173 ile aç
npm run game:build # game/dist/ → statik hostinge (GitHub Pages, Netlify, Vercel) atılabilir
```

## Klasörler

```
game/
├─ index.html               # tam ekran canvas, Pixelify Sans + Rubik
├─ public/assets/           # sprites.png + sprites.json (prototipten çıkarılan atlas, 214 kare)
├─ src/
│  ├─ main.ts               # Phaser.Game ayarları (pixelArt, RESIZE)
│  ├─ data/*.json           # tüm oyun metni ve dengesi (silah, düşman, persona, gün, twist, Özlük Hakları)
│  ├─ data/index.ts         # tipler + saat/XP yardımcıları
│  ├─ scenes/               # Boot (atlas+anim) · Title (persona) · Game (çekirdek döngü) · UI (HUD, kartlar, mesai sonu)
│  ├─ systems/              # save (of_save_phaser_v1) · spawner · weapons
│  └─ ui/theme.ts           # renkler, fontlar, buton
└─ tools/export-from-prototype.mjs   # prototipten atlas + JSON veri çıkarır
```

## Prototipten veri / sprite güncelleme

Prototipte bir sprite veya metin değiştiyse:

```bash
npm run game:export      # kökten; ../prototype-v2/index.html → public/assets + src/data
```

Atlas kare adları: `<karakter>_<anim>_<i>` (ör. `pinar_walk_3`) ve `<sprite>_<i>` (ör. `bedo_2`).
Gerçek pixel artist çizimleri geldiğinde aynı adlarla yeni bir `sprites.png/json` üretmek yeterli; kod değişmez.

## Port durumu

| Sistem | Prototip | Phaser |
|---|---|---|
| Hareket (sürükle-joystick + WASD), kamera, tam sayı zoom | ✅ | ✅ |
| Düşman takibi, itişme, grid, temas hasarı | ✅ | ✅ |
| Silahlar: Ice Latte, Gazete, Ataş, Çay, Kaşe | ✅ | ✅ |
| Silahlar: Post-it, Yaka Kartı, Kartvizit, Excel, Lazer, LinkedIn Postu + 6 evrim | ✅ | ⏳ `systems/weapons.ts` |
| XP, terfi kartları, pasifler, Özlük Hakları etkileri | ✅ | ✅ |
| Mesai saati 09:00→18:00, kazan/kaybet, prim, gün ilerlemesi | ✅ | ✅ |
| Olaylar (Murat Bey, halkalar, fırtına), bosslar (Kuyruk, Çan Eğrisi, Bedo, GM, 17:55) | ✅ | ⏳ |
| Ara sahneler, twistler, hafta sonu dükkânı, metrobüs eğitimi, müzik | ✅ | ⏳ |
| Konuşma balonları | ✅ | ✅ (temel) |

Önerilen sıra: post-it → bosslar + olay zaman çizelgesi → ara sahne sahnesi (CutScene) → dükkân → ses.

## Mağaza yolu (özet)

1. `npm run build` → `npx cap init` → `npx cap add ios` / `android`
2. Xcode'da imzala, TestFlight'a gönder
3. Personalar gerçek kişilerden esinlendiyse yayından önce yazılı onay alın.
