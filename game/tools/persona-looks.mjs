// Persona görünüm güncellemeleri (2026-11-29, Cenk). Prototip ve sprite motoru dondu (ADR 0010); bu yüzden
// yeni görünüm burada: export-from-prototype.mjs prototip sayfasını açtıktan sonra `patchLooks`'u sayfada
// çalıştırır, İbo ve Serkan'ın çizim fonksiyonlarını değiştirip karelerini (FR) yeniden kurar. Kare adları ve
// animasyonlar aynı kalır; yalnızca görünüm değişir. Pixel artist aynı adlarla atlas verirse bu atlanır.
//
//  - Gedikli İbo: kapüşon yerine mavi gömlek (yaka, düğme), sinek kaydı traş (sakal yok), kısa saç.
//    Gözlük, kulaklık ve koltuk altındaki laptop kalıyor.
//  - Hallederiz Serkan: kafadaki güneş gözlüğü yerine gözünde kalın çerçeveli gözlük.
//
// Bu fonksiyon tarayıcıda, prototipin global kapsamında çalışır (C, DEF, build, line, blob, leg oradan).
/* global C, DEF, build, line, blob, leg */

export function patchLooks() {
  C.ishirt = '#7fa6d4';
  C.ishirtS = '#5b82b0';
  C.ishirtH = '#a9c6e8';
  C.frame = '#1f1c24';

  DEF.ibo.draw = function ibo(b, p) {
    const y = p.bob || 0,
      lean = p.lean || 0;
    leg(b, 13 + p.lb[0], 25, p.lb[1], C.jeansS, C.dark, C.dark, 5);
    leg(b, 17 + p.la[0], 25, p.la[1], C.jeans, C.dark, C.dark, 5);
    // mavi gömlek: gövde, sol kenar gölge, yaka, düğme hattı, cep
    b.r(11 + lean, 15 + y, 11, 10, C.ishirt);
    b.r(11 + lean, 15 + y, 1, 10, C.ishirtS);
    b.r(21 + lean, 16 + y, 1, 8, C.ishirtS);
    b.r(12 + lean, 15 + y, 3, 1, C.ishirtH);
    b.s(15 + lean, 15 + y, C.white);
    b.s(17 + lean, 15 + y, C.white);
    b.s(16 + lean, 16 + y, C.ishirtS);
    b.s(16 + lean, 18 + y, C.ishirtS);
    b.s(16 + lean, 20 + y, C.ishirtS);
    b.s(16 + lean, 22 + y, C.ishirtS);
    b.r(13 + lean, 18 + y, 2, 2, C.ishirtS);
    b.r(11 + lean, 24 + y, 11, 1, C.ishirtS);
    const a = p.arms || 'hold';
    if (a === 'hold') {
      line(b, 19 + lean, 16 + y, 21 + lean, 21 + y, C.ishirt, 2);
      b.r(19 + lean, 19 + y, 8, 2, C.lap);
      b.r(19 + lean, 21 + y, 8, 1, C.lapS);
      b.s(25 + lean, 19 + y, C.code);
      b.r(21 + lean, 22 + y, 2, 2, C.skin);
    } else if (a === 'type') {
      line(b, 19 + lean, 16 + y, 22 + lean, 19 + y, C.ishirt, 2);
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
    // baş: kısa saç (kulak üstünde biter), traşlı yüz
    const hx = 11 + lean,
      hy = 3 + y;
    blob(b, hx, hy, 11, 12, C.skin);
    b.r(hx + 2, hy + 11, 7, 1, C.skinS);
    blob(b, hx, hy - 1, 11, 3, C.ihair);
    b.r(hx, hy, 2, 3, C.ihair);
    b.r(hx + 3, hy - 1, 3, 1, C.ihairH);
    // kulaklık: bant + kulak üstünde kırmızı kap
    b.r(hx + 1, hy - 2, 7, 1, C.hp);
    b.r(hx + 2, hy + 4, 3, 4, C.hp);
    b.r(hx + 3, hy + 5, 1, 2, C.hpR);
    // çene hattı + ağız (sakal yok)
    b.s(hx + 10, hy + 9, C.skinS);
    if (p.mouthO) b.r(hx + 8, hy + 9, 2, 1, C.mouth);
    else b.r(hx + 8, hy + 9, 2, 1, C.lip);
    // gözlük
    b.r(hx + 5, hy + 5, 2, 2, C.glass);
    b.r(hx + 8, hy + 5, 3, 2, C.glass);
    b.s(hx + 7, hy + 5, C.dark);
    b.s(hx + 6, hy + 6, C.dark);
    b.s(hx + 9, hy + 6, C.dark);
    b.r(hx + 10, hy + 7, 1, 1, C.skinS);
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
    b.s(18 + lean, 17 + y, C.card); // cepte kartvizit
    const a = p.arms || 'phone';
    if (a === 'phone') {
      line(b, 18 + lean, 16 + y, 20 + lean, 19 + y, C.navy, 2);
      b.r(20 + lean, 18 + y, 2, 2, C.skin);
      b.s(19 + lean, 19 + y, C.watch);
      b.r(21 + lean, 14 + y, 2, 5, C.phone);
      b.s(21 + lean, 15 + y, C.screen);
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
    // baş: jöleli kabarık saç
    const hx = 11 + lean,
      hy = 4 + y;
    blob(b, hx, hy, 11, 11, C.skin);
    b.r(hx + 2, hy + 10, 7, 1, C.skinS);
    blob(b, hx, hy - 1, 11, 3, C.shair);
    b.r(hx, hy, 2, 4, C.shair);
    b.r(hx + 1, hy + 2, 2, 3, C.shairS);
    b.r(hx + 5, hy - 3, 6, 3, C.shair);
    b.r(hx + 6, hy - 4, 4, 1, C.shair);
    b.r(hx + 6, hy - 3, 3, 1, C.shairH);
    b.r(hx + 3, hy + 5, 2, 2, C.skinS);
    b.r(hx + 7, hy + 3, 3, 1, C.shair);
    b.s(hx + 5, hy + 3, C.shair);
    // kalın çerçeveli gözlük: üst çerçeve, camlar, köprü, sap kulağa
    b.r(hx + 4, hy + 4, 7, 1, C.frame);
    b.r(hx + 4, hy + 5, 3, 2, C.glass);
    b.r(hx + 8, hy + 5, 3, 2, C.glass);
    b.s(hx + 7, hy + 5, C.frame);
    b.r(hx + 2, hy + 5, 2, 1, C.frame);
    b.s(hx + 5, hy + 6, C.dark);
    b.s(hx + 9, hy + 6, C.dark);
    b.s(hx + 10, hy + 7, C.skinS);
    b.r(hx + 5, hy + 9, 6, 1, C.stub);
    b.s(hx + 10, hy + 8, C.stub);
    if (p.mouthO) b.r(hx + 7, hy + 8, 2, 1, C.mouth);
    else {
      b.r(hx + 7, hy + 8, 2, 1, C.lip);
      b.s(hx + 9, hy + 7, C.lip);
    } // yan gülüş
  };

  build('ibo');
  build('serkan');
  return ['ibo', 'serkan'];
}
