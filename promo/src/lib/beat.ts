/**
 * Vuruş ızgarası. mus_title 11,34 sn'lik döngü = 16 vuruş → 84,66 BPM, vuruş = 21,26 kare (30 fps).
 * Müzik 5. karede başlar; böylece 4. vuruş tam 90. kareye (soğuk açılışın sonu) düşer. Kesmeler `beat(k)`'ta.
 * mus_boss ~87,5 BPM (boss bölümü kendi ızgarasıyla, bkz. Promo.tsx).
 */
export const BEAT = (11.34 / 16) * 30; // 21,26 kare
export const MUSIC_AT = 5;
export const beat = (k: number) => Math.round(MUSIC_AT + k * BEAT);
