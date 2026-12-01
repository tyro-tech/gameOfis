import { DIALOG, ED, type EnemyDef } from '../data';
import BUGS_ from '../data/bugs.json';

/**
 * Ofis böceklerinin veri tipleri (docs/design/office-bugs.md §6): sayılar `ed.json` böcek kayıtlarında, adlar /
 * kodeks künyesi / yüzen yazılar / konuşma tablosu `data/bugs.json` (ekip onayı 2026-12-01). Ortak `data/index.ts`
 * dışında tutulur: yalnız böcek sistemi okur.
 */
export interface BugDef extends EnemyDef {
  /** aynı anda sahada en çok */
  cap?: number;
  /** doğuş: oyun saati `at`'ten sonra, ağırlık `w`; hafta 1 / hafta 2+ izinli gün kuralları (yoksa her gün) */
  spawn?: { at: number; w: number; w1?: string[]; w2?: string[] };
  /** hamamböceği: diriliş canı oranı, "Kadro güvencesi" parlama süresi (sn) */
  revive?: number;
  guard?: number;
  /** Fitne fısıltısı: her `every` sn, `r` px içindeki düşman `t` sn ÖFKELİ (hız/temas çarpanı), en çok `max` */
  fitneT?: { every: number; r: number; t: number; max: number; spd: number; dmg: number; fade: number };
  /** Fitne laf sokması: `r` px, `cd` sn bekleme, `t` sn Moral bozuk (silah bekleme ×cdMul), cevap şansı/süresi */
  lafCd?: { cd: number; r: number; t: number; cdMul: number; reply: number; replyT: number };
  /** Ticket Kenan: yapışık `t` sn sonra Eskalasyon; hasar/sn yapışan başına `dps` → `esk` */
  eskT?: { t: number; dps: number; esk: number };
  /** Onay Salih: "ONAY BEKLİYOR" izi ömrü `t`, bırakma aralığı `drop`, mühür yarıçapı `r` */
  sealT?: { t: number; drop: number; r: number };
  /** CC Sinanlar: sürü boyu, sürüler arası sn, TÜMÜNE YANITLA süresi / hız çarpanı, zikzak genliği */
  swarm?: { n: number; gap: number; rush: number; mul: number; zig: number };
}
export const BED = ED as Record<string, BugDef>;

export type BugFloat = 'ofkeli' | 'laf' | 'moral' | 'onay' | 'replyall' | 'kafasi' | 'oncelik' | 'kadro';
export interface BugText {
  names: Record<string, string>;
  codex: Record<string, { name: string; tur: string; line: string }>;
  float: Record<BugFloat, string>;
  talk: { shared: number; chance: Record<string, number>; cd: Record<string, number> };
}
export const BUGTXT = BUGS_ as unknown as BugText;

/** dialog.json böcek ekleri: laf yiyince kahramanın cevabı (persona → satırlar) */
export const REPLY_FITNE =
  (DIALOG as unknown as { reply_fitne?: Record<string, string[]> }).reply_fitne ?? {};
/** böcek tipleri (ed.json `bug` alanı olanlar) */
export const BUG_IDS = Object.keys(ED).filter((k) => ED[k].bug);
