# 0005. Git yalnızca yerel
- Durum: Yerini aldı: 0012
- Tarih: 2026-11-29 · Karar veren: Cenk

## Bağlam
Repo yeni kuruldu. Şimdilik uzak sunucuya (GitHub vb.) ihtiyaç yok.

## Karar
Git yalnızca bu makinede. Remote, push, GitHub repo'su veya GitHub Actions kurulmaz. `.claude/settings.json` `git push`, `git remote add`, `gh repo create`'i engeller. Kalite kontrolleri yerelde çalışır (`npm run check`, pre-commit hook).

## Sonuçlar
- Yedek yok: klasör yalnızca bu Mac'te. Yedekleme (Time Machine, harici disk veya ileride private remote) ayrıca düşünülmeli.
- Remote'a geçilirse bu ADR'nin yerini yeni bir ADR alır.
