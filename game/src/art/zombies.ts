/**
 * Zombileşmiş beyaz yakalının görünümü: beden, kıyafet, saç, yüz ve eldeki eşya kişiden kişiye değişir (Cenk:
 * "zombiler aynı tip olmasın"). Kadro `art/roster.ts`, çizim `art/enemy-art.ts`.
 */
export interface Look {
  id: string;
  skin?: 'green' | 'gray' | 'teal';
  body?: 'slim' | 'normal' | 'wide';
  top: 'suit' | 'blouse' | 'hoodie' | 'cardigan' | 'polo' | 'vest';
  /** üst [ana, gölge] */
  col: [string, string];
  /** gömlek / iç (takım, hırka, yelek altında) */
  shirt?: string;
  tie?: string;
  bottom?: 'pants' | 'skirt';
  /** alt [ana, gölge] */
  leg?: [string, string];
  hair: 'short' | 'side' | 'bald' | 'long' | 'bun' | 'pony' | 'bob' | 'curly';
  hairC: string;
  /** boyalı saçın koyu dipleri (üst sıra) */
  hairRoot?: string;
  /** başa takılmış güneş gözlüğü */
  shades?: boolean;
  hold?: 'cup' | 'phone' | 'folder' | 'laptop';
  glasses?: boolean;
  headset?: boolean;
  must?: boolean;
  beard?: boolean;
  /** yaka kartı rengi */
  badge?: string;
}
