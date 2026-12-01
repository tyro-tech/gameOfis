---
title: Urfalı Hayro Şef — sprite ve büst notu
owner: artist
status: draft
updated: 2026-12-01
---

# Urfalı Hayro Şef (boss id `kuyruk`)

Tasarım: `docs/design/boss-hayro.md`. Önizleme (×4): `docs/art/hayro-preview.png` (üst: yürüme, orta: kepçe, alt satır: `kseg`, en alt: büst).

- Görünüm: uzun pliseli şef şapkası, çift düğmeli beyaz aşçı ceketi (kollar sıvalı), gri-mavi önlük, iri ve göbekli, kalın kaşlar, gür bıyık, kısa siyah saç, büyük çelik kepçe (içinde çorba). Yöresel giysi yok.
- Saha sprite'ı: `game/tools/persona-looks.mjs` (`hayroH`), 46×44, `big` (taban h−3). Sağa bakan 3/4 önden.
  - `kuyruk_0..5` yürüme (eski kebapçı ustanın yerine; ad aynı).
  - `kuyrukA_0..3` kepçe savurma: 0 kaldır (wind), 1 savur, 2 vur + çorba sıçraması, 3 toparlan.
- Segment: `kseg_0..5` (40×34) tabldot tepsili çalışan (çorba kâsesi, pilav, salata); `pers()` `hold: 'tabldot'`.
- Büst: `game/src/ui/bossArt.ts` `kuyruk()` (64×72): şef, havada kepçe, arkada tepsili sıra.
- Atlas: `npm run game:export` (442 kare).

Tehdit dili turu (2026-12-01): `docs/art/boss-menace.md`, önce/sonra `docs/art/hayro-menace-preview.png`.
