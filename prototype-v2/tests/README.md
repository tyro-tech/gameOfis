# Prototip headless testleri

```bash
cd prototype-v2/tests
npm init -y && npm i -D playwright && npx playwright install chromium
node v2t.js && node v3t.js && node v4t.js && node v5t.js
```

Her biri `ERR []` ile bitmeli. `update(dt)`'yi doğrudan çağırarak oyunu hızlandırılmış simüle eder; ekran görüntülerini bu klasöre yazar.

| Test | Kapsam |
| --- | --- |
| v2t | Prolog, tam gün (Pınar), kısa mesai (Mahmut), akşam ara sahnesi |
| v3t | 5 günlük hafta, twistler, Hafta Sonu dükkânı, satın alma, kart yenileme, kaybetme |
| v4t | Yeni sprite sayfası, tüm yeni silahlar + evrimler, Çan Eğrisi, 17:55 Müdürü (saat durdurma) |
| v5t | Metrobüs eğitimi akışı ve sonrasında run başlangıcı |
