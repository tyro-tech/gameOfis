# OF!İŞ: Plaza Survivors

*Beyaz yaka paça hayatta kal.* — Türk plaza hayatında geçen, Vampire Survivors tarzı mobil roguelite.

| Klasör | Ne |
| --- | --- |
| `prototype-v2/` | Aktif prototip (tek HTML, v2.4). `index.html`'i tarayıcıda aç ve oyna. Kaynak: `src/`, derleme: `python3 prototype-v2/src/build.py` |
| `game/` | Üretim sürümü iskeleti: Phaser 3 + Vite + TypeScript. Kökten `npm run game:dev` |
| `docs/` | GDD, Pixel Artist Brief, mühendislik prensipleri, karar kayıtları (`decisions/`) |
| `sprite-engine/` | Pixel sprite motoru (`index.html`; prototip build'i bunu gömer, tarayıcıda açınca sprite vitrini) |
| `archive/` | Dokunulmayan eski işler: ilk prototip, 9 stil karşılaştırması |
| `scripts/` | Kök araçları (prototip test koşucusu) |

## Başlangıç

```bash
npm run setup   # bir kez (Node 24)
npm run check   # prototip build + testler + Phaser build
```

Geliştirici/AI asistanı için bütün bağlam: **`CLAUDE.md`**.

## v2.4'te neler var

- 2 persona (Ice Latte Pınar, EYT Mahmut), 11 silah + 6 evrim, 6 pasif
- 15+ düşman tipi, 5 boss (Yemekhane Kuyruğu, Çan Eğrisi, AI Ajan Bedo, Genel Müdür, 17:55 Müdürü)
- Sabah prologu, gün içi ara sahneler, akşam kapanışı + 7 twist
- Pazartesi–Cuma gün kuralları, prim, Özlük Hakları dükkânı, Hafta Sonu ekranı
- Oynanabilir metrobüs eğitimi, prosedürel müzik
