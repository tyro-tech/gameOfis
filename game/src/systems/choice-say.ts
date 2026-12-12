import { CH, PICKS, type ChoiceLines } from './choices';
import type { ChoiceData, ChoiceScene } from '../data';
import { layerRng } from './gen';
import { BOOK, LINES, dayNow, runCtx, streamOpt } from './lines/book';
import { choiceOn, choiceWho } from './lines/choice-pool';
import type { LineMemory } from './lines/memory';
import { eligible, pickLine, type LineIndex } from './lines/pick';
import type { Line, PickCtx } from './lines/types';
import { Save, type SaveData } from './save';

/**
 * Seçim sahnesi metni motordan (ADR 0021 A3; sözlük §3.2 "Seçim sahnesi parçaları"). Yalnız Hikâye modunda: açılış,
 * dört etiket ve dört tepki ayrı akıştan (`choice:<konuşmacı>:<tetik>`, cd birimi oyun günü) seçilir; havuz boşsa ya da
 * aday kalmadıysa bugünkü sabit metin (`choiceLines`) kalır. Seçenek kimliği, `show` etki kartı ve `fx` hiç değişmez:
 * yalnız ekrandaki yazı. Murat'ın ilk boss ipucu (`hint`) bilgi taşır, havuz onu ezmez. Survivor/Fazla Mesai: bugünkü
 * davranış (çağrı olduğu gibi döner).
 */
export interface SayDeps {
  ix?: LineIndex;
  mem?: LineMemory;
  /** ek bağlam (test: dün/bayrak) */
  ctx?: Partial<PickCtx>;
}

/** Boss sahnesinde tipe özel metin var mı (yoksa genel `choice:boss` havuzu; bugünkü `byType[tip] ?? default`). */
function typed(scene: ChoiceScene, bossType: string | null | undefined, data: ChoiceData): boolean {
  const tx = data.scenes[scene]?.text;
  return !!bossType && !!tx && !('open' in tx) && bossType !== 'default' && bossType in tx;
}

function pickPart(who: string, on: string, persona: string, sv: SaveData, d: SayDeps): Line | null {
  const ix = d.ix ?? BOOK,
    mem = d.mem ?? LINES,
    key = `choice:${who}:${on}`,
    o = streamOpt('choice', { day: true }),
    now = dayNow(sv),
    x: PickCtx = { ch: 'cut', who, on, persona, mode: 'story', now, ...runCtx(), ...d.ctx },
    m = mem.mem(key, o),
    l = pickLine(ix, x, m, layerRng(key, persona, sv.day ?? 0, sv.runs ?? 0).next());
  if (l) mem.note(key, l, o, o.cap === undefined ? eligible(ix, x, m).length : undefined, now);
  return l;
}

export function choiceSay(
  base: ChoiceLines,
  scene: ChoiceScene,
  bossType: string | null | undefined,
  persona: string,
  mode: string | undefined,
  hinted = false,
  d: SayDeps = {},
  data: ChoiceData = CH,
): ChoiceLines {
  if (mode !== 'story') return base;
  return Save.apply((sv) => {
    const who = choiceWho(scene, typed(scene, bossType, data) ? bossType : null),
      t = (on: string) => pickPart(who, on, persona, sv, d)?.text,
      out: ChoiceLines = { ...base, react: { ...base.react } };
    out.open = t('open') ?? base.open;
    for (const c of PICKS) {
      out[c] = t(choiceOn('label', c)) ?? base[c];
      if (c === 'listen' && hinted) continue;
      out.react[c] = t(choiceOn('react', c)) ?? base.react[c];
    }
    return out;
  });
}
