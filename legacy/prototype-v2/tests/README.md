# Prototip headless testleri

```bash
# repo kökünden
npm run setup        # bir kez
npm run proto:test   # veya: npm run proto:test -- v3t --verbose
```

Her biri `ERR []` ile bitmeli. `update(dt)`'yi doğrudan çağırarak oyunu hızlandırılmış simüle eder; ekran görüntülerini bu klasöre yazar.

| Test | Kapsam |
| --- | --- |
| v2t | Prolog, tam gün (Pınar), kısa mesai (Mahmut), akşam ara sahnesi |
| v3t | 5 günlük hafta, twistler, Hafta Sonu dükkânı, satın alma, kart yenileme, kaybetme |
| v4t | Yeni sprite sayfası, tüm yeni silahlar + evrimler, Çan Eğrisi, 17:55 Müdürü (saat durdurma) |
| v5t | Metrobüs eğitimi akışı ve sonrasında run başlangıcı |
