// Persona görünüm güncellemeleri (2026-11-29, Cenk). Prototip ve sprite motoru dondu (ADR 0010); bu yüzden
// yeni görünüm burada: export-from-prototype.mjs prototip sayfasını açtıktan sonra `patchLooks`'u sayfada
// çalıştırır, İbo ve Serkan'ın çizim fonksiyonlarını değiştirip karelerini (FR) yeniden kurar. Kare adları ve
// animasyonlar aynı kalır; yalnızca görünüm değişir. Pixel artist aynı adlarla atlas verirse bu atlanır.
//
//  - Gedikli İbo: kapüşon yerine mavi gömlek (yaka, düğme), sinek kaydı traş (sakal yok), kısa saç.
//    Gözlük, kulaklık ve koltuk altındaki laptop kalıyor.
//  - Hallederiz Serkan: siyah saç, hafif sakal; kafadaki güneş gözlüğü yerine gözünde kalın çerçeveli gözlük; telefon büyük, parlak ekranlı,
//    ceketten ayrı; cepte kartvizit.
//  - İbrahim (~40): kısa saç, şakaklarda kır, gözlük yok; açık mavi gömlek + açık kahve ceket; laptop; sneaker.
//  - EYT Mahmut: uzun kollu kum rengi gömlek (ceket/yelek yok), kilolu + göbek, kirli sakal (bıyık yok), saç önde;
//    katlı gazete öndeki elde, göbekten ayrı; kahve deri loafer.
//  - Ice Latte Pınar: kahverengi, kalın, kürklü kışlık bot (marka adı yok); ice latte belirgin: 4×6 şeffaf
//    plastik bardak, kapak, yeşil pipet, espresso/buz/süt katmanı; kol gövdeye yakın, bardak kıyafete değmez.
//    Omuz çantası ön omuzda: kayış göğüsten çapraz, çanta ön kalçada.
//
// Bu fonksiyon tarayıcıda, prototipin global kapsamında çalışır (C, DEF, build, line, blob, leg oradan).
// Saldırıda bardak fırlatılır (silahın kendisi): bırakma karesinden sonra elde bardak yok, prototipteki gibi.
/* global C, DEF, build, line, blob, leg */

export function patchLooks() {
  C.snk = '#3b3f4a';
  C.snkS = '#2c2f38';
  C.snkSole = '#e6e8ec';
  C.hpD = '#8b909b';
  C.screenH = '#d8f0ff';
  C.stub2 = '#8a6656'; // kirli sakal (tenin koyu tonu)
  C.stubL = '#b48c76';
  C.ijk = '#b08a62'; // İbrahim: açık kahve ceket
  C.ijkS = '#8a6a48';
  C.ijkH = '#c9a47a';
  C.ishirtL = '#bcd6f0'; // açık mavi gömlek
  C.gray = '#8a8480';
  C.msh = '#d6c8a6'; // Mahmut: uzun kollu kum rengi gömlek
  C.mshS = '#b2a383';
  C.mshH = '#e8ddc2';
  C.mbtn = '#8a7c60';
  C.sk = '#17151c'; // Serkan: siyah saç
  C.skH = '#3b3646';
  C.skS = '#2a2630';
  C.loafer = '#6a4026';
  C.loaferH = '#9a6a44';
  C.loaferS = '#4e2e1a';

  /** Sneaker: koyu gri gövde, beyaz taban, burunda beyaz nokta. */
  function sneaker(b, x, y, lift, jeans, body) {
    const h = 5 - lift;
    b.r(x, y, 3, h, jeans);
    b.r(x, y + h, 4, 1, body);
    b.s(x + 3, y + h, C.snkSole);
    b.r(x, y + h + 1, 5, 1, C.snkSole);
  }
  /** Deri loafer: kahve, ışık alan üst, burun öne, koyu taban. */
  function loafer(b, x, y, lift, trou, body) {
    const h = 4 - lift;
    b.r(x, y, 3, h, trou);
    b.r(x, y + h, 5, 1, body);
    b.s(x + 1, y + h, C.loaferH);
    b.r(x, y + h + 1, 5, 1, C.dark);
  }

  C.ishirt = '#7fa6d4';
  C.ishirtS = '#5b82b0';
  C.ishirtH = '#a9c6e8';
  C.frame = '#1f1c24';

  DEF.ibo.draw = function ibo(b, p) {
    const y = p.bob || 0,
      lean = p.lean || 0;
    sneaker(b, 13 + p.lb[0], 25, p.lb[1], C.jeansS, C.snkS);
    sneaker(b, 17 + p.la[0], 25, p.la[1], C.jeans, C.snk);
    // açık kahve ceket (önü açık) + içte açık mavi gömlek, yaka, revers, cep
    b.r(11 + lean, 15 + y, 11, 10, C.ijk);
    b.r(11 + lean, 15 + y, 1, 10, C.ijkS);
    b.r(21 + lean, 16 + y, 1, 8, C.ijkS);
    b.r(12 + lean, 15 + y, 2, 1, C.ijkH);
    b.r(15 + lean, 15 + y, 3, 9, C.ishirtL);
    b.s(15 + lean, 15 + y, C.white);
    b.s(17 + lean, 15 + y, C.white);
    b.s(16 + lean, 17 + y, C.ishirtS);
    b.s(16 + lean, 19 + y, C.ishirtS);
    b.s(16 + lean, 21 + y, C.ishirtS);
    b.r(14 + lean, 16 + y, 1, 3, C.ijkS);
    b.r(18 + lean, 16 + y, 1, 3, C.ijkS);
    b.r(12 + lean, 20 + y, 2, 1, C.ijkS);
    b.r(11 + lean, 24 + y, 11, 1, C.ijkS);
    const a = p.arms || 'hold';
    if (a === 'hold') {
      line(b, 19 + lean, 16 + y, 21 + lean, 21 + y, C.ijk, 2);
      b.r(19 + lean, 19 + y, 8, 2, C.lap);
      b.r(19 + lean, 21 + y, 8, 1, C.lapS);
      b.s(25 + lean, 19 + y, C.code);
      b.r(21 + lean, 22 + y, 2, 2, C.skin);
    } else if (a === 'type') {
      line(b, 19 + lean, 16 + y, 22 + lean, 19 + y, C.ijk, 2);
      b.r(21 + lean, 20 + y, 10, 1, C.lapS);
      b.r(29 + lean, 12 + y, 2, 9, C.lap);
      b.r(29 + lean, 13 + y, 1, 7, p.glow ? C.code : C.scrD);
      b.r(22 + lean, 19 + y, 2, 1, C.skin);
      if (p.glow) {
        b.s(32 + lean, 13 + y, C.code);
        b.s(33 + lean, 15 + y, C.code);
        b.s(32 + lean, 17 + y, C.code);
      }
    }
    // baş: ~40 yaş, kısa saç, şakaklarda hafif kır; gözlük yok, traşlı
    const hx = 11 + lean,
      hy = 3 + y;
    blob(b, hx, hy, 11, 12, C.skin);
    b.r(hx + 2, hy + 11, 7, 1, C.skinS);
    blob(b, hx, hy - 1, 11, 3, C.ihair);
    b.r(hx, hy, 2, 3, C.ihair);
    b.r(hx + 3, hy - 1, 3, 1, C.ihairH);
    b.s(hx + 1, hy + 2, C.gray);
    b.s(hx, hy + 2, C.gray);
    b.r(hx + 3, hy + 5, 2, 2, C.skinS); // kulak
    b.r(hx + 4, hy + 4, 2, 1, C.ihair); // kaşlar
    b.r(hx + 7, hy + 4, 3, 1, C.ihair);
    b.s(hx + 5, hy + 6, C.dark); // gözler
    b.s(hx + 8, hy + 6, C.dark);
    b.r(hx + 10, hy + 6, 1, 2, C.skinS); // burun
    b.s(hx + 10, hy + 9, C.skinS);
    if (p.mouthO) b.r(hx + 8, hy + 9, 2, 1, C.mouth);
    else b.r(hx + 8, hy + 9, 2, 1, C.lip);
  };

  DEF.serkan.draw = function serkan(b, p) {
    const y = p.bob || 0,
      lean = p.lean || 0;
    leg(b, 13 + p.lb[0], 24, p.lb[1], C.navyS, C.shoe, C.sole);
    leg(b, 16 + p.la[0], 24, p.la[1], C.navy, C.shoe, C.sole);
    // arka kol
    const sw = p.sw || 0;
    line(b, 12 + lean, 16 + y, 11 + lean + sw, 22 + y, C.navyS, 2);
    b.r(10 + lean + sw, 23 + y, 2, 2, C.skin);
    // ceket açık, beyaz tişört
    b.r(12 + lean, 15 + y, 8, 9, C.navy);
    b.r(12 + lean, 15 + y, 1, 9, C.navyS);
    b.r(15 + lean, 15 + y, 2, 8, C.white);
    b.s(14 + lean, 15 + y, C.white);
    b.s(17 + lean, 15 + y, C.white);
    b.r(12 + lean, 23 + y, 8, 1, C.navyS);
    b.r(17 + lean, 17 + y, 2, 1, C.card); // cepte kartvizit
    const a = p.arms || 'phone';
    if (a === 'phone') {
      // telefon: ceketten 1 px ayrı, parlak ekran (sol üstte yansıma), el altta tutar
      line(b, 18 + lean, 16 + y, 21 + lean, 18 + y, C.navy, 2);
      b.s(20 + lean, 19 + y, C.watch);
      b.r(22 + lean, 11 + y, 3, 7, C.phone);
      b.r(22 + lean, 12 + y, 2, 4, C.screen);
      b.s(22 + lean, 12 + y, C.screenH);
      b.r(21 + lean, 17 + y, 2, 2, C.skin);
    } else if (a === 'wind') {
      line(b, 18 + lean, 16 + y, 14 + lean, 11 + y, C.navy, 2);
      b.r(13 + lean, 9 + y, 2, 2, C.skin);
      b.r(10 + lean, 7 + y, 4, 3, C.card);
    } else if (a === 'flick') {
      line(b, 18 + lean, 16 + y, 24 + lean, 14 + y, C.navy, 2);
      b.r(25 + lean, 13 + y, 2, 2, C.skin);
      b.s(24 + lean, 15 + y, C.watch);
      b.s(28 + lean, 12 + y, C.spark);
      b.s(29 + lean, 14 + y, C.spark);
    } else if (a === 'follow') {
      line(b, 18 + lean, 16 + y, 23 + lean, 19 + y, C.navy, 2);
      b.r(24 + lean, 19 + y, 2, 2, C.skin);
    }
    // baş: jöleli kabarık siyah saç
    const hx = 11 + lean,
      hy = 4 + y;
    blob(b, hx, hy, 11, 11, C.skin);
    b.r(hx + 2, hy + 10, 7, 1, C.skinS);
    blob(b, hx, hy - 1, 11, 3, C.sk);
    b.r(hx, hy, 2, 4, C.sk);
    b.r(hx + 1, hy + 2, 2, 3, C.skS);
    b.r(hx + 5, hy - 3, 6, 3, C.sk);
    b.r(hx + 6, hy - 4, 4, 1, C.sk);
    b.r(hx + 6, hy - 3, 3, 1, C.skH);
    b.r(hx + 3, hy + 5, 2, 2, C.skinS);
    b.r(hx + 7, hy + 3, 3, 1, C.sk);
    b.s(hx + 5, hy + 3, C.sk);
    // kalın çerçeveli gözlük: üst çerçeve, camlar, köprü, sap kulağa
    b.r(hx + 4, hy + 4, 7, 1, C.frame);
    b.r(hx + 4, hy + 5, 3, 2, C.glass);
    b.r(hx + 8, hy + 5, 3, 2, C.glass);
    b.s(hx + 7, hy + 5, C.frame);
    b.r(hx + 2, hy + 5, 2, 1, C.frame);
    b.s(hx + 5, hy + 6, C.dark);
    b.s(hx + 9, hy + 6, C.dark);
    b.s(hx + 10, hy + 7, C.skinS);
    // hafif sakal: çene hattında seyrek kirli sakal (tenin koyu tonu, dama), favori
    for (let i = 0; i < 6; i++) b.s(hx + 5 + i, hy + 9, i % 2 ? C.stubL : C.stub2);
    b.s(hx + 4, hy + 8, C.stub2);
    b.s(hx + 10, hy + 8, C.stubL);
    b.s(hx + 2, hy + 5, C.stub2);
    b.s(hx + 2, hy + 6, C.stubL);
    if (p.mouthO) b.r(hx + 7, hy + 8, 2, 1, C.mouth);
    else {
      b.r(hx + 7, hy + 8, 2, 1, C.lip);
      b.s(hx + 9, hy + 7, C.lip);
    } // yan gülüş
  };

  // --- Ice Latte Pınar: kürklü kışlık bot + belirgin ice latte (2026-11-29, Cenk; marka adı yok) ---
  C.boot = '#7a4a2a';
  C.bootS = '#5c3520';
  C.fur = '#ecdcbc';
  C.furS = '#cdb892';
  C.bsole = '#3a2516';
  C.plastic = '#cfe6f7';
  C.plasticH = '#ffffff';
  C.lid = '#f4f8ff';
  C.espresso = '#7e4a2a';
  C.latte = '#b8835a';
  C.milkL = '#f1e6d0';
  C.ice = '#e6f6ff';
  C.strap = '#8a6a44';

  /** Kalın, kürklü kışlık bot: kot paça, krem kürk kenar, koyu kahve gövde (burun öne), düz kalın taban. */
  function bootLeg(b, x, y, lift, jeans, boot, fur) {
    const h = 6 - lift;
    b.r(x, y, 3, Math.max(0, h - 3), jeans);
    b.r(x, y + h - 3, 4, 1, fur);
    b.r(x, y + h - 2, 4, 1, boot);
    b.r(x, y + h - 1, 5, 1, boot);
    b.r(x, y + h, 5, 1, boot);
    b.r(x, y + h + 1, 5, 1, C.bsole);
  }
  /**
   * Ice latte, sol üst köşesi (x, y): 4×6 şeffaf plastik bardak, kapak + kıvrık yeşil pipet.
   * Kenarlar şeffaf plastik (sol üst parlak), içte üstte espresso, ortada karışım + buz, altta süt.
   */
  function latte(b, x, y) {
    b.s(x + 3, y - 4, C.straw);
    b.s(x + 2, y - 3, C.straw);
    b.s(x + 2, y - 2, C.straw);
    b.r(x, y - 1, 4, 1, C.lid);
    b.r(x, y, 4, 6, C.plastic);
    b.r(x + 1, y, 2, 1, C.espresso);
    b.r(x + 1, y + 1, 2, 1, C.espresso);
    b.r(x + 1, y + 2, 2, 1, C.latte);
    b.s(x + 1, y + 2, C.ice);
    b.r(x + 1, y + 3, 2, 2, C.milkL);
    b.s(x, y, C.plasticH);
    b.s(x, y + 1, C.plasticH);
  }

  DEF.pinar.draw = function pinar(b, p) {
    const y = p.bob || 0,
      lean = p.lean || 0;
    bootLeg(b, 13 + p.lb[0], 24, p.lb[1], C.jeansS, C.bootS, C.furS);
    bootLeg(b, 16 + p.la[0], 24, p.la[1], C.jeans, C.boot, C.fur);
    // arka kol gövdeye yakın, latte elde doğal duruşta; bardak kıyafete değmez (arada dış çizgi)
    const ba = p.back || 'hold';
    const sx = 12 + lean,
      sy = 16 + y;
    if (ba === 'hold' || ba === 'swing') {
      const hx = 9 + lean + (p.sw || 0),
        hy = 22 + y;
      line(b, sx, sy, hx + 1, hy - 1, C.blazerS, 2);
      b.r(hx, hy, 2, 2, C.skin);
      if (p.cup !== false) latte(b, hx - 4, hy - 2);
    } else if (ba === 'wind') {
      line(b, sx, sy, 9 + lean, 11 + y, C.blazerS, 2);
      b.r(8 + lean, 9 + y, 2, 2, C.skin);
      latte(b, 4 + lean, 5 + y);
    } else if (ba === 'wind2') {
      line(b, sx, sy, 8 + lean, 10 + y, C.blazerS, 2);
      b.r(7 + lean, 8 + y, 2, 2, C.skin);
      latte(b, 3 + lean, 4 + y);
    } else if (ba === 'release') {
      line(b, sx, sy, 21, 8 + y, C.blazerS, 2);
      b.r(22, 7 + y, 2, 2, C.skin);
    } else if (ba === 'follow') {
      line(b, sx, sy, 22, 17 + y, C.blazerS, 2);
      b.r(23, 17 + y, 2, 2, C.skin);
    }
    // gövde
    b.r(12 + lean, 15 + y, 8, 9, C.blazer);
    b.r(12 + lean, 15 + y, 1, 9, C.blazerS);
    b.r(15 + lean, 15 + y, 2, 4, C.top);
    b.s(15 + lean, 19 + y, C.top);
    b.r(12 + lean, 23 + y, 8, 1, C.blazerS);
    // omuz çantası: kayış arka omuzdan göğse çapraz, çanta ön kalçada (gövdenin dışına taşar)
    line(b, 13 + lean, 15 + y, 18 + lean, 19 + y, C.strap, 1);
    b.r(18 + lean, 19 + y, 5, 5, C.tote);
    b.r(18 + lean, 19 + y, 5, 1, C.toteS);
    b.r(18 + lean, 19 + y, 1, 5, C.toteS);
    b.s(20 + lean, 21 + y, C.blue);
    b.s(21 + lean, 22 + y, C.blue);
    b.s(22 + lean, 21 + y, C.blue);
    // ön kol: telefon yüzde
    if (p.front !== 'down') {
      line(b, 18 + lean, 16 + y, 19 + lean, 18 + y, C.blazer, 2);
      b.r(20 + lean, 16 + y, 2, 2, C.skin);
      b.r(21 + lean, 11 + y, 2, 6, C.heartH);
      b.s(22 + lean, 12 + y, C.dark);
    } else {
      line(b, 18 + lean, 16 + y, 19 + lean, 21 + y, C.blazer, 2);
      b.r(19 + lean, 22 + y, 2, 2, C.skin);
    }
    // baş
    const hx = 11 + lean,
      hy = 4 + y + (p.headDy || 0);
    b.r(hx - 1, hy - 4, 4, 4, C.hair);
    b.r(hx, hy - 5, 2, 1, C.hair);
    b.s(hx + 2, hy - 1, C.tie);
    b.s(hx + 2, hy, C.tie);
    blob(b, hx, hy, 11, 11, C.skin);
    b.r(hx + 2, hy + 10, 7, 1, C.skinS);
    blob(b, hx, hy - 1, 11, 4, C.hair);
    b.r(hx, hy, 3, 9, C.hair);
    b.r(hx + 6, hy + 2, 5, 2, C.hair);
    b.r(hx + 3, hy - 1, 4, 1, C.hairH);
    b.r(hx + 3, hy + 5, 2, 2, C.skinS);
    b.s(hx + 3, hy + 7, C.pod);
    const look = p.look ? 1 : 0;
    b.r(hx + 8, hy + 5 + look, 1, 2 - look, C.dark);
    b.s(hx + 9, hy + 4 + look, C.dark);
    b.r(hx + 5, hy + 5 + look, 1, 2 - look, C.dark);
    b.s(hx + 9, hy + 7, C.blush);
    b.s(hx + 8, hy + 8, C.lip);
    b.s(hx + 10, hy + 6, C.skinS);
    if (p.mouthO) b.r(hx + 8, hy + 8, 2, 2, C.mouth);
  };

  // --- EYT Mahmut: uzun kollu kum rengi gömlek (ceket/yelek yok), kilolu + göbek, kirli sakal (bıyık yok),
  //     saç önde (kâkül alna iner); gazete öndeki elde gövdeden ayrı, deri loafer ---
  DEF.mahmut.draw = function mahmut(b, p) {
    const y = p.bob || 0,
      sway = p.sway || 0;
    // yürürken arkada: rulo gazete + tespih
    if (p.arms === 'behind') {
      b.r(8 + sway, 19 + y, 3, 5, C.paper);
      b.s(9 + sway, 21 + y, C.print);
      const bx = 9 + sway + (p.bead || 0);
      for (let i = 0; i < 5; i++) b.s(bx + (i % 2 ? 1 : 0), 24 + y + i, i % 2 ? C.beadH : C.bead);
    }
    loafer(b, 13 + p.lb[0], 26, p.lb[1], C.trouS, C.loaferS);
    loafer(b, 17 + p.la[0], 26, p.la[1], C.trou, C.loafer);
    // gövde: geniş, öne çıkan yuvarlak göbek; düğmeler gerili, yaka, cepte kalem, kemer
    b.r(11 + sway, 15 + y, 11, 11, C.msh);
    b.r(22 + sway, 17 + y, 2, 8, C.msh);
    b.r(24 + sway, 18 + y, 1, 6, C.msh);
    b.r(25 + sway, 19 + y, 1, 4, C.msh);
    b.r(11 + sway, 15 + y, 1, 11, C.mshS);
    b.r(23 + sway, 23 + y, 2, 1, C.mshS);
    b.r(24 + sway, 22 + y, 1, 1, C.mshS);
    b.r(12 + sway, 15 + y, 3, 1, C.mshH);
    b.s(23 + sway, 19 + y, C.mshH);
    b.s(19 + sway, 15 + y, C.white);
    b.s(21 + sway, 15 + y, C.white);
    b.s(20 + sway, 17 + y, C.mbtn);
    b.s(21 + sway, 19 + y, C.mbtn);
    b.s(22 + sway, 21 + y, C.mbtn);
    b.s(22 + sway, 23 + y, C.mbtn);
    b.r(14 + sway, 17 + y, 3, 2, C.mshS); // cep
    b.s(15 + sway, 16 + y, '#3a6fb0'); // kalem
    b.r(11 + sway, 25 + y, 14, 1, C.dark); // kemer
    const a = p.arms || 'paper';
    if (a === 'paper') {
      line(b, 19 + sway, 16 + y, 23 + sway, 21 + y, C.msh, 2);
      b.r(27 + sway, 17 + y, 4, 8, C.paper);
      b.r(27 + sway, 17 + y, 1, 8, C.paperS);
      b.r(28 + sway, 18 + y, 3, 1, C.dark);
      b.r(28 + sway, 20 + y, 3, 1, C.print);
      b.r(28 + sway, 22 + y, 2, 1, C.print);
      b.s(30 + sway, 23 + y, C.print);
      b.r(25 + sway, 20 + y, 2, 2, C.skin);
    } else if (a === 'behind') b.r(17 + sway, 16 + y, 2, 3, C.mshS);
    else if (a === 'up') {
      line(b, 19, 16 + y, 20, 10 + y, C.msh, 2);
      b.r(20, 8 + y, 2, 2, C.skin);
      line(b, 21, 9 + y, 18, 1 + y, C.paper, 2);
      b.s(19, 4 + y, C.print);
    } else if (a === 'wind') {
      line(b, 18, 16 + y, 15, 9 + y, C.msh, 2);
      b.r(14, 7 + y, 2, 2, C.skin);
      line(b, 14, 8 + y, 7, 3 + y, C.paper, 2);
      b.s(10, 5 + y, C.print);
    } else if (a === 'swing') {
      for (let t = -1.5; t <= 0.9; t += 0.05)
        for (const r of [12, 13, 14]) {
          if (r === 14 && (t < -1.1 || t > 0.6)) continue;
          b.s(Math.round(18 + Math.cos(t) * r), Math.round(15 + Math.sin(t) * r), t > 0 ? C.white : C.smear);
        }
      line(b, 19, 16 + y, 24, 15 + y, C.msh, 2);
      b.r(25, 14 + y, 2, 2, C.skin);
      line(b, 26, 15 + y, 34, 15 + y, C.paper, 2);
      b.s(30, 15 + y, C.print);
    } else if (a === 'hit') {
      line(b, 19, 16 + y, 24, 20 + y, C.msh, 2);
      b.r(25, 20 + y, 2, 2, C.skin);
      line(b, 26, 21 + y, 33, 26 + y, C.paper, 2);
      b.s(29, 23 + y, C.print);
      b.s(35, 24 + y, C.spark);
      b.s(36, 22 + y, C.spark);
      b.s(34, 28 + y, C.spark);
      b.s(37, 26 + y, C.spark);
    } else if (a === 'follow') {
      line(b, 19, 16 + y, 22, 22 + y, C.msh, 2);
      b.r(22, 23 + y, 2, 2, C.skin);
      line(b, 22, 25 + y, 28, 28 + y, C.paper, 2);
    }
    // baş: dolgun yüz, saç çizgisi önde (alçak, alnı kısa), kirli sakal, bıyık yok
    const hx = 11 + sway,
      hy = 3 + y;
    blob(b, hx, hy, 11, 12, C.skin);
    b.r(hx + 1, hy + 10, 9, 2, C.skin); // dolgun çene
    b.r(hx + 2, hy + 11, 7, 1, C.skinS);
    blob(b, hx, hy - 1, 11, 4, C.mh);
    b.r(hx, hy, 3, 8, C.mh);
    b.r(hx + 3, hy - 1, 4, 1, C.mhH);
    b.r(hx + 3, hy + 6, 2, 2, C.skinS); // kulak
    b.r(hx + 7, hy + 4, 3, 1, C.mh); // kaşlar
    b.r(hx + 4, hy + 4, 2, 1, C.mh);
    b.s(hx + 8, hy + 6, C.dark);
    b.s(hx + 5, hy + 6, C.dark);
    b.r(hx + 10, hy + 6, 2, 3, C.skin); // burun
    b.s(hx + 11, hy + 8, C.skinS);
    // kirli sakal: yanak altı ve çene, seyrek
    for (let i = 0; i < 7; i++) b.s(hx + 4 + i, hy + 10, i % 2 ? C.stubL : C.stub2);
    for (let i = 0; i < 5; i++) b.s(hx + 3 + i * 2, hy + 11, C.stub2);
    b.s(hx + 3, hy + 9, C.stub2);
    b.s(hx + 4, hy + 8, C.stubL);
    if (p.yell) b.r(hx + 8, hy + 9, 2, 1, C.mouth);
    else b.r(hx + 8, hy + 9, 2, 1, C.lip);
  };

  build('mahmut');
  build('ibo');
  build('serkan');
  build('pinar');
  return ['mahmut', 'ibo', 'serkan', 'pinar'];
}
