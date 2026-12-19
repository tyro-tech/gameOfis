import type Phaser from 'phaser';
import { EVOS } from '../data';
import { quantize } from '../art/palette';

/**
 * 16×16 pixel ikon seti (docs/art/graphics-roadmap.md G2): emoji yerine. Her ikon ASCII harita; harf → renk
 * (ortak `C` + ikonun kendi `pal`'ı). Doku kurulurken 1 px `#15171c` dış çizgi otomatik eklenir ve sonuç
 * OF!İŞ paletine indirilir. Evrim ikonları temel silahın ikonuna altın çerçeve + parıltıyla otomatik üretilir.
 * Doku adı `ic_<id>` (18×18 sanat pikseli); kullanım `iconImage` (tam sayı ölçek), yoksa emoji'ye düşülür.
 */
const C: Record<string, string> = {
  w: '#ffffff',
  l: '#eceef2',
  g: '#b4c0ce',
  d: '#5c6270',
  k: '#2b2a2e',
  y: '#ffd84d',
  Y: '#e3bf55',
  o: '#ffa24d',
  O: '#d48a2a',
  r: '#ff5d73',
  R: '#94405c',
  b: '#8fb8ff',
  B: '#2c3e66',
  n: '#9a6c43',
  N: '#6a4a32',
  c: '#f2c29b',
  s: '#d99b74',
  m: '#5be0a3',
  G: '#3fa66b',
  D: '#2c4439',
  p: '#f09aab',
  P: '#c86a86',
  v: '#b48cff',
  V: '#5c35aa',
  t: '#4fd3ff',
  T: '#86a9cf',
  e: '#e8d8a8',
  E: '#b08a62',
};
type Icon = { rows: string[]; pal?: Record<string, string> };

export const ICONS: Record<string, Icon> = {
  // --- silahlar
  latte: {
    rows: [
      '.......G......',
      '.......G......',
      '....lllGll....',
      '...wwwwwwwww..',
      '....wnnnnnw...',
      '....wnwwnnw...',
      '....wnwwnnw...',
      '....wnnnwwn...',
      '....weeeeew...',
      '....weeeeew...',
      '.....wnnnw....',
      '.....wnnnw....',
      '.....wwwww....',
    ],
  },
  faks: {
    rows: [
      '.....wwwww....',
      '.....wlllw....',
      '.....wlddw....',
      '..ggggggggggg.',
      '.gllllllllllg.',
      '.glkkkgtytglg.',
      '.glkkkglllglg.',
      '.gllllllllllg.',
      '.gddddddddddg.',
      '..gwwwwwwwwg..',
      '..gwddddddwg..',
      '..ggggggggg...',
    ],
  },
  legacy: {
    rows: [
      '...m..mm..m...',
      '..m.mm..mm.m..',
      '.mm..m.m..m.m.',
      '..mmm.mmm.mm..',
      '.m...m...m..m.',
      '..mm.mm.m.mm..',
      '.llllllllllll.',
      '.lggggggggggl.',
      '..lggggggggl..',
      '...llllllll...',
    ],
  },
  hallederiz: {
    rows: [
      '..BB......nn..',
      '.BBbB....nccn.',
      '.BbbBcc.nccss.',
      '..BBccccccss..',
      '...cccscccs...',
      '...ccsccscs...',
      '....cscscs....',
      '.....cccs.....',
      '......cs......',
    ],
  },
  atas: {
    rows: [
      '....gggggg....',
      '...g......g...',
      '...g.gggg.g...',
      '...g.g..g.g...',
      '...g.g..g.g...',
      '...g.g..g.g...',
      '...g.g..g.g...',
      '...g.g....g...',
      '...g.g....g...',
      '...g.gggggg...',
      '...g..........',
      '....ggggggg...',
    ],
    pal: { g: '#b4c0ce' },
  },
  cay: {
    rows: [
      '...wwwwwwww...',
      '...wooooooW...',
      '....woooow....',
      '....woooow....',
      '.....wOOw.....',
      '.....wOOw.....',
      '....wooooW....',
      '...woooooow...',
      '...wOOOOOOw...',
      '..gggggggggg..',
      '...gggggggg...',
    ],
    pal: { W: '#eceef2', o: '#e05a2a', O: '#b8401c' },
  },
  postit: {
    rows: [
      '..yyyyyyyyyy..',
      '..yyyyyyyyyy..',
      '..yykkkkkyyy..',
      '..yyyyyyyyyy..',
      '..yykkkkkkyy..',
      '..yyyyyyyyyy..',
      '..yykkkkyyyy..',
      '..yyyyyyyyYY..',
      '..yyyyyyyYY...',
      '..YYYYYYYY....',
    ],
  },
  kase: {
    rows: [
      '.....NNNN.....',
      '.....NnnN.....',
      '.....NnnN.....',
      '.....NnnN.....',
      '....NNNNNN....',
      '...nnnnnnnn...',
      '..dddddddddd..',
      '..rrrrrrrrrr..',
      '..RRRRRRRRRR..',
      '..............',
      '..r.rr.r.rr.r.',
    ],
  },
  kart: {
    rows: [
      '....b....b....',
      '.....b..b.....',
      '......bb......',
      '....gggggg....',
      '...wwwwwwww...',
      '...wBBBBBBw...',
      '...wwccwwww...',
      '...wcsscwkw...',
      '...wwccwwww...',
      '...wwnnwkkw...',
      '...wwwwwwww...',
      '...wbbbbbbw...',
      '...wwwwwwww...',
    ],
  },
  kartvizit: {
    rows: [
      '..............',
      '.wwwwwwwwwwww.',
      '.wyyywwwwwwww.',
      '.wyyywkkkkkww.',
      '.wwwwwwwwwwww.',
      '.wwwwwddddddw.',
      '.wwwwwddddwww.',
      '.wwwwwwwwwwww.',
      '.lllllllllllw.',
      '..............',
    ],
  },
  excel: {
    rows: [
      '.GGGGGGGGGGGG.',
      '.GwwwwGwwwwwG.',
      '.GGGGGGGGGGGG.',
      '.GwwwlGwwwwlG.',
      '.GGGGGGGGGGGG.',
      '.GwwwlGwmmwlG.',
      '.GGGGGGGGGGGG.',
      '.GwwwlGwwwwlG.',
      '.GGGGGGGGGGGG.',
    ],
  },
  lazer: {
    rows: [
      '......rr......',
      '....rrrrrr....',
      '...rr....rr...',
      '..rr..rr..rr..',
      '..r..rrrr..r..',
      '.rr.rrwwrr.rr.',
      '.rr.rrwwrr.rr.',
      '..r..rrrr..r..',
      '..rr..rr..rr..',
      '...rr....rr...',
      '....rrrrrr....',
      '......rr......',
    ],
  },
  post: {
    rows: [
      '..........y...',
      '.........yy...',
      '..y....yyyy...',
      '.ry..yyyyyy...',
      '.ryyyyyyyyY...',
      '.ryyyyyyyyY...',
      '.ry..yYYYYY...',
      '..y....YYYY...',
      '...NN....YY...',
      '...NN.....Y...',
    ],
  },
  sessiz: {
    rows: [
      'r.....yy......',
      '.r...yyyy.....',
      '..r.yyyyyy....',
      '...ryyyyyy....',
      '...yryyyyy....',
      '...yyryyyy....',
      '..yyyyryyyy...',
      '..YYYYYrYYY...',
      '......yyr.....',
      '.........r....',
    ],
  },
  grup: {
    rows: [
      '..kkkkkk......',
      '..ktttttk.mmm.',
      '..ktwwwtkmmmmm',
      '..ktttttk.mmm.',
      '..ktwwttk.m...',
      '..ktttttk.....',
      '..ktwwwtk.....',
      '..ktttttk.....',
      '..kkkkkkk.....',
      '..kkkgkkk.....',
    ],
  },
  lodos: {
    rows: [
      '.......TTT....',
      '..TTTTT...T...',
      '.........T....',
      '.TTTTTTTTT....',
      '..............',
      '..TTTTTTTTTT..',
      '............T.',
      '....TTTTTTTT..',
      '..............',
      '.TTTTTT.......',
      '.......T......',
      '......T.......',
    ],
  },
  kopya: {
    rows: [
      '.....kkkk.....',
      '....kkkkkk....',
      '....kccccc....',
      '....kkkkkk....',
      '....ccccc.....',
      '...kkkwkkk....',
      '..kkkkwkkkk...',
      '..kkkkrkkkk...',
      '..kk.kkkk.kk..',
      '.....kkkk.....',
      '.....kk.kk....',
    ],
    pal: { k: '#26232c' },
  },
  avuc: {
    rows: [
      '...c.c.c......',
      '...c.c.c.c....',
      '...c.c.c.c....',
      '...ccccccc....',
      '...cccccccc.c.',
      '...ccccccccc..',
      '...cccccccc...',
      '....sccccc....',
      '.....ssss.....',
    ],
  },
  gul: {
    rows: [
      '.....rrrr.....',
      '....rRrrRr....',
      '...rrRRRrrr...',
      '...rRrrrRrr...',
      '....rrRRrr....',
      '.....rrrr.....',
      '.......G......',
      '....GG.G......',
      '.....GGG......',
      '.......G.GG...',
      '.......GGG....',
      '.......G......',
    ],
  },
  // Murat Bey · Tepsi Turu: tabaklı iki çay, tepsinin çevresinde dönüş izi (pasif "tepsi"den ayrı okunsun)
  tepsitur: {
    rows: [
      '.....llllll.....',
      '...ll......ll...',
      '..l..........l..',
      '.l...www.www.lll',
      'l....ooo.ooo..l.',
      'l.....O...O.....',
      'l....ooo.ooo....',
      'l.gggggggggggg..',
      '.l.dddddddddd...',
      '..l.............',
      '...ll...........',
      '.....lll........',
    ],
    pal: { o: '#e05a2a', O: '#b8401c' },
  },
  // --- pasifler
  espresso: {
    rows: [
      '.....l..l.....',
      '......l..l....',
      '.....l..l.....',
      '...wwwwwwww...',
      '...wNNNNNNwww.',
      '...wwwwwwww.w.',
      '...wwwwwwwwww.',
      '...wwwwwwww...',
      '....wwwwww....',
      '..gggggggggg..',
    ],
  },
  ayakkabi: {
    rows: [
      '.....www......',
      '....wwbww.....',
      '....wbwbww....',
      '...wwwwwwwwww.',
      '..wbbwwwwwwww.',
      '..wwwwwwwwwwww',
      '..gggggggggggg',
      '..dddddddddddd',
    ],
  },
  tepsi: {
    rows: [
      '..ww....ww....',
      '..oo....oo....',
      '...o.....o....',
      '..oo....oo....',
      '..oo....oo....',
      'gggggggggggggg',
      '.gYYYYYYYYYYg.',
      '..gggggggggg..',
    ],
    pal: { o: '#e05a2a' },
  },
  linkedin: {
    rows: [
      '......bb......',
      '......bb......',
      '.....g..g.....',
      '....g....g....',
      '.bb.g....g.bb.',
      '.bbg......gbb.',
      '...g......g...',
      '....gggggg....',
      '.....g..g.....',
      '....bb..bb....',
      '....bb..bb....',
    ],
  },
  monitor: {
    rows: [
      '.dddddddddddd.',
      '.dttttttttttd.',
      '.dtwtttttttTd.',
      '.dttttttttTTd.',
      '.dtttttttTTTd.',
      '.dttttttTTTTd.',
      '.dddddddddddd.',
      '......dd......',
      '....dddddd....',
    ],
  },
  terfi: {
    rows: [
      '.........mmmm.',
      '..........mmm.',
      '.........m.mm.',
      '........m...m.',
      '.......m......',
      '..m...m.......',
      '.m.m.m........',
      'm...m.........',
      '..............',
      'gggggggggggggg',
    ],
  },
  // --- dükkân (Özlük Hakları)
  sigorta: {
    rows: [
      '....wwwwww....',
      '....wrrrrw....',
      '.wwwwrrrrwwww.',
      '.wrrrrrrrrrrw.',
      '.wrrrrrrrrrrw.',
      '.wwwwrrrrwwww.',
      '....wrrrrw....',
      '....wwwwww....',
    ],
  },
  yemek: {
    rows: [
      'g.g.g.........',
      'g.g.g...gggg..',
      'ggggg..gwwwwg.',
      '..g...gwlllwwg',
      '..g...gwllllwg',
      '..g...gwllllwg',
      '..g...gwwllwwg',
      '..g....gwwwwg.',
      '..g.....gggg..',
    ],
  },
  yol: {
    rows: [
      '.bbbbbbbbbbbb.',
      '.bttbttbttbtb.',
      '.bttbttbttbtb.',
      '.bbbbbbbbbbbb.',
      '.byyyybbbbbbb.',
      '.bbbbbbbbbbbb.',
      '..kk......kk..',
    ],
  },
  prim: {
    rows: [
      '.....YYYY.....',
      '....YyyyyY....',
      '...YyywyyyY...',
      '...YyyYYyyY...',
      '...YyYyyyyY...',
      '...YyyYYyyY...',
      '...YyyyyYyY...',
      '...YyyYYyyY...',
      '....YyyyyY....',
      '.....YYYY.....',
    ],
  },
  kidem: {
    rows: [
      '...rr....rr...',
      '....rr..rr....',
      '.....rrrr.....',
      '......rr......',
      '.....YYYY.....',
      '....YyyyyY....',
      '...Yyywyyy....',
      '...YyyyyyyY...',
      '....YyyyyY....',
      '.....YYYY.....',
    ],
  },
  // Esnek Kadro (R17, Kıdem ikizi): yana kayan figür + hız çizgileri (hasar "işlemez")
  esnek: {
    rows: [
      '........tt....',
      '........tt....',
      '.......ttt....',
      '.bb...tttt....',
      '......t.tt....',
      '.bbb.....t....',
      '........tt....',
      '.bb....t..t...',
      '......t....t..',
      '.....t......t.',
    ],
  },
  // Başlangıç Zimmeti (R17): zimmet fişi (pano + kıskaç + satırlar)
  zimmet: {
    rows: [
      '.....dddd.....',
      '..nnndggdnnn..',
      '..nwwwwwwwwn..',
      '..nwddddddwn..',
      '..nwwwwwwwwn..',
      '..nwddddwwwn..',
      '..nwwwwwwwwn..',
      '..nwdddddwwn..',
      '..nwwwwwwwwn..',
      '..nnnnnnnnnn..',
    ],
  },
  premium: {
    rows: [
      '......yy......',
      '......yy......',
      '.....yyyy.....',
      'yyyyyywwyyyyyy',
      '.yyyyyyyyyyyY.',
      '...yyyyyyyY...',
      '...yyyyYYYY...',
      '..yyyY..YYYY..',
      '..yY......YY..',
    ],
  },
  reroll: {
    rows: [
      '....mmmmm.....',
      '..mm.....m....',
      '.m........m.m.',
      '.m.........mm.',
      '.m........mmm.',
      '..............',
      '.mmm........m.',
      '.mm.........m.',
      '.m.m........m.',
      '.....m.....mm.',
      '......mmmmm...',
    ],
  },
  rapor: {
    rows: [
      '......ll......',
      '.....lggl.....',
      '.....lgwl.....',
      '.....lgwl.....',
      '.....lrwl.....',
      '.....lrwl.....',
      '.....lrrl.....',
      '....lrrrrl....',
      '....lrrrrl....',
      '.....lrrl.....',
      '......ll......',
    ],
  },
  // --- arayüz
  folder: {
    rows: [
      '.EEEEE........',
      'EeeeeeEEEEEEE.',
      'EeeeeeeeeeeeE.',
      'EeeeeeeeeeeeE.',
      'EeeeeeeeeeeeE.',
      'EeeerrrrreeeE.',
      'EeeeeeeeeeeeE.',
      'EeeeeeeeeeeeE.',
      'EEEEEEEEEEEEE.',
    ],
  },
  gear: {
    rows: [
      '.....gg.......',
      '..g..gg..g....',
      '...gggggg.....',
      '...gg..gg.....',
      '.gggg..gggg...',
      '...gg..gg.....',
      '...gggggg.....',
      '..g..gg..g....',
      '.....gg.......',
    ],
  },
  // T14 lobi ÇIKIŞ: kapı + yeşil çıkış oku (acil çıkış tabelası rengi)
  cikis: {
    rows: [
      '.gggggggg.....',
      '.gnnnnnng.....',
      '.gnNNNNng.....',
      '.gnNnnNng..m..',
      '.gnNnnNng..mm.',
      '.gnnnnnngmmmmm',
      '.gnnnnyng..mm.',
      '.gnNNNNng..m..',
      '.gnNnnNng.....',
      '.gnNnnNng.....',
      '.gnnnnnng.....',
      '.gggggggg.....',
    ],
  },
  // R21 Günün Vakası satırı (başlık): takvim yaprağı, sarı başlık, kırmızı gün
  takvim: {
    rows: [
      '...g....g...',
      '.yygyyyygyy.',
      '.yyyyyyyyyy.',
      '.wwwwwwwwww.',
      '.wdwdwdwdww.',
      '.wwwwwwwwww.',
      '.wdwdwrrdww.',
      '.wwwwwrrwww.',
      '.wdwdwdwdww.',
      '.wwwwwwwwww.',
    ],
  },
  ses: {
    rows: [
      '.....g......',
      '....gg..w...',
      '.gggggg..w..',
      '.gggggg..w..',
      '.gggggg..w..',
      '....gg..w...',
      '.....g......',
    ],
  },
  titresim: {
    rows: ['..kkkkk...', 'w.ktttk.w.', '..ktttk...', 'w.ktttk.w.', '..ktttk...', 'w.ktttk.w.', '..kkgkk...'],
  },
  // --- takaslı kartlar (Faz 2 R8; T29: emoji yerine)
  // --- S3 Mülakat pasifleri (kodla, pixelkit kuralı: 1 px dış çizgi dokuda otomatik)
  adet: {
    rows: [
      '......gggggggg',
      '......gllllllg',
      '...ggggggggglg',
      '...gwwwwwwwglg',
      'ggggggggggwglg',
      'gwwwwwwwwgwglg',
      'gwddddddwgwglg',
      'gwwwwwwwwgwggg',
      'gwddddwwwgwg..',
      'gwwwwwwwwggg..',
      'gwddddddwg....',
      'gwwwwwwwwg....',
      'gggggggggg....',
    ],
  },
  azamican: {
    rows: [
      '..RRR...RRR...',
      '.RrrrR.RrrrR..',
      'RrwrrrRrrrrrR.',
      'RrwrrrrrrrrrR.',
      'RrrrrrrrrrrrR.',
      '.RrrrrrrrrrR..',
      '..RrrrrrrrR.y.',
      '...RrrrrrR.yyy',
      '....RrrrR...y.',
      '.....RrR......',
      '......R.......',
    ],
  },
  sure: {
    rows: [
      'NNNNNNNNNNN',
      '.NnnnnnnnN.',
      '.gllllllg..',
      '..gyyyyg...',
      '...gyyg....',
      '....gg.....',
      '...glyg....',
      '..glyyyg...',
      '.glyyyyyg..',
      '.NnnnnnnnN.',
      'NNNNNNNNNNN',
    ],
  },
  mermihizi: {
    rows: [
      '.........k....',
      '.........kk...',
      'tt..gggggklk..',
      '....glllllllk.',
      'ttt.glllllllk.',
      '....gggggklk..',
      'tt.......kk...',
      '.........k....',
    ],
  },
  zirh: {
    rows: [
      '.BBBBBBBBBB.',
      'BbbbbbbbbbbB',
      'BbwbbbbbbbbB',
      'BbwbbTTbbbbB',
      'BbbbbTTbbbbB',
      'BbbTTTTTTbbB',
      '.BbbbTTbbbB.',
      '.BbbbTTbbbB.',
      '..BbbbbbbB..',
      '...BbbbbB...',
      '....BBBB....',
    ],
  },
  sans: {
    rows: [
      '...DD..DD....',
      '..DmmDDmmD...',
      '..DmmmmmmD...',
      'DDDDmmmmDDDD.',
      'DmmmmDDmmmmD.',
      'DmmmmDDmmmmD.',
      'DDDDmmmmDDDD.',
      '..DmmmmmmD...',
      '..DmmDDmmD...',
      '...DD.GD.....',
      '......G......',
      '.....G.......',
    ],
  },
  mesai: {
    rows: [
      '.rr........rr.',
      'rrr.gggggg.rrr',
      'rr.gwwwwwwg.rr',
      '..gwwwwkwwwg..',
      '.gwwwwwkwwwwg.',
      '.gwwwwwkwwwwg.',
      '.gwwwwwkkkwwg.',
      '.gwwwwwwwwwwg.',
      '.gwwwwwwwwwwg.',
      '..gwwwwwwwwg..',
      '...gwwwwwwg...',
      '..g.gggggg.g..',
      '.g..........g.',
    ],
  },
  acikkapi: {
    rows: [
      'NNNNNNNNNN....',
      'NyyyyyyyyNEE..',
      'NyyyyyyyyNEEE.',
      'NyyyyyyyyNEEEE',
      'NyyyyyyyyNEEEE',
      'NyyyyyyyyNEEEE',
      'NyyyyyyyyNEkEE',
      'NyyyyyyyyNEEEE',
      'NyyyyyyyyNEEEE',
      'NyyyyyyyyNEEEE',
      'NyyyyyyyyNEEE.',
      'NyyyyyyyyNEE..',
      'NNNNNNNNNN....',
    ],
    pal: { y: '#fff1a8' },
  },
  multitask: {
    rows: [
      'bbbbbbbbb.....',
      'bwwwwwwwb.....',
      'bwdddddwb.....',
      'bwwwwwwwb.....',
      'bwddddyyyyyyyy',
      'bwwwwwywwwwwwy',
      'bbbbbbywddddwy',
      '......ywwwwwwy',
      '......ywdddwwy',
      '......ywwwwwwy',
      '......ywddddwy',
      '......ywwwwwwy',
      '......yyyyyyyy',
    ],
  },
  odak: {
    rows: [
      '....dddddd....',
      '...dd....dd...',
      '..dd......dd..',
      '.dd........dd.',
      '.d..........d.',
      '.d..........d.',
      'vvv........vvv',
      'vVvv......vvVv',
      'vVvv......vvVv',
      'vVvv......vvVv',
      'vvv........vvv',
    ],
  },
  kosu: {
    rows: [
      '..........kk..',
      '.........kkcc.',
      '.........cccc.',
      '..........cc..',
      '......bbbbb...',
      '.....bbbbbbbc.',
      'gg..cbbbbb....',
      '.....bbbbb....',
      'ggg...BBBBB...',
      '......BB..BB..',
      '.gg..BB....BB.',
      '....BB.....ww.',
      '...ww.........',
    ],
  },
  // --- dükkân: Faz 2 (T29: emoji yerine)
  kapsam: {
    rows: [
      '....rrrrrr....',
      '..rrrrrrrrrr..',
      '.rrrwwwwwrrrr.',
      '.rrwwwwwrrrrr.',
      'rrwwwwwrrrwwrr',
      'rrwwwwrrrwwwrr',
      'rrwwwrrrwwwwrr',
      'rrwwrrrwwwwwrr',
      'rrwrrrwwwwwwrr',
      '.rrrrrwwwwwrr.',
      '.rrrrwwwwwrrr.',
      '..rrrrrrrrrr..',
      '....rrrrrr....',
    ],
  },
  atla: {
    rows: [
      '..............',
      '.m.....m....kk',
      '.mm....mm...kk',
      '.mmm...mmm..kk',
      '.mmmm..mmmm.kk',
      '.mmmmm.mmmmmkk',
      '.mmmm..mmmm.kk',
      '.mmm...mmm..kk',
      '.mm....mm...kk',
      '.m.....m....kk',
    ],
  },
  // --- iyileştirme kartları
  simit: {
    rows: [
      '....OOOOOO....',
      '...OooooooO...',
      '..OowooowoOO..',
      '.OooO....OooO.',
      '.OowO....OoO..',
      '.OooO....OowO.',
      '..OoooowooO...',
      '...OoowoooO...',
      '....OOOOOO....',
    ],
    pal: { o: '#d48a2a', O: '#9a6c43', w: '#eadfc4' },
  },
  izin: {
    rows: [
      '...rrwwrrww...',
      '..rrwwrrwwrr..',
      '.rrwwrrwwrrww.',
      '......n.......',
      '......n.....y.',
      '......n....yyy',
      '......n.....y.',
      'eeeeeeneeeeeee',
      'EEEEEEEEEEEEEE',
    ],
  },
};

/** Ölçek: 18 px'lik dokuyu `size` hedefine en yakın tam sayıyla büyüt. */
export const ICON_PX = 18;

function draw(rows: string[], pal: Record<string, string>) {
  const W = ICON_PX,
    H = ICON_PX,
    cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d')!,
    w = Math.max(...rows.map((r) => r.length)),
    ox = Math.floor((W - w) / 2),
    oy = Math.floor((H - rows.length) / 2);
  const solid = (x: number, y: number) => {
    const r = rows[y - oy];
    return !!r && x - ox >= 0 && x - ox < r.length && r[x - ox] !== '.' && r[x - ox] !== ' ';
  };
  // 1 px dış çizgi
  g.fillStyle = '#15171c';
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)))
        g.fillRect(x, y, 1, 1);
  rows.forEach((r, y) =>
    [...r].forEach((ch, x) => {
      if (ch === '.' || ch === ' ') return;
      g.fillStyle = pal[ch] ?? C[ch] ?? '#ff00ff';
      g.fillRect(ox + x, oy + y, 1, 1);
    }),
  );
  return cv;
}
/**
 * İkonun görünür kutusu (dış çizgi dahil), 18×18 doku pikselinde. Saf (tuval yok): `draw` ile aynı yerleşim. ASCII
 * haritalar sağda boşluk taşıyabilir (dişli 14 geniş, görünür 10); düğmede ikonu bu kutunun merkezinden ortala.
 */
export function iconBounds(id: string): { x: number; y: number; w: number; h: number } {
  const rows = ICONS[id]?.rows ?? [],
    w = Math.max(0, ...rows.map((r) => r.length)),
    ox = Math.floor((ICON_PX - w) / 2),
    oy = Math.floor((ICON_PX - rows.length) / 2);
  let x0 = ICON_PX,
    y0 = ICON_PX,
    x1 = -1,
    y1 = -1;
  rows.forEach((r, y) =>
    [...r].forEach((ch, x) => {
      if (ch === '.' || ch === ' ') return;
      x0 = Math.min(x0, ox + x);
      x1 = Math.max(x1, ox + x);
      y0 = Math.min(y0, oy + y);
      y1 = Math.max(y1, oy + y);
    }),
  );
  if (x1 < 0) return { x: 0, y: 0, w: ICON_PX, h: ICON_PX };
  // 1 px dış çizgi her yönde (dokunun kenarında kırpılır)
  x0 = Math.max(0, x0 - 1);
  y0 = Math.max(0, y0 - 1);
  x1 = Math.min(ICON_PX - 1, x1 + 1);
  y1 = Math.min(ICON_PX - 1, y1 + 1);
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
/** Evrim: altın dış çizgi + sağ üstte parıltı. */
function evolve(base: HTMLCanvasElement) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = ICON_PX;
  const g = cv.getContext('2d')!;
  g.drawImage(base, 0, 0);
  const d = g.getImageData(0, 0, ICON_PX, ICON_PX);
  for (let i = 0; i < d.data.length; i += 4)
    if (d.data[i + 3] && d.data[i] === 0x15 && d.data[i + 1] === 0x17 && d.data[i + 2] === 0x1c) {
      d.data[i] = 0xff;
      d.data[i + 1] = 0xa2;
      d.data[i + 2] = 0x4d;
    }
  g.putImageData(d, 0, 0);
  g.fillStyle = '#ffffff';
  for (const [x, y] of [
    [15, 0],
    [15, 1],
    [15, 2],
    [14, 1],
    [16, 1],
  ])
    g.fillRect(x, y, 1, 1);
  return cv;
}

/** Bütün ikonların tuvalleri (18×18, palete indirilmiş; evrimler dahil). Katalog ve araçlar da kullanır. */
export function iconCanvases() {
  const made: Record<string, HTMLCanvasElement> = {};
  for (const [id, ic] of Object.entries(ICONS)) {
    const cv = draw(ic.rows, { ...C, ...(ic.pal ?? {}) });
    const g = cv.getContext('2d')!,
      im = g.getImageData(0, 0, ICON_PX, ICON_PX);
    quantize(im.data);
    g.putImageData(im, 0, 0);
    made[id] = cv;
  }
  // evrimler: temel silahın ikonu, altın çerçeve
  for (const v of EVOS) if (made[v.w] && !made[v.to]) made[v.to] = evolve(made[v.w]);
  return made;
}
/** Tüm ikon dokularını kur (BootScene). */
export function buildIcons(scene: Phaser.Scene) {
  for (const [id, cv] of Object.entries(iconCanvases()))
    if (!scene.textures.exists(`ic_${id}`)) scene.textures.addCanvas(`ic_${id}`, cv);
}
export const hasIcon = (scene: Phaser.Scene, id: string) => scene.textures.exists(`ic_${id}`);
/** Pixel ikon (tam sayı ölçek, `px` CSS pikseline en yakın), yoksa emoji metni. */
export function iconImage(
  scene: Phaser.Scene,
  id: string,
  x: number,
  y: number,
  px: number,
  emoji = '',
): Phaser.GameObjects.Image | Phaser.GameObjects.Text {
  if (hasIcon(scene, id))
    return scene.add.image(x, y, `ic_${id}`).setScale(Math.max(1, Math.round(px / ICON_PX)));
  return scene.add.text(x, y, emoji, { fontSize: `${Math.round(px * 0.8)}px` }).setOrigin(0.5);
}
