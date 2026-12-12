import type { ChoiceData, ChoiceText } from '../../data';
import type { Cond } from './types';

/**
 * Seçim sahnesi ve VS havuzlarının satır kaynağı (ADR 0021 A3; sözlük §3.2). Saf: `adapt.ts` okur, oyun motordan seçer.
 *
 * Seçim sahnesi (kanal `cut`, cd birimi oyun günü):
 * - konuşmacı `choice:murat`, `choice:mudur`, `choice:boss` (boss sahnesinin genel metni), `choice:boss:<tip>`
 *   (`bedo`, `gm`; tipe özel metin varsa önce o)
 * - tetik `open` (açılış), `label:<seçenek>` (düğme yazısı), `react:<seçenek>` (tepki); seçenek `listen`/`a`/`b`/`cut`
 * - bugünkü `choices.json` metni havuzun ilk satırı (dolgu, `pri 0`); yeni satırlar `data/lines/*.json` paketinde aynı
 *   konuşmacı + tetikle gelir (B1). Seçenek kimliği ve `fx` metinden bağımsızdır: etiket değişse de etki aynı.
 *
 * VS (kanal `bossIntro`): `vs-lines.json` çifti → boss satırı `boss:<tip>` / `intro`, `pri 1`, persona ve Hikâye kapılı;
 * kahramanın cevabı aynı çiftten (`then`, konuşmacı persona, tetik `then`). Sıra §3.2: koşullu boss lafı (`pri ≥ 2`) →
 * çift (`pri 1`) → boss lafı dolgusu (`pri 0`) → yedek metin.
 */
export const CHOICE_PARTS = ['open', 'label', 'react'] as const;
export type ChoicePart = (typeof CHOICE_PARTS)[number];
export const CHOICE_OPTS = ['listen', 'a', 'b', 'cut'] as const;

/** Seçim sahnesi konuşmacısı: `choice:<sahne>` ya da boss tipine özel `choice:boss:<tip>`. */
export const choiceWho = (scene: string, type?: string | null) =>
  type ? `choice:${scene}:${type}` : `choice:${scene}`;
/** Tetik: `open`, `label:<seçenek>`, `react:<seçenek>`. */
export const choiceOn = (part: ChoicePart, opt?: string) => (part === 'open' ? 'open' : `${part}:${opt}`);

export interface PoolLine {
  group: string;
  ch: 'cut' | 'bossIntro';
  who: string;
  on: string;
  text: string;
  pri?: number;
  when?: Cond;
  /** VS çifti: kahramanın cevabı (ayrı satır) */
  hero?: { who: string; text: string; group: string };
}

const ok = (s: unknown): s is string => typeof s === 'string' && s.trim() !== '';
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

function textLines(out: PoolLine[], scene: string, type: string | null, tx: ChoiceText) {
  const who = choiceWho(scene, type),
    g = `choice.${scene}${type ? `.${type}` : ''}`,
    add = (on: string, text: unknown) => {
      if (ok(text)) out.push({ group: `${g}.${on.replace(':', '.')}`, ch: 'cut', who, on, text });
    };
  add('open', tx.open);
  add('label:listen', tx.listen?.label);
  add('react:listen', tx.listen?.react);
  for (const o of tx.opts ?? []) {
    add(`label:${o.id}`, o.label);
    add(`react:${o.id}`, o.react);
  }
  add('label:cut', tx.interrupt?.label);
  add('react:cut', tx.interrupt?.react);
}

/** `choices.json` (geçerli katman, `live`) metinleri → havuzun ilk satırları. Boss sahnesi `default` → `choice:boss`. */
export function choicePool(data: Pick<ChoiceData, 'scenes'>): PoolLine[] {
  const out: PoolLine[] = [];
  for (const [scene, def] of Object.entries(data.scenes ?? {})) {
    const tx = def?.text;
    if (!isObj(tx)) continue;
    if ('open' in tx) textLines(out, scene, null, tx as unknown as ChoiceText);
    else
      for (const [type, t] of Object.entries(tx))
        if (isObj(t)) textLines(out, scene, type === 'default' ? null : type, t as unknown as ChoiceText);
  }
  return out;
}

/** `vs-lines.json` çiftleri → `pri 1` boss satırı + `then` kahraman cevabı (yalnız iki laf da doluysa; Hikâye). */
export function vsPool(data: Record<string, Record<string, unknown> | undefined>): PoolLine[] {
  const out: PoolLine[] = [];
  for (const [boss, by] of Object.entries(data))
    for (const [p, v] of Object.entries(by ?? {})) {
      if (!isObj(v) || !ok(v.boss) || !ok(v.hero)) continue;
      out.push({
        group: `vs.${boss}.${p}`,
        ch: 'bossIntro',
        who: `boss:${boss}`,
        on: 'intro',
        text: v.boss.trim(),
        pri: 1,
        when: { mode: ['story'], persona: [p] },
        hero: { who: p, text: v.hero.trim(), group: `vs.${boss}.${p}.hero` },
      });
    }
  return out;
}
