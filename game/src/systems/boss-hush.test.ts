import { describe, expect, it } from 'vitest';
import { BAL } from './balance';
import { BossHush, bossUp, eventKind, hushed, hushVerdict, noticeKind, type HushNow } from './boss-hush';

const CALM = BAL.pace.card.bossCalm ?? 0;
const FAR = 1e9; // hiç boss düşmedi
const now = (bossOn: boolean, since = FAR, busy = false): HushNow => ({ bossOn, since, busy });

describe('boss-hush (T21)', () => {
  it('sakin payı T40 ile aynı sayı (5 sn)', () => {
    expect(CALM).toBe(5);
  });

  it('bossUp: ölü ve segment sayılmaz, boş liste boss yok', () => {
    expect(bossUp([])).toBe(false);
    expect(bossUp([{ dead: true }, { seg: true }])).toBe(false);
    expect(bossUp([{ dead: true }, { dead: false }])).toBe(true);
  });

  it('tür: boss ve gün sonu ertelenmez, kalan olaylar ertelenir; boss bayraklı kart boss akışı', () => {
    expect(eventKind({ do: 'boss' })).toBe('pass');
    expect(eventKind({ do: 'end' })).toBe('pass');
    for (const d of ['banner', 'ring', 'storm', 'hediye', 'onay', 'murat', 'cut'])
      expect(eventKind({ do: d })).toBe('event');
    expect(noticeKind({ boss: true })).toBe('bossFlow');
    expect(noticeKind({})).toBe('notice');
  });

  // matris: boss var/yok × olay geldi × boss öldü × sakin payı
  it.each([
    // [ad, bossOn, since, beklenen olay kararı, beklenen kart kararı, beklenen boss akışı kararı]
    ['boss yok, hiç boss olmadı', false, FAR, 'run', 'run', 'run'],
    ['boss sahada', true, FAR, 'hold', 'hold', 'drop'],
    ['boss sahada, öncekinin sakin payı da sürüyor', true, 1, 'hold', 'hold', 'drop'],
    ['boss az önce öldü (0 sn)', false, 0, 'hold', 'hold', 'run'],
    ['boss öldü, sakin payının sonu', false, CALM - 0.01, 'hold', 'hold', 'run'],
    ['boss öldü, sakin payı bitti', false, CALM, 'run', 'run', 'run'],
  ] as const)('%s', (_ad, bossOn, since, ev, no, bf) => {
    const s = { bossOn, since };
    expect(hushVerdict('event', s)).toBe(ev);
    expect(hushVerdict('notice', s)).toBe(no);
    expect(hushVerdict('bossFlow', s)).toBe(bf);
    expect(hushVerdict('pass', s)).toBe('run');
    expect(hushed(s)).toBe(ev === 'hold');
  });

  it('since NaN ya da negatif: sakin pay yok sayılır (donma yok)', () => {
    expect(hushVerdict('event', { bossOn: false, since: NaN })).toBe('run');
    expect(hushVerdict('event', { bossOn: false, since: -3 })).toBe('run');
  });

  it('tek yuva: boss sırasında gelenlerden yalnız en yenisi kalır, gerisi düşer', () => {
    const h = new BossHush<string, string>();
    h.hold({ k: 'event', v: 'ring' });
    h.hold({ k: 'notice', v: 'REPLY-ALL' });
    h.hold({ k: 'event', v: 'storm' });
    expect(h.dropped).toBe(2);
    expect(h.held).toEqual({ k: 'event', v: 'storm' });
  });

  it('akış: boss sahada → tutulur; ölüm + sakin pay → bekler; pay bitti ama ekran açık → bekler; sonra bir kez çıkar', () => {
    const h = new BossHush<string, string>();
    h.hold({ k: 'notice', v: 'REPLY-ALL' });
    expect(h.release(now(true))).toBeNull(); // boss sahada
    expect(h.release(now(false, 0))).toBeNull(); // az önce öldü
    expect(h.release(now(false, CALM - 0.1))).toBeNull(); // sakin pay sürüyor
    expect(h.release(now(false, CALM + 1, true))).toBeNull(); // terfi ekranı açık
    expect(h.release(now(false, CALM + 1))).toEqual({ k: 'notice', v: 'REPLY-ALL' });
    expect(h.held).toBeNull();
    expect(h.release(now(false, CALM + 2))).toBeNull(); // bir kez
  });

  it('boss yokken boş yuva hiçbir şey bırakmaz; clear yuvayı boşaltır', () => {
    const h = new BossHush<string, string>();
    expect(h.release(now(false))).toBeNull();
    h.hold({ k: 'event', v: 'onay' });
    h.clear();
    expect(h.release(now(false))).toBeNull();
  });

  it('ikinci boss sakin payında gelirse bekleyen yine tutulur', () => {
    const h = new BossHush<string, string>();
    h.hold({ k: 'event', v: 'murat' });
    expect(h.release(now(true, 2))).toBeNull();
    expect(h.held?.v).toBe('murat');
  });
});
