import { envText, recipeRows } from './evo-zarf';
import { PERSONA, ROSTER, type AnyPersonaId, type PersonaId, type RosterId } from '../data';
import { HIDDEN, catalogView, type CatalogSeen } from './catalog';
import { ORDER, UNLOCK } from './unlocks';

/**
 * Personel El Kitabı (T15c, oyun içi wiki; lobide danışmadan açılır) görünüm modeli. Saf: Phaser yok, kayıt okumaz
 * (açılmış personalar ve görülenler parametre). Yeni metin yok: adlar ve açıklamalar mevcut veriden (persona.json /
 * roster.json `lakap`, `name`, `txt`; kilit koşulu `unlocks.ts`; düşman/boss/silah `catalog.ts catalogView`, oyun
 * kataloğu ve dedikodu panosuyla tek kaynak). Kilitli persona: ad gizli (`HIDDEN`), "kilitli"; gizli persona koşulu da
 * gizli. Görülmemiş düşman/silah: ad gizli, açıklama yok. Birim testi handbook.test.ts.
 */
export type HandbookTab = 'staff' | 'enemies' | 'weapons' | 'stages';
export const HANDBOOK_TABS: readonly HandbookTab[] = ['staff', 'enemies', 'weapons'];
/** Survivor 2: Mülakat Günü açıkken dördüncü sekme "Mekânlar" (kilitli mekân "?" + açan başarımın ipucu) */
export const handbookTabs = (stages: boolean): readonly HandbookTab[] =>
  stages ? [...HANDBOOK_TABS, 'stages'] : HANDBOOK_TABS;
/** sekme etiketleri (arayüz etiketi; alt başlık "Personel, düşman, silah" ile aynı sözcükler) */
export const TAB_LABEL: Readonly<Record<HandbookTab, string>> = {
  staff: 'Personel',
  enemies: 'Düşmanlar',
  weapons: 'Silahlar',
  stages: 'Mekânlar',
};
/** Mekânlar sekmesinde kırılabilir + zemin eşyası bölümü (sistem etiketi; CEO onaylı 2026-12-18, "Demirbaş" değil) */
export const LOOT_HEAD = 'Ofis Eşyaları';
/** satır durum etiketleri (düz sistem metni) */
export const LOCKED = 'kilitli';
export const UNSEEN = 'görülmedi';

export interface HandbookRow {
  /** başlık (gizliyse `HIDDEN`) */
  name: string;
  /** başlığın altındaki küçük satır (rol, tür, "kilitli") */
  sub: string | null;
  /** açıklama (yoksa null) */
  body: string | null;
  /** küçük sayı satırı (düşman: can · hız · hasar) */
  stat: string | null;
  /** soluk çizilir (kilitli / görülmedi) */
  dim: boolean;
}
/** bölüm başlığı (düşman sekmesinde Boss / Düşman) ya da satır */
export type HandbookItem = { head: string } | HandbookRow;
export interface HandbookView {
  tabs: Record<HandbookTab, HandbookItem[]>;
  /** sekme başına açık/görülen / toplam */
  count: Record<HandbookTab, { have: number; total: number }>;
}
export interface HandbookIn {
  /** açılmış personalar (`isUnlocked`) */
  unlocked: readonly string[];
  /** görülenler (`seenOf(sv)`); `'all'` araç/test */
  seen: CatalogSeen | 'all';
  /**
   * G gizli tarifler (`systems/evo-zarf.ts recipeRows`): verilirse Silahlar sekmesinin sonunda "Kurum İçi Tarifler"
   * bölümü (açık: tarif + evos.json txt; karnede görülen: "→ ?"; kilitli). Yoksa sekme bugünkü.
   */
  recipes?: Parameters<typeof recipeRows>[0];
  /** mod yasak listesi (Mülakat: `mode-ban.ts banOf(...).w`): silah ve tarif satırlarından düşer */
  ban?: ReadonlySet<string>;
  /** Survivor 2 Mekânlar sekmesi (`achievements.ts stageRows`); yoksa sekme boş */
  stages?: readonly { name: string; open: boolean; live: boolean; hint: string | null }[];
  /** kilitli persona ipucu (Survivor başarım rejiminde `unlocks.ts unlockHint`); yoksa `UNLOCK.hint` */
  hint?: (id: AnyPersonaId) => string;
  /**
   * C "Ofis Eşyaları" (`loot.ts lootBook`: ad + onaylı El Kitabı satırı): verilirse Mekânlar sekmesinin sonunda bölüm
   * (Mülakat içeriği; sekme sayacına girmez, koleksiyon değil). Yoksa sekme bugünkü.
   */
  loot?: readonly { name: string; body: string | null }[];
  /** mekân durum etiketleri (açık / kayıtta · yakında) */
  stageSub?: { live: string; soon: string };
}

const info = (id: AnyPersonaId) =>
  (PERSONA as Partial<Record<string, { lakap: string; name: string; txt?: string }>>)[id] ??
  ROSTER[id as RosterId];

/** Personel sekmesi: başlık sırası (`ORDER`); açık → lakap + rol + tanım, kilitli → gizli ad + koşul. */
function staff(unlocked: readonly string[], hint?: (id: AnyPersonaId) => string): HandbookRow[] {
  return ORDER.map((id): HandbookRow => {
    const p = info(id);
    if (unlocked.includes(id) && p)
      return { name: p.lakap, sub: p.name ?? null, body: p.txt ?? null, stat: null, dim: false };
    const u = UNLOCK[id as PersonaId | RosterId];
    return {
      name: HIDDEN,
      sub: LOCKED,
      body: u && !u.hidden ? (hint ? hint(id) : u.hint) || null : null,
      stat: null,
      dim: true,
    };
  });
}

/** Tarif satırları: açık → tarif + açıklama, görülen → "→ ?" soluk değil, kilitli → soluk. */
const recipes = (sv: NonNullable<HandbookIn['recipes']>, ban?: ReadonlySet<string>): HandbookRow[] =>
  recipeRows(sv, ban).map((r) => ({
    name: r.name,
    sub: null,
    body: r.body,
    stat: null,
    dim: r.st === 'locked',
  }));

export function handbookView(inp: HandbookIn): HandbookView {
  const v = catalogView(inp.seen),
    staffRows = staff(inp.unlocked, inp.hint);
  const stageRows = (inp.stages ?? []).map((m): HandbookRow =>
    m.open
      ? {
          name: m.name,
          sub: m.live ? (inp.stageSub?.live ?? null) : (inp.stageSub?.soon ?? null),
          body: null,
          stat: null,
          dim: false,
        }
      : { name: m.name, sub: LOCKED, body: m.hint, stat: null, dim: true },
  );
  const unseen = (name: string): HandbookRow => ({ name, sub: UNSEEN, body: null, stat: null, dim: true });
  const bosses = v.bosses.map((b): HandbookRow =>
    b.seen
      ? {
          name: b.name,
          sub: null,
          body: null,
          stat: `Can ${b.hp} · Hız ${b.spd} · Hasar ${b.dmg}`,
          dim: false,
        }
      : unseen(b.name),
  );
  const enemies = v.enemies.map((e): HandbookRow =>
    e.seen
      ? {
          name: e.name,
          sub: e.bug?.tur ?? null,
          body: e.bug?.line ?? e.line ?? null,
          stat: `Can ${e.hp} · Hız ${e.spd} · Hasar ${e.dmg}`,
          dim: false,
        }
      : unseen(e.name),
  );
  // mod yasak listesi (Mülakat: Sunum Lazeri) silah satırından da düşer; ban yoksa liste aynı
  const weapons = v.weapons
    .filter((w) => !inp.ban?.has(w.id))
    .map((w): HandbookRow =>
      w.seen
        ? {
            name: w.name,
            sub: w.only ? w.only.name : null,
            body: w.desc[0] ?? null,
            stat: null,
            dim: false,
          }
        : unseen(w.name),
    );
  const have = (L: HandbookRow[]) => L.filter((r) => !r.dim).length;
  return {
    tabs: {
      staff: staffRows,
      enemies: [{ head: 'Boss' }, ...bosses, { head: 'Düşman' }, ...enemies],
      weapons: inp.recipes
        ? [...weapons, { head: envText('head') }, ...recipes(inp.recipes, inp.ban)]
        : weapons,
      stages: inp.loot?.length
        ? [
            ...stageRows,
            { head: LOOT_HEAD },
            ...inp.loot.map((r): HandbookRow => ({
              name: r.name,
              sub: null,
              body: r.body,
              stat: null,
              dim: false,
            })),
          ]
        : stageRows,
    },
    count: {
      staff: { have: have(staffRows), total: staffRows.length },
      enemies: { have: have(bosses) + have(enemies), total: bosses.length + enemies.length },
      weapons: { have: have(weapons), total: weapons.length },
      stages: { have: have(stageRows), total: stageRows.length },
    },
  };
}

/** Sekme gezinmesi: ±1, uçlarda sarar. */
export function nextTab(t: HandbookTab, dir: number): HandbookTab {
  const n = HANDBOOK_TABS.length,
    i = HANDBOOK_TABS.indexOf(t);
  return HANDBOOK_TABS[((((i < 0 ? 0 : i) + Math.sign(dir)) % n) + n) % n];
}
