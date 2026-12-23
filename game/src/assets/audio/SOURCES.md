# Ses kaynakları ve lisanslar

> 2026-12-23: mesai müziği, silah, boss ve olay sesleri artık dosya değil: `src/data/sounds.json` + `src/systems/sound.ts` ve `score-synth.ts` (özgün, kodla sentez). `mus_shift.mp3` ve `mus_boss.mp3` yalnız `promo/` için durur, oyun paketine girmez.

Hepsi **CC0** (kamu malı): ticari kullanım serbest, atıf zorunlu değil. Yine de jenerikte teşekkür etmek güzel olur: _Ses ve müzik: Juhani Junkala_.

| Dosya         | Kaynak dosya         | Paket                                                                                            |
| ------------- | -------------------- | ------------------------------------------------------------------------------------------------ |
| hit.wav       | sfx_damage_hit3      | [512 Sound Effects (8-bit style)](https://opengameart.org/content/512-sound-effects-8-bit-style) |
| pick.wav      | sfx_coin_single3     | 〃                                                                                               |
| hurt.wav      | sfx_sounds_damage1   | 〃                                                                                               |
| boom.wav      | sfx_wpn_cannon4      | 〃                                                                                               |
| swing.wav     | sfx_wpn_sword1       | 〃                                                                                               |
| lvl.wav       | sfx_sounds_powerup3  | 〃                                                                                               |
| evo.wav       | sfx_sounds_powerup16 | 〃                                                                                               |
| boss.wav      | sfx_alarm_loop1      | 〃                                                                                               |
| pickup.wav    | sfx_coin_cluster3    | 〃                                                                                               |
| zap.wav       | sfx_wpn_laser2       | 〃                                                                                               |
| laser.wav     | sfx_wpn_laser4       | 〃                                                                                               |
| win.wav       | sfx_sounds_fanfare1  | 〃                                                                                               |
| lose.wav      | sfx_sounds_negative1 | 〃                                                                                               |
| mus_shift.mp3 | Level 1              | [5 Chiptunes (Action)](https://opengameart.org/content/5-chiptunes-action)                       |
| mus_boss.mp3  | 3. Boss Fight        | [4 Chiptunes (Adventure)](https://opengameart.org/content/4-chiptunes-adventure)                 |
| mus_title.mp3 | Title Screen         | [5 Chiptunes (Action)](https://opengameart.org/content/5-chiptunes-action)                       |

Hepsinin yazarı Juhani Junkala; indirme tarihi 2026-11-29. Efektler paketteki gibi 44,1 kHz 16-bit mono WAV. Müzik mono, 96 kbps MP3'e çevrildi (macOS `afconvert` + lamejs).

Bir sesi değiştirmek için dosyayı aynı adla değiştir; ses düzeyi `systems/audio.ts` → `VOL` / `MUSIC_VOL`. Dosyayı silersen o ses eski osilatör sesine döner. ElevenLabs ile üretmek istersen istemler `tools/audio-prompts.json`'da.
