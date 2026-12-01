import { describe, expect, it } from 'vitest';
import { ULTI_SIDE_DEFAULT, sideLabel, ultiBtnX } from './ulti-place';

describe('ulti düğmesi yeri', () => {
  it('varsayılan sol alt; sağ ayna konum; güvenli alan ve 480 px kolon', () => {
    expect(ULTI_SIDE_DEFAULT).toBe('L');
    const sa = { left: 0, right: 0 };
    expect(ultiBtnX(402, 'L', sa)).toBe(48);
    expect(ultiBtnX(402, 'R', sa)).toBe(402 - 48);
    expect(ultiBtnX(1280, 'L', sa)).toBe(400 + 48); // kolon 480: 400..880
    expect(ultiBtnX(1280, 'R', sa)).toBe(880 - 48);
    expect(ultiBtnX(844, 'L', { left: 47, right: 0 })).toBe(182 + 47 + 48);
    expect(sideLabel('L')).toBe('Sol');
    expect(sideLabel('R')).toBe('Sağ');
  });
});
