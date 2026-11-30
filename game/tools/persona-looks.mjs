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
/* global C, DEF, build, line, blob, leg, SP, walkLegs, Buf, toCanvas */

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

  C.wire = '#6a6878';
  C.wireS = '#4a4756';
  C.glint = '#d6ecff';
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
    // ince metal çerçeveli gözlük (Cenk 2026-11-30): 1 px gri çerçeve, dolgusuz cam, camda parlama, sap kulağa
    b.r(hx + 4, hy + 5, 3, 1, C.wire);
    b.r(hx + 8, hy + 5, 3, 1, C.wire);
    b.s(hx + 7, hy + 5, C.wireS);
    b.s(hx + 4, hy + 6, C.wire);
    b.s(hx + 10, hy + 6, C.wire);
    b.r(hx + 2, hy + 5, 2, 1, C.wireS);
    b.s(hx + 6, hy + 6, C.glint);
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
   * Ice latte, sol üst köşesi (x, y): 5×7 şeffaf plastik bardak (altı daralır), kubbe kapak + yeşil pipet.
   * Kenarlar şeffaf plastik (sol üst parlak); içte üstte koyu espresso, ortada karamel karışım + buz, altta süt.
   * Cenk 2026-11-30: "latte belli olmuyor" → 4×6'dan büyüdü, katmanlar daha kontrastlı, kol dışarı açıldı.
   */
  function latte(b, x, y) {
    b.s(x + 3, y - 5, C.straw);
    b.s(x + 3, y - 4, C.straw);
    b.s(x + 2, y - 3, C.straw);
    b.r(x + 1, y - 2, 3, 1, C.lid);
    b.r(x, y - 1, 5, 1, C.lid);
    b.r(x, y, 5, 6, C.plastic);
    b.r(x + 1, y + 6, 3, 1, C.plastic);
    b.r(x + 1, y, 3, 2, C.espresso);
    b.r(x + 1, y + 2, 3, 2, C.latte);
    b.s(x + 2, y + 2, C.ice);
    b.s(x + 1, y + 3, C.ice);
    b.r(x + 1, y + 4, 3, 2, C.milkL);
    b.s(x, y, C.plasticH);
    b.s(x, y + 1, C.plasticH);
    b.s(x, y + 2, C.plasticH);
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
      // kol gövdeden açık (dirsek dışarı), el bel hizasında: bardak gövdenin önünde değil yanında, zeminle çevrili
      const hx = 7 + lean + (p.sw || 0),
        hy = 19 + y;
      line(b, sx, sy, hx + 1, hy - 1, C.blazerS, 2);
      if (p.cup !== false) latte(b, hx - 4, hy - 3);
      b.r(hx, hy, 2, 2, C.skin);
    } else if (ba === 'wind') {
      line(b, sx, sy, 9 + lean, 11 + y, C.blazerS, 2);
      latte(b, 4 + lean, 6 + y);
      b.r(8 + lean, 9 + y, 2, 2, C.skin);
    } else if (ba === 'wind2') {
      line(b, sx, sy, 8 + lean, 10 + y, C.blazerS, 2);
      latte(b, 3 + lean, 5 + y);
      b.r(7 + lean, 8 + y, 2, 2, C.skin);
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

  // --- Özel düşmanlar + Murat Bey: prototipteki ortak pers() çizimi, ince işçilikle ---
  // El eşyası büyük ve gövdeden 1 px ayrı (arada dış çizgi), ayakkabı ışık alır, kravatta düğüm.
  function shoeLeg(b, x, y, lift, col, shoe) {
    const h = 5 - lift;
    b.r(x, y, 3, h, col);
    b.r(x, y + h, 4, 1, shoe);
    b.s(x + 1, y + h, shoe === '#000' || shoe === C.dark ? '#4a4752' : '#ffffff');
    b.r(x, y + h + 1, 4, 1, C.dark);
  }
  /** ince belli çay bardağı tabağıyla: sol üst köşe (x, y), 3×4 + tabak */
  function tulip(b, x, y) {
    b.r(x, y, 3, 1, '#f4d7c4');
    b.r(x, y + 1, 3, 1, '#c0392b');
    b.s(x, y + 1, '#ff9a7a');
    b.s(x + 1, y + 2, '#a93226');
    b.r(x, y + 3, 3, 1, '#c0392b');
    b.r(x - 1, y + 4, 5, 1, '#f7f7f2');
  }
  function pers(b, p, o) {
    const y = p.bob || 0;
    shoeLeg(b, 13 + p.lb[0], 25, p.lb[1], o.pantsS || o.pants, o.shoe);
    shoeLeg(b, 17 + p.la[0], 25, p.la[1], o.pants, o.shoe);
    line(b, 13, 17 + y, 12, 23 + y, o.jacketS, 2);
    b.r(11, 24 + y, 2, 2, o.skin);
    b.r(12, 16 + y, 8, 9, o.jacket);
    b.r(12, 16 + y, 1, 9, o.jacketS);
    b.r(19, 17 + y, 1, 7, o.jacketS);
    if (o.shirt) b.r(15, 16 + y, 2, 3, o.shirt);
    if (o.tie) {
      b.r(15, 17 + y, 2, 5, o.tie);
      b.s(15, 17 + y, o.tieK || o.jacketS);
    }
    if (o.belly) {
      // göbek: ceket önde ve yanda taşar (kebapçı usta)
      b.r(19, 18 + y, 3, 7, o.jacket);
      b.r(22, 19 + y, 1, 5, o.jacketS);
      b.r(10, 18 + y, 2, 7, o.jacket);
      b.r(10, 19 + y, 1, 5, o.jacketS);
      b.r(13, 25 + y, 8, 1, o.jacketS);
    }
    if (o.scarf) b.r(14, 16 + y, 5, 1, o.scarf); // boyun mendili
    if (o.apron) {
      b.r(13, 19 + y, 7, 6, '#f4f1ea');
      b.s(13, 18 + y, '#f4f1ea');
      b.s(19, 18 + y, '#f4f1ea');
      b.r(14, 22 + y, 3, 1, '#d8d2c4'); // cep
    }
    const h = o.hold;
    if (h === 'tray') {
      // tepsi gövdeden ayrı, üstünde iki ince belli çay bardağı
      line(b, 18, 17 + y, 21, 21 + y, o.jacket, 2);
      b.r(21, 21 + y, 11, 1, '#c9ced8');
      b.r(21, 22 + y, 11, 1, '#8a909c');
      tulip(b, 23, 16 + y);
      tulip(b, 28, 16 + y);
      b.r(22, 23 + y, 2, 2, o.skin);
    } else if (h === 'note') {
      line(b, 18, 17 + y, 21, 20 + y, o.jacket, 2);
      b.r(22, 14 + y, 5, 5, '#ffd84d');
      b.r(23, 15 + y, 3, 1, '#8a6d00');
      b.r(23, 17 + y, 2, 1, '#8a6d00');
      b.s(26, 18 + y, '#d9b12a'); // kıvrık köşe
      b.r(21, 20 + y, 2, 2, o.skin);
    } else if (h === 'phone') {
      line(b, 18, 17 + y, 20, 12 + y, o.jacket, 2);
      b.r(19, 7 + y, 3, 6, '#111');
      b.r(19, 8 + y, 2, 3, '#4fd3ff');
      b.s(19, 8 + y, '#d8f0ff');
      b.r(20, 12 + y, 2, 2, o.skin);
    } else if (h === 'mug') {
      line(b, 18, 17 + y, 21, 21 + y, o.jacket, 2);
      b.r(22, 17 + y, 4, 5, '#f4f1ea');
      b.r(22, 19 + y, 4, 1, '#c0392b');
      b.s(26, 18 + y, '#f4f1ea');
      b.s(26, 20 + y, '#f4f1ea');
      b.s(27, 19 + y, '#f4f1ea');
      b.s(23, 15 + y, '#d8dde5'); // buhar
      b.s(24, 14 + y, '#d8dde5');
      b.s(23, 13 + y, '#eef1f5');
      b.r(21, 21 + y, 2, 2, o.skin);
    } else if (h === 'bulb') {
      line(b, 18, 17 + y, 22, 10 + y, o.jacket, 2);
      blob(b, 22, 1 + y, 6, 6, '#ffe14d');
      b.s(23, 2 + y, '#fffbe0');
      b.s(24, 2 + y, '#fffbe0');
      b.r(23, 7 + y, 4, 1, '#9aa6b8');
      b.r(23, 8 + y, 4, 1, '#6c7688');
      for (const [gx, gy] of [
        [21, 2],
        [28, 3],
        [25, -1],
        [20, 5],
        [29, 6],
      ])
        b.s(gx, gy + y, '#fff3a0'); // ışık
      b.r(22, 9 + y, 2, 2, o.skin);
    } else if (h === 'env') {
      line(b, 18, 17 + y, 21, 20 + y, o.jacket, 2);
      b.r(22, 15 + y, 7, 5, '#f7f7f2');
      line(b, 22, 15 + y, 25, 17 + y, '#c9c9c9');
      line(b, 28, 15 + y, 25, 17 + y, '#c9c9c9');
      b.s(24, 18 + y, '#e23a5a'); // kalp mühür
      b.s(26, 18 + y, '#e23a5a');
      b.s(25, 19 + y, '#e23a5a');
      b.s(25, 18 + y, '#ff7d8e');
      b.r(21, 20 + y, 2, 2, o.skin);
    } else if (h === 'knife') {
      // havaya kalkmış uzun döner bıçağı: geniş çelik, parlak ağız, ahşap sap
      // baştan ayrı dursun diye sağda ve yukarıda
      line(b, 19, 17 + y, 24, 13 + y, o.jacket, 2);
      b.r(26, 1 + y, 3, 10, '#b2b6c1');
      b.r(26, 1 + y, 1, 10, '#e4e7ee');
      b.s(28, 1 + y, '#7a7e8a');
      b.r(26, 11 + y, 3, 3, '#4a2a12');
      b.s(27, 12 + y, '#d4b060');
      b.r(24, 12 + y, 2, 2, o.skin);
    } else if (h === 'laptop') {
      line(b, 18, 17 + y, 21, 21 + y, o.jacket, 2);
      b.r(20, 21 + y, 10, 1, '#9aa6b8');
      b.r(22, 14 + y, 7, 7, '#3a3f52');
      b.r(23, 15 + y, 5, 5, '#6fc2ff');
      b.s(23, 15 + y, '#fff');
      b.r(24, 17 + y, 3, 1, '#ff5d73'); // kırmızı alarm
      b.r(20, 22 + y, 2, 1, o.skin);
    } else {
      line(b, 18, 17 + y, 19, 23 + y, o.jacket, 2);
      b.r(19, 24 + y, 2, 2, o.skin);
    }
    const hx = 11,
      hy = 4 + y;
    blob(b, hx, hy, 11, 11, o.skin);
    b.r(hx + 2, hy + 10, 7, 1, o.skinS);
    if (o.hair === 'kep') {
      // beyaz aşçı kepi (kısa, düz üstlü)
      b.r(hx, hy - 3, 11, 4, '#f4f1ea');
      b.r(hx + 1, hy - 4, 9, 1, '#f4f1ea');
      b.r(hx, hy, 11, 1, '#c9c9c9');
    } else if (o.hair === 'net') {
      blob(b, hx, hy - 1, 11, 4, '#f4f1ea');
      b.s(hx + 3, hy, '#c9c9c9');
      b.s(hx + 6, hy, '#c9c9c9');
      b.s(hx + 8, hy + 1, '#c9c9c9');
    } else if (o.hair === 'bald') {
      b.r(hx, hy + 2, 2, 4, o.hairC);
      b.s(hx + 3, hy + 1, '#fff3e0');
      b.s(hx + 4, hy, '#fff3e0');
    } else {
      blob(b, hx, hy - 1, 11, 4, o.hairC);
      b.r(hx, hy, 3, 5, o.hairC);
      if (o.hairH) b.r(hx + 3, hy - 1, 4, 1, o.hairH);
      if (o.temple) {
        b.s(hx + 1, hy + 2, o.temple);
        b.s(hx, hy + 3, o.temple);
        b.s(hx + 1, hy + 4, o.temple);
      }
      if (o.hair === 'bun') blob(b, hx - 1, hy - 4, 5, 5, o.hairC);
      if (o.hair === 'slick') b.r(hx + 2, hy - 1, 8, 1, '#5a3a2a');
    }
    b.r(hx + 3, hy + 5, 2, 2, o.skinS);
    if (o.eyes === 'shades') {
      b.r(hx + 5, hy + 4, 6, 2, '#0b0b0d');
      b.s(hx + 5, hy + 4, '#4a4f62'); // parıltı
    } else if (o.eyes === 'glasses') {
      b.r(hx + 4, hy + 4, 7, 1, '#1b1724');
      b.s(hx + 5, hy + 5, C.dark);
      b.s(hx + 8, hy + 5, C.dark);
      b.s(hx + 4, hy + 5, '#1b1724');
      b.s(hx + 7, hy + 5, '#1b1724');
    } else if (o.eyes === 'zombie') {
      b.r(hx + 7, hy + 4, 3, 3, C.eyeW);
      b.s(hx + 8, hy + 5, C.pupil);
      b.r(hx + 5, hy + 4, 2, 2, C.eyeW);
    } else {
      b.r(hx + 7, hy + 3, 3, 1, o.brow || o.hairC || C.dark); // kaşlar
      b.s(hx + 8, hy + 5, C.dark);
      b.s(hx + 5, hy + 5, C.dark);
    }
    if (o.cheek) b.s(hx + 9, hy + 6, o.cheek);
    if (o.mustBig) {
      // gür pos bıyık: 6 px, iki sıra, uçları sarkık; ağız altta küçük
      b.r(hx + 5, hy + 7, 6, 2, o.mustBig);
      b.s(hx + 5, hy + 9, o.mustBig);
      b.s(hx + 10, hy + 9, o.mustBig);
      b.r(hx + 7, hy + 9, 2, 1, C.mouth);
    } else {
      if (o.must) b.r(hx + 7, hy + 7, 4, 1, o.must);
      if (o.smile) b.r(hx + 7, hy + 8, 3, 1, C.lip);
      else b.r(hx + 7, hy + 8, 2, 1, C.mouth);
    }
  }
  function rebuild(key, o) {
    SP[key] = walkLegs.map((w) => {
      const b = new Buf();
      pers(b, { la: w[0], lb: w[1], bob: w[2] }, o);
      b.outline(C.ol);
      return { n: toCanvas(b), w: toCanvas(b, 'white'), k: toCanvas(b, 'black'), big: 1 };
    });
  }
  // Murat Bey (45, "abim"): koyu saç, şakaklarda kır, gür koyu bıyık, önlük, tepside ince belli bardaklar
  rebuild('murat', {
    skin: C.skin,
    skinS: C.skinS,
    jacket: '#2c3e6b',
    jacketS: '#223055',
    pants: '#2a2f3a',
    shoe: C.dark,
    apron: 1,
    hold: 'tray',
    hairC: '#2e2c33',
    hairH: '#4a4752',
    temple: '#a8a8b0',
    must: '#2a2a30',
    smile: 1,
  });
  rebuild('gm', {
    skin: '#e2b08c',
    skinS: '#c4916d',
    jacket: '#141418',
    jacketS: '#0a0a0c',
    shirt: '#fff',
    tie: '#e6b422',
    tieK: '#b8891a',
    pants: '#141418',
    shoe: '#000',
    hairC: '#d4d4d4',
    hairH: '#ffffff',
    eyes: 'shades',
  });
  rebuild('dakika', {
    skin: C.skin,
    skinS: C.skinS,
    jacket: '#2f8f83',
    jacketS: '#226b62',
    shirt: '#fff',
    pants: '#3a3f4a',
    shoe: C.dark,
    hold: 'note',
    hairC: '#6b3f2a',
    hairH: '#8a5a3e',
    smile: 1,
  });
  // Yemekhane Kuyruğu'nun başı: kebapçı usta (Cenk 2026-11-30): şişko, pos bıyıklı amca, elinde döner bıçağı
  rebuild('kuyruk', {
    skin: '#e2a27a',
    skinS: '#c07e5a',
    jacket: '#f4f1ea',
    jacketS: '#c9c9c9',
    pants: '#3a3f4a',
    shoe: C.dark,
    hold: 'knife',
    hair: 'kep',
    belly: 1,
    scarf: '#d63a52',
    mustBig: '#241d26',
    cheek: '#e8846a',
    brow: '#241d26',
  });
  rebuild('guard', {
    skin: '#e2b08c',
    skinS: '#c4916d',
    jacket: '#1f2a44',
    jacketS: '#151d30',
    shirt: '#a9c6e8',
    pants: '#1f2a44',
    shoe: '#000',
    hairC: '#1d1a22',
    must: '#1d1a22',
  });
  rebuild('torpilli', {
    skin: '#f0c39e',
    skinS: '#d9a27a',
    jacket: '#6b4fb8',
    jacketS: '#523b94',
    shirt: '#fff',
    tie: '#e6b422',
    tieK: '#b8891a',
    pants: '#3a2d66',
    shoe: '#000',
    hold: 'phone',
    hairC: '#2a1a12',
    hair: 'slick',
    eyes: 'shades',
    smile: 1,
  });
  rebuild('kidemli', {
    skin: C.zskin,
    skinS: C.zskinS,
    jacket: '#7a5a3a',
    jacketS: '#5e4329',
    shirt: '#e9e4d6',
    pants: '#4a4a52',
    shoe: C.dark,
    hold: 'mug',
    hairC: '#c9c9cf',
    eyes: 'glasses',
    must: '#9a9aa2',
  });
  rebuild('fikir', {
    skin: C.skin,
    skinS: C.skinS,
    jacket: '#2f8f5a',
    jacketS: '#226b43',
    shirt: '#fff',
    pants: '#2a2f3a',
    shoe: C.dark,
    hold: 'bulb',
    hairC: '#d48a2a',
    eyes: 'zombie',
    smile: 1,
  });
  rebuild('hediye', {
    skin: C.skin,
    skinS: C.skinS,
    jacket: '#e07aa8',
    jacketS: '#b85e88',
    shirt: '#fff',
    pants: '#3a3346',
    shoe: '#7a2a4a',
    hold: 'env',
    hairC: '#6b3f2a',
    hair: 'bun',
    smile: 1,
  });
  rebuild('m55', {
    skin: '#e2b08c',
    skinS: '#c4916d',
    jacket: '#e9eef7',
    jacketS: '#c3ccd9',
    tie: '#c0392b',
    tieK: '#8e2a20',
    pants: '#2a2f3a',
    shoe: '#000',
    hold: 'laptop',
    hairC: '#3a3a42',
    hair: 'bald',
    must: '#3a3a42',
  });

  // --- Yalaka: alkışlayan eller gövdeden ayrı ve büyük, alkış kıvılcımı; kalp gözde parıltı, sırıtış;
  //     mor takımda yaka, altın düğme, pembe cep mendili, kravat düğümü; jöle parlaması, parlak ayakkabı ---
  DEF.yalaka.draw = function yalaka(b, p) {
    const y = p.bob || 0,
      bow = p.bow || 0,
      by = Math.floor(bow / 2);
    for (const [x, lift, col] of [
      [13 + p.lb[0], p.lb[1], C.ysuitS],
      [17 + p.la[0], p.la[1], C.ysuit],
    ]) {
      leg(b, x, 25, lift, col, C.blk, C.blkH, 5);
      b.s(x + 1, 25 + 5 - lift, '#8a87a0'); // ayakkabı parlaması
    }
    const ty = 16 + y + by;
    b.r(12 + bow, ty, 8, 9, C.ysuit);
    b.r(12 + bow, ty, 1, 9, C.ysuitS);
    b.r(15 + bow, ty, 2, 3, C.white);
    b.r(15 + bow, ty + 1, 2, 5, C.ytie);
    b.r(15 + bow, ty + 1, 2, 1, '#c99a12'); // kravat düğümü
    b.r(14 + bow, ty, 1, 3, C.ysuitS); // yaka
    b.r(17 + bow, ty, 1, 3, C.ysuitS);
    b.s(18 + bow, ty + 2, '#ff4f8b'); // cep mendili
    b.s(14 + bow, ty + 5, C.ytie); // altın düğmeler
    b.s(14 + bow, ty + 7, C.ytie);
    // eller: göğsün önünde, gövdeden 1 px açıkta
    const c = p.clap || 0,
      cy = 19 + y + by;
    line(b, 18 + bow, 17 + y, 21 + bow, cy, C.ysuit, 2);
    if (c === 0) {
      b.r(23 + bow, cy - 2, 2, 4, C.skin);
      b.r(27 + bow, cy - 2, 2, 4, C.skinS);
    } else {
      b.r(23 + bow, cy - 2, 2, 4, C.skin);
      b.r(25 + bow, cy - 2, 2, 4, C.skinS);
      // alkış kıvılcımı: artı yıldız + noktalar
      const sx = 26 + bow,
        sy = cy - 6;
      b.s(sx, sy - 1, C.spark);
      b.s(sx - 1, sy, C.spark);
      b.s(sx + 1, sy, C.spark);
      b.s(sx, sy + 1, C.spark);
      b.s(sx, sy, '#ffffff');
      b.s(sx + 3, sy + 2, C.spark);
      b.s(sx - 3, sy + 1, C.spark);
    }
    const hx = 11 + bow * 2,
      hy = 4 + y + bow;
    blob(b, hx, hy, 11, 11, C.skin);
    b.r(hx + 2, hy + 10, 7, 1, C.skinS);
    blob(b, hx, hy - 1, 11, 4, C.yhair);
    b.r(hx, hy, 2, 7, C.yhair);
    b.r(hx + 3, hy, 5, 1, C.yhairH);
    b.s(hx + 4, hy - 1, '#8a88b8'); // jöle parlaması
    b.r(hx + 9, hy + 1, 2, 1, C.yhair);
    b.r(hx + 3, hy + 5, 2, 2, C.skinS);
    for (const ex of [hx + 4, hx + 8]) {
      b.s(ex, hy + 4, C.heart);
      b.s(ex + 2, hy + 4, C.heart);
      b.r(ex, hy + 5, 3, 1, C.heart);
      b.s(ex + 1, hy + 6, C.heart);
      b.s(ex, hy + 4, C.heartH);
    }
    b.r(hx + 6, hy + 8, 4, 1, C.teeth);
    b.r(hx + 6, hy + 9, 4, 1, C.lip);
    b.s(hx + 10, hy + 7, C.blush);
    b.s(hx + 5, hy + 7, C.blush);
  };

  // --- AI Ajan Bedo: insansı asistan robot (Cenk 2026-11-30). Kask gibi baş, göz şeritli vizör, kulak ışıkları,
  //     beyaz-gümüş gövde, göğüste konuşma balonu amblemi (kimliği), kurumsal mavi kravat, ince kollar, imleç eller,
  //     süzülen alt gövde + itici ışık, yükleme halkası. Öfkede kırmızı vizör, pembe gövde, bozulma çizgileri. ---
  /* global mk */
  const bedoH = (b, f, angry) => {
    const y = [0, 1, 1, 0][f],
      body = angry ? '#ffd6de' : '#eeeaff',
      sh = angry ? '#f09aab' : '#c9c1f5',
      dk = angry ? '#c4677a' : '#9a92d6',
      hi = '#ffffff',
      eye = angry ? '#ff2d55' : '#2fd0ff',
      soft = angry ? '#ff8fa3' : '#9be8ff',
      visor = angry ? '#2a0f18' : '#1b1d3a',
      dim = angry ? '#7a2a3a' : '#7c76b0';
    // yükleme halkası (bir segment yanar, döner)
    const ring = [
      [0, -2],
      [2, -1],
      [2, 1],
      [0, 2],
      [-2, 1],
      [-2, -1],
    ];
    ring.forEach(([dx, dy], i) => b.s(20 + dx, 3 + dy + y, i === f % 6 || i === (f + 3) % 6 ? eye : dim));
    // baş: kask (gövdeye göre küçük, insansı oran)
    blob(b, 15, 7 + y, 11, 10, body);
    b.r(16, 8 + y, 4, 1, hi);
    b.s(16, 9 + y, hi);
    b.r(16, 16 + y, 9, 1, sh);
    b.s(25, 10 + y, sh);
    b.s(25, 11 + y, sh);
    // vizör + gözler
    b.r(16, 10 + y, 9, 4, visor);
    b.s(16, 10 + y, angry ? '#5a2232' : '#363a72'); // cam yansıması
    if (angry) {
      b.r(17, 11 + y, 3, 1, eye);
      b.r(21, 11 + y, 3, 1, eye);
      b.s(17, 12 + y, eye);
      b.s(23, 12 + y, eye);
    } else if (f === 3) {
      b.r(17, 12 + y, 3, 1, eye);
      b.r(21, 12 + y, 3, 1, eye);
    } else {
      b.r(17, 11 + y, 3, 2, eye);
      b.r(21, 11 + y, 3, 2, eye);
      b.s(17, 11 + y, hi);
      b.s(21, 11 + y, hi);
    }
    // konuşma ızgarası + kulak ışıkları
    b.s(18, 15 + y, dk);
    b.s(20, 15 + y, dk);
    b.s(22, 15 + y, dk);
    b.r(14, 11 + y, 1, 2, eye);
    b.r(26, 11 + y, 1, 2, eye);
    // boyun
    b.r(19, 17 + y, 3, 1, dk);
    // kollar: omuz başlığından uzun ve ince; uçlarda imleç eller
    const hy = [0, -1, 0, 1][f];
    line(b, 11, 21 + y, 9, 28 + y + hy, sh, 2);
    line(b, 29, 21 + y, 31, 28 + y - hy, sh, 2);
    const cur = (x, yy, m) => {
      const P = [
        [0, 0],
        [0, 1],
        [1, 1],
        [0, 2],
        [1, 2],
        [2, 2],
        [0, 3],
        [1, 3],
        [2, 3],
        [3, 3],
        [0, 4],
        [1, 4],
        [0, 5],
        [2, 5],
      ];
      P.forEach(([px, py]) => b.s(x + m * px, yy + py, hi));
    };
    cur(7, 30 + y + hy, 1);
    cur(33, 30 + y - hy, -1);
    // gövde: V şekli (geniş omuz, ince bel), yuvarlak omuz başlıkları
    blob(b, 12, 18 + y, 17, 5, body);
    b.r(14, 23 + y, 13, 3, body);
    b.r(16, 26 + y, 9, 2, body);
    b.r(13, 19 + y, 5, 1, hi);
    b.s(13, 20 + y, hi);
    b.r(26, 23 + y, 1, 3, sh);
    b.r(24, 26 + y, 1, 2, sh);
    b.r(16, 27 + y, 9, 1, sh);
    blob(b, 9, 18 + y, 4, 4, sh);
    blob(b, 28, 18 + y, 4, 4, sh);
    b.s(10, 18 + y, hi);
    // yaka + kurumsal mavi kravat
    b.r(18, 18 + y, 5, 1, hi);
    b.r(19, 19 + y, 3, 1, '#16224a');
    b.r(19, 20 + y, 3, 4, '#2f6bff');
    b.s(20, 24 + y, '#2f6bff');
    b.s(21, 24 + y, '#1f4fc7');
    // göğüste konuşma balonu amblemi (Bedo'nun kimliği)
    b.r(14, 20 + y, 4, 3, soft);
    b.s(14, 20 + y, hi);
    b.s(15, 23 + y, soft);
    b.s(15, 21 + y, visor);
    b.s(16, 21 + y, visor);
    // devre çizgileri (sağ göğüs)
    b.r(23, 20 + y, 3, 1, soft);
    b.s(25, 21 + y, soft);
    b.r(23, 23 + y, 2, 1, soft);
    // süzülen alt gövde + itici ışık
    b.r(17, 28 + y, 7, 2, body);
    b.r(17, 29 + y, 7, 1, sh);
    b.r(18, 30 + y, 5, 1, dk);
    b.r(19, 31 + y, 3, 1, eye);
    b.s(20, 32 + y, soft);
    // veri izi
    const bits = angry ? ['#ff2d55', '#ff8fa3'] : ['#5be0a3', '#2fd0ff'];
    for (let i = 0; i < 4; i++) b.s(14 + i * 4 + ((f + i) % 2), 33 + ((f + i * 3) % 4), bits[i % 2]);
    if (angry)
      for (let i = 0; i < 3; i++) {
        const ry = 10 + i * 6 + y;
        b.r(5 + ((f + i) % 3), ry, 4, 1, '#2fd0ff');
        b.r(31 - ((f + i) % 3), ry + 2, 4, 1, '#ff2d55');
      }
  };
  SP.bedo = [0, 1, 2, 3].map((f) => mk(41, 38, (b) => bedoH(b, f, false)));
  SP.bedoA = [0, 1, 2, 3].map((f) => mk(41, 38, (b) => bedoH(b, f, true)));

  // --- Ice Latte mermisi: Pınar'ın elindeki bardağın aynısı (fırlatılan = elde görünen): şeffaf plastik,
  //     kapak, yeşil pipet, espresso / buz / süt katmanı, sol üstte parıltı. 5×8, kare adı aynı. ---
  SP.latte = [
    mk(5, 8, (b) => {
      b.s(3, 0, C.straw);
      b.r(0, 1, 5, 1, C.lid);
      b.r(0, 2, 5, 6, C.plastic);
      b.r(1, 2, 3, 2, C.espresso);
      b.r(1, 4, 3, 1, C.latte);
      b.s(1, 4, C.ice);
      b.r(1, 5, 3, 2, C.milkL);
      b.s(0, 2, C.plasticH);
      b.s(0, 3, C.plasticH);
    }),
  ];

  // --- Neyse Hale (2026-11-30): hayattan bıkmış; bol gri hırka, siyah balıkçı yaka, uzun düz kahve saç,
  //     büyük siyah kulaklık (dünyayı sessize almış), yorgun göz altları, elde kocaman soğumuş kahve kupası.
  //     Renkler kart büstüyle (ui/rosterArt.ts) aynı: uzun sarı saç, oversize mor hırka ---
  C.hcard = '#8f78a6';
  C.hcardS = '#6b5684';
  C.hcardH = '#ab96c0';
  C.hneck = '#3a2f48';
  C.hhair = '#e3bf55';
  C.hhairH = '#fbe08a';
  C.hphone = '#1d1a22';
  C.hcup = '#3a3646';
  C.mug = '#e9e4d6';
  C.mugS = '#b9b3a3';
  C.cold = '#5a3a26';
  C.htrou = '#2a2833';
  C.htrouS = '#1f1d26';
  C.mute = '#b48cff';
  const N0 = [
    [0, 0],
    [0, 0],
  ];
  function hale(b, p) {
    const y = p.bob || 0,
      lean = p.lean || 0;
    sneaker(b, 13 + p.lb[0], 25, p.lb[1], C.htrouS, C.snkS);
    sneaker(b, 16 + p.la[0], 25, p.la[1], C.htrou, C.snk);
    // arka kol: kocaman kupa, bel hizasında
    const sw = p.sw || 0;
    line(b, 12 + lean, 16 + y, 9 + lean + sw, 21 + y, C.hcardS, 2);
    b.r(4 + lean + sw, 19 + y, 5, 5, C.mug);
    b.r(4 + lean + sw, 19 + y, 5, 1, C.cold);
    b.r(4 + lean + sw, 23 + y, 5, 1, C.mugS);
    b.s(3 + lean + sw, 20 + y, C.mugS);
    b.s(3 + lean + sw, 21 + y, C.mugS);
    b.r(8 + lean + sw, 21 + y, 2, 2, C.skin);
    // bol hırka (dizlere kadar), içte siyah balıkçı yaka
    b.r(11 + lean, 15 + y, 10, 11, C.hcard);
    b.r(11 + lean, 15 + y, 1, 11, C.hcardS);
    b.r(15 + lean, 15 + y, 2, 9, C.hneck);
    b.r(12 + lean, 16 + y, 1, 6, C.hcardH);
    b.r(11 + lean, 25 + y, 10, 1, C.hcardS);
    // ön kol: düz sarkar; saldırıda avuç açık "sus" (mor kıvılcım)
    const a = p.arms || 'down';
    if (a === 'mute') {
      line(b, 19 + lean, 16 + y, 24 + lean, 13 + y, C.hcard, 2);
      b.r(25 + lean, 11 + y, 2, 3, C.skin);
      b.s(28 + lean, 10 + y, C.mute);
      b.s(29 + lean, 13 + y, C.mute);
      b.s(28 + lean, 15 + y, C.mute);
    } else if (a === 'wind') {
      line(b, 19 + lean, 16 + y, 21 + lean, 12 + y, C.hcard, 2);
      b.r(21 + lean, 10 + y, 2, 2, C.skin);
    } else {
      line(b, 19 + lean, 16 + y, 20 + lean, 22 + y, C.hcard, 2);
      b.r(20 + lean, 23 + y, 2, 2, C.skin);
    }
    // baş: uzun düz saç omuzlara, büyük kulaklık, yorgun bakış
    const hx = 11 + lean,
      hy = 4 + y;
    b.r(hx - 1, hy + 1, 3, 13, C.hhair);
    blob(b, hx, hy, 11, 11, C.skin);
    b.r(hx + 2, hy + 10, 7, 1, C.skinS);
    blob(b, hx, hy - 1, 11, 4, C.hhair);
    b.r(hx, hy, 2, 9, C.hhair);
    b.r(hx + 3, hy - 1, 5, 1, C.hhairH);
    b.r(hx + 7, hy + 2, 4, 1, C.hhair);
    // kulaklık: başın üstünden bant, kulakta yastık
    b.r(hx + 1, hy - 2, 7, 1, C.hphone);
    b.r(hx + 1, hy + 3, 3, 5, C.hphone);
    b.r(hx + 2, hy + 4, 1, 3, C.hcup);
    // gözler: yarı kapalı kapak + göz altı
    b.r(hx + 5, hy + 5, 2, 1, C.dark);
    b.r(hx + 8, hy + 5, 2, 1, C.dark);
    b.s(hx + 5, hy + 6, C.skinS);
    b.s(hx + 8, hy + 6, C.skinS);
    b.r(hx + 7, hy + 8, 2, 1, p.mouthO ? C.mouth : C.lip);
  }
  DEF.hale = {
    draw: hale,
    anims: {
      idle: { dt: 0.34, loop: 1, f: [0, 0, 1, 1].map((bob) => ({ la: N0[0], lb: N0[1], bob })) },
      walk: {
        dt: 0.13,
        loop: 1,
        f: walkLegs.map((w, i) => ({ la: w[0], lb: w[1], bob: w[2], sw: [1, 1, 0, -1, -1, 0][i] })),
      },
      attack: {
        dt: 0.08,
        loop: 0,
        ev: { 3: 'mute' },
        f: [
          { la: N0[0], lb: N0[1], arms: 'wind' },
          { la: N0[0], lb: N0[1], arms: 'wind', lean: -1 },
          { la: [1, 0], lb: [-1, 0], arms: 'mute', lean: 1 },
          { la: [1, 0], lb: [-1, 0], arms: 'mute', lean: 1, mouthO: 1 },
          { la: N0[0], lb: N0[1], arms: 'mute' },
          { la: N0[0], lb: N0[1] },
        ],
      },
    },
  };

  // --- Kurumsal Hüseyin (2026-11-30): Serkan'ın müdür olmuş kurumsal hâli; dar gri takım, beyaz gömlek,
  //     bordo kravat, kahve dalgalı saç, kirli sakal, önde telefon (her şeyi gruba yazar), ağızda ısıtılmış
  //     tütün (marka yok), siyah oxford. Renkler kart büstüyle (ui/rosterArt.ts) aynı: açık renk ceket ---
  C.hsuit = '#dfe6ee';
  C.hsuitS = '#b4c0ce';
  C.hsuitH = '#f6f8fb';
  C.htie = '#5a1622';
  C.hhair2 = '#6a4a32';
  C.hgray = '#8a6a4a';
  C.hshirt = '#a9c6e8';
  C.hbeard = '#5a3a2a';
  C.stick = '#e9eef7';
  C.stickS = '#9aa6b8';
  C.oxf = '#15131a';
  C.oxfH = '#3a3646';
  C.wapp = '#5be0a3';
  function huseyin(b, p) {
    const y = p.bob || 0,
      lean = p.lean || 0;
    loafer(b, 13 + p.lb[0], 24, p.lb[1], C.hsuitS, C.oxf);
    loafer(b, 16 + p.la[0], 24, p.la[1], C.hsuit, C.oxf);
    // arka kol: ısıtılmış tütün cihazı
    const sw = p.sw || 0;
    line(b, 12 + lean, 16 + y, 11 + lean + sw, 22 + y, C.hsuitS, 2);
    b.r(10 + lean + sw, 23 + y, 2, 2, C.skin);
    // takım: ceket kapalı, beyaz gömlek V, bordo kravat
    b.r(12 + lean, 15 + y, 8, 9, C.hsuit);
    b.r(12 + lean, 15 + y, 1, 9, C.hsuitS);
    b.r(13 + lean, 16 + y, 1, 5, C.hsuitH);
    b.r(15 + lean, 15 + y, 2, 4, C.hshirt);
    b.r(15 + lean, 15 + y, 1, 6, C.htie);
    b.s(16 + lean, 16 + y, C.htie);
    b.r(12 + lean, 23 + y, 8, 1, C.hsuitS);
    const a = p.arms || 'phone';
    if (a === 'phone' || a === 'type') {
      line(b, 18 + lean, 16 + y, 21 + lean, 18 + y, C.hsuit, 2);
      b.r(22 + lean, 12 + y, 3, 6, C.phone);
      b.r(22 + lean, 13 + y, 2, 3, a === 'type' ? C.wapp : C.screen);
      b.r(21 + lean, 17 + y, 2, 2, C.skin);
      if (a === 'type') {
        b.s(26 + lean, 11 + y, C.wapp);
        b.s(27 + lean, 13 + y, C.wapp);
      }
    } else if (a === 'send') {
      line(b, 18 + lean, 16 + y, 24 + lean, 13 + y, C.hsuit, 2);
      b.r(25 + lean, 10 + y, 3, 5, C.phone);
      b.r(25 + lean, 11 + y, 2, 3, C.wapp);
      b.s(29 + lean, 9 + y, C.wapp);
      b.s(30 + lean, 12 + y, C.wapp);
      b.s(29 + lean, 15 + y, C.wapp);
    }
    // baş: geriye taranmış siyah saç, şakaklar kır, temiz traş, kendinden emin hafif gülüş
    const hx = 11 + lean,
      hy = 4 + y;
    blob(b, hx, hy, 11, 11, C.skin);
    b.r(hx + 2, hy + 10, 7, 1, C.skinS);
    blob(b, hx - 1, hy - 2, 12, 4, C.hhair2);
    b.r(hx - 1, hy, 3, 6, C.hhair2);
    b.r(hx + 2, hy - 2, 2, 1, C.hgray);
    b.r(hx + 6, hy - 2, 3, 1, C.hgray);
    b.r(hx + 1, hy + 2, 1, 3, C.hgray);
    b.r(hx + 3, hy + 5, 2, 2, C.skinS);
    b.r(hx + 5, hy + 5, 1, 2, C.dark);
    b.r(hx + 8, hy + 5, 1, 2, C.dark);
    b.r(hx + 5, hy + 4, 2, 1, C.hbeard);
    b.r(hx + 8, hy + 4, 2, 1, C.hbeard);
    // kirli sakal çene hattında; ağızda ısıtılmış tütün çubuğu (kart büstündeki gibi)
    for (let i = 0; i < 6; i++) b.s(hx + 4 + i, hy + 9, i % 2 ? C.hbeard : C.stub2);
    b.s(hx + 3, hy + 8, C.hbeard);
    if (p.mouthO) b.r(hx + 7, hy + 8, 2, 1, C.mouth);
    else {
      b.r(hx + 6, hy + 8, 2, 1, C.lip);
      b.r(hx + 8, hy + 8, 3, 1, C.stick);
      b.s(hx + 10, hy + 8, C.stickS);
    }
  }
  DEF.huseyin = {
    draw: huseyin,
    anims: {
      idle: { dt: 0.26, loop: 1, f: [0, 0, 1, 1].map((bob) => ({ la: N0[0], lb: N0[1], bob })) },
      walk: {
        dt: 0.1,
        loop: 1,
        f: walkLegs.map((w, i) => ({ la: w[0], lb: w[1], bob: w[2], sw: [1, 1, 0, -1, -1, 0][i] })),
      },
      attack: {
        dt: 0.075,
        loop: 0,
        ev: { 3: 'send' },
        f: [
          { la: N0[0], lb: N0[1], arms: 'type' },
          { la: N0[0], lb: N0[1], arms: 'type', mouthO: 1 },
          { la: [1, 0], lb: [-1, 0], arms: 'send', lean: 1 },
          { la: [1, 0], lb: [-1, 0], arms: 'send', lean: 1 },
          { la: N0[0], lb: N0[1], arms: 'type' },
          { la: N0[0], lb: N0[1] },
        ],
      },
    },
  };
  build('hale');
  build('huseyin');
  // --- Lodos Erhan (2026-11-30): havaya fısıldayan yazılımcı; koyu yeşil kapüşonlu (kapüşon arkada), kumral
  //     dağınık saç (rüzgârda), kot, sneaker; elde yeşil ekranlı "radar" tablet. Renkler kart büstüyle aynı ---
  C.ehood = '#40604f';
  C.ehoodS = '#2c4439';
  C.ehoodH = '#5d8270';
  C.ehair = '#9a6c43';
  C.ehairH = '#c29464';
  C.radar = '#5be0a3';
  C.radarD = '#1f3a2c';
  C.wind = '#bfe9ff';
  function erhan(b, p) {
    const y = p.bob || 0,
      lean = p.lean || 0;
    sneaker(b, 13 + p.lb[0], 25, p.lb[1], C.jeansS, C.snkS);
    sneaker(b, 16 + p.la[0], 25, p.la[1], C.jeans, C.snk);
    const sw = p.sw || 0;
    line(b, 12 + lean, 16 + y, 11 + lean + sw, 22 + y, C.ehoodS, 2);
    b.r(10 + lean + sw, 23 + y, 2, 2, C.skin);
    // kapüşonlu: gövde, kapüşon arkada (ense), ipler
    b.r(12 + lean, 15 + y, 8, 10, C.ehood);
    b.r(12 + lean, 15 + y, 1, 10, C.ehoodS);
    b.r(13 + lean, 16 + y, 1, 6, C.ehoodH);
    b.r(14 + lean, 20 + y, 5, 2, C.ehoodS); // kanguru cebi
    b.s(15 + lean, 16 + y, C.white);
    b.s(17 + lean, 16 + y, C.white);
    b.r(12 + lean, 24 + y, 8, 1, C.ehoodS);
    const a = p.arms || 'radar';
    if (a === 'radar') {
      line(b, 18 + lean, 16 + y, 21 + lean, 19 + y, C.ehood, 2);
      b.r(21 + lean, 15 + y, 4, 4, C.radarD);
      b.r(22 + lean, 16 + y, 2, 2, C.radar);
      b.r(21 + lean, 19 + y, 2, 2, C.skin);
    } else if (a === 'gust') {
      line(b, 18 + lean, 16 + y, 24 + lean, 13 + y, C.ehood, 2);
      b.r(25 + lean, 11 + y, 4, 4, C.radarD);
      b.r(26 + lean, 12 + y, 2, 2, C.radar);
      line(b, 30 + lean, 10 + y, 34 + lean, 9 + y, C.wind, 1);
      line(b, 30 + lean, 13 + y, 35 + lean, 13 + y, C.wind, 1);
      line(b, 30 + lean, 16 + y, 34 + lean, 17 + y, C.wind, 1);
    } else {
      line(b, 18 + lean, 16 + y, 20 + lean, 12 + y, C.ehood, 2);
      b.r(20 + lean, 10 + y, 2, 2, C.skin);
    }
    // baş: kapüşon ensede, kumral dağınık saç rüzgârda (arkaya savruk)
    const hx = 11 + lean,
      hy = 4 + y;
    b.r(hx - 1, hy + 5, 3, 6, C.ehoodS);
    blob(b, hx, hy, 11, 11, C.skin);
    b.r(hx + 2, hy + 10, 7, 1, C.skinS);
    blob(b, hx - 1, hy - 1, 11, 4, C.ehair);
    b.r(hx - 2, hy, 3, 3, C.ehair);
    b.s(hx - 3, hy + 1, C.ehair);
    b.r(hx + 3, hy - 1, 5, 1, C.ehairH);
    b.r(hx + 8, hy + 1, 3, 1, C.ehair);
    b.r(hx + 3, hy + 5, 2, 2, C.skinS);
    b.r(hx + 5, hy + 5, 1, 2, C.dark);
    b.r(hx + 8, hy + 5, 1, 2, C.dark);
    b.r(hx + 7, hy + 8, 2, 1, p.mouthO ? C.mouth : C.lip);
  }
  DEF.erhan = {
    draw: erhan,
    anims: {
      idle: { dt: 0.24, loop: 1, f: [0, 0, 1, 1].map((bob) => ({ la: N0[0], lb: N0[1], bob })) },
      walk: {
        dt: 0.085,
        loop: 1,
        f: walkLegs.map((w, i) => ({ la: w[0], lb: w[1], bob: w[2], sw: [1, 1, 0, -1, -1, 0][i] })),
      },
      attack: {
        dt: 0.07,
        loop: 0,
        ev: { 3: 'gust' },
        f: [
          { la: N0[0], lb: N0[1], arms: 'wind', lean: -1 },
          { la: [1, 0], lb: [-1, 0], arms: 'wind', lean: -1, mouthO: 1 },
          { la: [2, 0], lb: [-2, 0], arms: 'gust', lean: 1 },
          { la: [2, 0], lb: [-2, 0], arms: 'gust', lean: 1 },
          { la: [1, 0], lb: [-1, 0], arms: 'radar' },
          { la: N0[0], lb: N0[1] },
        ],
      },
    },
  };

  // --- Ajan Mehmet (2026-11-30): siyah takım, beyaz gömlek, ince siyah kravat, içeride bile güneş gözlüğü,
  //     kulakta kıvrık kablolu kulaklık, 3 numara kazınmış saç, siyah ayakkabı. Renkler kart büstüyle aynı ---
  C.msuit = '#1b1b22';
  C.msuitS = '#101016';
  C.msuitH = '#2e2e3a';
  C.mshave = '#2c2629';
  C.shades = '#0b0910';
  C.shadesH = '#5d6a82';
  C.coil = '#8a8f9a';
  C.clone = '#9fb8ff';
  function mehmet(b, p) {
    const y = p.bob || 0,
      lean = p.lean || 0;
    loafer(b, 13 + p.lb[0], 24, p.lb[1], C.msuitS, C.oxf);
    loafer(b, 16 + p.la[0], 24, p.la[1], C.msuit, C.oxf);
    const sw = p.sw || 0;
    line(b, 12 + lean, 16 + y, 11 + lean + sw, 22 + y, C.msuitS, 2);
    b.r(10 + lean + sw, 23 + y, 2, 2, C.skin);
    // takım: ceket kapalı, beyaz gömlek V, ince siyah kravat
    b.r(12 + lean, 15 + y, 8, 9, C.msuit);
    b.r(12 + lean, 15 + y, 1, 9, C.msuitS);
    b.r(13 + lean, 16 + y, 1, 5, C.msuitH);
    b.r(15 + lean, 15 + y, 2, 4, C.white);
    b.r(15 + lean, 15 + y, 1, 6, C.shades);
    b.r(12 + lean, 23 + y, 8, 1, C.msuitS);
    const a = p.arms || 'stand';
    if (a === 'ear') {
      // parmak kulakta: "merkez, beni duyuyor musunuz"
      line(b, 18 + lean, 16 + y, 20 + lean, 11 + y, C.msuit, 2);
      b.r(20 + lean, 9 + y, 2, 2, C.skin);
    } else if (a === 'call') {
      line(b, 18 + lean, 16 + y, 24 + lean, 14 + y, C.msuit, 2);
      b.r(25 + lean, 13 + y, 2, 2, C.skin);
      b.s(28 + lean, 11 + y, C.clone);
      b.s(29 + lean, 14 + y, C.clone);
      b.s(28 + lean, 17 + y, C.clone);
    } else {
      line(b, 18 + lean, 16 + y, 19 + lean, 22 + y, C.msuit, 2);
      b.r(19 + lean, 23 + y, 2, 2, C.skin);
    }
    // baş: kazınmış saç (ince koyu katman), güneş gözlüğü, kulaklık kablosu
    const hx = 11 + lean,
      hy = 4 + y;
    blob(b, hx, hy, 11, 11, C.skin);
    b.r(hx + 2, hy + 10, 7, 1, C.skinS);
    blob(b, hx, hy - 1, 11, 3, C.mshave);
    b.r(hx, hy, 2, 3, C.mshave);
    b.r(hx + 4, hy + 4, 7, 2, C.shades);
    b.s(hx + 5, hy + 4, C.shadesH);
    b.s(hx + 9, hy + 4, C.shadesH);
    b.r(hx + 2, hy + 4, 2, 1, C.shades);
    b.r(hx + 1, hy + 6, 1, 2, C.coil);
    b.s(hx + 2, hy + 8, C.coil);
    b.s(hx + 2, hy + 10, C.coil);
    b.r(hx + 3, hy + 6, 2, 2, C.skinS);
    b.r(hx + 6, hy + 8, 3, 1, p.mouthO ? C.mouth : C.lip);
  }
  DEF.mehmet = {
    draw: mehmet,
    anims: {
      idle: { dt: 0.3, loop: 1, f: [0, 0, 1, 1].map((bob) => ({ la: N0[0], lb: N0[1], bob })) },
      walk: {
        dt: 0.1,
        loop: 1,
        f: walkLegs.map((w, i) => ({ la: w[0], lb: w[1], bob: w[2], sw: [1, 1, 0, -1, -1, 0][i] })),
      },
      attack: {
        dt: 0.08,
        loop: 0,
        ev: { 3: 'call' },
        f: [
          { la: N0[0], lb: N0[1], arms: 'ear' },
          { la: N0[0], lb: N0[1], arms: 'ear', mouthO: 1 },
          { la: [1, 0], lb: [-1, 0], arms: 'call', lean: 1 },
          { la: [1, 0], lb: [-1, 0], arms: 'call', lean: 1 },
          { la: N0[0], lb: N0[1], arms: 'ear' },
          { la: N0[0], lb: N0[1] },
        ],
      },
    },
  };
  build('erhan');
  build('mehmet');
  // --- Sensei Timur (2026-11-30): direktör ama usta; keten (krem) kruvaze ceket kuşaklı, koyu bol pantolon,
  //     beyaz saç + tepede topuz, göğse inen uzun beyaz sakal, sakin bakış. Renkler kart büstüyle aynı ---
  C.linen = '#ddd3b6';
  C.linenS = '#b5aa8c';
  C.linenH = '#f5eedb';
  C.belt = '#7a7058';
  C.tpant = '#3a3646';
  C.tpantS = '#2a2733';
  C.wht = '#eceef2';
  C.whtS = '#c8ccd4';
  C.gold = '#e6b422';
  function timur(b, p) {
    const y = p.bob || 0,
      lean = p.lean || 0;
    leg(b, 13 + p.lb[0], 24, p.lb[1], C.tpantS, C.oxf, C.oxf);
    leg(b, 16 + p.la[0], 24, p.la[1], C.tpant, C.oxf, C.oxf);
    const sw = p.sw || 0;
    // arka el: arkada kavuşturulmuş (usta duruşu)
    line(b, 12 + lean, 16 + y, 12 + lean + sw, 21 + y, C.linenS, 2);
    // kruvaze keten ceket, kuşak
    b.r(12 + lean, 15 + y, 8, 10, C.linen);
    b.r(12 + lean, 15 + y, 1, 10, C.linenS);
    b.r(13 + lean, 16 + y, 1, 6, C.linenH);
    line(b, 14 + lean, 15 + y, 18 + lean, 20 + y, C.linenS, 1);
    b.r(12 + lean, 20 + y, 8, 1, C.belt);
    b.r(12 + lean, 24 + y, 8, 1, C.linenS);
    const a = p.arms || 'calm';
    if (a === 'palm') {
      line(b, 18 + lean, 16 + y, 24 + lean, 15 + y, C.linen, 2);
      b.r(25 + lean, 13 + y, 2, 4, C.skin);
      b.s(28 + lean, 12 + y, C.gold);
      b.s(29 + lean, 15 + y, C.gold);
      b.s(28 + lean, 18 + y, C.gold);
    } else if (a === 'draw') {
      line(b, 18 + lean, 16 + y, 16 + lean, 19 + y, C.linen, 2);
      b.r(15 + lean, 19 + y, 2, 2, C.skin);
    } else {
      line(b, 18 + lean, 16 + y, 19 + lean, 21 + y, C.linen, 2);
      b.r(19 + lean, 22 + y, 2, 2, C.skin);
    }
    // baş: beyaz saç + topuz, uzun beyaz sakal, yarı kapalı sakin gözler
    const hx = 11 + lean,
      hy = 4 + y;
    blob(b, hx, hy, 11, 11, C.skin);
    blob(b, hx, hy - 1, 11, 3, C.wht);
    b.r(hx, hy, 2, 5, C.wht);
    b.r(hx + 4, hy - 4, 3, 3, C.wht);
    b.s(hx + 5, hy - 4, C.whtS);
    b.r(hx + 5, hy + 5, 2, 1, C.dark);
    b.r(hx + 8, hy + 5, 2, 1, C.dark);
    b.r(hx + 5, hy + 4, 2, 1, C.wht);
    b.r(hx + 8, hy + 4, 2, 1, C.wht);
    // sakal: çeneden göğse
    b.r(hx + 4, hy + 8, 6, 3, C.wht);
    b.r(hx + 5, hy + 11, 4, 3, C.wht);
    b.r(hx + 6, hy + 14, 2, 2, C.whtS);
    b.r(hx + 6, hy + 8, 3, 1, p.mouthO ? C.mouth : C.whtS);
  }
  DEF.timur = {
    draw: timur,
    anims: {
      idle: { dt: 0.4, loop: 1, f: [0, 0, 1, 1].map((bob) => ({ la: N0[0], lb: N0[1], bob })) },
      walk: {
        dt: 0.15,
        loop: 1,
        f: walkLegs.map((w, i) => ({
          la: [Math.sign(w[0][0]), w[0][1]],
          lb: [Math.sign(w[1][0]), w[1][1]],
          bob: w[2],
          sw: [1, 1, 0, -1, -1, 0][i],
        })),
      },
      attack: {
        dt: 0.08,
        loop: 0,
        ev: { 3: 'palm' },
        f: [
          { la: N0[0], lb: N0[1], arms: 'draw' },
          { la: N0[0], lb: N0[1], arms: 'draw', mouthO: 1 },
          { la: [2, 0], lb: [-1, 0], arms: 'palm', lean: 1 },
          { la: [2, 0], lb: [-1, 0], arms: 'palm', lean: 1 },
          { la: [1, 0], lb: [0, 0], arms: 'draw' },
          { la: N0[0], lb: N0[1] },
        ],
      },
    },
  };

  // --- Don Juan Nuri (2026-11-30): çapkın danışman; pembe gömlek (düğmeler açık), boyunda altın zincir,
  //     kel kafa parıltısı, uçları kıvrık ince bıyık, beyaz pantolon, kahve loafer, elde kırmızı gül ---
  C.rose = '#c86a86';
  C.roseS = '#94405c';
  C.roseH = '#ec9cb3';
  C.npant = '#e9e4d6';
  C.npantS = '#c9c3b2';
  C.musta = '#3b2616';
  C.gul = '#d63a52';
  C.gulS = '#8e1f33';
  C.stem = '#3aa865';
  function nuri(b, p) {
    const y = p.bob || 0,
      lean = p.lean || 0;
    loafer(b, 13 + p.lb[0], 24, p.lb[1], C.npantS, C.loafer);
    loafer(b, 16 + p.la[0], 24, p.la[1], C.npant, C.loafer);
    const sw = p.sw || 0;
    line(b, 12 + lean, 16 + y, 11 + lean + sw, 22 + y, C.roseS, 2);
    b.r(10 + lean + sw, 23 + y, 2, 2, C.skin);
    // pembe gömlek, yaka açık (ten V'si), altın zincir
    b.r(12 + lean, 15 + y, 8, 9, C.rose);
    b.r(12 + lean, 15 + y, 1, 9, C.roseS);
    b.r(13 + lean, 16 + y, 1, 5, C.roseH);
    b.r(15 + lean, 15 + y, 2, 3, C.skin);
    b.s(15 + lean, 18 + y, C.gold);
    b.s(16 + lean, 18 + y, C.gold);
    b.s(14 + lean, 17 + y, C.gold);
    b.s(17 + lean, 17 + y, C.gold);
    b.r(12 + lean, 23 + y, 8, 1, C.roseS);
    const a = p.arms || 'rose';
    const roseAt = (x, yy) => {
      b.r(x, yy, 2, 2, C.gul);
      b.s(x, yy, C.gulS);
      b.r(x + 1, yy + 2, 1, 3, C.stem);
    };
    if (a === 'rose') {
      line(b, 18 + lean, 16 + y, 20 + lean, 19 + y, C.rose, 2);
      b.r(20 + lean, 19 + y, 2, 2, C.skin);
      roseAt(21 + lean, 16 + y);
    } else if (a === 'toss') {
      line(b, 18 + lean, 16 + y, 24 + lean, 13 + y, C.rose, 2);
      b.r(25 + lean, 12 + y, 2, 2, C.skin);
      b.s(28 + lean, 10 + y, C.roseH);
      b.s(29 + lean, 13 + y, C.roseH);
    } else {
      line(b, 18 + lean, 16 + y, 21 + lean, 12 + y, C.rose, 2);
      b.r(21 + lean, 10 + y, 2, 2, C.skin);
      roseAt(22 + lean, 7 + y);
    }
    // baş: tamamen kel (Cenk: "Nuri full kel, 30 yaşında"), tepede parıltı, kıvrık bıyık, göz kırpma
    const hx = 11 + lean,
      hy = 4 + y;
    blob(b, hx, hy, 11, 11, C.skin);
    b.r(hx + 2, hy + 10, 7, 1, C.skinS);
    b.r(hx + 3, hy, 3, 1, C.skinH);
    b.s(hx + 4, hy + 1, C.skinH);
    b.r(hx + 3, hy + 5, 2, 2, C.skinS);
    b.r(hx + 5, hy + 5, 1, 2, C.dark);
    if (p.wink) b.r(hx + 8, hy + 6, 2, 1, C.dark);
    else b.r(hx + 8, hy + 5, 1, 2, C.dark);
    b.r(hx + 6, hy + 7, 4, 1, C.musta);
    b.s(hx + 5, hy + 6, C.musta);
    b.s(hx + 10, hy + 6, C.musta);
    b.r(hx + 7, hy + 8, 2, 1, p.mouthO ? C.mouth : C.lip);
  }
  DEF.nuri = {
    draw: nuri,
    anims: {
      idle: {
        dt: 0.22,
        loop: 1,
        f: [0, 0, 1, 1].map((bob, i) => ({ la: N0[0], lb: N0[1], bob, wink: i === 3 })),
      },
      walk: {
        dt: 0.08,
        loop: 1,
        f: walkLegs.map((w, i) => ({ la: w[0], lb: w[1], bob: w[2], sw: [1, 1, 0, -1, -1, 0][i] })),
      },
      attack: {
        dt: 0.07,
        loop: 0,
        ev: { 3: 'toss' },
        f: [
          { la: N0[0], lb: N0[1], arms: 'wind', wink: true },
          { la: [1, 0], lb: [-1, 0], arms: 'wind', wink: true },
          { la: [2, 0], lb: [-2, 0], arms: 'toss', lean: 1, mouthO: 1 },
          { la: [2, 0], lb: [-2, 0], arms: 'toss', lean: 1 },
          { la: [1, 0], lb: [-1, 0], arms: 'rose' },
          { la: N0[0], lb: N0[1], arms: 'rose' },
        ],
      },
    },
  };
  build('timur');
  build('nuri');
  // Gül mermisi (Nuri'nin silahı): kırmızı gonca, yeşil sap. 4×7
  SP.gul = [
    mk(4, 7, (b) => {
      b.r(0, 0, 4, 3, C.gul);
      b.s(0, 0, C.gulS);
      b.s(3, 2, C.gulS);
      b.s(1, 1, C.roseH);
      b.r(1, 3, 1, 4, C.stem);
      b.s(2, 4, C.stem);
    }),
  ];

  build('yalaka');
  build('mahmut');
  build('ibo');
  build('serkan');
  build('pinar');
  return [
    'mahmut',
    'ibo',
    'serkan',
    'pinar',
    'murat',
    'gm',
    'dakika',
    'kuyruk',
    'guard',
    'torpilli',
    'kidemli',
    'fikir',
    'hediye',
    'm55',
    'yalaka',
    'bedo',
    'latte (mermi)',
    'hale (yeni)',
    'huseyin (yeni)',
    'erhan (yeni)',
    'mehmet (yeni)',
    'timur (yeni)',
    'nuri (yeni)',
    'gül (mermi)',
  ];
}
