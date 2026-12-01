import type React from 'react';
/** Oyunun renkleri (game/src/ui/theme.ts COL) ve video ölçüleri. */
export const W = 1080,
  H = 1920,
  FPS = 30;
export const C = {
  bg: '#29233a',
  deep: '#15121f',
  ink: '#f5f1ff',
  muted: '#a79fbd',
  postit: '#ffd84d',
  paper: '#f4f0e6',
  paperInk: '#1b1724',
  mint: '#5be0a3',
  outline: '#15171c',
  red: '#c2384f',
};
/** Oyundaki logo stili (Pixelify 700, 8 px dış çizgi, altın gölge), `k` = ölçek (oyunda 76 px). */
export const logoStyle = (px: number): React.CSSProperties => ({
  fontFamily: '"Pixelify Sans", monospace',
  fontWeight: 700,
  fontSize: px,
  lineHeight: 1,
  color: C.ink,
  WebkitTextStroke: `${Math.round(px * 0.21)}px ${C.outline}`,
  paintOrder: 'stroke fill',
  textShadow: `0 ${Math.round(px * 0.066)}px 0 #c9a227`,
  letterSpacing: Math.round(px * 0.02),
});
