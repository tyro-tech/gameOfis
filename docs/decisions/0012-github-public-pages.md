# 0012. GitHub'da public repo, oyun GitHub Pages'te
- Durum: Kabul
- Tarih: 2026-11-30 (kayda geçiş 2026-12-01) · Karar veren: Cenk

## Bağlam
ADR 0005 git'i yalnızca yerelde tutuyordu. Cenk oyunu telefonda ve başkalarına link ile oynatmak istedi; yedek de gerekiyordu.

## Karar
Repo `tyro-tech/gameOfis` (Cenk'in kişisel hesabı, public). `main`'e her push'ta `.github/workflows/pages.yml` oyunu derleyip https://tyro-tech.github.io/gameOfis/ adresine yayınlar. Push yalnızca tyro-tech hesabıyla; şirket hesapları asla. Testler CI'da değil yerelde (`npm run check`).

## Sonuçlar
- Repo public: sır, anahtar, kişisel veri commit'lenmez; onay kuyruğu (`docs/production/approvals/`) gitignore'da.
- Birden çok oturum `main`'e push eder: push'tan önce `git fetch` + `origin/main` birleştirme.
