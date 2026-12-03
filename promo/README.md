# OF!İŞ tanıtım videosu (Remotion)

30 sn, 1080×1920 dikey (mağaza önizlemesi, Reels/Shorts), 30 fps. Tasarım: `docs/ux/opening-and-character-select.md` §8.
Bütün çizimler oyunun kendi kodundan gelir (kapak `game/src/art/keyart.ts`, büstler `game/src/ui/heroArt.ts`,
ara sahne `game/src/art/story-scenes.ts`, turnike/kart `game/src/art/turnstile.ts`); oyunda değişen görsel videoya da yansır.
Kesmeler başlık müziğinin vuruş ızgarasında (`src/lib/beat.ts`).

```bash
cd promo
npm install
npm run sync      # oyunun atlas, font ve seslerini public/'e kopyalar
npm run capture   # oynanış kesitleri: önce kökte `npm run game:dev` (ya da OFIS_URL=…)
npm run dev       # Remotion Studio
npm run render    # out/ofis-tanitim.mp4
```

Ses yalnız render edilen dosyada; yakalama sessizdir (`?silent`, `--mute-audio`). Remotion lisansı: bireysel ve
3 kişiye kadar ekiplere ücretsiz (https://www.remotion.dev/docs/license).
