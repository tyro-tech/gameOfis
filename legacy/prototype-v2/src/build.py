"""Prototipi tek HTML olarak derler.
Girdi : src/v2-src.html (iskelet + CSS), src/v2-game.js (oyun), ../../sprite-engine/index.html (pixel sprite motoru),
        ../../shared/cutscenes.js (ara sahne çizimleri, Phaser ile ortak)
Çıktı : ../index.html
Kullanım: python3 prototype-v2/src/build.py  (herhangi bir klasörden)
"""
import re, os
here = os.path.dirname(os.path.abspath(__file__))
P = lambda *a: os.path.join(here, *a)
st = open(P('..', '..', 'sprite-engine', 'index.html'), encoding='utf-8').read()
a = st.index('/* ============ PALETTE'); b = st.index('/* ============ GLOBAL TOGGLES')
# sprite-engine'deki 'W' (yürüyüş pozu) oyunun W (genişlik) değişkeniyle çakışır → Wpose
seg = st[a:b].replace('const W=(la,lb,bob)=>({la,lb,bob});', 'const Wpose=(la,lb,bob)=>({la,lb,bob});')
game = open(P('v2-game.js'), encoding='utf-8').read()
# ortak ara sahne modülü (Phaser de import eder): 'export' kelimeleri silinip oyun kodunun başına gömülür
shared = open(P('..', '..', 'shared', 'cutscenes.js'), encoding='utf-8').read()
shared = re.sub(r'^export (?=(function|const))', '', shared, flags=re.M)
shared = re.sub(r'^export \{[^}]*\}\n?', '', shared, flags=re.M)
# oyunun px(g,x,y,w,h,c) yardımcısı motorun px(g,x,y,c,w,h)'siyle çakışır → bx
game = game.replace('function px(g,x,y,w,h,c)', 'function bx(g,x,y,w,h,c)')
game = re.sub(r'(?<![A-Za-z_])px\(g,', 'bx(g,', game)
src = open(P('v2-src.html'), encoding='utf-8').read()
open(P('..', 'index.html'), 'w', encoding='utf-8').write(src.replace('/*PIXEL_CODE*/', seg).replace('/*GAME_CODE*/', shared + '\n' + game))
print('built', P('..', 'index.html'))
