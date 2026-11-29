# 0010. Prototip donduruldu; JSON + Phaser tek kaynak
- Durum: Kabul
- Tarih: 2026-11-29 · Karar veren: Cenk ("prototipin dondurulması… bunları yapalım")

## Bağlam
Port 8 dilimde bitti (ADR 0003'ün öngördüğü an). Cenk artık prototipi değil, telefonda Phaser sürümünü oynuyor; yeni içerik (boss cut-in'i, büstler, Performans Müdürü) zaten önce Phaser'da yapıldı. İki kaynak tutmak her değişiklikte prototip → build → export → biçim düzeltme turu demek; yeni mekanikler (ofis böcekleri, diyalog etkileşimleri) prototipte hiç olmayacak.

## Karar
- `prototype-v2/` bu commit'te (v2.5: Performans Müdürü dahil) donar. Değiştirilmez; referans ve karşılaştırma için kalır. Testleri (`proto:test`) bozulmadıkça `npm run check`'te kalır, gereksiz yük olursa çıkarılır.
- **Oyun verisinin kaynağı `game/src/data/*.json`.** Metin ve denge değişiklikleri doğrudan bu dosyalarda yapılır (elle düzenlenir); tipler `game/src/data/index.ts`.
- `npm run game:export` artık yalnızca **atlası** (`game/public/assets/sprites.png/json`) yazar; veri tablolarını ezmez. Veriyi de yazmak (bilerek, prototipten geri dönmek için) `--data` bayrağıyla mümkün.
- Yeni görseller: oyunda kodla çizilir (`game/src/ui/pixelkit.ts`, ör. `bossArt.ts`) ya da pixel artist atlası ile gelir; aynı kare adı varsa artist çizimi öncelikli.
- Mizah kuralları değişmez: yeni satır önce Cenk'e önerilir (`/gameOffice-satir`), onaydan sonra JSON'a yazılır.

## Sonuçlar
- Tek kaynak, tek yer: içerik değişikliği bir dosya düzenlemesi ve `npm run check`.
- Prototipteki eski satırlar ve sayılar artık Phaser'la ayrışabilir; bu beklenen bir durum.
- ADR 0003'ün yerini alır.
