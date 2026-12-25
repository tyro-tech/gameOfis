import Phaser from 'phaser';
import { banCd, banDmg, banKit, banOf, banSwap, type ModeBan } from '../systems/mode-ban';
import { luckOf, pasSv, tierCd, tierDmg, tierRuleOf, type TierRule } from '../systems/tiers';
import {
  envText,
  evoRuleOf,
  karneHint,
  markEvoHint,
  recipeVars,
  type EvoRule,
  type ZarfSrc,
} from '../systems/evo-zarf';
import { flowAngle, openDist, spawnDist } from '../systems/spawn-ring';
import { CAMERAS, cameraFor, modeWorld, ringEdge, type CameraDef } from '../ui/camera-mode';
import { bindDoors, makeWaves, openDoors, wavesFeed, wavesFill, wavesStep } from '../systems/waves-fx';
import type { WaveDirector } from '../systems/waves';
import { densStep, makeDens, type DensRun } from '../systems/boss-density-fx';
import { sliceOn } from '../systems/hub-room';
import { finaleSeen, useScope } from '../systems/calendar';
import { NOTIFY } from '../systems/notify';
import { DPR, shakeCss, uiK } from '../platform/screen';
import { layout } from '../platform/layout-host';
import { Haptic } from '../platform/haptics';
import { Crash, LockWatch, liveSpeaker, pruneDead } from '../systems/crash';
import { type Dying, deathFrame, deathStart, deathStep } from '../systems/hero-death';
import {
  type Firing,
  firedFigure,
  firedHour,
  firedPick,
  closeLines,
  firedSkip,
  firedStart,
  firedStep,
  firedTap,
  firedZone,
} from '../systems/fired';
import { blockOf, nearestDoor, zoneAt, type PlanDoor } from '../systems/floor-plan';
import { runVenue, venueData, venueEw, venueMap } from '../systems/venue';
import { climaOn, climaRun } from '../systems/venue-clima-fx';
import { restHold, restSafe } from '../systems/venue-rest-fx';
import type { Bus } from '../systems/venue-stop';
import { stopDoors, stopEnter, stopExit } from '../systems/venue-stop-fx';
import type { FiredSceneData } from './FiredScene';
import { ALIASED } from '../ui/frame-alias';
import { Audio } from '../systems/audio';
import { OpeningBell, ShiftGong, bellOn, gongOn } from '../systems/opening-bell';
import { Sound } from '../systems/sound';
import {
  bossHex,
  ED,
  F3_DARK,
  FINAL,
  PERSONA,
  PD,
  WD,
  type Evo,
  DAYRULE,
  EVENTS,
  DAYS,
  NEXTFX,
  ease,
  xpNeed,
  careerTitle,
  MORN,
  ULTI,
  CHOICES,
  type CutPanel,
  type DayEvent,
  type PersonaId,
  SURVIVOR,
  ENEMY_LOOK,
  type VenueFlow,
} from '../data';
import { Save } from '../systems/save';
import { isSelfMurat, selfMod, selfMuratEvents } from '../systems/self-murat';
import { KUS, dayTags, teaMod } from '../systems/lines/day-log';
import { pickType } from '../systems/spawner';
import { dossierOf, moodOf, pickMood } from '../systems/dossier';
import { drawPlaced } from '../systems/sig-place';
import { holdFire } from '../systems/weapon-hold';
import { inkMul, kopyaLure, modFx, weaponFn } from '../systems/weapons';
import { Rng } from '../systems/rng';
import { GEM_COLOR, emptyDrop, gemTier, rollGem, type DropState, type GemTier } from '../systems/gem-drop';
import { FixedStep } from '../systems/loop';
import { EventTimeline } from '../systems/events';
import {
  NO_FX,
  agendaOf,
  curseOf,
  mergeFx,
  pickCurses,
  resolveDay,
  scaleEvents,
  shiftBosses,
  type DayFx,
} from '../systems/agenda';
import {
  applyChoice,
  pickPlan,
  PICK_CAP,
  remainingAfter,
  type CardOption,
  type ModOption,
  type Option,
} from '../systems/progression';
import { KITS, isImza, kitOf, statMul, type Kit, type StatKey } from '../systems/kits';
import { faz2On, newRun, runPay, slowMul, tradeMul, type Faz2Run } from '../systems/faz2';
import {
  REVIVE_PERKS,
  esnekP,
  faz3On,
  forcedCurse,
  gradeFx,
  gradePick,
  gradeWeek,
  gradeWs,
  kidemLv,
  zimmetPas,
  type GradeFx,
} from '../systems/faz3';
import { ivPas, offerRun, type OfferRun } from '../systems/offer';
import { achDone, achOpen, type AchRun } from '../systems/achievements';
import {
  f2Ban,
  f2HitMul,
  f2KillXp,
  f2Loadout,
  f2Roll,
  f2Skip,
  f2Start,
  f2BossPlan,
} from '../systems/faz2-fx';
import { pasMul } from '../systems/card-num';
import { Shatter } from '../systems/shatter';
import { Debris } from '../systems/debris';
import { ShadowPool } from '../systems/shadow-pool';
import { HALO_K, haloTexture } from '../ui/frames';
import { GlowPool } from '../systems/glow';
import {
  codePool,
  convTick,
  updateShots,
  updateBeams,
  updatePosts,
  updatePuddles,
  syncProjectiles,
  type Shot,
  type Beam,
  type Post,
  type Puddle,
} from '../systems/projectiles';
import { addPick, rollDrop, updatePicks, syncPicks, type Pick, type PickKind } from '../systems/pickups';
import {
  bullionBag,
  bullionKill,
  bullionStep,
  bullionSync,
  makeBullion,
  type BullionSt,
} from '../systems/bullion-fx';
import { freezable } from '../systems/loot';
import { FREEZE_TINT, frozen, lootStep, lootSync, makeLoot, type LootRun } from '../systems/loot-fx';
import { eventBeat, spawnMurat, updateNpcs, syncNpcs, type Npc } from '../systems/npcs';
import {
  bossDown,
  calWeak,
  choiceDmgMul,
  choiceSpd,
  choiceTick,
  choiceUltiFill,
  initChoiceRun,
  startChoiceRun,
  weakMul,
  type ChoiceRun,
} from '../systems/choices-fx';
import { introPick, noteIntro } from '../systems/intro-line';
import { recentOf, remember, streamRng } from '../systems/gen';
import { Momentum, dayBias } from '../systems/momentum';
import { INTRO_MAX, INTRO_WATCH_PAD, Speech, readTime } from '../systems/speech';
import { ClockLock } from '../systems/clock-lock';
import { bossMetKey, vsShort, type Encounter } from '../systems/encounter';
import { evenBosses } from '../systems/boss-schedule';
import { perkCrit, perkCrowd, perkDodge, perkHit, perkKill, perkStep } from '../systems/perks';
import {
  survAbsorb,
  survGlow,
  survInit,
  survKill,
  survStep,
  survView,
  type SurvState,
} from '../systems/survival';
import { HURT_RED, HeroFeel } from '../systems/feel';
import { GENERIC, ROLE, ROSTER } from '../art/roster';
import {
  BugState,
  bugDeath,
  bugKnock,
  bugSpeed,
  bugSteer,
  bugTouch,
  bugTouchMul,
  bugsPre,
  drawBugGround,
  drawBugMarks,
  spawnBug,
  tryRevive,
  type Trail,
} from '../systems/bugs';
import { BED } from '../systems/bug-data';
import { GATE_NUM, drawGate, gateAge, gateDmg } from '../systems/boss-gate';
import { Office } from '../systems/office';
import { makeWalls, slide, wallRuleOf, type WallGrid } from '../systems/walls';
import { makeRoom, type RoomSolid } from '../systems/room-solid';
import { drawBus, startTutorial, tutorialRest, tutStep, type TutState } from '../systems/tutorial';
import { CutSettings, bossQuote, eveningList, midFor } from '../systems/cuts';
import { storyEvents, withStoryEvents } from '../systems/story-arc';
import { MetaSettings, PACE, overText, weekScale, type RunResult } from '../systems/meta';
import type { ResultRule } from '../systems/mode';
import { applyResult, dayText, ruleOf, type ResultFx, type ShiftResult } from '../systems/run-result';
import { capTouch, hm, ivDiff, ivDtk, ivEvents, ivTouchCap, type FormState } from '../systems/interview';
import { resumeApply, resumeEnd, resumeInit, resumeLeave, resumeTick } from '../systems/resume-fx';
import { ivPay } from '../systems/interview-result';
import {
  FX0,
  camStep,
  formDiff,
  formElites,
  formForce,
  formFx,
  formRuleOf,
  hybridMul,
  pickOf,
  type CamState,
  type FormFx,
} from '../systems/form';
import { karneReport, karneRuleOf } from '../systems/karne-report';
import {
  formMove,
  ivAgenda,
  ivBlocksCards,
  ivDraw,
  ivElite,
  ivEndure,
  ivEvent,
  ivGap,
  ivKilled,
  ivNeed,
  ivSpawnN,
  ivTick,
  rebootNow,
  ivType,
  newIvRun,
  rowAt,
  siziMove,
  type IvRun,
} from '../systems/interview-fx';
import {
  BAL,
  bossDmgMul,
  bossRampMul,
  bossHpW,
  bossHoldsClock,
  enemyHpMul,
  gemMul,
  spawnEaseMul,
  spawnGap,
  touchMul,
  waveSize,
} from '../systems/balance';
import {
  bankXp,
  barCap,
  canOpen,
  capBar,
  consume,
  extraUse,
  floorGap,
  inBossCalm,
  grantBonus,
  holdFor,
  nextKind,
  readyAfterCard,
  terfiWaiting,
  type CardKind,
  type LvState,
} from '../systems/card-pace';
import { BossHush, bossUp, eventKind, hushVerdict, noticeKind, type HushNow } from '../systems/boss-hush';
import { dashContact, dashStep, newDash, type DashSt } from '../systems/dasher';
import { dashGlow, drawDashTells } from '../systems/dasher-fx';
import {
  bossAI,
  atkOn,
  bossAtk,
  dashMul,
  bossDeath,
  spawnBoss,
  syncBossProjectiles,
  updateBossProjectiles,
  type Band,
  type EnemyBullet,
  drawBossTells,
} from '../systems/bosses';
import type { AtkState } from '../systems/boss-attacks';
import { FULL_HOOK, UltiBar, autoDecide, markBonus, num, ultiDef, ultiText } from '../systems/ulti';
import {
  decoyTarget,
  decoyTouch,
  drawUlti,
  fireUlti,
  ultiMagnet,
  ultiReady,
  ultiSlow,
  ultiStep,
  type UltiState,
} from '../systems/ulti-fx';
import { SpeechQueue, type QueueView, type SayReq } from '../systems/lines/queue';
import type { Channel } from '../systems/lines/types';
import { LINES, dayCtx, setLineRule } from '../systems/lines/book';
import { lineRuleOf, loseText, type LineRule } from '../systems/line-rule';
import {
  leadHolds,
  leadSpawnMul,
  leadStep,
  leadSteer,
  makeLead,
  type BossLead,
} from '../systems/boss-lead-fx';
import { Access } from '../ui/access';
import { INK, bossRingLook, gemMark, polyPts, ringTicks, runSpeed } from '../ui/a11y-look';
import { heroOutline } from '../ui/hero-outline';
import { heroTex, playThrow } from '../art/hero-look';
import { HERO_COL } from '../ui/heroArt';
import { PICK_GRACE, PICK_SLOW, pickSlowMul } from '../systems/pick-grace';
import { JOY, joyDrag, joySmooth, joyVec, type Joy, type Vec } from '../systems/joystick';
import { Controls, actOf, joyRadii, joyStart, keyCodeOf } from '../systems/controls';
import { inPad, PAD, type PadPlace } from '../ui/play-zones';
import { devicePixelCamera, snapDev, upScale } from '../systems/pixel-cam';
import { OT_CAP, clockText, otDtk, type OtEntry } from '../systems/overtime';
import { DEFAULT_CONTRACT, NO_CONTRACT, contractFor, contractFx, type ContractFx } from '../systems/contract';
import { f3Gates, f3Run } from '../systems/faz3-items';
import { dailyAbort, dailyEnd, dailyEnter } from '../systems/daily-fx';
import type { LegacyRunData, RunConfig } from '../systems/run-config';
import { Flow, runConfig } from '../systems/flow-director';
import type { DailyPlan } from '../systems/daily';
import { ptAttach, ptEnd } from '../systems/playtest-fx';
import type { PtRecorder } from '../systems/playtest-log';
import { addVfxTexture } from '../art/vfx-art';
import { BrushView, type BrushFx } from '../systems/brush-view';
import { gemCanvas, ovfGemCanvas } from '../art/pickup-art';
import { buildFinale, hasLook, poseBoss } from '../art/boss-look';
import { CEO_PIVOT } from '../art/ceo-art';
import { liveGems, routeGem } from '../systems/gem-cap';
import {
  PXFX_TEX,
  heroHit,
  poolIdx,
  poolPx,
  pxAt,
  pxIndex,
  pxDur,
  pxFrame,
  pxDef,
  pxOrigin,
  type PxfxName,
} from '../art/pxfx';
import { DEATH_FX, pickDeath } from '../systems/death-fx';
import { Corpses } from '../systems/corpses';
import { deathAnim, EN_TEX, enemyTex, hitFrame } from '../art/enemy-look';
import { vsReduced } from '../ui/vs-fx';
const DEATH_CAP = DEATH_FX.cap;
/** T9b kahraman isabet havuzu: en çok 32 (hafif 20; ağır/kritik yer bulur), tek doku tek batch */
const PX_HIT_CAP = 32,
  PX_HIT_LIGHT = 20;
/** T9b Tepsi Turu izi karesi (sabit; kare başına dize/dizi yaratılmasın) */
import { mergeNum, mergeTarget } from '../systems/float-merge';
import { otNeed, otNoSalary } from '../systems/xp-budget';
import {
  NUM_CAP,
  PHASE_STOP_MS,
  SPARK_CAP,
  SparkPool,
  VfxImgPool,
  hitTier,
  intScale,
  sparkFamily,
} from '../systems/vfx';
import {
  DARK_ALPHA1,
  DARK_RATE0,
  cueT,
  darkRate,
  levelFor,
  lightsDay,
  lightsGate,
  quipLine,
  shiftGate,
  shiftTick,
  shiftVal,
  sysLine,
  venueDark,
  type ShiftSt,
} from '../systems/lights';
import {
  goalCtxOf,
  goalKill,
  goalPick,
  goalsOn,
  markEvoSeen,
  newRunGoals,
  optionOpen,
  syncGoals,
  type RunGoals,
} from '../systems/goals';
import {
  otBossDmg,
  otCapBullets,
  otChosen,
  otContinue,
  otFinish,
  otFx,
  otHome,
  otMergeGem,
  otQuietNums,
  otScale,
  otStep,
  startOt,
  stayOffer,
  ivDayEnd,
  type OtState,
} from '../systems/overtime-fx';

/**
 * Çekirdek döngü: hareket, düşman takibi, otomatik silahlar, XP, terfi kartları, mesai saati, olaylar.
 * Mantık prototipteki v2-game.js'in birebir TS karşılığıdır.
 *
 * Yapı (docs/engineering/principles.md §1–2):
 * - `step(dt)` saf simülasyon: sabit adımla (FixedStep) çağrılır, rastgelelik yalnızca `this.rng`.
 * - `render()` her karede bir kez: sprite konumları, efekt çizimi. Level-up açıkken step çağrılmaz, dünya donar.
 * - Fizik motoru yok: grid + itme (ADR 0002).
 */
/** bildirim düşmanları (Neyse Hale'ye dokunamaz, Sessize Al iki kat vurur, Okundu Cevap Yok; `systems/notify.ts`) */
export { NOTIFY };
/** düşman tavanı: normal dalga / boss çağrıları dahil mutlak üst sınır */
/** denge karşılaştırması: `?nomom` momentumu kapatır (tools/balance.mjs NOMOM=1) */
const NOMOM = typeof location !== 'undefined' && /[?&]nomom\b/.test(location.search);
/** `?kus`: `murat.kus` bayrağını zorla aç (yalnız denge ölçümü: `KUS=1 npm run game:balance`; ADR 0021 §2) */
const KUS_HOOK = typeof location !== 'undefined' && /[?&]kus\b/.test(location.search);
/** `?overtime`: fazla mesai karanlığını baştan aç (görsel test kancası; GameScene.setOvertimeDark) */
const OVERTIME_HOOK = typeof location !== 'undefined' && /[?&]overtime\b/.test(location.search);
/** Evrim töreni: kart seçilince dünyanın ağır çekim süresi (sn, ×0,3; Ar-Ge T2 kart 5c, CEO "~0,5 sn") */
const EVO_SLOWMO = 0.5;
/** Işık/karanlık katmanları (dünya derinliği): fxLayer 1e6, lash 1e6+1 → karanlık → ışıklar en üstte */
const DARK_D = 1e6 + 1.5,
  /** Faz C vuruş kıvılcımları: efektlerin ve lash'in üstünde, ton/karanlığın altında */
  SPARK_D = 1e6 + 1.1,
  GLOW_D = 1e6 + 2,
  /** Kahraman hep üstte (Ayarlar → Ekran): fxLayer, lash ve kıvılcımların üstünde, ton/karanlığın altında */
  HERO_TOP_D = 1e6 + 1.12,
  /** Yanıp sönmeyi azalt: vuruş parlaması beyaz dolgu yerine hafif aydınlatma (ADD), kırmızı dolgu yerine çarpım */
  CALM_HIT = 0x3a3a3a,
  CALM_HURT = 0xff7a7a,
  /** R22 ortam tonu: efektlerin üstünde, karanlığın altında */
  TONE_D = 1e6 + 1.25,
  /** R22 persona tepkisi: sistem satırından en az bu kadar sonra (sn, rt; satır önce okunsun) */
  LIGHTS_QUIP_DELAY = 2.2;
/** dalga ve toplam düşman tavanı (`balance.json` enemy.cap / enCap) */
export const WAVE_CAP = BAL.enemy.cap,
  EN_CAP = BAL.enemy.enCap;
export interface Enemy {
  type: string;
  /** çizim ölçeği (vuruş ezilmesinden dönmek için) */
  sc0?: number;
  /** vurulma karesi yeniden bu andan sonra (rt; yalnız çizim) */
  hitPoseAt?: number;
  /** doğduğu an (rt; boss karnesi için) */
  born?: number;
  /** IT kadrosu rolü (zombi çeşitleri; art/roster.ts) */
  role?: string;
  /** F6W: F6L grup penceresinin ana tipi olarak doğdu (gram altın şansı yüksek; systems/bullion.ts) */
  grp?: boolean;
  /** çizim anahtarı (rol varsa rol, yoksa ED.spr) */
  skin?: string;
  /** R22 boss renk kayması: evre ve değiştiği an (kozmetik, `systems/lights.ts` shiftTick) */
  cs?: ShiftSt;
  /** ofis böcekleri (systems/bugs.ts): kene yapıştı mı + oyuncuya göre konumu, yapışık süre, eskalasyon; iz; dirilme */
  latched?: boolean;
  lx?: number;
  ly?: number;
  latchT?: number;
  esk?: boolean;
  dropT?: number;
  revived?: boolean;
  /** Fitne: fısıltı / laf sokma sayaçları; ÖFKELİ kalan süre ve kışkırtan Fitne */
  whT?: number;
  lafT?: number;
  angerT?: number;
  angerBy?: Enemy;
  /** CC Sinanlar: sürü kimliği, TÜMÜNE YANITLA hızlanması (sn), sürü yanıtladı mı */
  swarm?: number;
  rushT?: number;
  rushed?: boolean;
  /** kahramana yakınlık lafı zarı atıldı mı */
  nearSaid?: boolean;
  /** Bedo: bağışık silahla son vuruş (rt); UIScene plakada küçük "ÖĞRENDİ" (FB5) */
  immHit?: number;
  /** boss/Sizi: son isabet anı (rt); HUD boss çubuğu hedefi (`systems/boss-target.ts`) */
  hitAt?: number;
  /**
   * Faz E seçim etkileri (systems/choices-fx.ts bossKick): öfkeli (devirince prim, ek zarf) ve öfkeli evreden başlar;
   * öfke eşiği (Bedo, varsayılan yarı can); giriş kalkanı yok; oyuncuya hasar çarpanı; bant hasarı çarpanı (sakin
   * müdür); zaafı açık mı + zaaf penceresinin bitişi (rt).
   */
  rage?: { pay: number; zarf: number };
  rageOn?: boolean;
  /** boss karşılaşma makinesi (systems/encounter.ts; `spawnBoss` kurar, lider olunca `boss-lead-fx`) */
  enc?: Encounter;
  rageAt?: number;
  noGate?: boolean;
  dmgMul?: number;
  calm?: number;
  weak?: boolean;
  weakUntil?: number;
  /** Fazla Mesai: saatin iş yükü bütçesinden doğdu (öldürülünce iş yüküne sayılır); kurul üyesi rengi */
  otb?: boolean;
  tint0?: number;
  /** atılan düşman durumu (systems/dasher.ts; yalnız `ED[type].dash` olan tipte) */
  dsh?: DashSt;
  x: number;
  y: number;
  hp: number;
  maxhp: number;
  spd: number;
  dmg: number;
  r: number;
  xp: number;
  boss: boolean;
  kbx: number;
  kby: number;
  stun: number;
  slow: number;
  /** oranlı yavaşlatma (Faz 2: Dijital departman, Buzlu Zemin; `systems/faz2.ts` `slowBy`): oran + kalan sn */
  dsl?: number;
  dslT?: number;
  flash: number;
  anim: number;
  ph: number;
  wob: number;
  face: number;
  dead?: boolean;
  spr: Phaser.GameObjects.Sprite;
  /** post-it: bu düşmana bir sonraki vuruşa izin verilen an (rt) */
  pt?: number;
  /** fırtına maili: düz çizgide uçar, ömrü bitince sessizce kaybolur */
  line?: { vx: number; vy: number };
  life?: number;
  /** onay zinciri: öndeki halkayı takip eder; zincirin ortak sayacı */
  follow?: Enemy | null;
  chain?: { left: number };
  /** hediye parası: 'in' sana gelir, 'out' parayla kaçar; took = aldığı puan (öldürünce iade) */
  hst?: 'in' | 'out';
  took?: number;
  /** bot / fikir hırsızı: çaldığı puan (öldürünce ×1,5 geri) */
  stolen?: number;
  /** dakika: bir sonraki dondurmaya izin verilen an; kıdemli: bir sonraki lafın anı */
  fz?: number;
  auT?: number;
  // ---- boss alanları (systems/bosses.ts) ----
  name?: string;
  /** saldırı durumu (systems/boss-attacks.ts; veri data/boss-attacks.json): bekleme sayaçları, meşgul saldırı, alanlar */
  atk?: AtkState;
  /** hazırlık (cone/line uyarısı) ve atılma süreleri, atılma yönü (GameScene hareketi) */
  wind?: number;
  dash?: number;
  ddx?: number;
  ddy?: number;
  /** laf zamanlayıcısı */
  sayT?: number;
  /** Bedo: silah başına vuruş sayısı ve bağışıklık süresi; yarı canda öfke */
  learn?: Record<string, number>;
  imm?: Record<string, number>;
  angry?: boolean;
  /** Kuyruk: başın izi ve segmentler; segment ise başı */
  path?: [number, number][];
  segs?: Enemy[];
  seg?: boolean;
  /** T10 boss maiyeti: çağıran boss türü (`bosses.ts` summon) */
  minion?: string;
  /** sıradaki toplantı gelince ödülsüz çekildi (balance.json boss.leave; bot sayar) */
  left?: boolean;
  head?: Enemy;
  // ---- ulti alanları (systems/ulti-fx.ts, B dalgası) ----
  /** Hüseyin: işaret bitişi (rt); işaretliyken aldığı hasar artar */
  mark?: number;
  /** Faz 3 R18 Kaşe Tadil B (damga işareti): ek hasar oranı ve bitişi (rt); `systems/weapons.ts` `inkMul` */
  ink?: number;
  inkT?: number;
  /** Nuri: tarafa geçti (silahlar vurmaz, kahramana dokunmaz) ve yürüdüğü hedef */
  ally?: boolean;
  allyTo?: Enemy | null;
  // ---- Faz 2 R13 gündem maddesi (systems/bossmod.ts, bosses.ts applyBossMod) ----
  /** madde id'si */
  bm?: string;
  /** "Kamera Kapalı": şu an hedeflenemez (silahlar hedef seçmez, alan vurur) */
  hidden?: boolean;
  /** "Toplantı Uzatıldı": geri dolum kullanıldı */
  bmUsed?: boolean;
  /** "Herkes Davetli" kopyası: boss değil, yalnız temasla vurur */
  decoy?: boolean;
  /** BL1 Boss lider (systems/boss-lead-fx.ts): boss lider oldu mu; düşman maiyette ('f', yuva `slot`) ya da kaçıyor ('x') */
  led?: boolean;
  lead?: 'f' | 'x';
  slot?: number;
  fleeT?: number;
  // ---- Survivor Mülakat Günü (ADR 0022; systems/interview-fx.ts) ----
  /** kuşatma üyesi: halka merkezi, açısı, planı ve yaşı (gerçek sn); `max` sn sonra dağılır (alan silinir) */
  form?: FormState;
  /** elit: renk halkalı, büyük, zarf düşürür */
  elite?: boolean;
  /** yemek kuyruğu üyesi: duvar ve eşyaya takılmaz, düz geçer */
  pass?: boolean;
  /** mekân durağından inen: önce aracın kapısından çıkar (`venue-stop-fx.ts stopExit`) */
  exit?: { b: Bus; d: PlanDoor; until: number };
  /** yemek kuyruğunun son kişisi: ince halka, devrilince yiyecek bırakır (elit değil) */
  tail?: { food: PickKind; ring: number };
  /** vuruş başına hasar tavanı (can) */
  cap?: number;
  /** Sizi Ararız */
  sizi?: boolean;
  /** C Sistem Bakımda: donma bitişi (`rt`); `stun` ile birlikte, yalnız çizim tonu (`loot-fx.ts frozen`) */
  frz?: number;
  /** yeniden başlatmada karesi durduruldu (yalnız çizim) */
  still?: boolean;
}
export interface Player {
  x: number;
  y: number;
  /** son hareket yönü (ekran dışına düşen düşmanlar bu yönün önüne taşınır) */
  dx: number;
  dy: number;
  hp: number;
  maxHp: number;
  spd: number;
  magnet: number;
  level: number;
  xp: number;
  xpNext: number;
  kills: number;
  regen: number;
  dmgMul: number;
  cdMul: number;
  areaMul: number;
  dtk: number;
  face: number;
  moving: boolean;
  hurt: number;
  revive: number;
  /** "Bir dakikan var mı?": kalan donma süresi (sn) */
  freeze: number;
  /** S3 Mülakat pasifleri (`recompute`; yoksa etkisiz): Adet +n, Süre katı, Mermi Hızı katı, Şans oranı */
  nAdd?: number;
  durMul?: number;
  projSpd?: number;
  luck?: number;
}
export interface Fx {
  k: 'ring' | 'stamp' | 'lash' | 'chain' | 'fring' | 'pop' | 'burst' | 'px' | 'brush';
  x: number;
  y: number;
  R?: number;
  t: number;
  T: number;
  dir?: number;
  c?: number;
  pts?: [number, number][];
  spr?: string;
  img?: Phaser.GameObjects.Image;
  /** burst: kahramanın arkasında, alfa ≤ 0,6 (ulti patlaması kahramanı silmesin; UX denetimi 2026-12-01 #5) */
  under?: boolean;
  /** T3 `px`: PixelLab efekti (`art/pxfx.ts`), kare `pxAt(px, t)`, tam sayı ölçek `sc`, aynalama `flip` */
  px?: PxfxName;
  sc?: number;
  flip?: boolean;
  /** `px` katmanı: top isabet (derinlik `feet`), y ölüm (derinlik `y`); ikisi de düşmanlarla ayak sırasında */
  layer?: 'top' | 'y';
  /** `px` top: hedefin ayak y'si (derinlik; efekt hedefin hemen önünde) */
  feet?: number;
  /** `px` dönüşü (rad; T9b rüzgâr yalnız ±90°) */
  rot?: number;
  /** `px` kareleri bu boss dokusunun `G` artgörüntüsünden (`boss_<kıyafet>`; CEO atılması, art/ceo-art.ts) */
  ghost?: string;
  /** `brush`: fırça efekti (systems/brush-view.ts); dış kenar `R` */
  br?: BrushFx;
}
/** Konuşma balonu taşıyabilen her şey (düşman, Murat Bey). */
export interface Speaker {
  x: number;
  y: number;
  dead?: boolean;
  gone?: boolean;
}
/** uçan yazının ömrü (sn) */
const FLOAT_LIFE = 0.7;
export type BubbleStyle = 'enemy' | 'hero' | 'npc' | 'boss';
export interface Bubble {
  e: Speaker;
  t: number;
  /** ilk ömür (sn): açılış ve hızlı yazım yaşı `life - t` (FB6) */
  life?: number;
  text: string;
  style: BubbleStyle;
  /** konuşanın ayağından balon tabanına yükseklik (dünya birimi) */
  top: number;
  /** boss balonunun rengi */
  color?: string;
}
export interface BannerMsg {
  title: string;
  sub: string;
  danger?: boolean;
  /** boss akışı kartı (boss kalktı, kazandın, CEO çıktı): boss ayaktayken düşer, boss yokken sakin pay beklemeden çıkar (T21, systems/boss-hush.ts) */
  boss?: boolean;
}

const TAU = Math.PI * 2;
const CELL = 32;
const gk = (a: number, b: number) => (a + 50000) * 100000 + (b + 50000);

export class GameScene extends Phaser.Scene implements QueueView<Speaker, Bubble> {
  persona: PersonaId = 'pinar';
  rng!: Rng;
  /**
   * Terfi kartı akışı (Faz 3 R21 adım 1): kart sırasını belirleyen her çekim (`faz2-fx` `f2Roll`, Masa Sohbeti,
   * Kapsam Dışı) yalnız bundan. Tohum `rng.seed`'den türer; kozmetik `rng` çağrıları kart sırasını kaydırmaz.
   */
  cardRng!: Rng;
  /** G: zarfın 3'lü zarı (ayrı akış: kart/düşüş sırası kaymaz; `systems/evo-zarf.ts`) */
  zarfRng!: Rng;
  /** G: run'ın evrim kuralı (`modes.json evo`); null = bugünkü (evrim terfi kartından) */
  evoRule: EvoRule | null = null;
  /** Satır kapısı (mod verisi `lineRules`, `line-rule.ts`): Mülakat'ta hikâyeye bağlı satır/sahne yok; null = bugünkü */
  lineRule: LineRule | null = null;
  /** mod yasak listesi (`systems/mode-ban.ts`); kural yoksa null (bugünkü) */
  ban: ModeBan | null = null;
  /** S3 kademe/yuva profili (modes.json tiers; Mülakat Günü dışında null: bugünkü 3 kademe) */
  tier: TierRule | null = null;
  /** Run'da alınan evrimler (kaynak: kart / zarf; bot ve karne ipucu okur) */
  evoLog: { id: string; t: number; src: 'card' | 'zarf' }[] = [];
  /** satır seçimi akışı (D2): diyalog run rng'sini tüketmez, aynı tohum → aynı satırlar */
  lineRng!: Rng;
  /** T30g gem düşme zarı (systems/gem-drop.ts): kendi akışı, kart ve olay zarlarını kaydırmaz */
  dropRng!: Rng;
  /** T30g düşmeyen ölümlerin kasası (run başında sıfır) */
  drop: DropState = emptyDrop();
  /** tek konuşma kuyruğu (ADR 0017 §3): bütün balonlar buradan; kabul kararı admitBubble */
  talk = new SpeechQueue<Speaker>();
  private loop = new FixedStep();
  /** true: simülasyonu yalnızca dışarıdan step() ilerletir (headless test). Çizim yine her karede. */
  manual = false;
  /**
   * T7 his: terfi anı (UIScene `openCards`) gerçek oyunda; elle adımlı kipte kapalı (testler kartı hemen bekler).
   * Kanıt kareleri için çekim aracı açabilir.
   */
  juiceLive = true;
  /** T7 kahraman hissi (systems/feel.ts): hasar FILL, kalkan emiş halkası, gem pop; kozmetik, gerçek ms */
  feel = new HeroFeel();
  private psRed = false;
  /** ara sahne oynarken dünya durur */
  cutting = false;
  /**
   * Tek saat kilidi (systems/clock-lock.ts, ADR 0018 §4): giriş kartı (`intro`, dünya donar, süreli bekçi),
   * Kilitçioğlu (`m55`), CEO mesaisi (`gm`), boss lider (`lead`). `hold` her adımın başında bundan.
   */
  readonly clk = new ClockLock();
  /** boss giriş kartı açık (holdForReveal; saat kilidi `intro`) */
  get revealing() {
    return this.clk.has('intro');
  }
  /** kartta söylenen kahraman cevabı: sahada ikinci kez balon olmasın (`say`); `until` (rt) sonra unutulur */
  introReply: { text: string; until: number } | null = null;
  /** oynayan ara sahnenin bitiş işi (olay eylemi); ara sahne bitince ya da bekçi kaldırınca çalışır */
  private pendingCut: (() => void) | null = null;
  /** kilit bekçisi: sahnesi ölmüş ara sahne 1,5 sn'de kendiliğinden kalkar (T2). Giriş kartınınki saat kilidinde
   * (`intro` süreli: kartın kendi süresi + `INTRO_WATCH_PAD`; BL3: sabit 6 sn D1'in uzun kartını kesiyordu). */
  private cutWatch = new LockWatch(1.5);
  /** hafta zorluğu (meta.weekScale) */
  ws = weekScale(1);
  /** Faz 3 açık mı (bayrak ya da `?faz3`; eğitimde hiç) */
  f3 = false;
  /** Faz 3 R20 Performans Notu (0 = yok; bayrak kapalıyken hep 0) ve birikimli etkisi */
  grade = 0;
  gfx: GradeFx = gradeFx(0, false);
  /**
   * Faz 3 R16 run sayaçları (systems/goals.ts; madde kapalıyken, eğitimde ve Fazla Mesai'de null) ve terfi ekranındaki
   * kilitli B şeridinin temel silahı (`faz2-fx f2Roll` yazar; yoksa null).
   */
  gl: RunGoals | null = null;
  lockedB: string | null = null;
  /**
   * Faz 3 R19 sözleşme (systems/contract.ts; madde kapalıyken, eğitimde ve Fazla Mesai'de Belirsiz Süreli = ×1) ve
   * terfi ekranında seçilecek kart sayısı / sıradaki (Danışman: 2, "1/2 · 2/2").
   */
  contract = DEFAULT_CONTRACT;
  cfx: ContractFx = NO_CONTRACT;
  pickN = 1;
  pickI = 1;
  /**
   * Faz D K5: overlay'deki seçimlerin kaynağı (`systems/progression.ts pickPlan`): `new` yeni terfi (yeni çekiş),
   * `same` Danışman'ın ikinci seçimi. `pickTag` başlık altı etiketi (DANIŞMAN / TOPLU TERFİ ×n).
   */
  pickPlanQ: ('new' | 'same')[] = ['new'];
  /** Faz D Lodos m2 (Rüzgâr Koridoru): `tailUntil` (rt) dolana kadar hız × (1 + tailMul) */
  tailUntil = 0;
  tailMul = 0;
  tailWind(mul: number, secs: number) {
    if (!(mul > 0) || !(secs > 0)) return;
    this.tailMul = mul;
    this.tailUntil = Math.max(this.tailUntil, this.rt + secs);
  }
  /** Faz D stat basamağı: boss'a hasar, dururken hasar (çarpan), boss mermisinden kaçınma (ihtimal); recompute yazar */
  kitBoss = 1;
  kitStand = 1;
  kitDodge = 0;
  /** Faz D karakter kiti (yoksa bugünkü havuz, stat basamağı yok) ve yer değiştirme sorusunda bekleyen değiştirici */
  kit: Kit | undefined = undefined;
  kitPend: ModOption | null = null;
  pickTag = '';
  /** Faz 3 R17: Esnek Kadro kaçınma ihtimali (0 = yok) ve Kıdem seviyesi (Esnek yürürlükteyse 0) */
  esnek = 0;
  kidemLv = 0;
  /**
   * Kalıcı hak etkisi (systems/offer.ts `offerRun`): Mülakat run'ında Teklif Paketi, değilse Hikâye Özlük'ü (upg.json fx,
   * bugünkü sayılar). recompute, dirilme, kart hakları buradan okur.
   */
  ofx: OfferRun = offerRun({ up: {} }, false);
  /** Mülakat run'ı başı pasif (Başlangıç Zimmeti başarımı); Hikâye'de null → Özlük zimmeti */
  ivRelic: Record<string, number> | null = null;
  /** GM fazla mesaisi: 18:00'de GM ayaktaysa kalan süre (sn); 0 = yok */
  overtime = 0;
  /** Fazla Mesai modu (systems/overtime-fx.ts); null = ana gün */
  ot: OtState | null = null;
  /** Fazla Mesai girişi (null = normal mesai) */
  otIn: OtEntry | null = null;
  /** R21 Günün Vakası planı (yalnız Vaka koşusunda; systems/daily-fx.ts) ve bugünün ilk denemesi mi (prim) */
  daily: DailyPlan | null = null;
  dailyFirst = false;
  /** T23 playtest kaydı (Ayarlar'da açıkken; systems/playtest-fx.ts) ve test zorlaması (`ptlog: true`) */
  ptlog: PtRecorder | null = null;
  /**
   * Hasar kaynağı dökümü (yalnız denge botu kurar, `tools/balance.mjs`; oyunda null): candan düşen her parça
   * anahtarıyla. `touch` sıradan temas, `btouch:<boss>` boss teması, `atk:<boss>:<saldırı id>` boss-attacks.json
   * saldırısı, `kene`, `borc`, diğer damagePlayer kaynakları adıyla. Simülasyonu değiştirmez.
   */
  hurtTap: ((k: string, d: number) => void) | null = null;
  private ptForce = false;
  /** gün kazanıldı: "Kal?" kartından sonra akşam akışı (bir kez) */
  dayDone: (() => void) | null = null;
  /** bugün hikâye fazla mesaisi yaşandı (GM 18:00'de ofiste): "Kal" kartı çıkmaz */
  private gmStory = false;
  /** GM çıktıktan sonra gün sonuna kalan süre (sn) */
  leaveT = 0;
  gmLeft = false;
  /** mola (duraklatma): dünya, saat ve müzik durur */
  paused = false;
  timeline!: EventTimeline;
  t = 0;
  rt = 0;
  scale_ = 1;
  /** bu run'da kalan kart yenileme hakkı (Özlük Hakları: Yeniden Değerlendir) */
  rerolls = 0;
  /** son hasarı veren düşman tipi (fesih metni için) */
  killer = 'zombie';
  private dayBanner = false;
  /** açılış anları (Cenk: "mesai başı heyecanlı olsun, düşman sayısıyla değil senaryo ve replikle") */
  private openSaid = false;
  private firstKill = false;
  private firstQ = false;
  over = false;
  /** T24 ölüm anı: can bitti, death kareleri oynuyor; dünya ve girdi donuk, bitince `end(false)` (systems/hero-death.ts) */
  dying: Dying | null = null;
  /** ölüm animasyonunun atlas kare adları (persona başına, ölüm anında okunur) */
  private dyingFrames: string[] = [];
  /** T25c kovulma sahnesi: ölüm anından sonra slam + asansör (`FiredScene` çizer), oyuncu geçince (T28b) `end(false)` */
  firing: Firing | null = null;
  choosing = false;
  pendingLv = 0;
  /** bekleyen kartlardan ikramiye (zarf) olanlar: SV artırmaz, ekran "İKRAMİYE!" (T6, systems/card-pace.ts) */
  bonusLv = 0;
  /** kart beklerken çubuğun tutulduğu puan (card-pace `hold`) */
  xpHold = 0;
  /** açık kartın türü (terfi: SV zaten arttı; ikramiye: zarf) */
  cardKind: CardKind = 'terfi';
  /** bir sonraki terfi ekranının açılabileceği an (rt) */
  lvlReady = 0;
  /** T39: son terfi ekranının kapandığı an (rt); çubuk buradan beri en çok (geçen / floorGap) dolar */
  cardClose = 0;
  /** T39: biriken ek seçim (zarf, boss ödülü, saat kartı): kendi ekranını açmaz, sonraki terfi ekranına +1 seçim */
  extraPicks = 0;
  /** T39: açık ekranda kullanılan ek seçim (İKRAMİYE etiketi) */
  extraNow = 0;
  /** T40: son boss girişi (doğuş ya da giriş kartının son açık karesi, rt); sonraki bossCalm sn ekran yok */
  bossIntroAt = -1e9;
  /** T21: boss sahadayken ertelenen gün olayları / bildirim kartı (systems/boss-hush.ts; kalıcılar sırada, anlıkların en yenisi) */
  hush = new BossHush<DayEvent, BannerMsg & { sys?: boolean }>();
  /** T21: son boss'un düştüğü an (rt); bossCalm sn bekleyen çıkmaz */
  bossEndAt = -1e9;
  /** T21: son `hushNow` çağrısında boss sahada mıydı (düşüş anını yakalar) */
  hushBoss = false;
  /** karaktere özel terfi ayrıcalıkları (data/perks.json, systems/perks.ts) */
  perks: Record<string, number> = {};
  storyT = 0;
  sinirT = 0;
  terasT = 20;
  /** Rollback (Erhan): hazır mı, kalan bağışıklık; Lodos'un uyardığı olaylar */
  rollT = 0;
  invulnT = 0;
  /** Don Juan Nuri: yalaka vuruş sayacı, saatlik fatura (oyun sn) */
  nuriT = 0;
  billT = 0;
  /** hayatta kalma aracı (Pınar kalkan, Nuri devirme iyileşmesi, Hüseyin tutanak; systems/survival.ts) */
  surv: SurvState = survInit();
  /** Sicil Dosyası: bu mesaide yenilen boss'lar ve süreleri (gerçek sn) */
  bossLog: { type: string; sec: number }[] = [];
  /** Survivor başarım olguları (Mülakat run'ı): son hasar anı (gerçek sn), hasarsız devrilen boss, yapılan evrimler */
  lastHurt = -Infinity;
  ivNoHit = 0;
  ivEvos: string[] = [];
  /** Gün Defteri (ADR 0021): bu mesaide sahaya giren boss tipleri (yenilse de yenilmese de) */
  bossMet: string[] = [];
  warned = new Set<unknown>();
  tazUsed = 0;
  /** Fatura Kes: gün içinde biriken ek prim (₺) */
  bonusPay = 0;
  /** şu anki kariyer unvanı (data/career.json) */
  title = '';
  /** level-up'ta sunulan kartlar (UI ve headless test okur; Faz 2 açıkken Tadil/departman kartları da) */
  options: CardOption[] = [];
  /** Faz 2 run durumu (systems/faz2.ts, sahne yapıştırıcısı systems/faz2-fx.ts); onaysızken `on: false` */
  f2: Faz2Run = newRun(false);
  /** Faz 2 R13: bugünkü boss gündem maddeleri (boss tipi → madde id; kapalıyken boş) */
  bmod: Record<string, string> = {};
  /** test kancası (init `bmod`) */
  bmodIn: Record<string, string> | null = null;
  p!: Player;
  ps!: Phaser.GameObjects.Sprite;
  /** kahraman dış çizgisi (R5, ui/hero-outline.ts): persona renginde 1 px, kahramanın arkasında aynı kare */
  psOl: Phaser.GameObjects.Image | null = null;
  en: Enemy[] = [];
  bosses: Enemy[] = [];
  /** oyuncunun en son vurduğu boss/Sizi (ölmüş olabilir); HUD boss çubuğu bunu izler (`systems/boss-target.ts`) */
  lastHitBoss?: Enemy;
  /** mod kamerası (1b, `ui/camera-mode.ts`; init'te `cameraFor(cfg)`): zoom kuralı + doğuş halkası */
  cam: CameraDef = CAMERAS.classic;
  /** doğuş halkası dikeyde de görüş kutusu kenarı mı (`cam.ring === 'edge'`; `view().edge`, `spawnDist`) */
  ringEdge = false;
  /**
   * Boss gibi gösterilenler (zemin halkası, ekran dışı ok + mesafe, HUD boss çubuğu; kök CLAUDE.md görsel kuralı):
   * boss'lar + Survivor finalinde Sizi Ararız (ADR 0022). Sizi boss listesinde değil: ödül, karne, hedefleme dışı.
   */
  get marked(): Enemy[] {
    const s = this.iv?.sizi;
    return s?.length ? [...this.bosses, ...s] : this.bosses;
  }
  /** düşman mermileri ve İK'nın not bantları */
  ebul: EnemyBullet[] = [];
  bands: Band[] = [];
  /** boss alanının kahramanı yavaşlatması (T31 Mute Bey "sessize"; zone `slow`): kalan sn + hız çarpanı */
  atkSlowT = 0;
  atkSlowK = 1;
  /** boss girişinde ağır çekim süresi (sn, dünya ×0,3) */
  slowmo = 0;
  /** terfi seçiminden sonra: dünya yavaşlaması ve hasar almama kalan süresi (sn; systems/pick-grace.ts) */
  pickSlow = 0;
  pickGrace = 0;
  /** Kilitçioğlu ayaktayken saat durur */
  hold = false;
  /** BL1 Boss lider durumu (systems/boss-lead-fx.ts); bayrak kapalıyken null */
  lead: BossLead | null = null;
  /** T7 boss yoğunluğu (systems/boss-density-fx.ts): ikame + geri dönüş dalgası; eğitim/Fazla Mesai/kapalıyken null */
  dens: DensRun | null = null;
  gems: {
    x: number;
    y: number;
    v: number;
    mag?: boolean;
    sp?: number;
    got?: boolean;
    /** Onay Salih'in izinde: mühürlü, toplanamaz (systems/bugs.ts) */
    seal?: boolean;
    /** T30g altın gem (kasa gem'i ya da değer ≥ drop.tier.big): toplanınca kısa parlama */
    gold?: boolean;
    /** taşma gem'i (`systems/gem-cap.ts`, loot `gemCap`): tavan üstü gem'lerin değeri burada birikir */
    ovf?: boolean;
    /** değer kademesi (T34C renk körü işareti; yoksa küçük) */
    tier?: GemTier;
    o: Phaser.GameObjects.Image;
  }[] = [];
  /** 300 gem üstü taşan puan; bir sonraki toplanan gemle birlikte gelir */
  bank = 0;
  w: Record<string, number> = {};
  pas: Record<string, number> = {};
  wt: Record<string, number> = {};
  /** silah id → toplam hasar */
  stats: Record<string, number> = {};
  /** yerdeki eşyalar ve toplananların sayısı (test/istatistik) */
  picks: Pick[] = [];
  /** F6W gram altın (systems/bullion-fx.ts); kapalıyken (Fazla Mesai, eğitim, Vaka, `?gold=0`) null */
  bullion: BullionSt | null = null;
  /** C kırılabilir dekor + zemin eşyası (`systems/loot-fx.ts`); mod `loot` profili kapalıyken null */
  loot: LootRun | null = null;
  /** loot paketi: büyük gem'in altındaki parlayan halka (kural `halo`; gem toplanınca/silinince söner) */
  gemHalo = new Map<GameScene['gems'][number], Phaser.GameObjects.Ellipse>();
  picked: Record<string, number> = {};
  npcs: Npc[] = [];
  muratVisits = 0;
  /** Murat Bey'in ara sahnesi bekliyor: Murat ekrana girince açılır (QA B4: sahne Murat görünmeden oynuyordu) */
  private muratCue: { n: Npc; list: CutPanel[]; ev: DayEvent } | null = null;
  /** Bugünün twist etkisi (prototipte S.mod = SV.next): 'murat' çayı ikiye katlar vb. Twist üretimi dilim 6. */
  mod: string | null = null;
  /**
   * Çayın bugünkü etkisi (`day-log.ts teaMod`): twist (`mod`) ya da dünkü "Lafı kes" bayrağı (`murat.kus`, değeri
   * `policy.json flags`). Twist Murat'a dairse twist geçerli, üst üste binmez.
   */
  teaMod: string | null = null;
  /** Gün Defteri etiket takma adları (npc ve bark bağlamı; `day-log.ts dayTags`): `ypick:murat-cut`, `flag:murat.kus`… */
  dayTags: readonly string[] = [];
  /** bugünün sabah durumu (data/commute.json; etkileri recompute'ta ve puan toplamada) */
  morn: string | null = null;
  /** günün gündemi ve mesai laneti (systems/agenda.ts) + birleşik etkileri; eğitim/yolculukta yok */
  agenda: string | null = null;
  curse: string | null = null;
  dfx: DayFx = NO_FX;
  /** Faz E: mesai başı seçim/hediye durumu (systems/choices-fx.ts initChoiceRun) */
  chx: ChoiceRun | null = null;
  private dayIn: { agenda?: string | null; curse?: string | null } = {};
  /** bugünün ruh hali (data/dossier.json; gerçek mesaide seçilir) */
  mood: string | null = null;
  shots: Shot[] = [];
  beams: Beam[] = [];
  posts: Post[] = [];
  /** Legacy Kod birikintileri */
  puddles: Puddle[] = [];
  speech!: Speech;
  private office?: Office;
  /** E6 duvar çarpışması (yalnız oyuncu; düşman/mermi geçer): kat planı varken run tohumundan */
  walls?: WallGrid;
  /** Oda fiziği (modes.json wallRules; Mülakat Günü `solid`): düşman/mermi/alan duvardan geçmez; yoksa null. */
  room: RoomSolid | null = null;
  /** `hit` görüş hattı başlangıcı (alan etkisi/mermi merkezi, yer noktası); yoksa kahramanın ayağı. Yalnız `room`. */
  hitFrom: { x: number; y: number } | null = null;
  /** metrobüs eğitimi modu */
  tutorial = false;
  /** her günkü yolculuk (tutorial'ın kısa hâli): araç türü ve sonrasındaki paneller */
  ride: string | null = null;
  private rideAfter: CutPanel[] = [];
  tut: TutState | null = null;
  /** yörünge silahlarının o adımdaki noktaları (`f`: atlas karesi; yoksa post-it) */
  /**
   * Yörünge öğeleri (Post-it, Tepsi Turu). `px` (T9b): PixelLab karesi (çay bardağı / Çay Ocağı tepsisi, ×1), yoksa
   * atlas `f` (fxUp); `tr` iz (2 ve 4 adım önceki konum, yalnız çizim).
   */
  orbit: {
    x: number;
    y: number;
    f?: string;
    px?: PxfxName;
    /** tam sayı ölçek (seken tepsi 2: kalabalıkta seçilsin); yoksa 1 */
    sc?: number;
    /** `f` karesinin dokusu (S2 kodla çizilen silah kareleri `s2w`); yoksa atlas `sp` */
    tex?: string;
    /** iz: açı, yarıçap, merkez, adım başı açı farkı (işaretli) */
    tr?: { a: number; R: number; cx: number; cy: number; da: number };
    /** fırça izinin silahı (systems/brush-view.ts) */
    w?: string;
  }[] = [];
  orbitA = 0;
  fx: Fx[] = [];
  /** ölüm piksel dağılması (kozmetik, systems/shatter.ts) */
  shatter = new Shatter();
  /** yerde kalan kâğıt/leke (kozmetik, systems/debris.ts) */
  debris = new Debris();
  /** silah/efekt ışığı havuzu (systems/glow.ts) */
  private glow!: GlowPool;
  /** kahramanın hemen arkasındaki ışık (ulti patlaması); derinlik her kare kahramanınkinin bir altı */
  private glowUnder!: GlowPool;
  /** fazla mesai karanlığı: hedef (setOvertimeDark) ve yumuşak geçişli düzey 0–1 */
  private darkOn = false;
  private darkMax = 1;
  /** geçiş hızı (düzey / ms): bugünkü ~0,7 sn; R22 `fade` ile 2 sn (systems/lights.ts darkRate) */
  private darkRate = DARK_RATE0;
  dark = 0;
  private darkRect?: Phaser.GameObjects.Rectangle;
  /** mekân karanlığı (survivor.json venues.<id>.dark): taban düzey + düz örtü yerine ışık halkalı örtü */
  private get vDark() {
    return SURVIVOR.venues[this.venue]?.dark;
  }
  private haloImg?: Phaser.GameObjects.Image;
  /**
   * R22 Işıklar kapandı (systems/lights.ts): `lightsOut` bu run'da 17:30 karartması olacak mı (kapı + gün), `lightsDone`
   * tetiklendi mi, `darkBy` karanlığın sahibi (R22 17:30–18:00, sonra 18:00 GM anı devralır: düzey korunur, sıçrama
   * yok). `shift` boss renk kayması alt bayrağı; `toneRect` ortam tonu örtüsü.
   */
  lightsOut = false;
  lightsDone = false;
  /** persona tepkisi: söyleneceği en erken an (rt) ve satır; boss girişi repliği önce konuşur */
  private lightsQ: { t: number; line: string } | null = null;
  darkBy: 'r22' | 'gm' | null = null;
  shift = false;
  private toneRect?: Phaser.GameObjects.Rectangle;
  /** son karenin gerçek süresi (sn); dünya donukken 0 (kozmetik efektler için) */
  private frameDt = 0;
  /**
   * FB7 (Cenk 2026-12-04: "boss ve silahları, silah efektleri bir tık büyüsün"): boss sprite'ı ve silah görselleri
   * (mermi, kıvılcım, efekt pikseli, evrim patlaması) için çizim ölçeği; her karede `upScale(zoom)` (telefon 1,25,
   * Retina 1,33, 1080p 1,5, zoom 1'de 1). Büyümüş sanat pikseli yine bütün cihaz pikseli. Yalnız çizim: çarpışma
   * yarıçapı, menzil ve hasar alanı (ve onları gösteren halka/elips sınırları) değişmez.
   */
  fxUp = 1;
  grid = new Map<number, Enemy[]>();
  spawnT = 0.6;
  /** açılış seyreği (H3; BAL.enemy.opening): kalan zombi, sıradakine kalan dünya sn'si, ilk açı */
  openN = 0;
  openT = 0;
  openA = 0;
  /** gerilim yönetmeni (systems/momentum.ts): doğma hızını birikme / doruk / nefes evreleriyle oynatır */
  mom = new Momentum();
  /** F6L grup doğuşu (systems/waves.ts); kapalıyken (`?groups=0`, eğitim, Fazla Mesai) null */
  waves: WaveDirector | null = null;
  /** Survivor Mülakat Günü (ADR 0022; `RunConfig.iv`): kart, imza olaylar, 18:00 finali; kapalıyken null */
  iv: IvRun | null = null;
  /** T32 Survivor 09:00 açılış müziği (çan + riff; systems/opening-bell.ts); diğer modlarda ve sessizde null */
  private bell: OpeningBell | null = null;
  /** Hikâye 09:00 mesai gongu (Survivor'ın kendi 9 çanlı açılışı var) */
  private gong: ShiftGong | null = null;
  /** Mülakat temas tavanı (survivor.json touchCap; diğer modlarda Infinity = bugünkü davranış) */
  ivCap = Infinity;
  /**
   * Aday Beyan Formu (survivor-mode.md §8; systems/form.ts): imzalanan kademenin birikimli etkisi. Formsuz mod ve K0 →
   * `FX0` (bütün çarpanlar 1, bayraklar kapalı: bugünkü davranış bayt bayt, RNG çekilmez).
   */
  form: FormFx = FX0;
  /** run'ın mekânı (init; systems/venue.ts): harita, mülakat kartı, başarım ve form kademesi buradan okur */
  venue = SURVIVOR.venue;
  /** mekânın Mülakat verisi (`venueData`: satır tipleri); Açık Ofis'te `SURVIVOR`'ın kendisi */
  ivS = SURVIVOR;
  /** mekânın doğuş akışı (`venues.<id>.flow`); yoksa her yönden */
  flow: VenueFlow | undefined;
  /** test/bot kancası: zorlanan kademe (init; yoksa null → kayıttaki seçim) */
  private formIn: number | null = null;
  /** K8 Kamera Her Yerde durumu ve bu adımın düşman hız katı (1 = kapalı) */
  private camSt: CamState = { idle: 0, lv: 0 };
  camK = 1;
  private ivG: Phaser.GameObjects.Graphics | null = null;
  /** atılan düşmanın yer hattı (systems/dasher-fx.ts; ilk atılan düşmanda kurulur) */
  private dashG: Phaser.GameObjects.Graphics | null = null;
  /** atılan düşman sayaçları (bot DUMP `iv.dash`: uyarı, atılma, temas eden atılma) */
  dashStat = { tele: 0, go: 0, hit: 0 };
  rule = 'pzt';
  /**
   * Sürükle-yürü joystick'i (CSS px). `id`: onu başlatan parmak (Phaser pointer id); yalnız o parmağın hareketi ve
   * kalkışı joystick'i etkiler, ikinci parmak (ulti düğmesi) onu ezmez. Testler `id`'siz atar.
   */
  joy: Joy | null = null;
  /** joystick girdisi, yön değişiminde kısa yumuşatılmış (systems/joystick.ts) */
  private joyV: Vec = { x: 0, y: 0 };
  /** UIScene ulti düğmesinin dokunma alanı (CSS px); orada başlayan parmak joystick olmaz. Düğme gizliyken null. */
  ultiZone: { x: number; y: number; w: number; h: number } | null = null;
  /**
   * F5S görünür joystick tabanı (ui/joy-pad.ts her kare yazar; mantıksal px). Bölgesinde başlayan parmak tabanın
   * merkezine bağlanır (`padJoy`); null iken (fare/klavye, katman açık) parmağın altında başlayan joystick.
   */
  padZone: PadPlace | null = null;
  private ultiFull = false;
  /** ulti çubuğu (systems/ulti.ts); ulti tanımı olmayan personada ve yolculukta null */
  ultiBar: UltiBar | null = null;
  /** Mahmut ultisi: kalan dokunulmazlık (gerçek sn) */
  ultiShield = 0;
  /** Serkan ultisi: toplama noktası */
  ultiPt: { x: number; y: number } | null = null;
  /** B dalgası ultilerinin geçici durumu (Erhan rüzgârı, Mehmet kopyaları, Timur hızı, Nuri'nin tarafı) */
  ultiSt: UltiState = { t: 0 };
  /** otomatik ulti boss girişinden sonra bekler (sn) */
  ultiWait = 0;
  /** otomatik ulti zorlaması (bot/test: true/false); null = Ayarlar'daki "Otomatik ulti" */
  ultiAuto: boolean | null = null;
  /** son ulti basışı (Phaser saati, ms; 150 ms debounce) */
  private ultiPress = -1e9;
  keys!: Record<string, Phaser.Input.Keyboard.Key>;
  fxLayer!: Phaser.GameObjects.Graphics;
  /** T34C XP kristali işareti (renk körü / yüksek kontrast): gem'lerin hemen üstünde, kapalıyken boş */
  a11yLayer!: Phaser.GameObjects.Graphics;
  /** zemin işaretleri (alan silahları, kıdemli halkası): karakterlerin altında */
  groundLayer!: Phaser.GameObjects.Graphics;
  /** oyuncu bir kıdemlinin alanında mı (hareket ×0,7) */
  kAura = false;
  /** ofis böcekleri: Fitne'nin dedikodu izi, oyuncu yavaşlaması, yapışan kene sayısı */
  trail: Trail[] = [];
  bugSlow = 1;
  latched = 0;
  /** ofis böcekleri: konuşma kapısı, Moral bozuk, Onay Salih izi, CC sürüsü */
  bug = new BugState();
  private trailG!: Phaser.GameObjects.Graphics;
  /** konuşma balonları — yalnızca veri; UIScene ekran katmanında (keskin, titremeden) çizer */
  bubbles: Bubble[] = [];
  /** uçan hasar/bilgi yazıları — yalnızca veri; UIScene çizer */
  /** uçan yazılar; s: ölçek (kritik/büyük vuruş, boss) */
  floats: {
    x: number;
    y: number;
    v: string;
    t: number;
    c: string;
    s?: number;
    /** hasar sayısı ('num') ya da kritik ('crit'): NUM_CAP'e sayılır */
    k?: 'num' | 'crit';
    /** hasar sayısının değeri (F5K birleştirme) */
    n?: number;
    /** ömür (sn; yoksa FLOAT_LIFE): okunacak uzun yazı (F6W altın esprisi) daha uzun kalır */
    L?: number;
  }[] = [];
  /** vuruş donması (gerçek ms): boss devrilince, boss evresinde, ultide, ağır darbede (hafif vuruşta yok) */
  hitStop = 0;
  /** Faz C vuruş kıvılcımları (systems/vfx.ts): havuzlu, en çok SPARK_CAP; simülasyon saatiyle */
  sparks = new SparkPool();
  /** ekrandaki hasar sayısı (NUM_CAP sınırı) */
  private numN = 0;
  /** sessiz (alan/birikinti) hafif vuruş sayacı: üçte birine kıvılcım */
  private quietN = 0;
  private sparkImg?: VfxImgPool;
  /** silah kimliği görselleri: dünyada (kaşe izi, Excel hücreleri, faks kâğıdı, lazer noktası) ve zeminde (Legacy) */
  private decoImg?: VfxImgPool;
  private groundImg?: VfxImgPool;
  /** düşman ayak gölgeleri (systems/shadow-pool.ts; eskiden groundLayer fillEllipse) */
  private shadows!: ShadowPool;
  /** T3 PixelLab efektleri (`pxfx` dokusu): isabet (latte/Venti/post) ve ölüm, ikisi de ayak sırasında */
  private pxTop?: VfxImgPool;
  private pxDeath?: VfxImgPool;
  /**
   * T9b kahraman silahı isabetleri (faks, Legacy, kartvizit, çay, rüzgâr) ve Altın Kartvizit izi: sabit kapasiteli
   * havuz (`SparkPool`, simülasyon saati, RNG yok), tek doku `pxfx`; isabet vurulan düşmanın ayak sırasında.
   */
  pxSparks = new SparkPool(PX_HIT_CAP, PX_HIT_LIGHT);
  private pxHitImg?: VfxImgPool;
  /** düşman ölüm kareleri (systems/corpses.ts) */
  private corpses = new Corpses(ENEMY_LOOK.corpse);
  private corpseImg!: VfxImgPool;
  /** T9b Legacy/Monolit birikintisi (zemin; Monolit levhası y sırasında) ve Tepsi Turu izi */
  private pxGround?: VfxImgPool;

  /** fırça efektleri (Hale, Timur; art/brush-table.ts) */
  brush?: BrushView;
  /** ölüm efekti seçimi: aynı adımdaki ölüm sayısı ve oynayan efekt sayısı (`systems/death-fx.ts`) */
  private deathRt = -1;
  private deathN = 0;
  private deathLive = 0;
  bubbleT = 3;
  private orbitSpr: Phaser.GameObjects.Image[] = [];

  constructor() {
    super('Game');
  }
  /** Bu run'ın değişmez girdisi (ADR 0016 §2; systems/run-config.ts). Mod bayrakları buradan türer. */
  cfg!: RunConfig;
  /**
   * Run girişi: `RunConfig` ya da bugünkü sahne verisi (testler, denge botu; `toRunConfig` adaptörü çevirir). Run
   * alanları yalnız burada kurulur (sahne örneği yeniden kullanılır; restart'ta sızıntı yok).
   */
  init(d: RunConfig | LegacyRunData) {
    const cfg = runConfig(d); // akış yönetmeni RunConfig yollar; testler/bot eski veriyi (adaptör)
    this.cfg = cfg;
    this.cam = cameraFor(cfg);
    this.ringEdge = ringEdge(this.cam);
    const dbg = cfg.debug;
    this.otIn = cfg.mode === 'overtime' ? 'title' : null;
    this.ptForce = dbg.ptlog;
    this.bmodIn = dbg.bmod;
    this.ultiFull = dbg.ultiFull || FULL_HOOK;
    this.dayIn = { agenda: dbg.agenda, curse: dbg.curse };
    this.ride = cfg.ride?.sc ?? null;
    this.rideAfter = cfg.ride ? [...cfg.ride.after] : [];
    this.tutorial = cfg.mode === 'tutorial';
    this.persona = cfg.persona;
    // F4H: takvim kapsamı run'ın Hikâye diliminden (yönetmen sabah kurar; doğrudan Game açan test/bot için güvence)
    Save.apply((sv) => useScope(sv, this.sliceNow() ? 'story' : 'survivor'));
    this.manual = dbg.manual;
    this.bell = bellOn({ ...cfg, manual: this.manual, silent: Audio.silent, muted: Audio.muted })
      ? new OpeningBell()
      : null;
    this.gong = gongOn({ ...cfg, manual: this.manual, silent: Audio.silent, muted: Audio.muted })
      ? new ShiftGong()
      : null;
    this.juiceLive = !this.manual;
    this.feel = new HeroFeel();
    this.psRed = false;
    // R21 Vaka: kayıt run boyunca tutulur (Save.hold), gün değerleri plandan; kısa mesai, tohum tarihten
    this.daily = cfg.daily as DailyPlan | null;
    this.dailyFirst = this.daily ? dailyEnter(this.daily).first : false;
    this.rng = new Rng(cfg.seed);
    this.cardRng = streamRng(this.rng.seed, 'card');
    this.zarfRng = streamRng(this.rng.seed, 'zarf');
    this.evoRule = evoRuleOf(cfg);
    this.ban = banOf(cfg); // mod yasak listesi (modes.json ban; Mülakat: Sunum Lazeri + PROJEKSİYON)
    this.tier = tierRuleOf(cfg); // S3 5 kademe, 5 + 5 yuva, yeni pasifler (yalnız Mülakat Günü)
    this.evoLog = [];
    this.lineRng = streamRng(this.rng.seed, 'line');
    this.dropRng = streamRng(this.rng.seed, 'drop');
    this.drop = emptyDrop();
    this.iv = cfg.iv ? newIvRun(this.rng.seed) : null;
    if (this.iv) buildFinale(this);
    this.ivCap = this.iv ? ivTouchCap() : Infinity;
    this.formIn = formForce(d, typeof location !== 'undefined' ? location.search : '');
    // yarıda bırak / devam et (modes.json resume; kapalı modda null, kayda dokunmaz): devamda imzalanan kademe aynı
    const snap = resumeInit(this, cfg);
    if (snap) this.formIn = snap.k;
    this.venue = Save.apply((sv) =>
      runVenue(sv, {
        iv: !!this.iv,
        daily: !!this.daily,
        snap: snap?.venue,
        search: typeof location !== 'undefined' ? location.search : '',
      }),
    );
    if (this.iv) this.iv.venue = this.venue;
    this.ivS = venueData(this.venue);
    this.flow = this.iv ? SURVIVOR.venues[this.venue]?.flow : undefined;
    this.camSt = { idle: 0, lv: 0 };
    this.camK = 1;
    this.waves = makeWaves(
      this.rng.seed,
      this.tutorial,
      cfg.mode === 'overtime',
      this.iv ? SURVIVOR.scale : undefined, // oyun sn / gerçek sn
    );
    this.bullion = makeBullion(typeof location !== 'undefined' ? location.search : '', this.rng.seed, {
      rule: ruleOf(cfg, false),
      tutorial: this.tutorial,
    });
    this.talk = new SpeechQueue<Speaker>();
    LINES.beginRun();
    this.lineRule = lineRuleOf(cfg);
    setLineRule(this.lineRule); // run'ın satır defteri (kapı yoksa bütün satırlar)
    this.clk.clear(); // önceki run'ın saat kilidi (yarıda kalan giriş kartı) taşınmaz
    this.introReply = null;
    // BL1 Boss lider: bayrak kapalıyken null (hiçbir kanca çalışmaz)
    this.lead = this.tutorial
      ? null
      : makeLead(typeof location !== 'undefined' ? location.search : '', this.rng.seed);
    this.dens = makeDens(
      typeof location !== 'undefined' ? location.search : '',
      this.rng.seed,
      this.tutorial,
      cfg.mode === 'overtime',
    );
  }

  create() {
    const P = PERSONA[this.persona];
    {
      // Faz 3 (bayrak kapalıyken hepsi bugünkü gibi): Özlük v2 eğitim dışında, Performans Notu yalnız ana günde
      const q = typeof location !== 'undefined' ? location.search : '',
        sv = Save.data;
      this.f3 = !this.tutorial && faz3On(q);
      this.grade = this.f3 && !this.otIn && !this.daily && !this.iv ? gradePick(sv) : 0; // Vaka, Mülakat: Not yok
      // Aday Beyan Formu: kademe kayıttan (mekân seçimi), test/bot kancası sahne verisi `form` ya da `?test&form=N`
      this.form = formRuleOf(this.cfg) ? formFx(this.formIn ?? pickOf(sv, this.venue)) : FX0;
      this.gfx = gradeFx(this.grade, faz2On(q));
      if (!this.form.revive) this.gfx = { ...this.gfx, revive: false }; // K10 Hibrit Model: dirilme yok (Kıdem Tazminatı dahil)
      this.esnek = this.iv ? 0 : esnekP(sv, this.f3); // Mülakat: Teklif Paketi'nde Esnek Kadro yok
      this.kidemLv = kidemLv(sv, this.f3);
      this.ofx = offerRun(sv, !!this.iv, { done: achDone(sv), kidemLv: this.kidemLv });
      this.ivRelic = this.iv ? ivPas(sv, achOpen(sv, 'relic:zimmet')) : null;
      // R19: sözleşme (hedef sistemi açıksa tip hedefiyle açılmış olmalı; Vaka'da R21 `daily: true` → Belirsiz)
      const gates = f3Gates(q);
      this.contract =
        this.tutorial || this.otIn
          ? DEFAULT_CONTRACT
          : contractFor(sv, {
              daily: !!this.daily, // R21: Vaka'da Belirsiz
              gate: gates.contract,
              open: (id) => !gates.goals || optionOpen(sv, { contract: id }),
            });
      this.cfx = contractFx(this.contract);
      // R22: kapı kapalıyken ikisi de false, oyun bugünkü gibi (systems/lights.test.ts)
      this.lightsOut =
        lightsGate(q) &&
        lightsDay({
          week: Save.weekNo(),
          dayIdx: Save.dayIdx(),
          finale: finaleSeen(sv), // oynanan kapsamın finali (F4H)
          tutorial: this.tutorial,
          ot: !!this.otIn || !!this.daily || !!this.iv, // Mülakat Günü: takvimsiz (ADR 0022)
        });
      this.shift = shiftGate(q);
      // R16: göç (geriye dönük hesap) run başında, bu run sayılmadan önce; sayaçlar run sonunda kayda
      this.gl = null;
      this.lockedB = null;
      if (!this.tutorial && !this.otIn && !this.daily && goalsOn(q)) {
        syncGoals(sv, goalCtxOf(q));
        Save.write();
        this.gl = newRunGoals();
      }
    }
    Object.assign(this, {
      t: 0,
      rt: 0,
      over: false,
      dying: null,
      firing: null,
      choosing: false,
      pendingLv: 0,
      bonusLv: 0,
      xpHold: 0,
      cardKind: 'terfi',
      lvlReady: 0,
      cardClose: 0,
      extraPicks: 0,
      extraNow: 0,
      bossIntroAt: -1e9,
      hush: new BossHush<DayEvent, BannerMsg & { sys?: boolean }>(),
      bossEndAt: -1e9,
      hushBoss: false,
      perks: {},
      storyT: 0,
      sinirT: 0,
      terasT: 20,
      rollT: 0,
      invulnT: 0,
      nuriT: 0,
      billT: 0,
      surv: survInit(),
      bossLog: [],
      lastHurt: -Infinity,
      ivNoHit: 0,
      ivEvos: [],
      bossMet: [],
      warned: new Set(),
      tazUsed: 0,
      bonusPay: 0,
      title: careerTitle(this.persona, 1),
      options: [],
      en: [],
      bosses: [],
      lastHitBoss: undefined,
      ebul: [],
      bands: [],
      atkSlowT: 0,
      atkSlowK: 1,
      slowmo: 0,
      pickSlow: 0,
      pickGrace: 0,
      hold: false,
      gems: [],
      gemHalo: new Map(),
      bank: 0,
      w: P.start2
        ? { [banSwap(P.start, this.ban)]: 1, [banSwap(P.start2, this.ban)]: 1 }
        : { [banSwap(P.start, this.ban)]: 1 },
      puddles: [],
      pas: this.ivRelic ?? zimmetPas(Save.data, this.f3), // R17 Başlangıç Zimmeti (Mülakat: başarımla)
      wt: {},
      stats: {},
      shots: [],
      beams: [],
      posts: [],
      orbit: [],
      orbitA: 0,
      fx: [],
      spawnT: 0.6,
      openN: BAL.enemy.opening.n,
      openT: BAL.enemy.opening.at,
      openA: 0,
      bubbles: [],
      picks: [],
      picked: {},
      npcs: [],
      muratVisits: 0,
      muratCue: null,
      mod: selfMod(this.persona, Save.data.next), // Murat Bey: "Murat döndü / küs" etkisi kendisine işlemez
      morn: this.tut ? null : (Save.data.morn ?? null),
      mood: null,
      scale_: PACE.scale,
      rerolls: this.ofx.fx.reroll,
      killer: 'zombie',
      dayBanner: false,
      openSaid: false,
      firstKill: false,
      firstQ: false,
      bubbleT: 3,
      floats: [],
      orbitSpr: [],
      rule: DAYRULE[Save.dayIdx()].id,
      // R20: not ≥ 1 iken hafta rampası donar, notun eksenleri üstüne
      ws: gradeWs(
        this.tutorial ? weekScale(1) : weekScale(gradeWeek(Save.weekNo(), this.grade), Save.dayIdx()), // hafta + gün eğrisi
        this.gfx,
      ),
      overtime: 0,
      ot: null,
      dayDone: null,
      gmStory: false,
      lightsDone: false,
      lightsQ: null,
      darkBy: null,
      darkRate: DARK_RATE0,
      leaveT: 0,
      gmLeft: false,
      trail: [],
      bugSlow: 1,
      latched: 0,
      bug: new BugState(),
    });
    // Mülakat Günü (ADR 0022): takvim yok → gün kuralı Pazartesi, hafta 1 eğrisi, dünden etki yok, sabah yok; saat
    // `survivor.json scale` (7,5 dk). Yenilmeyen boss çekilmez (bosses.ts `!s.iv`).
    if (this.iv)
      Object.assign(this, { rule: 'pzt', ws: weekScale(1), mod: null, morn: null, scale_: SURVIVOR.scale });
    this.trailG = this.add.graphics().setDepth(-900);
    // tembel kurulan zemin çizimleri: sahne yeniden başlayınca eskisi yok edilmiş olur (görüntü listesi temizlenir)
    this.ivG = this.dashG = null;
    this.dashStat = { tele: 0, go: 0, hit: 0 };
    // Gün Defteri (ADR 0021): dünkü olayların bayrakları ve etiket takma adları; `murat.kus` bugün Murat Bey'in elden çayını azaltır
    {
      const dc = this.tut || this.tutorial || this.iv ? {} : dayCtx(),
        flags = new Set(dc.flags ?? []);
      if (KUS_HOOK) flags.add(KUS);
      this.teaMod = teaMod(this.mod, flags, isSelfMurat(this.persona));
      this.dayTags = dayTags({ ...dc, flags }, this.mod);
    }
    // ruh hali (karakter dosyası): yalnız gerçek mesaide, dünküyle aynısı gelmez
    if (!this.tut && !this.tutorial && !this.otIn) {
      const recentMood = recentOf(Save.data.hist, 'mood', this.persona);
      this.mood = pickMood(
        this.persona,
        Save.data.day,
        Save.data.runs,
        recentMood.length ? recentMood : Save.data.lastMood,
      ).id;
      Save.data.lastMood = this.mood;
      Save.data.hist = remember(Save.data.hist ?? {}, 'mood', this.persona, this.mood);
      Save.write();
    }
    // Vaka: oyuncunun serisi gerilimi kaydırmasın (herkese aynı başlangıç)
    this.mom = new Momentum(this.tutorial || this.daily ? 0 : dayBias(Save.data.stats?.streak ?? 0));
    if (this.daily) this.events.once('shutdown', dailyAbort); // yarıda kaldıysa kayıt Vaka öncesine
    {
      const r = this.tutorial
        ? { agenda: null, curse: null }
        : this.iv
          ? { agenda: ivAgenda(this.persona, this.dayIn.agenda, location.search), curse: null } // Mülakat: gündem kalır, lanet yok (ADR 0022)
          : resolveDay(this.dayIn, typeof location !== 'undefined' ? location.search : '', Save.data);
      this.agenda = r.agenda;
      // R20 Not ≥ 1: lanet zorunlu (kart atlanmışsa günün ilk adayı)
      this.curse =
        this.tutorial || this.iv
          ? r.curse
          : forcedCurse(this.gfx, r.curse, () =>
              pickCurses(
                {
                  persona: this.persona,
                  rule: DAYRULE[Save.dayIdx()].id,
                  week: Save.weekNo(),
                  morn: Save.data.morn,
                  mod: Save.data.next,
                },
                Save.data.day,
                Save.data.runs,
                Save.data.hist,
              ),
            );
      this.dfx = this.tutorial ? NO_FX : mergeFx(agendaOf(r.agenda), curseOf(this.curse));
    }
    {
      // Faz 2 R13: boss gündem maddeleri ("Ertelendi" çizelgeyi kaydırır); kapalıyken çizelge aynı
      const plan = this.iv
        ? {
            mods: {},
            events: ivEvents(
              this.rng.seed,
              EVENTS,
              formElites(this.form, this.ivS),
              SURVIVOR.venues[this.venue],
            ),
          } // Mülakat: §2.3 saat senaryosu (+ K4 ek elit), boss maddesi yok
        : f2BossPlan(
            this,
            this.tutorial ? [] : shiftBosses(scaleEvents(evenBosses(EVENTS), this.dfx.ew), this.dfx.boss),
          );
      this.bmod = plan.mods;
      // Murat Bey oynanırken 10:30 çay ziyareti yerine onaylı sistem satırı (systems/self-murat.ts)
      // F4E E2: Hikâye diliminde sabah duyurusu (yalnız ara sahne olayı; kapalıyken çizelge aynı)
      const evs = withStoryEvents(
        plan.events,
        !this.tutorial && !this.iv && this.sliceNow() ? storyEvents(Save.weekNo(), Save.dayIdx()) : [],
      );
      this.timeline = new EventTimeline(selfMuratEvents(evs, this.persona, CHOICES.v2?.selfTea));
    }
    this.loop.reset();
    this.p = {
      x: 0,
      y: 0,
      dx: 1,
      dy: 0,
      hp: P.hp,
      maxHp: P.hp,
      spd: P.spd,
      magnet: 26,
      level: 1,
      xp: 0,
      xpNext: this.need(1), // R19 Danışman; T38 Fazla Mesai bütçesi
      kills: 0,
      regen: 0,
      dmgMul: 1,
      cdMul: 1,
      areaMul: 1,
      dtk: P.dmgTaken,
      face: 1,
      moving: false,
      hurt: 0,
      // R20 Not 5: dirilme yok (persona, Raporlu Gün, twist)
      revive: this.gfx.revive
        ? (P.revive || 0) + this.ofx.fx.revive + (this.mod === 'vazgecilmez' ? 1 : 0)
        : 0,
      freeze: 0,
    };
    this.f2 = f2Start({ tutorial: this.tutorial, kapsam: this.ofx.fx.kapsam });
    // Faz D karakter kiti (systems/kits.ts): eğitimde yok; imza değiştiricileri Faz 2 kartıyla gelir
    this.kit = this.tutorial ? undefined : banKit(kitOf(this.persona), this.ban);
    if (!this.gfx.revive) for (const id of REVIVE_PERKS) this.f2.banned.add(`perk:${id}`);
    this.recompute();
    this.p.hp = this.p.maxHp;
    // ulti çubuğu: yalnız ulti tanımı (data/ulti.json) ve davranışı olan personada, gerçek mesaide
    initChoiceRun(this); // Faz E: kalıcı hediyeler + günün ilk boss'u (eğitim/Vaka/Fazla Mesai'de kapalı)
    {
      const u = ultiDef(this.persona);
      this.ultiBar =
        u && ultiReady(this.persona) && !this.tutorial
          ? new UltiBar(
              PACE.ultiFill * (u.fill ?? 1) * choiceUltiFill(this) * (1 + this.ofx.fx.ulti), // Faz E Erişim Anahtarı; Teklif Sınırsız Kahve
              u.hurtFill ?? 1,
              this.ultiFull ? 100 : ULTI.bar.start,
            )
          : null;
      this.ultiShield = 0;
      this.ultiPt = null;
      this.ultiSt = { t: 0 };
      this.ultiWait = 0;
      this.ultiAuto = null;
      this.ultiZone = null;
    }
    this.padZone = null;
    startChoiceRun(this); // Faz E: Soğuk Çay ulti payı, yeniden çekme hediyesi, "YENİ" kartları
    this.cameras.main.setBackgroundColor(0x29233a);
    const wr = this.tutorial ? null : wallRuleOf(this.cfg), // oda fiziği + kat planı profili (Mülakat: modern kat)
      map = venueMap(this.venue, wr?.map ?? null);
    this.office = this.tutorial ? undefined : new Office(this, this.rng.seed, map); // F6M: kat planı run tohumundan
    this.walls = this.office && makeWalls(this.rng.seed, this.cfg.mode, undefined, map); // T5: Hikâye'de kapalı
    this.room = makeRoom(this.walls, wr);
    if (this.iv) this.iv.clima = climaRun(this.venue, this.walls); // Çatı: klima bölgeleri
    this.hitFrom = null;
    this.loot = this.office ? makeLoot(this, this.cfg, this.venue, map) : null; // C: yalnız loot profili açık mod
    // F6S: grup (ve E2 rozeti) gerçek kat kapısından; seçim simülasyonda, kat planı run tohumundan
    if (this.waves) {
      const F = this.flow;
      if (F)
        this.waves.turn = (a) => {
          const v = this.view();
          return flowAngle(a, v.w, v.h, F);
        };
      bindDoors(
        this.waves,
        this.rng.seed,
        () => this.p && { x: this.p.x, y: this.p.y, ...this.view() },
        map,
        () => !!this.walls?.shut,
      );
    }
    this.tut = null;
    this.speech = new Speech(this);
    // seçim ekranı / cut-in'deki günün cümlesi mesai başında tekrar etmesin (systems/intro-line.ts)
    {
      const l = introPick(this.persona, Save.data.day, Save.data.runs);
      if (l) this.speech.avoid(l.id);
      // geçmişe yaz (tek satır hafızası): sonraki mesailer bu cümleyi bir süre getirmez; testlerde kayda dokunma
      if (l && !this.manual && !this.tutorial) {
        noteIntro(this.persona, l);
        Save.write();
      }
    }
    this.fxLayer = this.add.graphics().setDepth(1e6);
    this.groundLayer = this.add.graphics().setDepth(-8e5);
    this.a11yLayer = this.add.graphics().setDepth(-999); // gem'ler -1000: işaret kristalin üstünde
    this.shadows = new ShadowPool(this, -8e5 - 0.5); // groundLayer'ın hemen altı: eski çizim sırası
    addVfxTexture(this);
    this.sparks.clear();
    this.pxSparks.clear();
    this.numN = 0;
    this.sparkImg = new VfxImgPool(this, SPARK_D, SPARK_CAP);
    this.decoImg = new VfxImgPool(this, 1e6 + 0.5, 32);
    this.groundImg = new VfxImgPool(this, -8e5 + 1, 24);
    this.pxTop = new VfxImgPool(this, 1e5 + 1, 32, PXFX_TEX); // T8b: boss isabetleri de burada
    this.pxDeath = new VfxImgPool(this, 0, DEATH_CAP, PXFX_TEX);
    this.corpses = new Corpses(ENEMY_LOOK.corpse);
    this.corpseImg = new VfxImgPool(this, ENEMY_LOOK.corpse.depth, ENEMY_LOOK.corpse.cap, EN_TEX);
    this.pxHitImg = new VfxImgPool(this, 1e5 + 1, PX_HIT_CAP, PXFX_TEX);
    this.pxGround = new VfxImgPool(this, -8e5 + 2, 40, PXFX_TEX); // birikinti tavanı (projectiles.ts) 40

    this.brush = new BrushView(this);
    this.glow = new GlowPool(this, GLOW_D);
    this.glowUnder = new GlowPool(this, 0, 4);
    this.darkOn = OVERTIME_HOOK;
    this.dark = OVERTIME_HOOK ? 1 : 0;
    if (this.vDark) this.dark = Math.max(this.dark, venueDark(this.t, this.vDark, Access.hiContrast));
    this.darkRect = undefined;
    this.haloImg = undefined;
    this.toneRect = undefined;
    this.debris.clear();
    const heroKey = heroTex(this, P.spr); // v2 çizimi (art/hero-look.ts) ya da atlas
    this.ps = this.add.sprite(0, 0, heroKey, `${P.spr}_idle_0`).play(`${P.spr}_idle`);
    const olKey = heroOutline(this, P.spr, HERO_COL[this.persona] ?? '#ffd84d', undefined, heroKey);
    this.psOl = olKey ? this.add.image(0, 0, olKey, `${P.spr}_idle_0`) : null;
    // kaydırma 1 cihaz pikseli adımla, sprite'lar yine cihaz pikseline oturur (systems/pixel-cam.ts)
    devicePixelCamera(this.cameras.main);
    this.cameras.main.startFollow(this.ps, false, 1, 1);
    this.fitZoom();
    // düzen değişince (pencere boyutu, tam ekran, profil) zoom + takip ofseti aynı karede (ui/layout.ts §8)
    const offLayout = layout.subscribe(() => this.fitZoom());
    this.events.once('shutdown', offLayout);
    // joystick CSS pikseliyle (ölü bölge, tam hız, merkez takibi: systems/joystick.ts `JOY`). Parmak kimliğine bağlı
    // (docs/ux/ulti-and-choices.md §2): ulti düğmesinin alanında başlayan parmak joystick olmaz, ikinci parmak
    // joystick'i ezmez, başka parmağın kalkışı yürümeyi bitirmez.
    this.input.on('pointerdown', (e: Phaser.Input.Pointer) => {
      if (this.choosing || this.joy) return;
      const x = e.x / DPR,
        y = e.y / DPR,
        k = uiK(),
        z = this.ultiZone; // arayüz (mantıksal) pikseli
      if (z && e.x / k >= z.x && e.x / k <= z.x + z.w && e.y / k >= z.y && e.y / k <= z.y + z.h) return;
      const pz = this.padZone,
        l2c = k / DPR; // mantıksal → CSS px
      // T34B: Sabit kipte yalnız tabanda başlayan parmak; hassasiyet tam hız yarıçapını ölçekler (systems/controls.ts)
      this.joy = joyStart({
        mode: Controls.joyMode,
        id: e.id,
        x,
        y,
        pad: pz ? { cx: pz.cx * l2c, cy: pz.cy * l2c, travel: PAD.travel * l2c } : null,
        inPad: !!pz && inPad(pz, e.x / k, e.y / k),
        full: joyRadii(Controls.sens).full,
      });
    });
    const mine = (e: Phaser.Input.Pointer) =>
      !!this.joy && (this.joy.id === undefined || this.joy.id === e.id);
    this.input.on('pointermove', (e: Phaser.Input.Pointer) => {
      if (mine(e)) joyDrag(this.joy!, e.x / DPR, e.y / DPR);
    });
    const up = (e: Phaser.Input.Pointer) => {
      if (mine(e)) this.joy = null;
    };
    this.input.on('pointerup', up);
    this.input.on('pointerupoutside', up);
    // oklar sabit; atanan hareket tuşları (T34B Ayarlar > Kontrol, varsayılan WASD) bU/bD/bL/bR, değişince yeniden
    this.keys = this.input.keyboard!.addKeys('UP,DOWN,LEFT,RIGHT') as Record<
      string,
      Phaser.Input.Keyboard.Key
    >;
    const bindMove = () => {
      const kb = this.input.keyboard;
      if (!kb) return;
      const b = Controls.binds;
      for (const [n, a] of [
        ['bU', 'up'],
        ['bD', 'down'],
        ['bL', 'left'],
        ['bR', 'right'],
      ] as const) {
        const old = this.keys[n];
        if (old) kb.removeKey(old, true, true);
        this.keys[n] = kb.addKey(keyCodeOf(b[a]) ?? 0);
      }
    };
    bindMove();
    const offBinds = Controls.onBinds(bindMove);
    if (this.tutorial) {
      // eğitim: saat donuk, normal doğma yok, otobüs ve yolcular
      this.scale_ = 0;
      this.spawnT = 1e9;
      this.tut = startTutorial(this, this.ride ?? 'metro', !!this.ride, Save.data.morn);
    }
    this.paused = false;
    // ESC / P: mola aç-kapa · uygulama arka plana geçince (telefon kilidi, gelen arama) otomatik mola
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return; // T30: tuşu başka katman tüketti (boss VS kartını Esc ile geçmek molayı açmaz)
      const act = actOf(Controls.binds, e.code); // Esc hep mola (sabit); P/E varsayılan, Ayarlar > Kontrol
      if (act === 'pause') {
        if (this.paused) this.resume();
        else this.pause();
      } else if (act === 'ulti' && !e.repeat) this.pressUlti(); // ulti (PC); ui/keys.ts'te E bağı yok
    };
    const onVis = () => {
      if (!document.hidden) return;
      resumeLeave(this); // devam et: arka plana geçince / kapanınca son checkpoint (kapalı modda yok)
      this.pause();
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVis);
    this.events.once('shutdown', () => {
      setLineRule(null); // menü ve sonraki run kendi kapısını kurar
      Audio.stopMusic();
      this.bell?.stop(0.2);
      this.bell = null;
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVis);
      offBinds();
    });
    resumeApply(this); // devam et: kayıttaki görüntü (HUD kurulmadan önce)
    Flow.overlay(this, 'UI', { game: this });
    // konsol kancası (geliştirme, ?test, ?ulti): G.ulti() durum, G.ultiFire() hemen patlat
    if (import.meta.env.DEV || /[?&](test|ulti)\b/.test(location.search))
      (window as unknown as { G: GameScene }).G = this;
    Audio.loadMusic(this); // menüde yüklenmeye fırsat bulamadıysa
    this.ptlog = ptAttach(this, this.ptForce); // T23: kapalıyken null, mesai içinde yalnız sayaç
    if (this.otIn) this.startOvertime(this.otIn);
  }

  /** Fazla Mesai'yi başlat: başlıktan (yeni build) ya da 18:00 "Kal" (aynı build, aynı can). */
  startOvertime(entry: OtEntry) {
    this.dayBanner = true;
    this.openSaid = true;
    this.firstQ = false;
    this.loop.reset();
    startOt(this, entry);
  }
  /** 18:00 "Kal" kartı (bot/test de çağırır): gün kazanılmış ve primi ödenmişken. */
  otStay() {
    if (this.over && !this.ot && this.dayDone) this.startOvertime('stay');
  }
  /** Nefes kartı: lanet seç (aday yoksa null) ve devam; "Eve git". Bot/test de çağırır. */
  otPick(curse: string | null = null) {
    return otContinue(this, curse);
  }
  otGoHome() {
    return otHome(this);
  }

  /**
   * Dünya zoom'u (docs/ux/layout-system.md §8, `ui/layout.ts`): tam sayı cihaz pikseli. Telefon/tablet `worldZoom`
   * (görüş alanı ≈ 200 bin birim², iPhone 17 → 4, SE → 2). Masaüstü `deskK` (FB4, 2026-12-03): arayüzle aynı piksel,
   * görüş kısa kenarı ≥ ~470 (1080p → 2, 960×540; eskiden 3, 640×360: "çok zoom"). Telefon/tablette kamera oyuncuyu HUD şeridinin
   * altındaki alanın ortasına alır (`followOffsetY`, yalnız görüntü; simülasyon `viewR`/`onScreen` ofsetten bağımsız).
   */
  fitZoom() {
    // 1b: mod kamerası (`modes.json camera`); `classic` = `layout.current.world` aynen
    const W = modeWorld(layout.current, this.cam),
      cam = this.cameras.main;
    cam.setZoom(W.zoom);
    // ofset mantıksal px → dünya birimi (kamera merkezi = hedef − ofset; negatif followOffsetY = kamera yukarıda)
    cam.setFollowOffset(0, (-W.followOffsetY * uiK()) / W.zoom);
  }

  recompute() {
    const p = this.p,
      L = (id: string) => pasSv(id, this.pas[id] || 0, this.tier), // S3: Mülakat'ta ortak pasif ×pasK
      P = PERSONA[this.persona];
    const m = this.mod,
      K = (id: string) => this.perks[id] ?? 0,
      F = (this.morn ? MORN[this.morn]?.fx : undefined) ?? {};
    const Mo = moodOf(this.persona, this.mood)?.fx ?? {};
    const KS = (k: StatKey) => statMul(this.kit, k, p.level); // Faz D stat basamağı (terfi başına, tavanlı)
    this.kitBoss = KS('bossDmg');
    this.kitStand = KS('standDmg');
    this.kitDodge = KS('dodge');
    p.cdMul =
      KS('cd') *
      pasMul('espresso', L('espresso')) *
      (P.cdMul ?? 1) *
      (m === 'uykusuzgece' ? 0.85 : 1) *
      (1 - 0.08 * K('borc')) *
      (1 - 0.06 * K('paket')) *
      (F.cd ?? 1) *
      (Mo.cd ?? 1) *
      tradeMul(this.pas, 'cd');
    p.spd =
      KS('spd') *
      (F.spd ?? 1) *
      (Mo.spd ?? 1) *
      P.spd *
      pasMul('ayakkabi', L('ayakkabi')) *
      (1 + this.ofx.fx.spd) * // Özlük Yol / Teklif Esnek Çalışma
      (m === 'kpss' ? 0.9 : 1) *
      choiceSpd(this) * // Faz E Küs: 12:00'ye kadar
      tradeMul(this.pas, 'spd');
    p.regen =
      (F.regen ?? 0) +
      PD.tepsi.num.per * L('tepsi') +
      this.ofx.fx.regen + // Özlük Yemek / Teklif Esenlik
      (m === 'kahve' ? 0.3 : 0) +
      (Mo.regen ?? 0) +
      tradeMul(this.pas, 'regen');
    if (this.dfx.regen0) p.regen = 0; // lanet: Çaysız Mesai
    p.magnet =
      26 *
      KS('magnet') *
      pasMul('linkedin', L('linkedin')) *
      (1 + this.ofx.fx.magnet) * // Özlük Premium / Teklif Yemek Kartı
      (P.magnet ?? 1) *
      (m === 'network' ? 1.4 : 1) *
      (1 + 0.3 * K('network')) *
      (Mo.magnet ?? 1) *
      tradeMul(this.pas, 'magnet');
    p.areaMul =
      KS('area') *
      pasMul('monitor', L('monitor')) *
      (1 + 0.15 * K('zaman')) *
      (1 + 0.15 * K('kulaklik')) *
      (1 + 0.15 * K('ruzgar')) *
      this.dfx.area *
      tradeMul(this.pas, 'area');
    // temel hasar artışı (balance.json player.dmgBase; Cenk 2026-11-30: boss'un önüne düşman birikiyor, vuramıyorum)
    p.dmgMul =
      BAL.player.dmgBase *
      pasMul('terfi', L('terfi')) *
      (1 + this.ofx.fx.dmg) * // Performans Primi
      (m === 'kiskanc' ? 1.15 : m === 'nostalji' ? 1.1 : 1) *
      (1 + 0.05 * K('paket')) *
      (1 + 0.08 * K('mesai')) *
      (F.dmg ?? 1) *
      (Mo.dmg ?? 1) *
      tradeMul(this.pas, 'dmg') *
      this.cfx.wDmg; // R19 Proje Bazlı
    p.dtk =
      KS('dtk') *
      (F.dtk ?? 1) *
      (Mo.dtk ?? 1) *
      P.dmgTaken *
      (this.ot ? otDtk(this.persona) : 1) * // Fazla Mesai'ye özel persona çarpanı (overtime.json dtkBy, T11)
      (this.iv ? ivDtk(this.persona) : 1) * // Mülakat'a özel persona çarpanı (survivor.json dtkBy)
      (1 - this.ofx.fx.dtk) * // Kıdem / Ergonomik Sandalye (R17: Esnek yürürlükteyse Kıdem işlemez)
      (m === 'mecbur' ? 0.85 : 1) *
      tradeMul(this.pas, 'dtk') *
      pasMul('zirh', L('zirh')); // S3 Zırh (yalnız Mülakat havuzunda; yoksa 1)
    p.nAdd = Math.round(L('adet'));
    p.durMul = pasMul('sure', L('sure'));
    p.projSpd = pasMul('mermihizi', L('mermihizi'));
    p.luck = luckOf(this.pas, this.tier);
    const old = p.maxHp;
    // twist etkileri: uykusuz -%10, memurluk sınavı hayali +%20
    p.maxHp = Math.round(
      (P.hp + this.ofx.fx.hp + KS('hp')) *
        (1 + this.ofx.fx.hpPct) * // Teklif Sağlık Sigortası (Mülakat; Özlük'te 0)
        (m === 'uyku' || m === 'kiskanc' || m === 'uykusuzgece' ? 0.9 : 1) *
        (m === 'kpss' ? 1.2 : 1) *
        (F.hp ?? 1) *
        (Mo.hp ?? 1) *
        this.dfx.hp *
        tradeMul(this.pas, 'hp') * // Faz 2 takaslı (R8): yoksa 1
        this.cfx.hp * // R19 Yarı Zamanlı
        pasMul('azamican', L('azamican')), // S3 Azami Can (yalnız Mülakat; yoksa 1)
    );
    if (p.maxHp > old) p.hp += p.maxHp - old;
    if (p.hp > p.maxHp) p.hp = p.maxHp; // takaslı can eksisi max canı düşürebilir
  }

  /** gün banner'ının ikinci başlık satırı: gündem + lanet adı (kısa; Olağan Gün ve lanetsizse boş) */
  agendaTag(): string {
    const ag = agendaOf(this.agenda),
      cu = curseOf(this.curse),
      parts = [ag && ag.id !== 'sakin' ? ag.t : '', cu ? `Lanet: ${cu.t}` : ''].filter(Boolean);
    return parts.length ? '\n' + parts.join(' · ').toLocaleUpperCase('tr') : '';
  }

  // ---------- görüş ----------
  /** Kameranın dünya birimindeki genişlik/yüksekliği (prototipteki LW/LH). */
  view() {
    const c = this.cameras.main;
    return { w: c.width / c.zoom, h: c.height / c.zoom, edge: this.ringEdge };
  }
  /**
   * Doğuş halkası ve "ekranda mı" oyuncu merkezli görüş kutusundan (kameranın takip ofsetinden BAĞIMSIZ). Kök neden
   * (2026-12-03, FB2 × Faz A): telefonda kamera oyuncuyu HUD şeridinin altına ortalıyor (`followOffsetY`); bunu
   * simülasyona katmak doğuş mesafesini ve silah hedeflemesini değiştirip aynı tohumla tam gün sonucunu oynatıyordu
   * (day.mjs boss/banner sayıları). Ofset kozmetik: şeridin altındaki görünür alan (oyuncudan ±(h/2 − ofset)) bu
   * kutunun içinde kalır, halkada doğan düşman görünür alanda belirmez.
   */
  viewR() {
    const v = this.view();
    return Math.hypot(v.w, v.h) / 2 + 24;
  }
  onScreen(e: { x: number; y: number }, m = 0) {
    const v = this.view();
    return Math.abs(e.x - this.p.x) < v.w / 2 + m && Math.abs(e.y - this.p.y) < v.h / 2 + m;
  }

  // ---------- spawn ----------
  /** Zombi rolü: ağırlıklı rastgele; öğleden sonra %3 direktör; bazen rolsüz (beyaz yakalı ya da klasik gri). */
  pickRole(): string | undefined {
    const D = BAL.enemy.direktor;
    if (this.t >= D.from && this.rng.next() < D.p) return 'direktor';
    // twist: "stajyerler her yerde" → stajyer ağırlığı üç kat
    const pool = ROSTER.filter((r) => r.w > 0).map((r) => ({
        ...r,
        w: r.w * (this.mod === 'stajyer' && r.id === 'stajyer' ? 3 : 1),
      })),
      total = pool.reduce((a, r) => a + r.w, 0) + 4; // +4: rolsüz
    let k = this.rng.next() * total;
    for (const r of pool) if ((k -= r.w) < 0) return r.id;
    return undefined;
  }
  spawn(type: string, x: number, y: number): Enemy {
    const d = ED[type],
      hm = d.boss
        ? PACE.bossHp *
          this.ws.boss *
          (this.dfx.boss[type]?.hp ?? 1) *
          (this.ot ? 1 : bossRampMul(this.t, type) * bossHpW(type)) // saat rampası + tür ağırlığı (Fazla Mesai kendi çarpanıyla)
        : enemyHpMul(this.t) * this.ws.hp * this.dfx.ehp,
      dv = this.iv ? formDiff(ivDiff(this.t, !!d.boss), this.form, !!d.boss) : null; // Mülakat Günü zorluğu (survivor.json diff + beyan kademesi; yalnız Survivor)
    // IT kadrosu: zombilerin çoğu bir rol alır (direktör nadir, öğleden sonra)
    // görünüm: rolün iki kişisinden biri; rolsüzse yarı yarıya klasik gri zombi ya da başka bir beyaz yakalı
    const role = type === 'zombie' && !this.tutorial ? this.pickRole() : undefined,
      R = role ? ROLE[role] : undefined,
      look =
        type !== 'zombie' || this.tutorial
          ? undefined
          : R
            ? this.rng.pick(R.looks)
            : this.rng.next() < 0.5
              ? this.rng.pick(GENERIC)
              : undefined,
      sk = look ?? d.spr,
      texKey = enemyTex(this.textures, sk, !!d.boss); // boss önce kendi çizimi, sonra düşman v2 atlası
    const spr = this.add.sprite(
      x,
      y,
      texKey,
      this.textures.get(texKey).has(`${sk}_walk_0`) ? `${sk}_walk_0` : `${sk}_0`,
    );
    // boss dokusunda yürüyüş `<spr>`: atlasta aynı adlı kişi olabilir (`ik_walk`, İK çalışanı)
    const anim =
      !texKey.startsWith('boss_') && this.anims.exists(`${sk}_walk`)
        ? `${sk}_walk`
        : this.anims.exists(sk)
          ? sk
          : null;
    // Başlangıç karesi animasyonun kendi kare sayısıyla sınırlı (wa/mail gibi 2 karelik animasyonlar var).
    if (anim)
      spr.play({
        key: anim,
        startFrame: this.rng.int(Math.min(4, this.anims.get(anim)?.frames.length ?? 1)),
      });
    spr.setScale((d.sc || 1) * (R?.sc ?? 1));
    const e: Enemy = {
      type,
      role,
      skin: look,
      x,
      y,
      hp: d.hp * hm * (R?.hp ?? 1) * (dv?.hp ?? 1),
      maxhp: d.hp * hm * (R?.hp ?? 1) * (dv?.hp ?? 1),
      spd:
        d.spd *
        (1.02 + this.rng.next() * 0.22) *
        (this.mod === 'zam' ? 0.9 : 1) *
        (R?.spd ?? 1) *
        (d.boss ? 1 : this.dfx.espd) *
        (dv?.spd ?? 1),
      dmg: d.dmg * (R?.dmg ?? 1) * (dv?.dmg ?? 1),
      r: d.r * (R?.sc ?? 1),
      xp: d.xp * (R?.xp ?? 1) * (dv?.xp ?? 1),
      boss: !!d.boss,
      kbx: 0,
      kby: 0,
      stun: 0,
      slow: 0,
      flash: 0,
      anim: this.rng.next() * 10,
      ph: this.rng.next() * TAU,
      wob: d.wob || 0,
      face: 1,
      spr,
    };
    if (d.thief) e.stolen = 0;
    if (d.dash) e.dsh = newDash(); // atılan düşman (RNG tüketmez)
    if (d.tint) e.tint0 = parseInt(d.tint.slice(1), 16); // yer tutucu görünüm
    if (e.boss)
      Object.assign(e, {
        name: d.name,
        atk: bossAtk(type),
        wind: 0,
        dash: 0,
        learn: {},
        imm: {},
        sayT: 2,
        path: [],
        segs: [],
      });
    if (this.ot) otScale(this, e); // Fazla Mesai: saat başına güç (can/hız/hasar), boss canı
    if (e.boss) {
      e.born = this.rt;
      this.bosses.push(e);
      if (!e.seg) this.bossIntroAt = this.rt; // T40 sakin payı girişten sayılır
    }
    this.en.push(e);
    return e;
  }
  /**
   * Düşman tavanı: normal dalgalar 220'de durur, boss çağrıları (Bedo botları, GM yalakaları, Son Dakika
   * davetleri) 260'ı geçemez. Denetim 2026-11-30: tavansız çağrılar 976 düşmana çıkıp boss'u kilitliyordu.
   */
  full(cap = this.ot ? OT_CAP.en : EN_CAP) {
    return this.en.length >= cap;
  }
  spawnRing(type: string, near?: { inset: number; vy: number } | null) {
    // dikeyde eski halka (viewR); yatay görüşte (PC) görüş kutusunun kenarı + pay (systems/spawn-ring.ts, FB4)
    // mekân akışı (`venues.<id>.flow`): sıradan doğuş üstten ve alttan; near verilen (null dahil: boss, elit, hediye) her yönden
    // near: görüş kutusunun İÇİNDE kenara yakın (K12 kanca boss'u; açılış seyreğiyle aynı ölçü, openDist)
    const v = this.view(),
      a0 = this.rng.next() * TAU,
      a = this.flow && near === undefined ? flowAngle(a0, v.w, v.h, this.flow) : a0,
      R = near ? openDist(v.w, v.h, a, near.inset, near.vy) : spawnDist(v.w, v.h, a, v.edge),
      e = this.spawn(type, this.p.x + Math.cos(a) * R, this.p.y + Math.sin(a) * R);
    return near === undefined ? stopEnter(this, this.iv, e) : e; // mekân durağı: aynı düşman araçtan iner
  }
  /**
   * F6L grup üyesi: açı `b` (radyan; yayı `waves-fx` seçer), uzaklık halka kuralı (spawnDist, FB4) + dışa doğru
   * 0–`r` (derinlik; içeri değil, ekranda belirmesin).
   */
  spawnGate(type: string, b: number, r: number) {
    const v = this.view(),
      R = spawnDist(v.w, v.h, b, v.edge) + this.rng.next() * r;
    return this.spawn(type, this.p.x + Math.cos(b) * R, this.p.y + Math.sin(b) * R);
  }
  /** Dalga düşmanı tipi (saat, gün kuralı, gündem, nemesis; boss varken böcek yok). */
  waveType(bossOn: boolean) {
    return pickType(
      this.t,
      this.rule,
      this.rng,
      this.mod,
      this.iv ? 1 : Save.weekNo(), // Mülakat Günü: takvimsiz, hafta 1 tip havuzu (ADR 0022)
      dossierOf(this.persona).nemesis,
      venueEw(this.venue, this.dfx.ew),
      bossOn,
    );
  }
  /**
   * Açılış seyreği (H3, Cenk: "mesai başında hiç düşman gözükmüyor, tek tük gözüksün"): sıradaki zombi görüş kutusunun
   * içinde, kenara yakın; açılar eşit aralıklı (ilk açı rastgele), yavaş yürür. Baskı değil, "ofis canlı" hissi.
   */
  private spawnOpen() {
    const O = BAL.enemy.opening,
      v = this.view(),
      i = O.n - this.openN;
    if (i === 0) this.openA = this.rng.next() * TAU;
    const a = this.openA + (i / Math.max(1, O.n)) * TAU,
      R = openDist(v.w, v.h, a, O.inset, O.vy);
    const e = this.spawn('zombie', this.p.x + Math.cos(a) * R, this.p.y + Math.sin(a) * R);
    e.spd *= O.spd;
  }
  /** Oyuncunun etrafına eşit aralıklı halka (Yalaka Halkası). */
  ring(type: string, n: number, R: number) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      this.spawn(type, this.p.x + Math.cos(a) * R, this.p.y + Math.sin(a) * R);
    }
  }
  /** Reply-all fırtınası: ekran dışından düz çizgide geçen mail hattı. */
  storm(n: number) {
    const p = this.p,
      R = this.viewR(),
      a = this.rng.next() * TAU,
      ux = Math.cos(a),
      uy = Math.sin(a);
    for (let i = 0; i < n; i++) {
      const off = (i - (n - 1) / 2) * 12;
      const e = this.spawn('mail', p.x - ux * R - uy * off, p.y - uy * R + ux * off);
      e.line = { vx: ux * 60, vy: uy * 60 };
      e.life = (R * 2) / 60 + 1;
      e.wob = 0;
    }
  }

  /** Onay zinciri: ekran kenarından sırayla gelen n imza; her biri öndekini takip eder. Hepsi bitince zarf. */
  onayZinciri(n: number) {
    const R = this.viewR(),
      a = this.rng.next() * TAU,
      ch = { left: n };
    let prev: Enemy | null = null;
    for (let i = 0; i < n; i++) {
      const e = this.spawn(
        'onay',
        this.p.x + Math.cos(a) * (R + i * 12),
        this.p.y + Math.sin(a) * (R + i * 12),
      );
      e.follow = prev;
      e.chain = ch;
      prev = e;
    }
  }

  // ---------- olaylar ----------
  /** Hikâye dilimi açık mı (F4B `sliceOn`: ocak bayrağı + mod + persona). */
  sliceNow() {
    return sliceOn(this.cfg.mode, this.persona, location.search);
  }
  /** Ara sahneler açık mı (headless testte ve "Ara sahneler: kapalı" ayarında hayır). */
  cutsOn() {
    return !this.manual && !CutSettings.skip;
  }
  /** Olay: önce varsa ara sahne (MID), sonra eylem. */
  runEvent(ev: DayEvent) {
    // haftaya / görülmüşlüğe göre sürüm (systems/cuts.ts midFor); headless testte görülme kaydedilmez
    // satır kapısı `mid: false` (Mülakat): gün içi ara sahne ve seçim sahnesi yok, olay doğrudan işler
    const list =
      ev.mid && this.lineRule?.mid !== false ? midFor(ev.mid, !this.manual, this.sliceNow()) : undefined;
    if (list && this.cutsOn()) {
      // Murat Bey önce görünür, sonra sahne (B4): yola çıkar, ekrana girince (cueMurat) sahne açılır; gelmiyorsa
      // (Lafı kes'ten sonraki ziyaret) sahne eskisi gibi hemen
      if (ev.do === 'murat' && !isSelfMurat(this.persona)) {
        const n = spawnMurat(this);
        if (n) {
          n.cue = true;
          this.muratCue = { n, list, ev };
          return;
        }
      }
      // Murat gelmiyorsa (spawnMurat null) ziyaret yok: banner ve laf da yok (eventBeat)
      this.playCut(list, () => this.doEvent(ev, ev.do === 'murat' ? null : undefined));
      return;
    }
    this.doEvent(ev);
  }
  private playCut(list: CutPanel[], after: () => void) {
    this.cutting = true;
    this.joy = null;
    this.pendingCut = after;
    Flow.overlay(this, 'Cut', {
      list,
      persona: this.persona,
      last: 'Mesaiye dön',
      onDone: () => this.finishCut(),
    });
    this.scene.bringToTop('Cut');
  }
  /** Bekleyen Murat sahnesi: Murat ekrana girdi (ya da vardı / gitti) → sahne; sonra olayın kalanı (banner, laf). */
  private cueMurat() {
    const q = this.muratCue;
    // aynı adımda başka bir sahne açıldıysa (cutting) onun bitiş işini ezme: sonraki adımı bekle
    if (!q || this.cutting || !(q.n.gone || q.n.st !== 'in' || this.onScreen(q.n, -8))) return;
    this.muratCue = null;
    this.playCut(q.list, () => {
      q.n.cue = false;
      this.doEvent(q.ev, q.n);
    });
  }
  /**
   * Ara sahne bitti (ya da sahnesi çöktü, bekçi kaldırdı): kilidi ÖNCE kaldır, sonra olay eylemi. Eylem hata
   * verse de dünya donuk kalmaz; ikinci çağrı (geç gelen onDone) bir şey yapmaz.
   */
  private finishCut() {
    const f = this.pendingCut;
    if (!f) return;
    this.pendingCut = null;
    this.cutting = this.revealing;
    f();
  }
  /**
   * `came` (Murat olayı): undefined → Murat burada yola çıkar; Npc → ara sahneden önce doğdu, yalnız banner ve laf
   * kalır; null → bu ziyaret yok (Lafı kes'ten sonra). Banner ve laf yalnız çay geldiyse (systems/npcs.ts eventBeat).
   */
  private doEvent(ev: DayEvent, came?: Npc | null) {
    // Mülakat 18:00 finali: ekran temiz kalır (§3.2); T21 sessizliğinden geç çıkan kalıcı olay da sahaya inmez
    if (this.iv?.finale) return;
    if (this.iv && (ev.do === 'iv' || ev.do === 'elite' || ev.do === 'boss'))
      this.iv.log.push({ id: ev.id ?? (ev.do === 'boss' ? `boss:${ev.type}` : ev.do), at: ev.t, t: this.t });
    switch (ev.do) {
      case 'ring':
        this.ring(ev.type!, ev.n!, ev.R!);
        break;
      case 'hediye':
        for (let i = 0; i < (ev.n ?? 1); i++) this.spawnRing('hediye', null).hst = 'in';
        break;
      case 'onay':
        this.onayZinciri(ev.n ?? 7);
        break;
      case 'storm':
        this.storm(ev.n!);
        break;
      case 'iv':
        if (this.iv) ivEvent(this, this.iv, ev);
        return; // kendi uyarısı var: banner/laf yok
      case 'elite':
        ivElite(this, ev);
        return;
      case 'end': {
        if (this.iv) return ivDayEnd(this, this.iv); // Mülakat Günü: 18:00 "Kal?" ya da Sizi Ararız (§3)
        // "GM çıkmadan kimse çıkamaz": GM ayaktaysa saat 17:59'da donar, yen ya da 60 sn dayan
        const gm = this.bosses.find((b) => b.type === 'gm' && !b.dead);
        if (gm) {
          this.overtime = 60;
          this.gmStory = true;
          this.t = Math.min(this.t, 899.4);
          // hikâye anı: 18:00 oldu, GM çıkmadı → ışıklar iner. R22 17:30'da indirdiyse devralır: düzey ve hız
          // korunur (üst üste binme, sıçrama yok)
          if (this.darkBy === 'r22') this.darkBy = 'gm';
          else this.setOvertimeDark(true);
          this.banner('CEO HÂLÂ OFİSTE', 'Kimse çıkamaz.', false, true); // boss akışı: CEO ayaktayken düşer (T21)
          return;
        }
        this.end(true);
        return;
      }
      case 'murat':
        if (came === undefined && !isSelfMurat(this.persona)) came = spawnMurat(this);
        break;
      case 'boss':
        {
          // giriş repliği havuzdan (gün + persona); ilk karşılaşmada tanışma cümlesi (systems/cuts.ts bossQuote)
          const sv = Save.data,
            seen = (sv.seenBoss ??= []),
            first = !seen.includes(ev.type!),
            met = (sv.bossMet ??= {}),
            key = bossMetKey(this.cfg.mode, ev.type!),
            n = met[key] ?? 0; // F2A: aynı boss'la kaçıncı karşılaşma; F5O: mod başına (kayıt şeması 9)
          if (first && !this.manual) seen.push(ev.type!);
          if (!this.manual) met[key] = n + 1;
          if (!this.bossMet.includes(ev.type!)) this.bossMet.push(ev.type!);
          const q = bossQuote(ev.type!, ev.quote ?? '', this.persona, { first, mode: this.cfg.mode });
          const b = spawnBoss(
            this,
            ev.type!,
            ev.time ?? '',
            q.text,
            true, // kahramanın kart cevabı (systems/bosses.ts bossIntro)
            q.reply,
            vsShort(n), // bu modda 2. karşılaşmadan sonra kısa VS (≤ 1,1 sn)
            q.fixed, // Hikâye: VS sırası motorda (ADR 0021 A3)
          );
          // Mülakat Günü: 17:30 mülakatçı (can × `bosses.finalHp`); devrilirse `met` (ADR 0022)
          if (this.iv && ev.hp) {
            b.hp = b.maxhp *= ev.hp;
            this.iv.final = b;
          }
        }
        break;
      default:
        break;
    }
    const beat = eventBeat(ev, this.persona, came);
    if (beat.banner) this.banner(beat.banner.title, beat.banner.sub);
    if (beat.q) this.speech.quip(beat.q, 1.6, 0.85);
  }
  /**
   * Açılışın ilk 10 saniyesi (mesai başı kancası): 0,2 sn karaktere özel "MESAİ BAŞLADI", ~1,8 sn kahramanın
   * ilk lafı, ~4,2 sn en yakın zombi "Günaydın. Toplantı 09:01'de." der, kahraman cevap verir; ilk ticket
   * kapanınca (söz sırası boşalınca) kahramanın "ilk iş" lafı. Sabah toplantısı halkası 30. oyun sn'sinde.
   */
  private openingBeats() {
    const p = this.p;
    if (!this.openSaid && this.rt >= 4.2) {
      let best: Enemy | null = null,
        bd = 150 * 150;
      for (const e of this.en) {
        if (e.dead || e.type !== 'zombie') continue;
        const d = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
        if (d < bd) {
          bd = d;
          best = e;
        }
      }
      if (best || this.rt > 9) {
        this.openSaid = true;
        const t = best && !this.speech.busy() ? this.speech.enemyLine('open') : null;
        if (best && t) {
          this.say(best, t, readTime(t), 'enemy');
          this.speech.heard(best);
          this.speech.replyNow('zombie');
        }
      }
    }
    if (this.firstQ && this.openSaid && this.rt >= 7.5 && !this.speech.busy()) {
      this.firstQ = false;
      this.speech.quip('first', 0.2);
    }
  }
  banner(title: string, sub: string, danger = false, boss = false) {
    this.events.emit('banner', { title, sub, danger, boss } satisfies BannerMsg);
  }
  /**
   * T21 boss susturması (systems/boss-hush.ts): şu anki kapı durumu. Boss'un düştüğü anı tembel yakalar (adım
   * dışında da çağrılabilir: UIScene kart göstermeden önce sorar).
   */
  hushNow(): HushNow {
    const on = bossUp(this.bosses);
    if (this.hushBoss && !on) this.bossEndAt = this.rt;
    this.hushBoss = on;
    return {
      bossOn: on,
      since: this.rt - this.bossEndAt,
      busy: this.choosing || this.cutting || this.revealing || this.paused || !!this.dying || !!this.firing,
      now: this.rt,
    };
  }
  /**
   * T21: bildirim kartı şimdi gösterilebilir mi. `true` → gösterme (tutuldu ya da düştü). Boss ayaktayken ve boss
   * düştükten sonraki sakin payında kart çıkmaz; tutulan en yeni kart pay bitince `step` içinde yeniden yollanır.
   * Eğitimde (boss yok) her zaman gösterilir. Bekleyen sırası kartı tutmaz (bırakılan olayın kendi kartı gösterilir).
   */
  hushNotice(m: BannerMsg & { sys?: boolean }): boolean {
    if (this.tut) return false;
    const v = hushVerdict(noticeKind(m), this.hushNow());
    if (v === 'hold') this.hush.hold({ k: 'notice', v: m });
    return v !== 'run';
  }

  // ---------- combat helpers (silahlar bunları kullanır) ----------
  buildGrid() {
    this.grid.clear();
    for (const e of this.en) {
      if (e.dead || e.boss) continue;
      const k = gk(Math.floor(e.x / CELL), Math.floor(e.y / CELL));
      let a = this.grid.get(k);
      if (!a) {
        a = [];
        this.grid.set(k, a);
      }
      a.push(e);
    }
  }
  /** (x,y) etrafında R yarıçapındaki düşmanlar. Prototip gibi gövde merkezi ayaktan 6 px (boss 10 px) yukarıda. */
  query(x: number, y: number, R: number, fn: (e: Enemy) => void) {
    // oda fiziği: alan merkezi (yer noktası) ile düşman ayağı arasında duvar/cam varsa etki yok; isabet de oradan
    const rm = this.room,
      prev = this.hitFrom,
      from = rm ? (this.hitFrom = { x, y: y + 6 }) : null;
    const m = R + 14,
      x0 = Math.floor((x - m) / CELL),
      x1 = Math.floor((x + m) / CELL),
      y0 = Math.floor((y - m) / CELL),
      y1 = Math.floor((y + m) / CELL);
    for (let a = x0; a <= x1; a++)
      for (let b = y0; b <= y1; b++) {
        const arr = this.grid.get(gk(a, b));
        if (!arr) continue;
        for (const e of arr) {
          if (e.dead || e.ally) continue;
          const q = R + e.r;
          if ((e.x - x) ** 2 + (e.y - 6 - y) ** 2 < q * q && (!from || rm!.sees(from.x, from.y, e.x, e.y)))
            fn(e);
        }
      }
    for (const e of this.bosses) {
      if (e.dead) continue;
      const q = R + e.r;
      if ((e.x - x) ** 2 + (e.y - 10 - y) ** 2 < q * q && (!from || rm!.sees(from.x, from.y, e.x, e.y)))
        fn(e);
    }
    if (rm) this.hitFrom = prev;
  }
  /** Oda fiziği: kahraman (ya da `from`) `e`'ye ulaşabilir mi (arada duvar/cam yok). Kural yoksa hep true. */
  sees(e: { x: number; y: number }, from?: { x: number; y: number } | null): boolean {
    const rm = this.room;
    if (!rm) return true;
    const f = from ?? this.p;
    return rm.sees(f.x, f.y, e.x, e.y);
  }
  /** Menzildeki en yakın canlı boss (kuyruk halkaları hariç). Hedefli silahlar boss'u öne alsın diye. */
  bossNear(x: number, y: number, maxD: number): Enemy | undefined {
    let best: Enemy | undefined,
      bd = maxD * maxD;
    for (const e of this.bosses) {
      if (e.dead || e.seg || e.hidden) continue; // Faz 2 "Kamera Kapalı": hedeflenemez
      const d = (e.x - x) ** 2 + (e.y - y) ** 2;
      if (d <= bd && (!this.room || this.room.sees(x, y, e.x, e.y))) {
        bd = d;
        best = e;
      }
    }
    return best;
  }
  /**
   * Hedefli silahların hedefi: en yakın n düşman, ama menzilde boss varsa önce o (boss önceliği).
   * Tek parmakla nişan alınamıyor; kalabalıkta boss hiç "en yakın" olmadığı için boss'a hasar gitmiyordu
   * (Cenk 2026-11-30: "hiçbir boss'u kesemedim").
   */
  nearest(x: number, y: number, n: number, maxD: number) {
    const boss = this.bossNear(x, y, maxD),
      out = this.en
        .filter(
          (e) =>
            e !== boss && !e.dead && !e.ally && !e.hidden && (e.x - x) ** 2 + (e.y - y) ** 2 <= maxD * maxD,
        )
        .sort((a, b) => (a.x - x) ** 2 + (a.y - y) ** 2 - ((b.x - x) ** 2 + (b.y - y) ** 2));
    if (boss) out.unshift(boss);
    const rm = this.room;
    if (!rm) return out.slice(0, n);
    // oda fiziği: duvarın ardındaki hedef seçilmez (sıralamadan sonra, yalnız gereken kadar denetlenir)
    const vis: Enemy[] = [];
    for (const e of out) {
      if (vis.length >= n) break;
      if (e === boss || rm.sees(x, y, e.x, e.y)) vis.push(e);
    }
    return vis;
  }
  /** HUD boss çubuğu hedefi: son isabet (segment, gövdeden ayrı çubuk değil, sayılmaz). Yalnız kayıt, RNG yok. */
  markBossHit(e: Enemy) {
    if (e.seg) return;
    e.hitAt = this.rt;
    this.lastHitBoss = e;
  }
  /** Prototipteki hitEnemy: rastgele ±%10, Torpilli zırhı (sersemken yok), geri itme, hasar yazısı, istatistik. */
  hit(e: Enemy, dmg: number, kx: number, ky: number, wid: string, quiet = false) {
    if (e.dead || e.ally) return; // Nuri'nin tarafına geçenlere silah işlemez
    if (this.room && !this.sees(e, this.hitFrom)) return; // oda fiziği: duvarın ardına silah işlemez

    // Bedo aynı silahla 28 vuruştan sonra o silaha 12 sn bağışık olur
    if (e.type === 'bedo' && wid) {
      // boss alanları spawn'da kurulur; yine de boss bayrağı olmadan doğan Bedo'da çökmesin
      const imm = (e.imm ??= {}),
        learn = (e.learn ??= {});
      if ((imm[wid] ?? 0) > 0) {
        e.immHit = this.rt; // FB5: plakada küçük etiket (eskiden boss'un üstünde büyük uçan yazı, sprite'ı örtüyordu)
        return;
      }
      learn[wid] = (learn[wid] ?? 0) + 1;
      if (learn[wid] > 28) {
        imm[wid] = 12;
        learn[wid] = 0;
        this.enemySay(e, `Bunu öğrendim. (${WD[wid]?.name ?? wid})`);
      }
    }
    let d = dmg * this.p.dmgMul * (0.9 + this.rng.next() * 0.2);
    const crit = perkCrit(this);
    if (crit) d *= 2;
    d *= perkHit(this, e, wid);
    d *= f2HitMul(this, e, wid); // Faz 2 departman bonusu (R9); kapalıyken 1, RNG yok
    d *= banDmg(wid, this.ban); // mod silah hasarı (modes.json banRules dmg; Mülakat Latte/Venti), RNG yok
    d *= tierDmg(this.w[wid], this.tier); // S3 kademe 4–5 hasar katı (kural yoksa 1)
    // Faz D stat basamağı (Erhan boss'a, Timur dururken); kit yoksa 1
    if (e.boss) d *= this.kitBoss;
    if (!this.p.moving) d *= this.kitStand;
    const armor = ED[e.type].armor;
    if (armor && !(e.stun > 0)) {
      d *= armor;
      if (this.rng.next() < 0.05) this.floatText(e.x, e.y - 30, 'TORPİL', '#e6b422');
    }
    // Hüseyin'in işareti: +%25; boss'ta ek pay ulti başına %8 tavanına sayılır (UltiBar.bossShare)
    const mb = markBonus(e.mark, this.rt, num(ultiDef('huseyin'), 'mark', 0.25));
    if (mb > 0) d += e.boss && !e.seg ? (this.ultiBar?.bossShare(e, e.maxhp, d * mb) ?? 0) : d * mb;
    d *= inkMul(e, this.rt); // Kaşe Tadil B (R18): damga işareti çarpanı kalkandan önce
    d *= weakMul(e, this.rt); // Faz E boss zaafı (Murat dedikodusu): uyarı bitişinden sonra kısa pencere
    // boss giriş kalkanı (F5b): ilk 6 sn canın yarısının altına inen hasar ×0,1; kırpılan sayı gri
    const raw = d;
    d = gateDmg(e.hp, e.maxhp, d, gateAge(e, this.rt));
    if (e.cap !== undefined) d = Math.min(d, e.cap); // Sizi Ararız: vuruş başına can payı tavanı (ADR 0022)
    const half = e.hp >= e.maxhp * 0.5;
    e.hp -= d;
    e.flash = 0.08;
    if (e.boss || e.sizi) this.markBossHit(e);
    if (e.boss && !e.seg) this.ultiBar?.onBossHit(e, d / e.maxhp); // ulti: boss vuruşu doldurur (boss başına tavanlı)
    // boss evresi değişti (canın yarısı: Bedo öfkelenir, GM halka atar…): kısa renk flaşı (kozmetik)
    if (e.boss && !e.seg && half && e.hp < e.maxhp * 0.5 && e.hp > 0) this.bossPhase(e);
    if (!e.boss && !e.line && !e.seg && !e.form && !e.sizi && (kx || ky) && bugKnock(e)) {
      const L = Math.hypot(kx, ky) || 1;
      e.kbx += (kx / L) * 60;
      e.kby += (ky / L) * 60;
    }
    const tier = hitTier(d, crit);
    if ((!quiet || this.rng.next() < 0.3) && !otQuietNums(this))
      this.floatText(
        e.x + (this.rng.next() - 0.5) * 6,
        e.y - (e.boss ? 36 : 20),
        crit ? Math.round(d) + '!' : String(Math.round(d)),
        d < raw ? GATE_NUM : crit ? '#ffd84d' : '#fff',
        crit ? 1.45 : tier === 'heavy' ? 1.25 : 1, // büyük vuruş büyük sayı
        crit ? 'crit' : 'num',
      );
    this.hitFeel(e, tier, wid, quiet);
    this.stats[wid] = (this.stats[wid] || 0) + d;
    Sound.hit();
    if (e.hp <= 0 && !tryRevive(this, e)) this.kill(e, false, false, wid);
    else this.hitPose(e);
  }
  /**
   * Vurulma karesi (düşman v2, öldürmeyen vuruş): tek `setFrame`; yürüyüş animasyonu durmaz, sıradaki karesi (≤ 0,1 sn)
   * üstüne yazar. Aynı düşmanda en az `hit.gap` sn arayla; atılan düşmanın uyarı ve atılma pozu bozulmaz.
   */
  private hitPose(e: Enemy) {
    const gap = ENEMY_LOOK.hit.gap;
    if (!(gap > 0) || e.dead || e.boss || e.seg || this.rt < (e.hitPoseAt ?? 0)) return;
    if (e.dsh && e.dsh.st !== 'walk') return;
    const f = hitFrame(this.textures, e.skin ?? ED[e.type].spr);
    if (!f || e.spr.texture.key !== EN_TEX) return;
    e.hitPoseAt = this.rt + gap;
    e.spr.setFrame(f);
  }
  /**
   * Uçan yazı (hasar sayısı, "+30 çay"…): 0,7 sn, yukarı süzülür; ekranda en çok 60, bunların en çok NUM_CAP'i
   * hasar sayısı (`k`: 'num' / 'crit'; kritik UIScene'de kontur + beyaz-sarı yanıp sönme).
   */
  floatText(x: number, y: number, v: string, color = '#fff', s = 1, k?: 'num' | 'crit', life?: number) {
    if (k && !Access.dmgNums) return; // Ayarlar → Hasar sayıları kapalı: yalnız vuruş sayıları; RNG çağıranda tüketilmiş, simülasyon aynı
    if (this.floats.length >= 60) return;
    const L = life && life > 0 ? life : undefined,
      f = { x, y, v, t: L ?? FLOAT_LIFE, c: color, s, k, n: k ? parseFloat(v) : undefined, L };
    // F5K: aynı yerde kısa pencerede çıkan hasar sayıları tek sayıda toplanır (kahramanın başında yığın olmaz)
    const i = mergeTarget(this.floats, f, FLOAT_LIFE);
    if (i >= 0) {
      this.floats[i] = mergeNum(this.floats[i], f, FLOAT_LIFE);
      return;
    }
    if (k) {
      if (this.numN >= NUM_CAP) return;
      this.numN++;
    }
    this.floats.push(f);
  }
  /**
   * Vuruş hissi (Faz C, üç katman; systems/vfx.ts): hafif = parlama (`e.flash`) + küçük kıvılcım, ağır/kritik =
   * silaha özel tam kıvılcım, kritikte sayının arkasında yıldız. Hit-stop ve sarsıntı burada YOK (F5S: latte'nin
   * sıçrama vuruşları ağır eşiğini geçince her inişte kamera sarsılıyordu).
   */
  private hitFeel(e: Enemy, tier: ReturnType<typeof hitTier>, wid?: string, quiet?: boolean) {
    if (quiet && tier === 'light' && this.quietN++ % 3) return; // birikinti/alan tikleri: üçte bir kıvılcım
    if (!Number.isFinite(e.x) || !Number.isFinite(e.y)) return;
    // T9b: kahraman silahının PixelLab isabeti (eski aile/`gen` kıvılcımı yerine; kritik yıldızı sayının arkasında kalır)
    const hh = heroHit(wid);
    if (hh !== undefined) {
      if (hh)
        this.pxSpark(
          hh.px,
          e.x,
          e.y - (e.boss ? 2 : 1) * hh.dy,
          e.y,
          tier === 'light' ? 0 : tier === 'heavy' ? 1 : 2,
        );
      if (tier === 'crit') this.sparks.star(e.x, e.y - (e.boss ? 36 : 20));
      return;
    }
    const fam = sparkFamily(wid ? (WD[wid]?.base ?? wid) : undefined),
      y = e.y - (e.boss ? 20 : 10);
    this.sparks.hit(fam, tier, e.x, y);
    if (tier === 'light') return;
    if (tier === 'crit') this.sparks.star(e.x, e.y - (e.boss ? 36 : 20));
  }
  /**
   * T9b PixelLab isabeti / iz parıltısı (havuzlu; dolunca hafif düşer). `feet` ayak y'si (derinlik, vurulanın hemen
   * önünde; NaN = üst katman), `flip` yöne göre aynalama (verilmezse sırayla).
   */
  pxSpark(px: PxfxName, x: number, y: number, feet = NaN, pri = 0, flip?: boolean) {
    this.pxSparks.spawn(`${px}_`, 0, pxDef(px).frames, x, y, pxDur(px), pri, 1, {
      org: pxOrigin(px),
      d: Number.isFinite(feet) ? feet + 0.5 : NaN,
      flip,
    });
  }
  /** Boss evresi değişti (canın yarısı): renk flaşı + kısa vuruş donması (headless'ta yok). */
  private bossPhase(e: Enemy) {
    this.flash(bossHex(e.type));
    if (!this.manual) this.hitStop = Math.max(this.hitStop, PHASE_STOP_MS);
  }
  /**
   * silent: ödülsüz kaybolma (fırtına maili ekrandan çıktı vb.). noCharge: ödül (xp) var ama ulti çubuğu dolmaz
   * (Hale'nin sildikleri, Nuri'nin toplantıdan çıkanları).
   */
  kill(e: Enemy, silent = false, noCharge = false, wid?: string) {
    if (e.dead) return;
    e.dead = true;
    if (silent) {
      e.enc?.end('leave'); // ödülsüz çekilme (süre, gündem, sonraki toplantı, alan temizliği)
      e.spr.destroy();
      return;
    }
    this.p.kills++;
    if (this.iv) ivKilled(this, this.iv, e); // Mülakat: elit zarfı, mülakatçı, Sizi Ararız (gizli son)
    if (this.gl) goalKill(this.gl, wid); // R16 kw:<silah>
    if (e.otb) this.ot?.run.onKill();
    perkKill(this);
    survKill(this);
    // ulti: devirme xp'yle tartılır (kayan pencere tavanı), boss devrilince +15
    if (noCharge) {
      /* ulti kaynaklı: çubuk dolmaz */
    } else if (e.boss && !e.seg) this.ultiBar?.onBossKill();
    else this.ultiBar?.onKill(e.xp);
    // devirme hissi: küçük piksel patlaması (boss'ta büyük + kısa donma). T3: sıradan zombi PixelLab ölümüyle
    // (puf / piksel dağılması), havuz doluysa eski yol; boss ve özel düşmanlar değişmedi
    // düşman v2: ölüm kareleri (systems/corpses.ts); havuz doluysa, hareketi azaltta ve ulti silmelerinde eski yol
    const dk0 = this.deathKind(e),
      dk = dk0 !== 'pixels' && !noCharge && this.layCorpse(e) ? 'corpse' : dk0;
    if (dk === 'pop')
      this.addFx({
        k: 'pop',
        x: e.x,
        y: e.y - (e.boss ? 14 : 8),
        R: e.boss ? 34 : 12,
        T: e.boss ? 0.5 : 0.28,
      });
    else if (dk !== 'corpse') {
      const px = dk === 'pixels' ? 'death_pixels' : 'death_poof';
      this.deathLive++;
      this.addFx({
        k: 'px',
        px,
        x: e.x,
        y: e.y,
        T: pxDur(px),
        sc: Math.max(1, Math.round(e.sc0 ?? e.spr.scaleX ?? 1)),
        flip: e.face < 0,
        layer: 'y',
      });
    }
    if (e.boss && !this.manual) this.hitStop = 140;
    if (!this.firstKill && !this.tut) {
      // küçük ilk zafer: ilk ticket kapanınca büyük sarı yazı, uygun anda kahramanın lafı
      this.firstKill = this.firstQ = true;
      this.floatText(this.p.x, this.p.y + 14, 'İLK TICKET KAPANDI!', '#ffd84d'); // balonun altında, ayakta
    }
    this.speech.onKill(e);
    bugDeath(this, e);
    calWeak(this, e); // Faz E: Kilitçioğlu zaafı (takvim devrilince canından düşer)
    if (this.p.kills % 150 === 0) this.speech.quip('streak');
    const v =
      (BAL.enemy.gemNorm
        ? e.xp * gemMul(this.t) * f2KillXp(this, wid) // Faz A: yuvarlanmaz (geç saatte < 1)
        : Math.max(1, Math.round(e.xp * gemMul(this.t) * f2KillXp(this, wid)))) +
      (e.stolen ? Math.round(e.stolen * 1.5) : 0);
    this.dropGem(e, v);
    if (e.chain && --e.chain.left === 0) {
      this.dropPick('zarf', e.x, e.y, 'chain');
      this.banner('ONAYLANDI', 'Yedi imza tamam. İkramiye zarfı düştü.');
    }
    if (e.took) {
      for (let i = 0; i < 5; i++)
        this.addGem(
          e.x + (this.rng.next() - 0.5) * 20,
          e.y + (this.rng.next() - 0.5) * 14,
          Math.max(1, Math.round(e.took / 5)),
        );
      this.floatText(e.x, e.y - 30, 'Para iade!', '#5be0a3');
    }
    // karşılaşma makinesi (systems/encounter.ts): devrilen boss'un niyeti `reward`; makinesiz boss (Yönetim Kurulu) da ödül alır
    if (e.boss && (e.enc?.end('reward') ?? [{ k: 'reward' }]).some((i) => i.k === 'reward')) {
      this.dropPick('zarf', e.x, e.y, 'boss');
      const G = BAL.boss.gems; // Faz A: v 0, ödül zarf (bir terfi)
      if (G.v > 0)
        for (let i = 0; i < G.n; i++)
          this.addGem(e.x + (this.rng.next() - 0.5) * 40, e.y + (this.rng.next() - 0.5) * 30, G.v);
      shakeCss(this.cameras.main, 300, 6);
      Sound.event('bossdown');
      Haptic.medium();
      this.banner('KAZANDIN: ' + e.name, 'İkramiye zarfını topla.', false, true); // boss akışı (T21)
      this.bossLog.push({ type: e.type, sec: this.rt - (e.born ?? this.rt) });
      if (this.lastHurt < (e.born ?? this.rt)) this.ivNoHit++; // doğduğundan beri hiç hasar yok
      bossDown(this, e); // Faz E: öfkeli boss primi + ek zarf
      this.speech.quip('bossdown', 0.8, 1, [e.type], e.type);
      bossDeath(this, e); // son söz (bossq.json death)
      bullionKill(this, e, true); // F6W: ödüllü boss kesin altın
      if (e.type === 'kuyruk') for (const sg of e.segs!) if (!sg.dead) this.kill(sg);
    } else {
      rollDrop(this, e.x, e.y);
      bullionKill(this, e, false); // F6W: şansa bağlı gram altın (kendi zarı; ana RNG çekilmez)
    }
    if (this.gems.length > 300) {
      const g = this.gems.shift()!;
      this.bank += g.v;
      g.o.destroy();
    }
    // ölüm: karton gibi yana devrilmek yerine pikseller dağılıp yere düşer (Cenk 2026-11-30)
    e.spr.clearTint(); // vuruş parlaması parçalara geçmesin (beyaz siluet hatası)
    if (otFx(this)) {
      // Fazla Mesai saat 4+: parçacık bütçesi %50 (FPS). T3 ölüm efektinde parçalanma yok (efekt kendisi dağılır)
      if (dk === 'pop') this.shatter.burst(e.spr, !!e.boss);
      // yerde birkaç saniye kâğıt/leke; piksel dağılmasında yok (bloklar kendisi söner, çevrede leke kalmasın)
      if (!e.seg && dk !== 'pixels') this.debris.drop(e.x, e.y, !!e.boss);
    }
    e.spr.destroy();
  }
  /** Ölüm kareleri varsa cesedi bırakır (yalnız çizim, RNG yok); bırakılmadıysa false. */
  private layCorpse(e: Enemy) {
    if (e.boss || e.seg || e.sizi || vsReduced(Access.shake)) return false;
    const a = deathAnim(this, e.skin ?? ED[e.type].spr);
    return (
      !!a && this.corpses.add({ x: e.x, y: e.y, t0: this.rt, a, sc: e.sc0 ?? e.spr.scaleX, flip: e.face < 0 })
    );
  }
  /**
   * T3 ölüm efekti türü (saf seçim `pickDeath`): yalnız sıradan zombi (boss, segment, özel düşman eski `pop`).
   * Aynı adımdaki ölümler `rt` ile sayılır; oynayan efekt sayısı adımın ilk ölümünde sayılır, sonra artırılır.
   */
  private deathKind(e: Enemy) {
    if (e.type !== 'zombie' || e.boss || e.seg) return 'pop' as const;
    if (this.deathRt !== this.rt) {
      this.deathRt = this.rt;
      this.deathN = 0;
      this.deathLive = 0;
      for (const f of this.fx) if (f.k === 'px' && f.layer === 'y') this.deathLive++;
    }
    this.deathN++;
    return pickDeath({ live: this.deathLive, burst: this.deathN, crowd: this.en.length, seq: this.p.kills });
  }
  /**
   * T30g gem düşme şansı (systems/gem-drop.ts, `balance.json` drop): düşmeyen ölümün puanı kasaya, sonraki gem'e ya
   * da büyük gem'e. Boss ve metrobüs eğitimi her zaman düşürür (zar çekilmez).
   */
  dropGem(e: Enemy, v: number) {
    if (e.boss || this.tutorial) return this.addGem(e.x, e.y - 4, v);
    const g = rollGem(this.drop, v, ED[e.type]?.xp ?? e.xp, this.dropRng.next(), BAL.drop);
    if (g) this.addGem(e.x, e.y - 4, g.v, g.big);
  }
  addGem(x: number, y: number, v: number, big = false) {
    if (otMergeGem(this, x, y, v)) return; // Fazla Mesai: yerde en çok 150 kâğıt, üstü en yakınla birleşir
    // gem tavanı (VS mekaniği, loot `gemCap`; kuralsız modda tavan yok): tavan üstü gem tek taşma gem'inde birikir
    const cap = big ? undefined : this.loot?.rule.gemCap;
    if (cap) {
      const ov = this.gems.find((g) => g.ovf && !g.got),
        route = routeGem(liveGems(this.gems), cap, !!ov);
      if (route === 'add') {
        ov!.v += v;
        return;
      }
      if (route === 'spawn') {
        if (!this.textures.exists('gem_ovf')) this.textures.addCanvas('gem_ovf', ovfGemCanvas());
        const o = this.add.image(x, y, 'gem_ovf').setDepth(-1000);
        this.gems.push({ x, y, v, o, gold: true, ovf: true, tier: 'big' });
        return;
      }
    }
    // kristal gem (`art/pickup-art.ts`): değere göre küçük mavi / orta yeşil / büyük altın, boy da kademeli
    // (systems/gem-drop.ts gemTier). Kasa gem'i büyük boy; kırılabilirden düşen (loot `halo`) bir kademe daha büyük
    const tier = gemTier(v, big, BAL.drop),
      halo = big && !!this.loot?.rule.halo;
    const o = this.add
      .image(x, y, gemTexture(this, GEM_COLOR[tier], halo ? 3 : tier === 'big' ? 2 : tier === 'mid' ? 1 : 0))
      .setDepth(-1000);
    const gem = { x, y, v, o, gold: tier === 'big', tier };
    this.gems.push(gem);
    if (halo)
      this.gemHalo.set(
        gem,
        this.add.ellipse(x, y, 30, 12, 0xffd84d, 0.4).setStrokeStyle(1, 0xfff3b0, 0.8).setDepth(-1001),
      );
  }
  /** Düşman lafı (SAY) + kahramanın olası cevabı. */
  /** ambient: ortam lafı (kuyruk: ekranda düşman balonu varken açılmaz). */
  enemySay(e: Enemy, text?: string, ambient = false) {
    if (!liveSpeaker(e)) return; // ölmüş / yok edilmiş konuşmacı konuşmaz
    // rol lafı (%60), yoksa tipin genel lafları
    const role = e.role ? `z_${e.role}` : null,
      useRole = !!role && this.speech.hasEnemyLine(role) && this.rng.next() < 0.6,
      t = text ?? this.speech.enemyLine(useRole ? role! : e.type);
    if (!t) return;
    this.say(e, t, readTime(t, e.boss), e.boss ? 'boss' : 'enemy', 'bark', { ambient });
    this.speech.heard(e);
    this.speech.reply(e.type);
  }
  /** `atk`: boss-attacks.json saldırı id'si (yalnız hasar kaynağı dökümü, `hurtTap`) */
  damagePlayer(d: number, src?: string, atk?: string, from?: { x: number; y: number } | null) {
    // oda fiziği: saldırının kaynağıyla kahraman arasında duvar/cam varsa işlemez (kural yoksa `from` yok sayılır)
    if (from && this.room && !this.sees(this.p, from)) return;
    // Mahmut'un ultisi: dokunulmaz; terfi seçiminden hemen sonra kısa bağışıklık
    if (this.ultiShield > 0 || this.pickGrace > 0) return;
    // Ajan Mehmet: boss mermilerini eğilerek atlatır (%15 + Gizli Toplantı); Rollback bir darbeyi geri alır
    if (perkDodge(this)) return;
    // R17 Esnek Kadro: hasar hiç işlemez (dokunulmazlık yok); RNG yalnız Esnek varken
    if (this.esnek > 0 && this.rng.next() < this.esnek) return;
    if (src) this.killer = src;
    if (src && src === dossierOf(this.persona).weak) d *= 1.2;
    d *= otBossDmg(this, src); // Fazla Mesai: boss saldırı hasarı saat başına (+ saatin boss'u, T11)
    if (src && ED[src]?.boss && !this.ot) d *= bossDmgMul(src, this.ws.bossDmg ?? 1, this.ws.week); // tür, tempo, hafta + gün (balance.json)
    d *= choiceDmgMul(this, src); // Faz E: sakin toplantı ×0,85, öfkeli boss ×1,2
    d *= this.form.dmg; // K3 Sıfır Tolerans (K0: ×1)
    const dd = this.survHit(d * this.p.dtk);
    if (dd <= 0) {
      Haptic.light(); // kalkan / tutanak darbeyi tümüyle aldı: acı tepkisi yok
      return;
    }
    Sound.event('hurt');
    Haptic.hurt();
    shakeCss(this.cameras.main, 90, 2);
    if (d >= 10 && !this.manual) this.hitStop = Math.max(this.hitStop, 50);
    this.p.hp -= dd;
    this.lastHurt = this.rt;
    this.ptlog?.hurt(src, dd, this.p.maxHp);
    this.hurtTap?.(atk ? `atk:${src}:${atk}` : (src ?? '?'), dd);
    this.ultiBar?.onHurt(dd);
    this.p.hurt = 0.15;
    this.feel.hurt.hit(this.time.now);
  }
  /**
   * Hayatta kalma aracı (systems/survival.ts): hasar `dtk` çarpanından sonra önce kalkan / tutanaktan geçer; kalan
   * döner. Emilen playtest kaydına (`absorbed`).
   */
  private survHit(d: number) {
    const a0 = this.surv.abs,
      left = survAbsorb(this, d);
    // emilen = aracın sildiği (Hale'nin borca yazdığı emilmiş sayılmaz; silinen kısmı adımda sayılır)
    if (this.surv.abs > a0) {
      this.ptlog?.absorbed(this.surv.abs - a0);
      // T7: kalkan yuttu (kırılmadan): mavi halka, seyreltilmiş (kırılma kendi halkasını çizer)
      const v = survView(this);
      if (v?.k === 'shield' && v.f > 0 && this.feel.shield.fire(this.time.now))
        this.addFx({ k: 'ring', x: this.p.x, y: this.p.y - 8, R: 16, T: 0.3, c: v.c });
    }
    return left;
  }
  /** survival.ts `SurvHost`: kalkan kırılınca / tutanak işleyince replik (genel replik beklemesine bağlı) */
  survQuip(kind: string, chance: number) {
    this.speech?.quipC(kind, 0.2, chance);
  }
  addFx(f: Omit<Fx, 't' | 'img'>) {
    const fx: Fx = { ...f, t: 0 };
    if (f.k === 'lash') fx.img = this.add.image(f.x, f.y, 'sp', `${f.spr}_0`).setDepth(1e6 + 1);
    this.fx.push(fx);
  }
  /** Yere eşya bırak (boss/zincir zarfı, Murat Bey çayı; testler de kullanır). */
  dropPick(k: PickKind, x: number, y: number, src?: ZarfSrc) {
    return addPick(this, k, x, y, src);
  }
  attackAnim() {
    playThrow(this.ps, this.persona);
  }

  // ---------- kare ----------
  update(_: number, ms: number) {
    Crash.guard('Game.update', () => this.frame(ms));
  }
  private frame(ms: number) {
    // başka bir seçim ekranı açıkken terfi kartının nefes payı kapanıştan sayılır (T6; step bu sırada koşmaz)
    if (this.cutting || this.revealing || this.paused || this.ot?.run.hold)
      this.lvlReady = holdFor(this.rt, this.lvlReady);
    // kalıcı kilit güvencesi: giriş kartı ya da ara sahne kapanmadan öldüyse dünya sonsuza dek durmasın
    const sec = ms / 1000;
    if (this.clk.tick(sec).includes('intro')) this.holdForReveal(false); // kart kapanmadan öldüyse bekçi
    if (this.cutWatch.tick(!!this.pendingCut && !this.scene.isActive('Cut'), sec)) this.finishCut();
    this.syncJoy();
    if (this.hitStop > 0) {
      // vuruş donması: dünya bir an durur, çizim sürer
      this.hitStop -= ms;
      this.loop.reset();
    } else if (!this.over && !this.choosing && !this.cutting && !this.paused && !this.manual)
      this.loop.advance(ms, (dt) => {
        if (!this.over && !this.choosing && !this.cutting && !this.paused) this.step(dt);
      });
    else this.loop.reset();
    // T24: elle adımlı kipte (test) ölüm anı gerçek kare süresiyle de ilerler; test step() çağırmasa da tutanak gelir
    if (this.manual && this.dying && !this.paused) this.dyingTick(sec);
    this.frameDt =
      this.hitStop > 0 || this.choosing || this.cutting || this.paused || this.over || this.dying
        ? 0
        : Math.min(0.05, ms / 1000);
    // fazla mesai karanlığı ~0,7 sn'de iner/kalkar (gerçek zaman; kozmetik)
    const dTo = Math.max(
        this.darkOn ? this.darkMax : 0,
        venueDark(this.t, this.vDark, Access.hiContrast), // mekân tabanı (Otopark)
      ),
      dk = dTo - this.dark;
    if (dk)
      this.dark =
        Math.abs(dk) < 0.01 ? dTo : this.dark + Math.sign(dk) * Math.min(Math.abs(dk), ms * this.darkRate);
    this.render();
    const playing = !this.over && !this.dying && !this.cutting && !this.paused && !this.manual,
      bossOn = this.bosses.some((b) => !b.dead && !b.seg);
    // T32: 09:00 açılışı çalarken normal müzik bekler, bitince (ya da kesilince) devralır
    const bell = this.bell?.tick({ playing, boss: bossOn, choosing: this.choosing }, sec) ?? false;
    // Hikâye 09:00: kart okutma bip'i + mesai gongu, müzik gongun sönüşünde girer (Survivor'ın kendi açılışı var)
    const gong = playing && (this.gong?.tick(sec) ?? false);
    Audio.music({
      playing: playing && !bell && !gong,
      boss: bossOn,
      choosing: this.choosing,
      hold: this.hold,
      t: this.t,
      tutorial: !!this.tut,
      hp: this.p.hp / this.p.maxHp,
      foes: this.en.length,
    });
  }

  /**
   * T34C XP kristali kademe işareti (ui/a11y-look.ts gemMark): renk körü yardımında köşe sayısı (küçük 3, orta 4,
   * büyük 6), yalnız yüksek kontrastta koyu halka. Kapalıyken çizim yok (bugünkü görünüm).
   */
  private drawGemMarks() {
    const G = this.a11yLayer,
      L = Access.look;
    G.clear();
    if (!L.cb && !L.hc) return;
    for (const g of this.gems) {
      if (g.got || !g.o.scene || !this.onScreen(g, 12)) continue;
      const m = gemMark(g.tier ?? 'small', L);
      if (!m) continue;
      const r = Math.max(g.o.width, g.o.height) / 2 + 2;
      if (!m.corners) {
        G.lineStyle(m.w, INK, 0.9).strokeCircle(g.x, g.y, r);
        continue;
      }
      const pts = polyPts(g.x, g.y, r + 1, m.corners) as Phaser.Math.Vector2[];
      G.lineStyle(m.w + 2, INK, 0.9).strokePoints(pts, true, true);
      G.lineStyle(m.w, 0xffffff, 1).strokePoints(pts, true, true);
    }
  }
  /** T34C koşunun hız çarpanı (Ayarlar → Oyun hızı; Günün Vakası'nda 1). */
  speedMul() {
    return runSpeed(Access.gameSpeed, !!this.daily);
  }
  /** Bir simülasyon adımı. Headless testler bunu doğrudan çağırır. */
  step(dt: number) {
    if (this.dying) return this.dyingTick(dt); // T24 ölüm anı: dünya, saat, hasar donuk; yalnız animasyon sayacı
    // Fazla Mesai kartı ya da bitiş: dünya donuk (Mülakat son saatinden sonra Sizi Ararız akar)
    if (this.ot && (this.ot.run.hold || (this.ot.run.over && !this.iv?.finale))) return;
    if (this.iv && this.iv.card > 0) {
      this.iv.card -= dt; // Mülakat kartı (§6): dünya donuk, dokunuş geçer (UIScene `card` = 0)
      return;
    }
    this.ptlog?.tick(this, dt);
    resumeTick(this); // devam et: saat başı checkpoint (güvenli ilk anda; kapalı modda yok)
    choiceTick(this); // Faz E: süreli seçim etkisi bitince yeniden hesap
    // T34C oyun hızı (%100/%90/%80, Vaka'da hep %100): bütün simülasyon, slow-mo ile aynı yerde ölçeklenir
    dt *= this.speedMul();
    const p = this.p,
      hp0 = p.hp,
      raw = dt;
    // dt: kahraman, silahlar, kendi mermileri · wdt: dünya (düşman, düşman mermisi, saat, doğma) · bdt: boss.
    // Boss girişi/evrim ağır çekimi (slowmo) herkesi ×0,3 yavaşlatır; Pınar'ın ultisi yalnız dünyayı (ultiSlow).
    // İkisi üst üste binmez: slowmo varken ulti süresi donar.
    const frozen = this.slowmo > 0;
    let wdt = dt,
      bdt = dt;
    if (frozen) {
      this.slowmo -= dt;
      dt *= 0.3;
      wdt = bdt = dt;
    } else {
      const sl = ultiSlow(this);
      if (sl) {
        wdt = dt * sl.e;
        bdt = dt * sl.b;
      }
      // terfi sonrası nefes: dünya kısa yavaş başlar, kahraman tam hız (parmağı yeniden yerleştirme payı)
      if (this.pickSlow > 0) {
        const m = pickSlowMul(this.pickSlow);
        wdt *= m;
        bdt *= m;
        this.pickSlow -= dt;
      }
    }
    if (this.pickGrace > 0) this.pickGrace -= raw;
    this.rt += dt;
    if (this.introReply && this.rt > this.introReply.until) this.introReply = null; // kart cevabı unutulur
    // saat kilidi (seviye kaynakları sahiplerinden): Kilitçioğlu karşılaşması (`clockHold`), GM mesaisi, lider
    const C = this.clk;
    // Mülakat Günü (ADR 0022): saat boss için durmaz; Kilitçioğlu'nun kilidi en çok `survivor.json m55Cap` gerçek sn
    const iv = this.iv,
      m55Ok = (b: Enemy) => !iv || this.rt - (b.born ?? this.rt) <= SURVIVOR.m55Cap;
    C.set(
      'm55',
      this.bosses.some((b) => !b.dead && !!b.enc?.holds.has('m55') && m55Ok(b)),
    );
    C.set('boss', !this.ot && !iv && bossHoldsClock(this.bosses, this.rt)); // F5O: her boss saati tutar
    C.set('gm', this.overtime > 0);
    C.set('lead', !iv && leadHolds(this)); // BL1
    this.hold = C.held || !!iv?.finale; // 18:00 finali: saat 18:00'de kalır
    if (this.leaveT > 0 && (this.leaveT -= wdt) <= 0) return this.endOvertime();
    if (this.overtime > 0) {
      const gm = this.bosses.find((b) => b.type === 'gm' && !b.dead);
      if (!gm) {
        this.overtime = 0; // GM yenildi: mesai biter
        this.hold = false;
        return this.endOvertime();
      }
      if ((this.overtime -= wdt) <= 0) {
        // dayandın; GM çıkıyor (ödülsüz), ertesi gün seni tanıyor
        this.overtime = 0;
        this.hold = false;
        this.gmLeft = true;
        this.kill(gm, true); // önce: kart boss düşmüşken gelir (T21 boss akışı)
        this.banner('CEO ÇIKTI', '"Neyse, yarın konuşuruz."', false, true);
        this.leaveT = 1.5;
      }
    }
    this.t += this.hold ? 0 : wdt * this.scale_;
    for (const ev of this.timeline.due(this.t)) {
      // T21: boss sahadayken (ve düştükten sonraki sakin payında) olay başlamaz. Kalıcı olay (Murat, cut, hediye,
      // onay, FISILTI…) sıraya girer, düşmez; anlık olayın (halka, fırtına, düz kart) en yenisi kalır (systems/boss-hush.ts)
      const v = this.hush.verdict(eventKind(ev), this.hushNow());
      if (v === 'queue' || v === 'hold') {
        if (v === 'queue') this.hush.queue({ k: 'event', v: ev });
        else this.hush.hold({ k: 'event', v: ev });
        continue;
      }
      this.runEvent(ev);
      if (this.over) return;
    }
    const held = this.hush.release(this.hushNow());
    if (held?.k === 'event') {
      this.runEvent(held.v);
      if (this.over) return;
    } else if (held) this.events.emit('bannerHeld', held.v); // ikinci 'banner' değil: kart bir kez yayıldı (sayaçlar)
    if (this.lightsOut) this.lightsStep();
    // momentum: oyuncunun üstündeki baskı → doğma hızı (eğitimde yok; `?nomom` denge karşılaştırması için kapatır)
    if (!this.tutorial && !NOMOM)
      this.mom.update(
        wdt,
        p.hp / p.maxHp,
        this.en.length / WAVE_CAP,
        this.bosses.some((b) => !b.dead && !b.seg),
      );
    // açılış seyreği: dalgadan ayrı, görüş içinde tek tük (eğitim ve Fazla Mesai hariç)
    if (this.openN > 0 && !this.ot && !this.tutorial && (this.openT -= wdt) <= 0) {
      this.spawnOpen();
      this.openN--;
      this.openT = BAL.enemy.opening.gap;
    }
    // spawn
    this.spawnT -= (this.lead ? wdt * leadSpawnMul(this) : wdt) * hybridMul(this.rt, this.form.hybrid); // BL1: lider varken dalga durur (spawnMul); K10 Hibrit Model yoğun kısımda ×mul
    if (this.spawnT <= 0 && !this.ot && !iv?.finale) {
      const bossOn = this.bosses.some((b) => !b.dead && !b.seg);
      // Mülakat Günü: yarım saat satırı (survivor.json rows): dalga + en az canlıya eksik, satırın tipleri, aralığı
      const row = iv ? rowAt(this.t, this.ivS) : null,
        base = iv ? ivSpawnN(this, row) : waveSize(this.t);
      // F6L: grup kipinde bütçenin `waves.share`'ı kasaya (aşağıda kapıdan dökülür), kalanı şimdi gezgin
      const n = this.waves ? wavesFeed(this, this.waves, base, bossOn) : base;
      for (let i = 0; i < n && !this.full(WAVE_CAP); i++) {
        const ty = row ? ivType(this, row, bossOn) : this.waveType(bossOn);
        // F6L: dolgu tipi (ufak, hızlı) açık grubun kapısına serpiştirilir; kapalıyken çağrı yok, RNG aynı
        if (!spawnBug(this, ty) && !(this.waves && wavesFill(this, this.waves, ty))) this.spawnRing(ty);
      }
      // açılışın heyecanı düşman sayısından değil senaryo ve repliklerden gelir (Cenk: "çok düşman geliyor,
      // yetişemiyorsun"); işe alışma temas hasarını kısar, doğmayı az kısar
      const spawnEase = this.ws.ease ? spawnEaseMul(this.t) : 1; // ilk dakikalar biraz seyrek (Cenk: "bir tık daha kolay, abartmadan")
      this.spawnT = row
        ? ivGap(this, row)
        : spawnGap(this.t) /
          spawnEase /
          this.ws.spawn /
          this.dfx.spawn /
          (this.tutorial ? 1 : this.mom.spawnMul);
    }
    if (this.waves && !this.ot && !iv?.finale) wavesStep(this, this.waves, WAVE_CAP); // F6L: kapıdan grup dökümü
    if (iv) {
      ivTick(this, iv, raw, wdt); // imza olaylar, işaretler, 18:00 finali
      if (this.over) return;
    }
    // input
    const jr = joyRadii(Controls.sens); // T34B hassasiyet (Normal = JOY)
    this.joyV = joySmooth(this.joyV, joyVec(this.joy, jr.dead, jr.full), dt, JOY.tau);
    let ix = this.joyV.x,
      iy = this.joyV.y;
    const K = this.keys,
      kx = (K.bR?.isDown || K.RIGHT.isDown ? 1 : 0) - (K.bL?.isDown || K.LEFT.isDown ? 1 : 0),
      ky = (K.bD?.isDown || K.DOWN.isDown ? 1 : 0) - (K.bU?.isDown || K.UP.isDown ? 1 : 0);
    if (kx || ky) {
      const L = Math.hypot(kx, ky);
      ix = kx / L;
      iy = ky / L;
    }
    const il = Math.hypot(ix, iy);
    if (p.freeze > 0) {
      p.freeze -= dt;
      ix = iy = 0;
    }
    if (this.atkSlowT > 0) this.atkSlowT -= dt; // T31 sessize alındı: süre dolunca hız döner
    p.moving = il > 0.05 && p.freeze <= 0;
    this.camK = camStep(this.camSt, p.moving, dt, this.form.cam); // K8 Kamera Her Yerde (kapalıyken 1)
    if (p.moving) {
      // Salı: yollar kilit, ilk 2 saat %15 yavaş · kıdemli alanı ×0,7
      const sm =
        (this.rule === 'sal' && this.t < 200 ? 0.85 : 1) *
        (this.kAura ? 0.7 : 1) *
        (this.atkSlowT > 0 ? this.atkSlowK : 1) *
        (this.persona === 'huseyin' ? 1 : this.bugSlow) *
        (this.storyT > 0 ? 1.1 + 0.1 * (this.perks.story ?? 0) : 1) *
        (climaOn(iv)?.hero(p.x, p.y) ?? 1); // Çatı: soğuk leke (kural yoksa ×1)
      const tw = this.rt < this.tailUntil ? 1 + this.tailMul : 1; // Lodos m2
      // E6: duvara yaslanır, kayar, kapı ağzına süzülür; kapalıyken eski toplama (çarpım sırası aynı: aynı tohum
      // aynı run, balance:gate bit bit aynı kalır)
      const vx = ix * p.spd * sm * tw * dt,
        vy = iy * p.spd * sm * tw * dt;
      if (this.walls) slide(this.walls, p, vx, vy);
      else {
        p.x += vx;
        p.y += vy;
      }
      p.dx = ix / il;
      p.dy = iy / il;
      if (Math.abs(ix) > 0.1) p.face = ix < 0 ? -1 : 1;
    }
    p.hp = Math.min(p.maxHp, p.hp + p.regen * dt);
    this.buildGrid();
    // silahlar
    this.orbit.length = 0;
    for (const id in this.w) {
      const fn = weaponFn(id);
      if (!fn) continue;
      // Fitne'nin laf sokması: Moral bozuk iken silah bekleme ×lafCd.cdMul
      // mod atış aralığı (modes.json banRules cd; Mülakat Latte/Venti): kural yoksa ×1, sayı aynı
      this.wt[id] =
        (this.wt[id] || 0) -
        (this.bug.moraleT > 0 ? dt / BED.fitne.lafCd!.cdMul : dt) /
          (banCd(id, this.ban) * tierCd(this.w[id], this.tier)); // S3 kademe 4–5 daha sık
      const i = Math.min(this.w[id], WD[id].dmg.length) - 1;
      if (this.wt[id] <= 0 && holdFire(this, id, i)) this.wt[id] = 1e-3; // etrafta kimse yok: hazır bekler
      fn(this, id, i, dt);
    }
    this.room?.step(p.x, p.y, this.rt); // oda fiziği: akış alanı (oyuncu hücre değiştirince)
    updateShots(this, dt);
    convTick(this); // Faz D Kartvizit m4: taraf değiştirenler süre dolunca döner
    updateBeams(this, dt);
    updatePosts(this, dt);
    updatePuddles(this, dt);
    updateBossProjectiles(this, wdt);
    otCapBullets(this); // Fazla Mesai: düşman mermisi tavanı
    this.updEnemies(wdt, bdt);
    this.updGems(dt);
    // maaş (balance.json xp.salary): bar zamanla da dolar; terfi temposunun bir kısmı devirmeden bağımsız (oyuncular
    // arası farkı daraltır, toplayamayan oyuncu da öğleden sonra terfi alır)
    // T38: Fazla Mesai'nin ilk gerçek sn'lerinde maaş yok (xp.budget.ot.noSalary; ilk terfi ilk dakikadan sonra)
    if (
      !this.tutorial &&
      this.pendingLv === 0 &&
      BAL.xp.salary.frac > 0 &&
      !((this.ot || this.otIn) && this.rt < otNoSalary(BAL.xp))
    )
      this.p.xp += ((BAL.xp.salary.frac * this.p.xpNext) / BAL.xp.salary.T) * dt;
    updatePicks(this, dt);
    if (this.loot) lootStep(this, this.loot);
    bullionStep(this, dt);
    updateNpcs(this, wdt);
    this.cueMurat();
    // efekt zamanlayıcıları (simülasyon zamanıyla: level-up'ta donar)
    for (const f of this.fx) f.t += dt;
    this.sparks.tick(dt);
    this.pxSparks.tick(dt);
    for (const f of this.fx) if (f.t >= f.T) f.img?.destroy();
    this.fx = this.fx.filter((f) => f.t < f.T);
    if (p.hurt > 0) p.hurt -= dt;
    this.chatter(wdt);
    if (this.tut) {
      tutStep(this, this.tut, dt);
      if (this.over) return;
    }
    this.speech.step(dt, hp0);
    if (this.talk.size) this.talk.step(this.rt, this); // kuyrukta bekleyen balon (npc ≤ 2 sn)
    // ölüm / seviye
    if (p.hp <= 0) {
      if (p.revive > 0) {
        p.revive--;
        p.hp = p.maxHp * (PERSONA[this.persona].reviveHp ?? 0.6); // persona.json (Mahmut düşük)
        this.speech.quip('revive', 0.3);
      } else return this.die();
    }
    perkStep(this, dt);
    {
      // Hale borcu adımda ödenir: candan düşen hasar ve silinen kısım playtest kaydına
      const h0 = p.hp,
        a0 = this.surv.abs;
      survStep(this, dt);
      if (p.hp < h0) {
        this.ptlog?.hurt('borc', h0 - p.hp, p.maxHp);
        this.hurtTap?.('borc', h0 - p.hp);
      }
      if (this.surv.abs > a0) this.ptlog?.absorbed(this.surv.abs - a0);
    }
    if (this.ot) {
      otStep(this, wdt, hp0); // Fazla Mesai: iş yükü, takviye, saatin boss'u, nefes
      if (this.over) return;
    }
    if (this.lead) leadStep(this, raw); // BL1 Boss lider: maiyet, kaçış, süre/öfke, balon akışı
    // T7: boss sırasında ikame, boss sonrası geri dönüş dalgası (Mülakat 18:00 finalinde yok: ekran temiz kalır, §3.2)
    if (this.dens && !this.iv?.finale) densStep(this, raw);
    // ulti: süre/etki (gerçek dt, ağır çekimde donar), çubuğun taban dolumu (oyun sn; saat durunca da dolar)
    if (this.ultiBar) {
      ultiStep(this, raw, raw * this.scale_, frozen);
      this.ultiWait = frozen ? ULTI.auto.afterBoss : this.ultiWait - raw;
      if (
        this.ultiBar.ready &&
        this.autoUlti() &&
        this.ultiWait <= 0 &&
        this.canPressUlti() &&
        this.autoWants()
      )
        this.fireUlti();
    }
    // updEnemies'teki süzgeçten sonra ölenler (Sınır dalgası, Nuri'nin yalakaları) dizide kalmasın: sprite'ları yok
    // edildi, çizim ve sonraki aramalar onlara dokunmasın
    this.en = pruneDead(this.en);
    this.bosses = pruneDead(this.bosses);
    // terfi yağmuru olmasın (Cenk: "6-7 terfi üst üste"; T6 "next next kafasına sokar"): adım başına en çok 1
    // seviye, puanla en çok pace.card.maxPending bekleyen; fazlası çubukta bekler (systems/card-pace.ts)
    // T39 tek kapı hız tavanı: önceki terfi ekranından beri çubuk en çok (geçen gerçek sn / floorGap(sv)) dolar
    this.lv((s) => {
      if (!this.tut) capBar(s, barCap(this.rt - this.cardClose, s.level));
      bankXp(s, this.need);
    });
    if (!this.tut) this.openingBeats();
    // gün başlığı "PAZARTESİ · HAFTA 1" + kural (+ dünkü twist'in etkisi): karaktere özel "MESAİ BAŞLADI"
    // okunduktan sonra (prototipte 1,6 sn'ydi, ikisi üst üste biniyordu)
    // Mülakat Günü (ADR 0022): takvim yok, gün başlığı yok (künye mülakat kartında)
    if (!this.dayBanner && !this.tut && !this.iv && this.rt >= 4.5) {
      this.dayBanner = true;
      if (this.t < 40)
        this.banner(
          `${DAYS[Save.dayIdx()].toLocaleUpperCase('tr')} · HAFTA ${Save.weekNo()}` + this.agendaTag(),
          DAYRULE[Save.dayIdx()].rule +
            (this.mod ? ' ' + NEXTFX[this.mod] : '') +
            (this.teaMod && this.teaMod !== this.mod ? ' ' + NEXTFX[this.teaMod] : '') + // dünkü Lafı kes (bayrak)
            (this.morn && this.morn !== 'sakin' ? ' ' + (MORN[this.morn]?.eff ?? '') : '') +
            (this.mood
              ? ` Ruh hali: ${moodOf(this.persona, this.mood)!.ad}, ${moodOf(this.persona, this.mood)!.eff}`
              : ''),
        );
    }
    // aynı anda tek seçim ekranı (T6): terfi kartı bir önceki ekran (kart, ara sahne, boss girişi, mola, nefes kartı)
    // kapandıktan en az pace.card.gap sn sonra; terfi→terfi promo.gap (B5: olay + kart Cut'ın arkasında açılıyordu)
    if (this.cutting || this.revealing) this.lvlReady = holdFor(this.rt, this.lvlReady);
    // T40 (CEO kararı c): boss sahadayken ekran serbest; yalnız giriş kartı açıkken ve girişten sonraki
    // pace.card.bossCalm sn açılmaz (o an dolan terfi bekler, sonra hemen; floorGap kuralı geçerli)
    if (this.revealing) this.bossIntroAt = this.rt;
    const calm = inBossCalm(this.rt - this.bossIntroAt);
    if (
      canOpen(
        this.pendingLv,
        this.choosing || this.cutting || this.revealing || calm || ivBlocksCards(this.iv),
        this.rt,
        this.lvlReady,
      )
    )
      this.openLevelUp();
  }

  /** `wdt` dünya adımı (sıradan düşman, temas hasarı), `bdt` boss adımı (Pınar ultisinde boss daha az yavaşlar). */
  private updEnemies(wdt: number, bdt = wdt) {
    const p = this.p,
      R = this.viewR(),
      dt = wdt;
    let touch = 0,
      worst = 0,
      kAura = false,
      touchBy: Record<string, number> | null = null; // hasar kaynağı dökümü (yalnız hurtTap varken)
    const weak = dossierOf(this.persona).weak;
    bugsPre(this, dt);
    const rm = this.room,
      rb0 = this.iv ? rebootNow(this.iv).mul : 1, // Sunucu Odası: yeniden başlatma sonrası hız (yoksa ×1)
      cl = climaOn(this.iv), // Çatı: klima bölgeleri (yoksa null)
      safe = restSafe(this); // Çatı: molada temas işlemez
    for (const e of this.en) {
      if (e.dead) continue;
      const dt = e.boss && !e.seg ? bdt : wdt,
        rb = cl && !e.boss ? rb0 * cl.foe(e.x, e.y) : rb0,
        ox = e.x,
        oy = e.y; // oda fiziği: adımın başı (hareket sonra duvara kayarak yeniden yürünür)
      e.anim += dt;
      if (e.flash > 0) e.flash -= dt;
      if (e.stun > 0) {
        e.stun -= dt / (this.p.durMul ?? 1); // S3 Süre: sersemletme uzar (yoksa ×1)
        continue;
      }
      if (e.slow > 0) e.slow -= dt;
      if (e.dslT && e.dslT > 0) e.dslT -= dt;
      if (e.latched) {
        // yapışan kene oyuncuyla birlikte gider
        e.x = p.x + e.lx!;
        e.y = p.y + e.ly!;
        continue;
      }
      if (e.seg) {
        // kuyruk segmenti: konumu başın izinden gelir (bossAI); baş ölünce sessizce gider
        if (e.head!.dead) this.kill(e, true);
      } else if (e.line) {
        e.x += e.line.vx * dt * rb;
        e.y += e.line.vy * dt * rb;
        e.life! -= dt * rb;
        e.face = e.line.vx < 0 ? -1 : 1;
        if (e.life! <= 0) this.kill(e, true);
        if (!e.pass) rm?.move(e, ox, oy);
      } else if (e.form) {
        // Mülakat kuşatması / duvarı: halka içe yürür, duruşta bekler; süre dolunca kuşatma serbest, duvar dağılır
        if (formMove(e, dt)) this.kill(e, true);
        else rm?.move(e, ox, oy);
      } else if (e.sizi) {
        if (this.iv) siziMove(this, this.iv, e, dt, ultiSlow(this)?.e ?? 1); // Sizi Ararız: kovalar, temas iv kuralı
        rm?.move(e, ox, oy);
      } else {
        const D = ED[e.type];
        let tx = p.x,
          ty = p.y;
        // onay zinciri: öndekini takip et
        if (e.follow) {
          if (!e.follow.dead) {
            tx = e.follow.x;
            ty = e.follow.y;
          } else e.follow = null;
        }
        // hediye parası: sana gel, puanın dörtte birini al, kaç
        if (D.collect) {
          if (e.hst === 'out') {
            tx = e.x * 2 - p.x;
            ty = e.y * 2 - p.y;
            if (Math.hypot(e.x - p.x, e.y - p.y) > R * 1.3) {
              this.kill(e, true);
              continue;
            }
          } else if (Math.hypot(e.x - p.x, e.y - p.y) < 12) {
            e.hst = 'out';
            const tk = Math.floor(p.xp * 0.25);
            p.xp -= tk;
            e.took = tk + 4;
            this.enemySay(e, 'Kişi başı 200 TL, teşekkürler!');
            this.floatText(p.x, p.y - 30, '-%25 puan', '#e07aa8');
            e.spd *= 1.15;
          }
        }
        // bot / fikir hırsızı: yerdeki puana koş, çal; fikir hırsızı 4 puandan sonra senden kaçar
        if (e.stolen !== undefined && D.flee && e.stolen >= 4 && Math.hypot(e.x - p.x, e.y - p.y) < 90) {
          tx = e.x * 2 - p.x;
          ty = e.y * 2 - p.y;
        } else if (e.stolen !== undefined) {
          let bg: (typeof this.gems)[number] | null = null,
            bd = 1e9;
          for (const g of this.gems) {
            if (g.got) continue;
            const dd = (g.x - e.x) ** 2 + (g.y - e.y) ** 2;
            if (dd < bd && dd < 130 * 130) {
              bd = dd;
              bg = g;
            }
          }
          if (bg) {
            tx = bg.x;
            ty = bg.y;
            if (bd < 16) {
              bg.got = true;
              bg.o.destroy();
              e.stolen += bg.v;
              if (this.rng.next() < 0.3) this.enemySay(e);
            }
          }
        }
        // ulti: Nuri'nin tarafına geçenler kendi hedefine (yoksa Nuri'nin yanına), Mehmet'in kopyaları hedef çeker
        if (e.ally) {
          const t = e.allyTo;
          if (t && !t.dead) {
            tx = t.x;
            ty = t.y;
          }
        } else if (!e.follow && !D.collect && e.stolen === undefined) {
          const q = decoyTarget(this, e) ?? kopyaLure(this, e); // Mehmet ultisi / Kopyalar m3 Paravan
          if (q) {
            tx = q.x;
            ty = q.y;
          }
        }
        // BL1 Boss lider: maiyet yuvasına, kaçan oyuncudan uzağa (bayrak kapalıyken e.lead hiç yok)
        const ls = e.lead ? leadSteer(this, e) : null;
        if (ls) {
          tx = ls.x;
          ty = ls.y;
        }
        // oda fiziği: oyuncu duvarın ardındaysa akış alanıyla kapıya (doğrudan yol varsa eskisi gibi)
        if (rm && tx === p.x && ty === p.y) {
          const w = (e.exit && stopExit(this, e)) || rm.steer(e.x, e.y); // duraktan inen önce araçtan çıkar
          if (w) {
            tx = w.x;
            ty = w.y;
          }
        }
        let dx = tx - e.x,
          dy = ty - e.y;
        const d = Math.hypot(dx, dy) || 1;
        dx /= d;
        dy /= d;
        const sp =
          e.spd *
          bugSpeed(e, e.slow > 0) *
          slowMul(e) *
          (ls ? ls.k : 1) *
          (e.ally ? 1 : this.camK) *
          (e.boss || e.ally ? 1 : rb);
        let [vx, vy] = bugSteer(e, dx, dy, [dx * sp, dy * sp]);
        if (e.dsh && D.dash && !e.ally && !ls) {
          // atılan düşman: dur → uyarı (yön kilitli) → düz atıl → yorgun; yavaşlatmalar atılmayı da yavaşlatır
          const was = e.dsh.st,
            m = dashStep(e.dsh, D.dash, e.x, e.y, tx, ty, dt, e.spd > 0 ? sp / e.spd / rb : 1); // atılma uyarısı hızlanmaz
          if (m.tele) this.dashStat.tele++;
          if (m.k === 'dash' && was === 'tele') this.dashStat.go++;
          if (m.k === 'stop') {
            vx = vy = 0;
            dx = e.dsh.ux;
          } else if (m.k === 'dash') {
            vx = m.vx;
            vy = m.vy;
            dx = e.dsh.ux;
          } else if (m.k === 'slow') {
            vx *= D.dash.tiredMul;
            vy *= D.dash.tiredMul;
          }
          if (m.tele && D.dash.say && this.speech.ambientFree() && this.lineRng.next() < (D.dash.sayP ?? 0))
            this.enemySay(e, D.dash.say); // onaylı balon, en çok sayP; ortam balonu kuralı
        } else if (e.boss) {
          const m = bossAI(this, e, dt);
          if (m === 'dash') {
            vx = e.ddx! * e.spd * dashMul(e);
            vy = e.ddy! * e.spd * dashMul(e);
          } else if (m === 'wind') vx = vy = 0;
        } else if (e.wob) {
          const w = Math.sin(e.anim * 5 + e.ph) * 20;
          vx += -dy * w;
          vy += dx * w;
        }
        e.x += (vx + e.kbx) * dt;
        e.y += (vy + e.kby) * dt;
        rm?.move(e, ox, oy);
        const dec = Math.min(1, dt * 9);
        e.kbx -= e.kbx * dec;
        e.kby -= e.kby * dec;
        if (Math.abs(dx) > 0.15) e.face = dx < 0 ? -1 : 1;
        if (
          !e.boss &&
          !e.chain &&
          !D.collect &&
          !e.lead &&
          (!e.dsh || e.dsh.st === 'walk') &&
          Math.hypot(e.x - p.x, e.y - p.y) > R * 1.5
        ) {
          const a = Math.atan2(p.dy, p.dx) + (this.rng.next() - 0.5) * 2;
          e.x = p.x + Math.cos(a) * R;
          e.y = p.y + Math.sin(a) * R;
        }
      }
      if (e.dead) continue;
      const D = ED[e.type],
        cd0 = Math.hypot(p.x - e.x, (p.y - e.y) * 1.4),
        // oda fiziği: duvar/cam ardındaki düşman değemez, alanı (kıdemli) da işlemez
        cd = rm && cd0 < 120 && !rm.sees(e.x, e.y, p.x, p.y) ? Infinity : cd0;
      // kıdemli: "biz bu işi böyle yapıyoruz" alanı seni yavaşlatır
      if (D.aura && cd < D.aura) {
        kAura = this.persona !== 'huseyin'; // Kurumsal Hüseyin: kıdemli alanı işlemez
        if ((e.auT ?? 0) <= this.rt && this.rng.next() < 0.02) {
          e.auT = this.rt + 6;
          this.enemySay(e, 'Biz bu işi böyle yapıyoruz.');
        }
      }
      if (e.ally || e.lead === 'x' || safe) continue; // Nuri'nin tarafında / BL1 kaçan / mola: dokunmaz, yapışmaz, dondurmaz
      if (cd < e.r + 6 && D.bug) bugTouch(this, e);
      // Neyse Hale: bildirim düşmanları (grup, reply-all, toplantı, "bir dakika") ona dokunamaz
      const muted =
        (this.persona === 'hale' && NOTIFY.has(e.type)) || (this.persona === 'nuri' && e.type === 'yalaka');
      // atılan düşman: atılırken ilk temasta bir kez `hit` (sürekli temas yerine); uyarısız atılma yok (dasher.ts)
      const dashing = e.dsh?.st === 'dash';
      if (dashing && cd < e.r + 6 && !muted) {
        const h = dashContact(e.dsh!, D.dash!);
        if (h > 0) {
          this.dashStat.hit++;
          this.damagePlayer(h * (e.dmgMul ?? 1), e.type, 'dash');
        }
      }
      if (!dashing && cd < e.r + 6 && e.dmg > 0 && !muted) {
        // zaaf (karakter dosyası): o düşmandan alınan hasar +%20
        const td =
          e.dmg *
          (e.type === weak ? 1.2 : 1) *
          bugTouchMul(e) *
          (e.boss && !this.ot ? bossDmgMul(e.type, this.ws.bossDmg, this.ws.week) : 1) * // boss teması
          (e.dmgMul ?? 1); // Faz E: sakin toplantı ×0,85, öfkeli ×1,2
        touch += td;
        if (this.hurtTap) {
          const k = e.boss ? `btouch:${e.type}` : e.dsh ? `touch:${e.type}` : 'touch';
          (touchBy ??= {})[k] = (touchBy[k] ?? 0) + td;
        }
        if (e.dmg > worst) {
          worst = e.dmg;
          this.killer = e.type;
        }
        // "Bir dakikan var mı?": değince yarım saniye dondurur (aynı düşman 2,5 sn'de bir)
        if (D.freeze && (e.fz ?? 0) <= this.rt && this.persona !== 'huseyin') {
          e.fz = this.rt + 2.5;
          p.freeze = 0.5;
          this.enemySay(e, 'Bir dakikan var mı?');
        }
      }
    }
    this.kAura = kAura;
    // R17 Esnek Kadro: temas hasarı adım başı aynı ihtimalle işlemez (ortalama −%4 × sv); RNG yalnız Esnek varken
    if (
      touch > 0 &&
      this.esnek > 0 &&
      this.ultiShield <= 0 &&
      this.pickGrace <= 0 &&
      this.rng.next() < this.esnek
    )
      touch = 0;
    if (touch > 0 && this.ultiShield <= 0 && this.pickGrace <= 0) {
      const d0 =
        touch *
        dt *
        p.dtk *
        (this.ws.ease ? ease(this.t) : 1) *
        perkCrowd(this) *
        decoyTouch(this) * // Mehmet: ×0,25
        (this.ot ? 1 : touchMul(this.t, this.ws.hp)); // kalabalık saatle sertleşir (balance.json enemy.touchT)
      // K3 Sıfır Tolerans tavandan SONRA (Bedo 2026-12-18): tavan kalabalıkta kademeyi yutmasın; K0 ×1
      const d = capTouch(d0, dt, p.maxHp, p.dtk, this.ivCap) * this.form.dmg; // Mülakat: kalabalık ölümü anlık değil
      const dd = this.survHit(d); // kalkan / tutanak önce
      if (dd > 0) {
        p.hp -= dd;
        this.lastHurt = this.rt;
        if (this.hurtTap && touchBy) for (const k in touchBy) this.hurtTap(k, (dd * touchBy[k]) / touch);
        this.ultiBar?.onTouch(dd); // adım başı: tavan saniye başına
        Sound.event('hurt');
        Haptic.hurt();
        p.hurt = 0.12;
        this.feel.hurt.hit(this.time.now);
      }
    }
    // itişme (bosslar gridde değil)
    for (const a of this.grid.values())
      for (let i = 0; i < a.length; i++) {
        const e = a[i];
        if (e.dead || e.seg) continue;
        for (let j = i + 1; j < a.length; j++) {
          const o = a[j];
          if (o.dead || o.seg) continue;
          let dx = o.x - e.x,
            dy = o.y - e.y;
          const q = (e.r + o.r) * 0.8,
            d2 = dx * dx + dy * dy;
          if (d2 < q * q && d2 > 0.01) {
            const d = Math.sqrt(d2),
              pu = (q - d) * 0.5;
            dx /= d;
            dy /= d;
            if (rm) {
              rm.push(e, -dx * pu, -dy * pu); // oda fiziği: itişme duvardan geçirmez
              rm.push(o, dx * pu, dy * pu);
            } else {
              e.x -= dx * pu;
              e.y -= dy * pu;
              o.x += dx * pu;
              o.y += dy * pu;
            }
          }
        }
      }
    if (this.iv?.rest) restHold(this, this.iv.rest, dt); // Çatı: mola zemininden dışarı
    this.en = this.en.filter((e) => !e.dead);
    this.bosses = this.bosses.filter((e) => !e.dead);
  }

  private updGems(dt: number) {
    const p = this.p,
      mag = p.magnet * ultiMagnet(this); // Serkan'ın ultisi: toplarken mıknatıs ×3
    for (const g of this.gems) {
      if (g.got || g.seal) continue; // hırsızın çaldığı / Onay Salih'in mühürlediği
      const dx = p.x - g.x,
        dy = p.y - 8 - g.y,
        d = Math.hypot(dx, dy) || 1;
      if (g.mag || d < mag) {
        g.mag = true;
        g.sp = (g.sp || 60) + 400 * dt;
        const st = Math.min(g.sp * dt, d);
        g.x += (dx / d) * st;
        g.y += (dy / d) * st;
      }
      if (d < 7) {
        g.got = true;
        p.xp +=
          (g.v + this.bank) *
          PERSONA[this.persona].xpMul *
          (this.tut ? 1 : PACE.xp) *
          (this.mod === 'viral' ? 1.25 : 1) *
          (1 + 0.15 * (this.perks.prompt ?? 0)) *
          ((this.morn && MORN[this.morn]?.fx.xp) || 1) *
          (moodOf(this.persona, this.mood)?.fx.xp ?? 1) *
          this.cfx.xp * // R19 Yarı Zamanlı
          (1 + this.ofx.fx.xp) * // Teklif Eğitim Bütçesi (Mülakat; Özlük'te 0)
          this.dfx.xp; // eğitimde terfi 7 yolcudan sonra gelsin
        this.bank = 0;
        this.feel.pop(g.o.setDepth(p.y + 1), this.time.now); // T7: 80 ms pop, sonra yok olur
        if (g.gold) {
          // T30g toplama hissi: altın gem kısa parlar (kritik yıldızı, 0,3 sn; havuz tavanlı) + toplama sesi
          this.sparks.star(g.x, g.y - 2);
          Audio.sfx('pickup');
        } else Sound.pick();
      }
    }
    this.gems = this.gems.filter((g) => !g.got);
  }

  /**
   * Konuşma balonu: aynı konuşanın önceki balonunu değiştirir. Renk: kahraman yeşil, NPC sarı, boss rengi, düşman kâğıt.
   * Tek konuşma kuyruğundan geçer (`systems/lines/queue.ts`, kanal politikası); kabul kararı `admitBubble`. Döner:
   * balon şimdi açıldı mı (npc kanalı kabul edilmezse kısa süre bekler, sonra kendiliğinden açılabilir).
   */
  say(
    e: Speaker,
    text: string,
    t = 2.6,
    style: BubbleStyle = 'enemy',
    ch: Channel = 'bark',
    o: { bug?: boolean; ambient?: boolean; id?: string } = {},
  ): boolean {
    const en = e as Enemy;
    // ölmüş ya da sprite'ı yok edilmiş konuşmacıya balon açılmaz (yok edilen sprite'ta frame/anims güvenilmez)
    if (!liveSpeaker(en)) return false;
    // boss giriş kartında söylenen kahraman cevabı sahada tekrar balon olmaz (bekleyen replik burada tükenir)
    const ir = this.introReply;
    if (ir && (this.rt > ir.until || (style === 'hero' && text === ir.text))) {
      this.introReply = null;
      if (this.rt <= ir.until) return false;
    }
    return this.talk.say({ ch, style, text, dur: t, who: e, ...o }, this.rt, this);
  }
  /** Kuyruk kabul etti (QueueView): `keep` ekranda kalanlar; balonu ekle (FB6 yükseklik/renk). */
  showSay(r: SayReq<Speaker>, keep: Bubble[]) {
    const e = r.who!,
      en = e as Enemy,
      style = r.style;
    if (!liveSpeaker(en)) return; // kuyrukta beklerken ölen konuşmacı
    this.bubbles = keep;
    // balonun ayaktan yüksekliği (prototip): kahraman/NPC 36, boss 52, küçük sprite 18, insan 34; ölçekle
    const sc = en.type ? (ED[en.type]?.sc ?? 1) : 1,
      small = en.spr && en.type ? (en.spr.frame?.height ?? 34) < 24 : false,
      top = (style === 'hero' || style === 'npc' ? 36 : style === 'boss' ? 52 : small ? 18 : 34) * sc;
    // T34A Balon süresi (Ayarlar → Erişim): yalnız balonun ömrü çarpılır; kuyruk zamanlaması aynı
    const dur = r.dur * Access.bubbleMul;
    this.bubbles.push({
      e,
      t: dur,
      life: dur,
      text: r.text,
      style,
      top,
      color: style === 'boss' ? bossHex(en.type) : undefined,
    });
  }

  /** Rastgele düşman lafları (SAY tablosu) ve balon ömürleri. */
  private chatter(dt: number) {
    this.bubbleT -= dt;
    if (this.bubbleT <= 0) {
      this.bubbleT = 1.8 + this.rng.next() * 1.4;
      // ofis böcekleri kendi tetikleriyle konuşur (systems/bugs.ts: balon sınırı, ortak bekleme)
      const vis = this.en.filter(
        (e) => !e.line && !e.boss && !e.seg && !e.dsh && !ED[e.type].bug && this.onScreen(e, -20),
      );
      if (vis.length && this.speech.ambientFree()) this.enemySay(this.rng.pick(vis), undefined, true);
    }
    for (const b of this.bubbles) b.t -= dt;
    this.bubbles = this.bubbles.filter((b) => b.t > 0 && !b.e.dead && !b.e.gone);
    for (const f of this.floats) {
      f.t -= dt;
      f.y -= 16 * dt;
    }
    this.floats = this.floats.filter((f) => f.t > 0);
    let n = 0;
    for (const f of this.floats) if (f.k) n++;
    this.numN = n;
  }

  // ---------- çizim ----------
  private render() {
    // Fitne Fücur'un dedikodu izi (mor "…"), Onay Salih'in ıslak imza izi
    drawBugGround(this, this.trailG);
    const p = this.p;
    if (!p) return;
    if (this.iv) ivDraw(this, this.iv, (this.ivG ??= this.add.graphics().setDepth(-899)));
    if (this.dashG || this.en.some((e) => e.dsh))
      drawDashTells((this.dashG ??= this.add.graphics().setDepth(-898)), this.en);
    const z = this.cameras.main.zoom; // canlılar 1 cihaz pikseli ızgarasında (systems/pixel-cam.ts)
    this.fxUp = upScale(z);
    const calmFx = Access.noFlash; // önbellekli okuma, kare başı tahsis yok
    const rb = this.iv ? rebootNow(this.iv) : null; // yeniden başlatma: donukken kısık ışık, duran kare
    for (const e of this.en) {
      // Ölen düşman bu adımın süzgecinden sonra öldüyse (Sınır dalgası, Nuri'nin yalakaları, vuruş donması
      // sırasında) dizide kalır ama sprite'ı yok edilmiştir: anims undefined. Öfkeli Bedo'da currentAnim okuması
      // TypeError atıp oyun döngüsünü durduruyordu ("Bedo donması", T2 2026-12-01).
      if (e.dead) continue;
      // Bedo artık yürüyen insansı android (Hale 2026-12-01, ayak tabanı karenin h−3'ünde): havada süzülme yok
      e.spr
        .setPosition(snapDev(e.x, z), snapDev(e.y, z))
        .setFlipX(e.face < 0)
        .setDepth(e.y);
      const still = !!rb?.frozen && freezable(e);
      if (still !== !!e.still) {
        e.still = still;
        if (still) e.spr.anims.pause();
        else e.spr.anims.resume();
      }
      if (e.bm && e.spr.alpha !== (e.hidden ? 0.35 : 1)) e.spr.setAlpha(e.hidden ? 0.35 : 1); // Kamera Kapalı
      // Kodla çizilen boss'lar: her saldırının kendi pozu, saldırının kendi saatiyle (art/boss-look.ts)
      if (hasLook(e.type))
        poseBoss(e, {
          now: this.rt,
          bands: this.bands,
          on: (id) => atkOn(this, e, id),
          talking: this.bubbles.some((b) => b.e === e),
          dist: Math.hypot(e.x - p.x, e.y - p.y),
        });
      // Deadline Koşucusu: evresine göre kare (`dasher_walk|tele|dash|tired`); yalnız çizim, RNG yok
      if (e.dsh) {
        const want = `dasher_${e.dsh.st}`;
        if (e.spr.anims.currentAnim?.key !== want && this.anims.exists(want)) e.spr.play(want);
      }
      // vuruş: beyaz parlama + hafif ezilme (squash), sonra eski ölçek. FB7: boss bir basamak iri (yalnız çizim);
      // Sizi Ararız boss listesinde değil ama boss karesiyle (56×56, sc 1) aynı basamakta çizilir
      const k0 = (e.sc0 ??= e.spr.scaleX) * ((e.boss || e.sizi) && !e.seg ? this.fxUp : 1),
        glow = e.dsh ? dashGlow(e, calmFx) : null; // atılan düşman uyarısı: yanıp sönen parlama (sakin kipte sabit)
      if (e.flash > 0)
        // yanıp sönmeyi azalt: beyaz dolgu yok, ezilme (bilgi) kalır + hafif aydınlanma
        (calmFx
          ? e.spr.setTint(CALM_HIT).setTintMode(Phaser.TintModes.ADD)
          : e.spr.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL)
        ).setScale(k0 * 1.12, k0 * 0.88);
      else if (e.spr.scaleY !== k0) e.spr.clearTint().setScale(k0);
      else if (rb?.tint && freezable(e)) e.spr.setTint(rb.tint).setTintMode(Phaser.TintModes.MULTIPLY);
      else if (glow !== null)
        e.spr.setTint(glow).setTintMode(calmFx ? Phaser.TintModes.ADD : Phaser.TintModes.FILL);
      else if (frozen(e, this.rt)) e.spr.setTint(FREEZE_TINT).setTintMode(Phaser.TintModes.MULTIPLY);
      else if (e.tint0)
        // Fazla Mesai kurul üyesi (Artist karesi yoksa). v4: setTint FILL kipinden çıkarmaz, kip açıkça çarpım
        e.spr.setTint(e.tint0).setTintMode(Phaser.TintModes.MULTIPLY);
      else e.spr.clearTint();
    }
    this.corpses.draw(this.corpseImg, this.rt);
    for (const g of this.gems) g.o.setPosition(g.x, g.y);
    this.drawGemMarks();
    for (const [g, h] of this.gemHalo)
      if (g.got || !g.o.scene) {
        h.destroy();
        this.gemHalo.delete(g);
      } else h.setPosition(g.x, g.y + 2).setFillStyle(0xffd84d, 0.4 + 0.2 * Math.sin(this.rt * 6 + g.x));
    syncProjectiles(this);
    syncBossProjectiles(this);
    syncPicks(this);
    if (this.loot) lootSync(this, this.loot);
    bullionSync(this, this.frameDt);
    syncNpcs(this);
    // post-it yörüngesi: sprite havuzu
    while (this.orbitSpr.length < this.orbit.length)
      this.orbitSpr.push(this.add.image(0, 0, 'sp', 'postit_0').setDepth(1e5));

    const VA = Access.vfxAlpha; // silah efekti saydamlığı (1 = bugünkü görünüm)
    this.orbitSpr.forEach((s, i) => {
      const o = this.orbit[i];
      s.setVisible(!!o);
      if (!o) return;
      if (s.alpha !== VA) s.setAlpha(VA);
      if (o.px) {
        // T9b: Tepsi Turu bardağı / Çay Ocağı tepsisi PixelLab karesinde, karakterlerle aynı ölçek (fxUp yok)
        const f = pxAt(o.px, this.rt);
        if (s.texture.key !== PXFX_TEX) s.setTexture(PXFX_TEX, f);
        else if (s.frame.name !== f) s.setFrame(f);
        const [ox, oy] = pxOrigin(o.px);
        if (s.originX !== ox || s.originY !== oy) s.setOrigin(ox, oy);
        const sc = o.sc ?? 1;
        if (s.scaleX !== sc) s.setScale(sc);
      } else {
        const f = o.f ?? 'postit_0',
          tk = o.tex ?? 'sp'; // S2: kodla çizilen kare (art/s2-weapon-art.ts), yoksa atlas
        if (s.texture.key !== tk) s.setTexture(tk, f);
        else if (s.frame.name !== f) s.setFrame(f);
        if (s.originX !== 0.5 || s.originY !== 0.5) s.setOrigin(0.5);
        if (s.scaleX !== this.fxUp) s.setScale(this.fxUp);
      }
      s.setPosition(Math.round(o.x), Math.round(o.y + 4));
    });

    // oyuncu
    const heroTop = Access.heroTop;
    const P = PERSONA[this.persona];
    const want = `${P.spr}_${p.moving ? 'walk' : 'idle'}`,
      dy = this.dying;
    if (dy) {
      // T24: kare sayaçtan (simülasyon zamanı): headless adımda da doğru kare, son karede kalır
      const fr = this.dyingFrames[deathFrame(dy)];
      if (fr && this.ps.frame.name !== fr) this.ps.setFrame(fr);
    } else if (
      this.ps.anims.currentAnim?.key !== want &&
      !(/_(attack|dodge)$/.test(this.ps.anims.currentAnim?.key ?? '') && this.ps.anims.isPlaying)
    )
      this.ps.play(want, true);
    this.ps
      // kamera bunu izler: 1 cihaz pikseli ızgarası (systems/pixel-cam.ts), kahraman ekranda sabit
      .setPosition(snapDev(p.x, z), snapDev(p.y, z))
      .setFlipX(p.face < 0)
      .setDepth(heroTop ? HERO_TOP_D : p.y)
      .setAlpha(
        // hasar sonrası dokunulmazlık: 15 Hz titreme; yanıp sönmeyi azalta açıkken sabit yarı saydam
        (p.hurt > 0 && !dy && (calmFx || Math.floor(this.rt * 30) % 2 === 0) ? (calmFx ? 0.6 : 0.5) : 1) *
          (this.ultiSt.decoys ? num(ultiDef('mehmet'), 'alpha', 0.35) : 1), // Mehmet'in ultisi: görünmez
      );
    const ol = this.psOl,
      fn = this.ps.frame.name;
    if (ol?.active) {
      if (ol.frame.name !== fn && ol.texture.has(fn)) ol.setFrame(fn);
      ol.setPosition(this.ps.x, this.ps.y)
        .setFlipX(this.ps.flipX)
        .setDepth(this.ps.depth - 0.01)
        .setAlpha(this.ps.alpha)
        .setVisible(this.ps.visible && ol.frame.name === fn && !dy); // ölüm anında persona dış çizgisi söner
    }
    // T7 hasar: 2 çizim karesi kırmızı dolgu (systems/feel.ts; seyreltilmiş, saniyede ≤ 3)
    const red = this.feel.hurt.frame() && !dy;
    if (red !== this.psRed) {
      this.psRed = red;
      if (red)
        // sakin kipte kırmızı dolgu yerine kırmızıya çarpım (silüet ve doku okunur)
        this.ps
          .setTint(calmFx ? CALM_HURT : HURT_RED)
          .setTintMode(calmFx ? Phaser.TintModes.MULTIPLY : Phaser.TintModes.FILL);
      else this.ps.clearTint();
    }
    this.feel.tickPops(this.time.now);
    this.drawFx();
    this.drawLights();
    if (this.tut) drawBus(this, this.tut);
    else
      this.office?.update(
        this.time.now,
        this.waves ? [...openDoors(this, this.waves), ...stopDoors(this.iv)] : null,
        this.walls?.shut,
      );
  }

  /** Silah efektleri tek bir Graphics katmanına çizilir. */
  private drawFx() {
    const p = this.p,
      gl = this.groundLayer;
    gl.clear();
    let g = gl;
    const F = this.fxUp,
      VA = Access.vfxAlpha, // silah efekti saydamlığı: 1 (bugünkü) / 0,7 / 0,4; yalnız kahramanın silahları
      LK = Access.look; // T34C yüksek kontrast / renk körü yardımı (ui/a11y-look.ts)
    // gölgeler (prototip): her karakterin ayağında yarı saydam elips; oyuncunun altında sarı halka
    const S = this.shadows;
    S.begin();
    for (const e of this.en) {
      if (e.dead || !this.onScreen(e, 40)) continue;
      const sc = (ED[e.type].sc ?? 1) * (e.boss && !e.seg ? F : 1);
      S.add(e.x, e.y, (e.r || 6) * sc * 1.8, 5 * sc, 0.28);
    }
    S.end();
    gl.fillStyle(0x000000, 0.28).fillEllipse(p.x, p.y, 12, 5);
    if (!this.dying) gl.lineStyle(1, 0xffd84d, 0.75).strokeEllipse(p.x, p.y, 16, 7);
    drawPlaced(this); // Mülakat: Serkan'ın yerdeki sözleri, Hale'nin levhaları
    // boss zemin halkası (rengi `bossHex`), GM hazırlanırken kırmızı halka; Sizi Ararız da (`marked`)
    for (const e of this.marked) {
      if (e.dead) continue;
      // Faz E: öfkeli boss halkası kırmızı
      const bc = e.rageOn ? 0xff3b4e : parseInt(bossHex(e.type).slice(1), 16),
        pu = 0.5 + 0.5 * Math.sin(this.rt * 6);
      // R22 renk kayması (alt bayrak): can %66 / %33'te halkanın içi boss renginde dolar (0,5 sn'de)
      if (this.shift && !e.seg) {
        e.cs = shiftTick(e.cs, e.maxhp > 0 ? e.hp / e.maxhp : 1, this.rt);
        const fa = shiftVal(F3_DARK.shift.fill, e.cs.k, this.rt - e.cs.t);
        if (fa > 0.001)
          gl.fillStyle(bc, fa).fillEllipse(e.x, e.y, (24 + pu * 4) * 2 * F, (9 + pu * 1.5) * 2 * F);
      }
      // FB7: zemin halkası iri sprite'la birlikte büyür (görsel; çarpışma halkası değil)
      // T34C: yüksek kontrastta kalın + koyu altlık, renk körü yardımında çentik (öfke 8, normal 4); kapalıyken aynı
      const RL = bossRingLook(LK, !!e.rageOn),
        rw = F * RL.w;
      if (RL.under) {
        gl.lineStyle(rw + 2, INK, 0.9);
        gl.strokeEllipse(e.x, e.y, (18 + pu * 3) * 2 * F, (7 + pu) * 2 * F);
        gl.strokeEllipse(e.x, e.y, (24 + pu * 4) * 2 * F, (9 + pu * 1.5) * 2 * F);
      }
      gl.lineStyle(rw, bc, RL.alphaMin + (0.85 - RL.alphaMin) * pu);
      gl.strokeEllipse(e.x, e.y, (18 + pu * 3) * 2 * F, (7 + pu) * 2 * F);
      gl.strokeEllipse(e.x, e.y, (24 + pu * 4) * 2 * F, (9 + pu * 1.5) * 2 * F);
      if (RL.ticks) {
        const tk = ringTicks(e.x, e.y, (24 + pu * 4) * F, (9 + pu * 1.5) * F, RL.ticks, 6 * F);
        for (const [w, c] of [
          [rw + 2, INK],
          [rw, bc],
        ] as const) {
          gl.lineStyle(w, c, 1);
          for (const [x0, y0, x1, y1] of tk) gl.lineBetween(x0, y0, x1, y1);
        }
      }
      if ((e.wind ?? 0) > 0) gl.lineStyle(F, 0xff5d73, 1).strokeEllipse(e.x, e.y, 32 * F, 14 * F);
      // Faz E zaaf penceresi: halka sarı yanıp söner (2 Hz, ≤ 3 Hz kuralı)
      if (e.weakUntil != null && this.rt < e.weakUntil && Math.floor(this.rt * 4) % 2 === 0)
        gl.lineStyle(2 * F, 0xffd84d, 1).strokeEllipse(e.x, e.y, (21 + pu * 3) * 2 * F, (8 + pu) * 2 * F);
      drawGate(gl, e.x, e.y, gateAge(e, this.rt)); // giriş kalkanı: dönen kesik halka
    }
    drawBossTells(this, gl); // T8b: İK'nın not bantları da orada (PixelLab dama sütunu)
    // kıdemli alanı (kesikli halka, prototipteki gibi)
    // kamera görüşü dışındaki halka çizilmez, renk bir kez (perf 2026-12-18: 14:00'te ~100 kıdemli × 14 nokta komut)
    const kR = ED.kidemli.aura ?? 34,
      kv = this.cameras.main.worldView,
      kM = kR + 2;
    let kOn = false;
    for (const e of this.en)
      if (
        e.type === 'kidemli' &&
        !e.dead &&
        e.x > kv.x - kM &&
        e.x < kv.right + kM &&
        e.y > kv.y - kM &&
        e.y < kv.bottom + kM
      ) {
        if (!kOn) {
          kOn = true;
          gl.fillStyle(0xc8a06e, 0.45);
        }
        for (let k = 0; k < 28; k += 2) {
          const a = (k / 28) * TAU;
          gl.fillRect(Math.round(e.x + Math.cos(a) * kR), Math.round(e.y + (Math.sin(a) * kR) / 1.4), 2, 1);
        }
      }
    // çay / semaver alanı
    const aura = this.dying ? null : this.w.semaver ? 'semaver' : this.w.cay ? 'cay' : null;
    if (aura) {
      const r = WD[aura].r as number[],
        R = r[Math.min(this.w[aura] - 1, r.length - 1)] * p.areaMul * (modFx(this, aura)?.rMul ?? 1);
      g.fillStyle(0xc0392b, (aura === 'semaver' ? 0.16 : 0.1) * VA);
      g.fillEllipse(p.x, p.y - 8, R * 2, R * 1.6);
      // halka kenarında dönen çay buharı (prototipteki gibi): alan silahı açıkça görünsün
      const n = aura === 'semaver' ? 26 : 16,
        sp = aura === 'semaver' ? 1.6 : 1.1;
      for (let k = 0; k < n; k++) {
        const a = this.rt * sp + (k * Math.PI * 2) / n;
        g.fillStyle(k % 3 ? 0xc0392b : 0xff9a7a, VA).fillRect(
          Math.round(p.x + Math.cos(a) * R),
          Math.round(p.y - 8 + Math.sin(a) * R * 0.8),
          F,
          F,
        );
      }
      g.lineStyle(F, 0xc0392b, 0.35 * VA).strokeEllipse(p.x, p.y - 8, R * 2, R * 1.6);
    }
    // Legacy Kod birikintileri
    for (const c of this.puddles) {
      if (codePool(c)) continue; // T9b: Legacy/Monolit PixelLab çukuru (drawVfx); buzlu zemin ve kâğıt yığını burada
      const a = Math.min(1, (c.life - c.t) / 0.6);
      g.fillStyle(0x5be0a3, 0.16 * a * VA).fillEllipse(c.x, c.y, c.R * 2, c.R * 1.4);
      for (const [dx, dy, col] of c.dots) g.fillStyle(col, 0.85 * a * VA).fillRect(c.x + dx, c.y + dy, F, F);
    }
    // yerde kalan kâğıt/leke (en altta), sonra ölen düşmanların pikselleri: saçılır, yere düşer, söner
    this.debris.draw(g, this.manual ? 1 / 60 : this.frameDt);
    this.shatter.draw(g, this.manual ? 1 / 60 : this.frameDt);
    g = this.fxLayer;
    g.clear();
    // düşman işaretleri: sersemleme yıldızı, torpil parıltısı, donmuş oyuncu
    for (const e of this.en) {
      if (e.dead) continue;
      if (inkMul(e, this.rt) > 1)
        g.fillStyle(0xd63a52, 1).fillRect(Math.round(e.x + 4), Math.round(e.y - 24), 2, 2); // damga işareti (Kaşe Tadil B)
      if (frozen(e, this.rt))
        g.fillStyle(0xbfe6ff, 1).fillRect(Math.round(e.x - 1), Math.round(e.y - 26), 2, 2); // C: bakımda (sabit buz noktası)
      else if (e.stun > 0)
        g.fillStyle(0xffd84d, 1).fillRect(
          Math.round(e.x - 3 + Math.sin(this.rt * 10) * 3),
          Math.round(e.y - 26),
          2,
          2,
        );
      else if (e.type === 'torpilli' && Math.floor(this.rt * 6 + e.ph) % 5 === 0) {
        g.fillStyle(0xffe08a, 1).fillRect(Math.round(e.x + 5), Math.round(e.y - 22), 1, 1);
        g.fillRect(Math.round(e.x - 6), Math.round(e.y - 12), 1, 1);
      }
    }
    if (p.freeze > 0) g.lineStyle(1, 0x9fd8ff, 0.9).strokeEllipse(p.x, p.y - 12, 18, 26);
    drawBugMarks(this, g); // ÖFKELİ / eskalasyon "!", fısıltı çizgisi, Moral bozuk bulutu
    // oyuncunun ayağının altında mini can çubuğu (prototip); ölüm anında yok
    if (!this.dying) {
      const r = Math.max(0, p.hp / p.maxHp);
      g.fillStyle(0x000000, 0.6).fillRect(Math.round(p.x - 9), Math.round(p.y + 3), 18, 3);
      g.fillStyle(r > 0.5 ? 0x5be0a3 : r > 0.25 ? 0xffd84d : 0xff5d73, 1).fillRect(
        Math.round(p.x - 8),
        Math.round(p.y + 4),
        Math.round(16 * r),
        1,
      );
    }
    // ışınlar
    for (const b of this.beams) {
      const ox = p.x,
        oy = p.y - 12,
        ex = ox + Math.cos(b.a) * b.len,
        ey = oy + Math.sin(b.a) * b.len,
        al = 1 - b.t / b.T;
      g.lineStyle(Math.max(1, b.w) * F, b.big ? 0xffb3c0 : 0xff5d73, (0.35 * al + 0.2) * VA);
      g.lineBetween(ox, oy, ex, ey);
      g.lineStyle(F, 0xffffff, VA);
      g.lineBetween(ox, oy, ex, ey);
      g.fillStyle(0xff2d55, VA).fillRect(Math.round(ex) - 1.5 * F, Math.round(ey) - 1.5 * F, 3 * F, 3 * F);
    }
    // postlar: T3'ten beri hedef halkası yok (PixelLab kartı ve patlaması kendi halkasını taşır; çift halka olmasın)
    for (const f of this.fx) {
      const a = (1 - f.t / f.T) * VA,
        R = f.R ?? 0;
      if (f.k === 'ring') {
        g.lineStyle(F, f.c ?? 0xdff4ff, a);
        g.strokeEllipse(f.x, f.y, R * 2 * (0.3 + f.t / f.T), R * 1.4 * (0.3 + f.t / f.T));
      } else if (f.k === 'fring') {
        const u = Math.min(1, f.t / f.T);
        g.fillStyle(0x9fd8b0, (1 - u) * 0.25 * VA).fillEllipse(f.x, f.y, R * 2 * u, R * 1.6 * u);
        g.lineStyle(2 * F, 0x9fd8b0, (1 - u) * VA).strokeEllipse(f.x, f.y, R * 2 * u, R * 1.6 * u);
        g.lineStyle(F, 0xe9f5ec, (1 - u) * VA).strokeEllipse(f.x, f.y, R * 2 * u * 0.82, R * 1.6 * u * 0.82);
      } else if (f.k === 'pop') {
        // devirme patlaması: dışa saçılan pikseller (boss'ta daha çok, altın)
        const u = Math.min(1, f.t / f.T),
          n = R > 20 ? 16 : 8;
        for (let k = 0; k < n; k++) {
          const ang = (k / n) * Math.PI * 2 + (k % 2) * 0.3,
            rr = R * (0.3 + 0.7 * u) * (k % 2 ? 0.75 : 1);
          g.fillStyle(
            R > 20 ? (k % 3 ? 0xffd84d : 0xffffff) : k % 3 ? 0xe9f5ec : 0xffd84d,
            (1 - u) * VA,
          ).fillRect(
            Math.round(f.x + Math.cos(ang) * rr),
            Math.round(f.y + Math.sin(ang) * rr * 0.8),
            (R > 20 ? 2 : 1) * F,
            (R > 20 ? 2 : 1) * F,
          );
        }
      } else if (f.k === 'stamp') {
        // Faz C: kaşe izi ve aleti vfx dokusundan (drawVfx); burada yalnız alanı gösteren ince mor çerçeve
        g.lineStyle(1, 0x7b4bd6, 0.5 * a); // a zaten VA ile çarpılı
        g.strokeRect(f.x - R, f.y - R * 0.7, R * 2, R * 1.4);
      } else if (f.k === 'chain') {
        g.lineStyle(F, f.c ?? 0x5be0a3, a); // `c`: S2 Zincir Kaşe kırmızı mürekkep (yoksa bugünkü yeşil)
        g.beginPath();
        f.pts!.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.strokePath();
        for (const [x, y] of f.pts!)
          g.fillStyle(f.c === undefined ? 0xbff7dc : 0xffb3b8, a).fillRect(
            x - 1.5 * F,
            y - 1.5 * F,
            3 * F,
            3 * F,
          );
      } else if (f.k === 'lash') {
        const u = f.t / f.T,
          ex = f.x + f.dir! * R * Math.min(1, u * 2.2);
        g.lineStyle((f.spr === 'vip' ? 2 : 1) * F, f.spr === 'vip' ? 0xe6b422 : 0x2f6bff, a);
        g.lineBetween(f.x, f.y, ex, f.y);
        f.img?.setPosition(Math.round(ex), Math.round(f.y)).setAlpha(a).setScale(F);
      }
    }
    drawUlti(this, g); // Erhan'ın rüzgârı, Hüseyin'in işaretleri, Nuri'nin tarafı (aktif ultide)
    this.drawVfx();
  }

  /**
   * Faz C silah kimliği ve kıvılcımlar (art/vfx-art.ts `vfx` dokusu, havuzlu Image, filter yok):
   * kaşe izi + aleti, Excel hücreleri, faks kâğıt şeridi, lazer noktası, Legacy kod blokları (zeminde), kıvılcımlar.
   */
  private drawVfx() {
    const D = this.decoImg,
      G = this.groundImg,
      S = this.sparkImg;
    if (!D || !G || !S) return;
    const F = this.fxUp,
      VA = Access.vfxAlpha;
    D.begin();
    for (const f of this.fx) {
      const u = Math.min(1, f.t / f.T),
        a = 1 - u,
        R = f.R ?? 0;
      if (f.k === 'stamp') {
        // damga: alet 0–%35'te iner, iz ıslak → kuruyan (3 kare), son %30'da söner
        const sc = intScale(R / 10) * F;
        D.add(`vfx_kase_stamp_${Math.min(2, Math.floor(u * 3))}`, f.x, f.y, sc, Math.min(1, a / 0.3) * VA);
        if (u < 0.35) D.add('vfx_kase_tool_0', f.x, f.y - 10 * sc * (1 - u / 0.35) - 6 * sc, sc, VA);
      } else if (f.k === 'chain' && f.spr === 'excel') {
        // Excel: her atlama noktasında seçili hücre bloğu
        for (const [x, y] of f.pts ?? [])
          D.add(u < 0.5 ? 'vfx_excel_cell_1' : 'vfx_excel_cell_0', x, y, F, a * VA);
      }
    }
    // lazer: ışının ucunda kırmızı nokta (3 kare nabız)
    const p = this.p;
    for (const b of this.beams) {
      const ex = p.x + Math.cos(b.a) * b.len,
        ey = p.y - 12 + Math.sin(b.a) * b.len;
      D.add(`vfx_lazer_dot_${Math.floor(b.t / 0.08) % 3}`, ex, ey, F, (1 - b.t / b.T) * VA);
    }
    D.end();
    // T9b Legacy/Monolit: PixelLab kod çukuru (doğuş → döngü → sönüş), ×1; Monolit levhası y sırasında (düşman
    // önüne/arkasına doğru girer), Legacy zeminde; kahramanı hiç örtmez (çukur ayağının dibinde doğar, levha 60 px
    // yükselir: tam y sırası kahramanı siliyordu). Eski yeşil elips, kehribar noktalar ve kod bloğu kalktı.
    const PG = this.pxGround,
      heroD = this.p.y - 1;
    if (PG) {
      PG.begin();
      for (const c of this.puddles) {
        if (!codePool(c)) continue;
        const n = poolPx(!!WD[c.w ?? '']?.evo);
        PG.add(
          pxFrame(n, poolIdx(n, c.t, c.life)),
          c.x,
          c.y,
          1,
          VA,
          false,
          pxOrigin(n),
          n === 'monolit_pool' ? Math.min(c.y, heroD) : undefined,
        );
      }
      PG.end();
    }
    S.begin();
    for (const s of this.sparks.slots) if (s.live) S.add(SparkPool.frame(s), s.x, s.y, s.sc * F, VA, s.flip);
    S.end();
    const H = this.pxHitImg;
    if (H) {
      H.begin();
      for (const s of this.pxSparks.slots)
        if (s.live) H.add(SparkPool.frame(s), s.x, s.y, 1, VA, s.flip, s.org, s.d);
      H.end();
    }
    this.drawPx();
    this.brush?.draw();
  }

  /**
   * T3 PixelLab efektleri (`pxfx`, havuzlu Image): latte/Venti inişi, post/viral patlaması ve zombi ölümü ayak
   * sırasında (y derinliği; isabet vurulan düşmanın hemen önünde, kahramanı örtmez). Kare simülasyon saatiyle (`f.t`: kartta donar), ölçek tam sayı.
   */
  private drawPx() {
    const T = this.pxTop,
      D = this.pxDeath;
    if (!T || !D) return;
    const VA = Access.vfxAlpha;
    T.begin();
    D.begin();
    for (const f of this.fx) {
      if (f.k !== 'px' || !f.px) continue;
      const fr = pxAt(f.px, f.t),
        o = pxOrigin(f.px),
        sc = f.sc ?? 1;
      if (f.ghost)
        T.add(
          `${f.ghost.slice(5)}G_${pxIndex(f.px, f.t)}`,
          f.x,
          f.y,
          sc,
          VA,
          !!f.flip,
          CEO_PIVOT,
          (f.feet ?? f.y) + 0.5,
          0,
          f.ghost,
        );
      else if (f.layer === 'y') D.add(fr, f.x, f.y, sc, 1, !!f.flip, o, f.y);
      // isabet (latte/Venti/post/viral): hedefin ayak sırasında, vurulan düşmanın hemen önünde (kahramanı örtmez)
      else T.add(fr, f.x, f.y, sc, VA, !!f.flip, o, (f.feet ?? f.y) + 0.5, f.rot ?? 0);
    }
    T.end();
    D.end();
  }

  /**
   * Işık katmanı (Ar-Ge T2 kart 6): kahramanın ışık havuzu (normalde çok hafif, karanlıkta belirgin), efekt ve
   * silah parıltıları (additive, tek doku, havuzlu; systems/glow.ts) ve fazla mesai karanlığı.
   */
  private drawLights() {
    const p = this.p,
      gp = this.glow,
      d = this.dark;
    if (!gp) return;
    const F = this.fxUp,
      VA = Access.vfxAlpha; // silah parıltıları da aynı saydamlıkta (hero/boss/ulti ışıkları değişmez)
    // karanlık: dünya görüş alanını kaplayan koyu lacivert; ışıklar (havuz + monitörler) üstünde kalır
    const ring = this.vDark?.ring;
    if (ring && d > 0.01) this.drawHalo(ring, d);
    else if (d > 0.01) {
      const wv = this.cameras.main.worldView;
      this.darkRect ??= this.add.rectangle(0, 0, 1, 1, 0x070a1c).setOrigin(0).setDepth(DARK_D);
      this.darkRect
        .setPosition(wv.x - 64, wv.y - 64)
        .setScale(wv.width + 128, wv.height + 128)
        .setAlpha(DARK_ALPHA1 * d)
        .setVisible(true);
    } else this.darkRect?.setVisible(false);
    this.drawTone();
    this.office?.setNight(d > 0.3 ? { depth: GLOW_D } : null);
    gp.begin();
    // kahraman: sıcak ışık havuzu
    gp.add(p.x, p.y - 8, 60 + 50 * d, 0xfff0c8, 0.05 + (ring ? 0.12 : 0.4) * d); // halkada zemin zaten aydınlık
    // fazla mesai karanlığında boss'lar: boss renginde (beyaza yarı karışık) ışık havuzu; koyu takımlı Bedo, GM ve
    // Kurul üyeleri karanlık zeminde siluete dönüyordu (UX 2026-12-02 P2-7). En çok 3 boss (Kurul), kahramandan sonra.
    if (d > 0.01)
      for (const e of this.bosses) {
        if (e.dead || e.seg) continue;
        const sc = (ED[e.type].sc ?? 1) * F,
          c = parseInt(bossHex(e.type).slice(1), 16),
          mix = ((c >> 1) & 0x7f7f7f) + 0x808080; // her kanal c/2 + 128
        gp.add(e.x, e.y - 12 * sc, (56 + 34 * d) * sc, mix, 0.1 + 0.32 * d);
      }
    // ulti açıkken: persona renginde nabız (Mahmut kalkanı altın), Serkan'ın toplama noktası
    // (kahramanın arkasında: üstte additive çizilince silüeti beyazlatıyordu; UX denetimi 2026-12-01 #5)
    const U = this.ultiBar,
      gu = this.glowUnder;
    gu.begin();
    gu.setDepth((Access.heroTop ? HERO_TOP_D : p.y) - 0.5);
    const sg = survGlow(this); // hayatta kalma aracı: kalkan doluluğu / tutanak hazır / iyileşme
    if (sg) gu.add(p.x, p.y - 10, sg[0], sg[1], sg[2]);
    if (U && U.active > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(this.rt * 14);
      gu.add(p.x, p.y - 10, 70 + 14 * pulse, this.ultiShield > 0 ? 0xffd84d : 0x8fb8ff, 0.35 + 0.2 * pulse);
      if (this.ultiPt) gp.add(this.ultiPt.x, this.ultiPt.y, 60 + 30 * pulse, 0x7fe0ff, 0.5);
    }
    // efektler (önce tören, sonra halkalar)
    for (const f of this.fx) {
      const u = Math.min(1, f.t / f.T),
        a = 1 - u,
        R = f.R ?? 0;
      if (f.k === 'burst' && f.under) {
        // ulti: kahramanın arkasında, alfa ≤ 0,6 (silüet hep okunur)
        gu.add(f.x, f.y, R * F * (0.4 + 1.6 * u), f.c ?? 0xff9a3c, 0.6 * a);
        gu.add(f.x, f.y, R * F * 0.6 * (0.5 + u), 0xffe0a0, 0.35 * a);
      } else if (f.k === 'burst') {
        // evrim töreni: turuncu ışık patlaması, büyüyüp söner
        gp.add(f.x, f.y, R * F * (0.4 + 1.6 * u), f.c ?? 0xff9a3c, 1.1 * a);
        gp.add(f.x, f.y, R * F * 0.6 * (0.5 + u), 0xffe0a0, 0.9 * a);
      }
    }
    gu.end();
    for (const f of this.fx) {
      const u = Math.min(1, f.t / f.T),
        a = 1 - u,
        R = f.R ?? 0;
      if (f.k === 'ring') gp.add(f.x, f.y, R * 2.6, f.c ?? 0xdff4ff, 0.45 * a * VA);
      else if (f.k === 'fring') gp.add(f.x, f.y, R * 2.4 * u, 0x9fd8b0, 0.4 * a * VA);
      else if (f.k === 'stamp')
        gp.add(f.x, f.y, R * 3, 0xb48cff, 0.35 * a * VA); // Faz C: mor ıstampa
      else if (f.k === 'pop' && R > 20) gp.add(f.x, f.y, R * 3, 0xffd84d, 0.6 * a * VA);
      else if (f.k === 'chain')
        for (const [x, y] of f.pts ?? []) gp.add(x, y, 16 * F, 0x5be0a3, 0.4 * a * VA);
    }
    // ışınlar (lazer/projeksiyon): uç ve namlu
    for (const b of this.beams) {
      const al = 1 - b.t / b.T,
        ox = p.x,
        oy = p.y - 12;
      gp.add(
        ox + Math.cos(b.a) * b.len,
        oy + Math.sin(b.a) * b.len,
        (b.big ? 30 : 20) * F,
        0xff5d73,
        0.7 * al * VA,
      );
      gp.add(ox, oy, 14 * F, 0xff8a9a, 0.4 * al * VA);
    }
    // mermiler: küçük parıltı (havuz dolarsa bunlar düşer). T3: PixelLab bardağı/post kartı parıltısız (iz/hale yok)
    for (const sh of this.shots)
      if (sh.spr?.active && sh.spr.texture.key !== PXFX_TEX)
        gp.add(sh.spr.x, sh.spr.y, 12 * F, 0xfff3b0, 0.22 * VA);
    gp.end();
  }

  /**
   * Işık halkalı karanlık (mekân kuralı): düz örtünün yerine, ortası saydam tek görsel (`haloTexture`); yine tek
   * dörtgen, gölgelendirici yok. Halka hep kahramanın üstünde; görüş örtünün dışına taşarsa halka birlikte büyür.
   */
  private drawHalo([r0, r1]: [number, number], d: number) {
    const wv = this.cameras.main.worldView,
      p = this.p,
      half = Math.max(p.x - wv.x, wv.right - p.x, p.y - wv.y, wv.bottom - p.y) + 64,
      R = Math.max(r1 * HALO_K, half);
    this.haloImg ??= this.add.image(0, 0, haloTexture(this, r0 / r1)).setDepth(DARK_D);
    this.haloImg
      .setPosition(p.x, p.y - 8)
      .setDisplaySize(2 * R, 2 * R)
      .setAlpha(DARK_ALPHA1 * d);
  }

  /**
   * R22 ortam tonu (renk kayması alt bayrağı): en ileri evredeki canlı boss'un rengi, dünya görüş alanında düşük
   * alfalı örtü (karanlığın altında, ışıkların altında). Evre yoksa gizli; bayrak kapalıyken hiç yaratılmaz.
   */
  private drawTone() {
    let best: Enemy | null = null,
      a = 0;
    if (this.shift)
      for (const e of this.bosses) {
        if (e.dead || e.seg || !e.cs || e.cs.k < 1) continue;
        const v = shiftVal(F3_DARK.shift.tone, e.cs.k, this.rt - e.cs.t);
        if (v > a) {
          a = v;
          best = e;
        }
      }
    if (!best || a < 0.002) {
      this.toneRect?.setVisible(false);
      return;
    }
    const wv = this.cameras.main.worldView,
      c = parseInt(bossHex(best.type).slice(1), 16);
    this.toneRect ??= this.add.rectangle(0, 0, 1, 1, c).setOrigin(0).setDepth(TONE_D);
    this.toneRect
      .setFillStyle(c)
      .setPosition(wv.x - 64, wv.y - 64)
      .setScale(wv.width + 128, wv.height + 128)
      .setAlpha(a)
      .setVisible(true);
  }

  /**
   * Fazla mesai karanlığı (Ar-Ge T2 kart 6): YALNIZ hikâye anında, her gün değil. Bugün tetikleyen: 18:00'de
   * CEO hâlâ ofisteyse ("CEO HÂLÂ OFİSTE"). `?overtime` baştan açar (görsel test).
   */
  setOvertimeDark(on: boolean, level = 1, fade?: number) {
    this.darkRate = darkRate(this.dark, on ? level : 0, fade);
    this.darkOn = on;
    this.darkMax = level; // Fazla Mesai: saat başına 0,55 → 0,85
    this.darkBy = null; // R22 sahipliği: yalnız lightsOff alır, 18:00 GM anı devralır
  }
  /**
   * R22 Işıklar kapandı (K17): 3. hafta Cuma 17:30, bir kez. BEDO AI "enerji verimliliği" için ışıkları kapatır:
   * Fazla Mesai örtüsü `lights.alpha`'ya `lights.fade` sn'de iner; VT323 sistem satırı (ui/dark-ui.ts) ve persona
   * tepkisi (onaylı anahtar yoksa ikisi de yok). Simülasyonu değiştirmez; replik seçimi speech'in RNG'si (yalnız açıkken).
   */
  lightsOff() {
    if (this.lightsDone) return;
    this.lightsDone = true;
    const L = F3_DARK.lights;
    this.setOvertimeDark(true, levelFor(L.alpha), L.fade);
    this.darkBy = 'r22';
    const sys = sysLine();
    if (sys) this.events.emit('lightsOff', sys);
    const q = quipLine(this.persona);
    this.lightsQ = q ? { t: this.rt + LIGHTS_QUIP_DELAY, line: q } : null;
  }
  /**
   * R22 adımı (yalnız `lightsOut`): 17:30'da (GM F5O'dan beri 16:00'da girer, sahada olabilir); giriş kartı ya da ara sahne açıkken
   * beklenir, ışık kart kapanınca söner (kart karanlığın arkasında kalmasın). Persona tepkisi bekleyen replik
   * (boss girişi) söylendikten sonra.
   */
  private lightsStep() {
    if (!this.lightsDone) {
      // 18:00 GM anı karanlığı zaten aldıysa (tetik kaçtıysa) ikinci karartma yok: sahip tek
      if (this.gmStory) return void (this.lightsDone = true);
      if (!this.ot && !this.revealing && !this.cutting && this.t >= cueT()) this.lightsOff();
      return;
    }
    const q = this.lightsQ;
    if (q && this.rt >= q.t && !this.speech.busy()) {
      this.lightsQ = null;
      this.speech.line(q.line, 0.2);
    }
  }
  /** Kısa tam ekran renk flaşı (boss girişi, boss evresi): UIScene çizer. Kozmetik. */
  flash(color: string) {
    this.events.emit('flash', color);
  }
  /**
   * Zarftan evrim (G, `systems/evo-zarf-fx.ts openZarf`): kartla aynı uygulama + tören; tek kaşe (zarfın "GELEN
   * EVRAK"ı ONAYLANDI'nın yerine, CEO 2026-12-18: 1,5 sn içinde iki damga yok).
   */
  applyEvo(o: Option, src: 'card' | 'zarf') {
    const r = applyChoice(f2Loadout(this), o);
    if (this.gl) goalPick(this.gl, this.w, this.t);
    if (r.evo) this.evoDone(r.evo, src);
  }
  /** Evrim sonrası: keşif kaydı, kalıcı bildirim, replik, tören (kart: ONAYLANDI damgası; zarf: kaşeyi UIScene basar). */
  private evoDone(v: Evo, src: 'card' | 'zarf') {
    this.evoLog.push({ id: v.to, t: this.t, src });
    this.ivEvos.push(v.to); // başarım olgusu (kart ya da zarf)
    // keşfedilen evrim (R2, K1): molada reçete sonucu ve Sicil'de "Evrimler" bundan sonra görünür
    if (markEvoSeen(Save.data, v.to)) Save.write();
    this.events.emit('banner', { title: 'EVRİM: ' + WD[v.to].name, sub: v.txt, keep: true }); // T22 kalıcı
    this.speech.quip('evo', 0.5);
    this.evoCeremony(src === 'card');
  }
  /** Evrim töreni: kısa ağır çekim + turuncu ışık patlaması + "ONAYLANDI" damgası (UIScene) + damga sesi. */
  evoCeremony(stamp = true) {
    const p = this.p;
    this.slowmo = Math.max(this.slowmo, EVO_SLOWMO);
    this.addFx({ k: 'burst', x: p.x, y: p.y - 10, R: 110, T: 0.7 });
    this.addFx({ k: 'ring', x: p.x, y: p.y - 4, R: 40, T: 0.45, c: 0xff9a3c });
    if (!stamp) return; // zarftan evrim: kaşe, ses ve titreşim zarfın (UIScene `zarf`)
    this.events.emit('ceremony', 'ONAYLANDI');
    Sound.event('evo');
    Audio.sfx('stamp');
    Haptic.medium();
  }

  // ---------- level up ----------
  /** Seviye `lv`'den sonraki terfinin puan eşiği (eğitimde erken indirim yok; R19 Danışman çarpanı). */
  private need = (lv: number) =>
    (((this.ot || this.otIn) && otNeed(lv, BAL.xp)) ||
      (this.iv && ivNeed(lv)) ||
      xpNeed(lv, !this.tutorial)) * this.cfx.xpNeed; // T38 ot bütçesi; Mülakat Günü bütçesi survivor.json budget
  /**
   * Seviye sayacını `systems/card-pace.ts` ile yürüt (T6): SV, puan, eşik ve bekleyen terfi tek yerde değişir.
   * Seviye arttıysa yeni kariyer basamağı (HUD unvanı, kartta "Yeni unvan") ve Faz D stat basamağı.
   */
  private lv(fn: (s: LvState) => unknown) {
    const p = this.p,
      s: LvState = {
        level: p.level,
        xp: p.xp,
        xpNext: p.xpNext,
        pending: this.pendingLv,
        bonus: this.bonusLv,
        hold: this.xpHold,
      },
      lv0 = p.level;
    fn(s);
    p.level = s.level;
    p.xp = s.xp;
    p.xpNext = s.xpNext;
    this.pendingLv = s.pending;
    this.bonusLv = s.bonus;
    this.xpHold = s.hold;
    if (p.level === lv0) return;
    if (!this.tut) this.title = careerTitle(this.persona, p.level);
    if (this.kit?.stat) this.recompute();
  }
  /**
   * İkramiye (zarf, boss ödülü, Fazla Mesai saat kartı). T39 tek kapı: kendi ekranını açmaz, çubuğu hızlandırmaz;
   * sonraki terfi ekranına +1 seçim (`extraPicks`, card-pace `extraUse`). SV ve puan çubuğu aynı kalır.
   */
  grantBonus(n = 1) {
    if (n > 0) this.extraPicks += n;
  }
  /** Fazla Mesai başlangıç paketi (başlıktan giriş): tek ekran, `ot.burst` seçim (T39 istisnası değil: tek ekran). */
  starterScreen() {
    this.lv((s) => grantBonus(s, 1));
  }
  /** Bekleyen terfi (puanla, SV'si artmış) kartı var mı: HUD "TERFİ HAZIR", maaş bekler. */
  terfiReady() {
    return terfiWaiting({ pending: this.pendingLv, bonus: this.bonusLv }) > 0;
  }
  openLevelUp() {
    this.choosing = true;
    // önce terfi (SV zaten arttı), sonra ikramiye; dışarıdan kurulan kuyrukta (test) tutarsız ikramiye sayısı kırpılır
    this.bonusLv = Math.max(0, Math.min(this.bonusLv, this.pendingLv));
    this.cardKind = nextKind({ pending: this.pendingLv, bonus: this.bonusLv }) ?? 'terfi';
    // T6: ekran başına tek terfi (toplu terfi yok; bekleyenler sırayla, aralarında nefes). Danışman (R19) aynı
    // terfide kalan kartlardan ikinci seçim (aynı ekran)
    // T39: ikramiyeler (zarf, boss ödülü, saat kartı) bu ekrana ek seçim olarak gelir; Fazla Mesai başlangıç paketi
    // tek ekranda `ot.burst` seçim
    const base = this.cardKind === 'bonus' && this.ot?.burst ? this.ot.burst : this.cfx.picks;
    this.extraNow = this.cardKind === 'bonus' ? 0 : extraUse(this.extraPicks, base, this.rt, PICK_CAP);
    this.extraPicks -= this.extraNow;
    this.pickPlanQ = pickPlan(1, base + this.extraNow);
    this.pickN = this.pickPlanQ.length;
    this.pickI = 1;
    this.pickTag =
      this.pickN > 1
        ? this.extraNow > 0
          ? `İKRAMİYE · +${this.extraNow} SEÇİM`
          : this.cfx.picks > 1
            ? 'DANIŞMAN'
            : ''
        : '';
    this.joy = null;
    this.options = f2Roll(this, true);
    this.events.emit('levelup', this.options);
    Sound.event(this.options[0]?.kind === 'evo' ? 'evo' : 'promo');
    if (this.options[0]?.kind === 'evo') Haptic.medium();
    else Haptic.select();
  }
  /** Eğitim bitti (kapıya vardın ya da geçtin): kalan prolog, sonra ilk mesai. */
  tutDone(reached: boolean) {
    if (!this.tut || this.tut.done) return;
    this.tut.done = true;
    this.over = true;
    if (this.tut.daily) {
      // her günkü yolculuk bitti: kalan sabah panelleri (bugünün kuralı), sonra mesai
      const persona = this.persona,
        game = { scene: 'Game', data: { persona } };
      this.scene.stop('UI');
      if (!this.manual && this.rideAfter.length)
        Flow.send(this, {
          type: 'step',
          next: { scene: 'Cut', data: { list: this.rideAfter, persona, next: game } },
        });
      else Flow.send(this, { type: 'startShift', data: { persona, manual: this.manual } });
      return;
    }
    Save.data.seenTut = true;
    Save.data.seenProlog = true;
    Save.write();
    const persona = this.persona;
    this.scene.stop('UI');
    // prologun kalanı sabahın parçası: "Ara sahneler: kapalı" olsa da gelir ("Geç" ile atlanır)
    if (!this.manual)
      Flow.send(this, {
        type: 'step',
        next: {
          scene: 'Cut',
          data: { list: tutorialRest(reached), persona, next: { scene: 'Game', data: { persona } } },
        },
      });
    else Flow.send(this, { type: 'startShift', data: { persona, manual: this.manual } });
  }
  // ---------- ulti (systems/ulti.ts, systems/ulti-fx.ts; Kart T5) ----------
  /**
   * Joystick parmağı hâlâ basılı mı, nerede: üst sahnedeki (UIScene) etkileşimli bir öğenin üstünde kalkan ya da
   * kayan parmağın olayı bu sahneye gelmeyebilir (Phaser globalTopOnly); joystick takılı kalmasın.
   */
  private syncJoy() {
    const j = this.joy;
    if (!j || j.id === undefined || this.manual) return;
    const ptr = this.input.manager.pointers.find((q) => q.id === j.id);
    if (!ptr || !ptr.isDown) this.joy = null;
    else joyDrag(j, ptr.x / DPR, ptr.y / DPR); // olay kaçtıysa merkez takibi de burada
  }
  /** Ulti basılabilir mi: dolu, dünya akıyor (kart, mola, ara sahne, boss girişi, mesai sonu yok). */
  canPressUlti() {
    return (
      !!this.ultiBar?.ready &&
      !this.over &&
      !this.dying &&
      !this.choosing &&
      !this.cutting &&
      !this.paused &&
      !this.revealing &&
      !this.tut
    );
  }
  /** Pınar'ın ultisi dünyayı yavaşlatıyor mu (UIScene soğuk renk dili). */
  ultiSlowOn() {
    return this.slowmo <= 0 && !!ultiSlow(this);
  }
  /** Otomatik ulti açık mı (bot/test zorlaması, yoksa Ayarlar). */
  autoUlti() {
    return this.ultiAuto ?? Access.ultiAuto;
  }
  /** Otomatik ulti kuralı (systems/ulti.ts autoDecide): yakın kalabalık, görüşte boss, düşük can, uzun bekleme. */
  private autoWants() {
    const p = this.p,
      U = this.ultiBar!,
      r2 = ULTI.auto.r ** 2;
    const u = ultiDef(this.persona),
      rR = num(u, 'r', ULTI.auto.r) ** 2;
    let near = 0,
      nearR = 0,
      notify = 0;
    for (const e of this.en) {
      if (e.dead) continue;
      const d2 = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
      if (d2 < r2) near++;
      if (d2 < rR && !e.boss) nearR++;
      if (this.persona === 'hale' && NOTIFY.has(e.type) && this.onScreen(e)) notify++;
    }
    return autoDecide(this.persona, {
      near,
      boss: this.bosses.some((b) => !b.dead && !b.seg && this.onScreen(b)),
      hp: p.hp / p.maxHp,
      fullFor: U.fullFor,
      loss: U.loss(num(u, 'window', 5)) / p.maxHp,
      notify,
      nearR,
      bullets: this.persona === 'erhan' ? this.ebul.filter((b) => !b.dead && this.onScreen(b)).length : 0,
      moving: p.moving,
    });
  }
  /** Düğme (pointerdown) ve E tuşu: 150 ms debounce; hazır değilse yalnız geri bildirim (UIScene titretir). */
  pressUlti() {
    if (!this.ultiBar || (this.autoUlti() && !this.ultiBar.ready)) return;
    const now = this.time.now;
    if (now - this.ultiPress < ULTI.bar.debounce * 1000) return;
    this.ultiPress = now;
    if (this.canPressUlti()) this.fireUlti();
    else if (!this.over && !this.choosing && !this.cutting && !this.paused) {
      this.events.emit('ultiNo');
      Audio.sfx('pick');
    }
  }
  fireUlti() {
    return fireUlti(this);
  }
  /** Çubuk doldu (bir kez): hazır balonu (onaylı metin), ses, titreşim, ilk seferde ipucu. */
  onUltiReady() {
    const T = ultiText(this.persona);
    if (!this.autoUlti()) {
      Audio.sfx('pickup');
      Haptic.medium(); // Faz C §2.3: hazır = orta (hatırlatma = hafif, UIScene)
      if (T.approved && T.ready.length) {
        const line = T.ready[Math.floor(this.rng.next() * T.ready.length)];
        this.say(this.p, line, readTime(line), 'hero');
      }
    }
    this.events.emit('ultiReady');
  }
  /**
   * Ulti sırasında hasar: sıradan düşmana maxHp × `frac`, boss'a maxHp × `bossFrac` (ulti başına toplam %8 tavanı).
   * Silah çarpanı, kritik ve zırh işlemez (oran zaten dalgayla ölçekli).
   */
  ultiHit(e: Enemy, frac: number, bossFrac: number) {
    if (e.dead || e.ally) return;
    if (this.room && !this.sees(e)) return; // oda fiziği: ulti de duvarın ardına işlemez
    const boss = e.boss && !e.seg,
      raw = boss ? (this.ultiBar?.bossShare(e, e.maxhp, e.maxhp * bossFrac) ?? 0) : e.maxhp * frac,
      d = gateDmg(e.hp, e.maxhp, raw, gateAge(e, this.rt)); // giriş kalkanı (F5b)
    if (d <= 0) return;
    const half = e.hp >= e.maxhp * 0.5;
    e.hp -= d;
    e.flash = 0.12;
    if (e.boss || e.sizi) this.markBossHit(e);
    if (boss && half && e.hp < e.maxhp * 0.5 && e.hp > 0) this.bossPhase(e);
    this.floatText(
      e.x,
      e.y - (e.boss ? 36 : 20),
      String(Math.round(d)),
      d < raw ? GATE_NUM : '#8fb8ff',
      boss ? 1.3 : 1.1,
      'num',
    );
    if (e.hp <= 0 && !tryRevive(this, e)) this.kill(e);
  }
  /** Konsol/test kancası: ulti durumu. */
  ulti() {
    const U = this.ultiBar;
    return U
      ? {
          persona: this.persona,
          name: ultiText(this.persona).name,
          v: Math.round(U.v * 10) / 10,
          active: U.active,
          ready: U.ready,
          used: U.used,
          bossDmg: Math.round(U.bossDmg),
          auto: this.autoUlti(),
        }
      : null;
  }
  /** Konsol/test kancası: çubuğu doldurup ultiyi hemen patlat (kart/mola açıkken de, mesai bitmediyse). */
  ultiFire() {
    const U = this.ultiBar;
    if (!U || this.over || U.active > 0) return false;
    U.v = 100;
    return this.fireUlti();
  }
  /**
   * Boss geliş ekranı açıkken dünya durur (ara sahne gibi; müzik de susar). Headless testte (manual) adımlar
   * dışarıdan atıldığı için durdurulmaz. Kapanınca parmak yeniden basılmalı: o sırada ekrana dokunuş
   * joystick'i başlatmasın.
   */
  holdForReveal(on: boolean, ms = INTRO_MAX) {
    if (this.manual) return;
    this.clk.set('intro', on, ms / 1000 + INTRO_WATCH_PAD); // süreli: kart kapanmadan ölürse bekçi açar
    this.cutting = on || !!this.pendingCut;
    this.joy = null;
  }
  /** Fazla mesai bitti (GM yenildi ya da çıktı): saat 18:00, gün kazanılır. */
  private endOvertime() {
    this.t = Math.max(this.t, 900);
    this.end(true);
  }
  /** Mola: terfi kartı, ara sahne ya da mesai sonu açıkken açılmaz (prototip gibi). */
  pause() {
    if (this.over || this.dying || this.choosing || this.cutting || this.paused) return;
    this.paused = true;
    this.joy = null;
    this.events.emit('paused');
  }
  resume() {
    if (!this.paused) return;
    this.paused = false;
    this.events.emit('resumed');
  }
  /** Kartları yeniden çek (run başına Özlük Hakları kadar). */
  reroll() {
    if (!this.choosing || this.rerolls <= 0) return;
    this.rerolls--;
    this.options = f2Roll(this, false);
    this.events.emit('levelup', this.options);
  }
  choose(o: CardOption) {
    if (!this.choosing) return;
    // Faz D imza değiştirici: yürürlükte en çok `mod.max`; doluysa önce "hangisi çıksın" (seçenekler: yürürlüktekiler)
    if (o.kind === 'mod' && o.swap && this.kitPend) {
      const out = o.br;
      this.f2.kmod[o.id] = (this.f2.kmod[o.id] ?? []).filter((b) => b !== out);
      o = this.kitPend;
      this.kitPend = null;
    } else if (
      o.kind === 'mod' &&
      isImza(this.kit, o.id) &&
      (this.f2.kmod[o.id]?.length ?? 0) >= KITS.mod.max
    ) {
      const id = o.id;
      this.kitPend = o;
      this.options = this.f2.kmod[id].map((br) => ({ kind: 'mod', id, br, swap: true }) as ModOption);
      this.events.emit('levelup', this.options);
      return;
    }
    this.ptlog?.pick(this, o);
    const r = applyChoice(f2Loadout(this), o);
    if (this.gl) goalPick(this.gl, this.w, this.t); // R16: ikinci silahın geldiği an
    if (r.evo) this.evoDone(r.evo, 'card');
    else if (o.kind === 'p') this.recompute();
    else if (o.kind === 'perk') {
      this.recompute();
      if (o.id === 'bilen' && this.gfx.revive) this.p.revive++; // Sadece Ben Biliyorum: bir kez yeniden başlar
    } else if (o.kind === 'heal') this.p.hp = Math.min(this.p.maxHp, this.p.hp + o.amt);
    // ilk terfide her zaman konuşur (lvl@ilk), sonra %30
    const firstLvl = this.p.level <= 2;
    if (o.kind !== 'evo' && (firstLvl || this.rng.next() < 0.3))
      this.speech.quip('lvl', 0.4, 1, firstLvl ? ['ilk'] : []);
    this.speech.bossReact('lvl');
    this.nextPick(o);
  }
  /**
   * Overlay'deki sıradaki seçim (Faz D K5): Danışman (`same`) kalan geçerli kartlarla; toplu terfi (`new`) bir terfi
   * harcanır ve kartlar yerinde yeniden çekilir. Plan bitti ya da kart kalmadıysa terfi ekranı kapanır. `o` null =
   * Atla (Danışman'ın kalan seçimi de atlanır).
   */
  private nextPick(o: CardOption | null) {
    while (this.pickI < this.pickN) {
      const k = this.pickPlanQ[this.pickI];
      if (k === 'same') {
        const rest = o ? remainingAfter(this.options, o, f2Loadout(this)) : [];
        if (rest.length) {
          this.pickI++;
          this.options = rest;
          this.events.emit('levelup', this.options);
          return;
        }
        this.pickI++; // kart kalmadı: Danışman seçimi düşer, sıradaki terfiye geç
        continue;
      }
      this.lv((s) => consume(s, this.cardKind));
      this.pickI++;
      this.options = f2Roll(this, true);
      this.events.emit('levelup', this.options);
      return;
    }
    this.finishPick();
  }
  /** Terfi ekranını kapat (seçim ya da Atla): bekleme, nefes, `chosen`. */
  private finishPick() {
    this.lv((s) => consume(s, this.cardKind));
    // T39: bekleyen terfi varsa da sonraki ekran en erken floorGap sonra (ardışık ekran yok)
    this.cardClose = this.rt;
    this.lvlReady = Math.max(readyAfterCard(this.rt, this.p.level), this.rt + floorGap(this.p.level));
    this.choosing = false;
    this.options = [];
    this.pickSlow = PICK_SLOW;
    this.pickGrace = PICK_GRACE;
    this.events.emit('chosen');
    otChosen(this); // Fazla Mesai başlangıç paketi: sıradaki terfi kartı hemen
  }
  /** Faz 2 R11 Kapsam Dışı: `i`. kartı run boyu çıkar, yerine yenisi (hak yoksa / çıkarılamazsa false). */
  banCard(i: number) {
    return f2Ban(this, i);
  }
  /** Faz 2 R11 Atla: kart almadan geç (run primi +%3, en çok 5; Özlük'te alınmışsa). */
  skipCard() {
    if (!f2Skip(this)) return false;
    this.nextPick(null);
    return true;
  }
  /**
   * Terfi kartı seçilirken (ONAY mührü inerken) ekrana basan parmak bırakılmadan joystick olur (Cenk 2026-12-01;
   * tek dokunuş 2026-12-02): aynı parmak sürüklerse yürüme sürer, merkez parmağın o anki yeri. Kart açıkken, başka parmak joystick'teyken ya da mesai bittiyse yok.
   */
  handJoy(id: number, x: number, y: number) {
    if (this.choosing || this.joy || this.over || this.dying || !Number.isFinite(x) || !Number.isFinite(y))
      return false;
    if (Controls.joyMode === 'fixed' && this.padZone) return false; // T34B Sabit: joystick yalnız tabanda
    const full = joyRadii(Controls.sens).full;
    this.joy = { id, ox: x, oy: y, x, y, ...(full !== JOY.full ? { R: full } : {}) };
    return true;
  }

  /**
   * Mesai bitti (ADR 0016 §2): mod dalı yok. Run'ın kuralı (`ruleOf`: modun `result`'ı, "Kal" ile Fazla Mesai) olguları
   * `ShiftResult`'a toplar, kayda etkisi `applyResult` (systems/run-result.ts), sahne yalnız etkiyi gösterir.
   */
  end(win: boolean) {
    if (this.over || (win && this.dying)) return; // ölüm anı başladıysa mesai kazanılamaz
    END_RULE[ruleOf(this.cfg, !!this.ot && !this.ot.run.over)](this, win); // bitmiş fazla mesai: modun kuralı
  }

  /**
   * T24 ölüm anı: tutanaktan önce kahramanın death kareleri (≈ 0,6 sn + son karede 0,4 sn). Dünya, saat, hasar ve girdi
   * donar (`step` yalnız sayacı ilerletir); halka, can çubuğu, persona dış çizgisi ve çay alanı gizlenir. Atlasta ölüm
   * karesi yoksa animasyon atlanır, tutanak hemen açılır (idle'a düşmez).
   */
  private die() {
    if (this.dying || this.over) return;
    const key = `${PERSONA[this.persona].spr}_death`,
      anim = this.anims.exists(key) ? this.anims.get(key) : null,
      fr = (anim?.frames ?? []).map((f) => String(f.textureFrame));
    // yalnız gerçek ölüm kareleri: takma ad (Murat Bey'in yürüyüşten ödünç `murat_death`, ui/frame-alias.ts) yürür gibi
    // görünür, onu oynatma
    const drawn = heroTex(this, PERSONA[this.persona].spr) !== 'sp'; // v2 kaydında ölüm gerçek çizim
    this.dyingFrames = fr.every((f) => f.startsWith(`${key}_`) && (drawn || !ALIASED.has(f))) ? fr : [];
    const d = deathStart(this.dyingFrames.length);
    // kare yoksa (Murat Bey) ölüm anı bitmiş sayılır: dünya yine donar, kovulma sahnesi hemen başlar (T25c)
    this.dying = d ?? { t: 0, n: 0, done: true };
    this.joy = null;
    this.joyV = { x: 0, y: 0 };
    this.p.moving = false;
    this.ps.anims.stop();
    // düşmanlar yerinde donar (yürüme döngüsü de durur); bitince sahne zaten mesai sonuna geçer
    for (const e of this.en) e.spr?.anims?.pause();
    for (const e of this.bosses) e.spr?.anims?.pause();
    if (!d) this.fire();
  }
  private dyingTick(dt: number) {
    const d = this.dying;
    if (!d) return;
    if (!d.done) {
      if (deathStep(d, dt)) this.fire();
    } else if (this.firing && firedStep(this.firing, dt)) this.end(false);
  }

  /**
   * T25c kovulma: ölüm anı bitince kart seçilir (persona > öldüren > bölge/saat > genel; son 6 kart tekrar etmez,
   * `systems/fired.ts`), `FiredScene` kaplaması açılır; saat `dyingTick`'te akar, bitince (ya da dokunuşla geçince)
   * mesai sonu aynı (`end(false)`: tutanak, Fazla Mesai sonucu, Vaka). Hata olursa sahne atlanır, tutanak gelir.
   */
  private fire() {
    if (this.firing || this.over) return;
    if (this.lineRule?.fired === false) return this.end(false); // satır kapısı: kovulma sahnesi yok (Mülakat)
    try {
      const p = this.p,
        seed = this.rng.seed,
        door = this.office ? (nearestDoor(p.x, p.y, seed, 40, this.room?.map)?.kind ?? null) : null,
        zone = this.office ? firedZone(zoneAt(blockOf(p.x), blockOf(p.y), seed, this.room?.map), door) : null,
        hour = firedHour(this.t, this.ot ? clockText(this.ot.run.clockMin(), this.ot.run.night) : null),
        pick = Save.apply((sv) =>
          firedPick(sv, { persona: this.persona, killer: this.killer, zone, hour }, () => this.rng.next()),
        );
      // T28b: oyuncu geçene kadar bekler; elle adımlı kip (headless test, denge botu) eski süreli yolda kalır
      this.firing = firedStart(pick, this.manual);
      const data: FiredSceneData = {
        persona: this.persona,
        fig: firedFigure(pick.card, this.killer),
        card: pick.card,
        hour,
        clock: () => (this.firing && !this.firing.done && !this.over ? this.firing : null),
        tap: (all) => this.tapFired(all),
      };
      Flow.overlay(this, 'Fired', data);
    } catch (e) {
      Crash.report(e, 'fired');
      this.firing = null;
      this.end(false);
    }
  }
  /**
   * Kovulma sahnesinde dokunuş/Enter/Space sonraki sahneye, `all` ("Geç ›", Esc) bütün sekansı atlar; her sahnenin ilk
   * 0,6 sn'si yok sayılır. Sekans bitince mesai sonu (headless test de çağırır).
   */
  tapFired(all = false) {
    const f = this.firing;
    if (!f || this.over || !(all ? firedSkip(f) : firedTap(f))) return;
    if (f.done) this.end(false);
  }

  /** Run'ın olguları (gün kuralı ve Mülakat Günü aynı alanlarla; kayıt etkisi `applyResult`). */
  /** Yarıda bırak (mola): son checkpoint'i yazar; checkpoint saati (yoksa null). Çağıran sonra menüye döner. */
  leaveRun(): number | null {
    return resumeLeave(this);
  }
  /** Şu ana kadar birikmiş Mülakat primi (₺; devam et checkpoint'i, iptalde ödenir). */
  pendingPay(): number {
    return ivPay(this.runResult(false), {
      endure: 0,
      hisse: this.ofx.fx.pay,
      form: formRuleOf(this.cfg) ? { k: this.form.k, venue: this.venue, persona: this.persona } : undefined,
    }).total;
  }
  private runResult(win: boolean): RunResult {
    const p = this.p;
    return {
      win,
      kills: p.kills,
      level: p.level,
      t: this.t,
      rule: this.rule,
      week: this.iv ? 1 : Save.weekNo(),
      gmLeft: this.gmLeft,
      bonus: this.bonusPay,
      persona: this.persona,
      killer: this.killer,
      secs: this.rt,
      bosses: this.bossLog,
      met: this.bossMet,
      perks: { ...this.perks },
      agenda: this.agenda,
      curse: this.curse,
      f2pay: runPay(this.f2), // Faz 2 Atla (kapalıyken 0)
      f2skips: this.f2.skips,
      grade: this.grade, // R20 (0 = yok)
      ...f3Run(f3Gates(location.search), this.contract), // R19 (kapalıyken boş)
      bullion: bullionBag(this), // F6W gram altın (kapalıyken / hiç yoksa yok)
    };
  }
  private runGoals() {
    return this.gl ? { gl: this.gl, t: this.t, w: this.w, ctx: goalCtxOf(location.search) } : null;
  }

  /**
   * Survivor Mülakat Günü (ADR 0022): takvimsiz tek gün. 18:00'e ulaşmak "mülakat tamamlandı" (`win`), öncesinde ölüm
   * fesih; akşam kapanışı, hafta sonu, "Kal?" yok. Tutanak "Aday Değerlendirme Formu" (UIScene, `msg.iv`).
   */
  endInterview(win: boolean) {
    const iv = this.iv!;
    resumeEnd(this); // run bitti: yarım kalan görüntü silinir (yazım aşağıdaki kayıtla)
    ptEnd(this, win ? 'win' : 'dead');
    this.over = true;
    this.joy = null;
    if (iv.done) Sound.event('closing');
    else Audio.sfx('lose');
    if (iv.done) Haptic.win();
    else Haptic.lose();
    let hint: string | null = null;
    const run = this.runResult(iv.done),
      e = {
        done: iv.done,
        met: iv.met,
        hidden: iv.hidden,
        endured: iv.finale?.T ?? 0,
        endure: ivEndure(iv),
        hisse: this.ofx.fx.pay, // Teklif Paketi Hisse Opsiyonu
        // Aday Beyan Formu (mod verisi `form`): K0 da yazılır (18:00 → K1 açılır); kuralsız modda alan yok
        form: formRuleOf(this.cfg) ? { k: this.form.k, venue: this.venue, persona: this.persona } : undefined,
      },
      ach: AchRun = {
        persona: this.persona,
        venue: this.venue,
        noon: this.t >= hm('12:00'),
        done: iv.done,
        kills: run.kills,
        broke: this.loot?.stats.broke ?? 0,
        bosses: this.bossLog.map((b) => b.type),
        evos: this.ivEvos,
        nohit: this.ivNoHit,
        policy: this.form.k, // Aday Beyan Formu kademesi (K0 = 0)
      },
      { fx, text } = Save.apply((sv) => {
        const fx = applyResult(sv, this.cfg, {
          rule: 'interview',
          run,
          iv: e,
          ach,
          goals: this.runGoals(),
        }) as Extract<ResultFx, { rule: 'interview' }>;
        // ölümde fesih metni (öldüren + kapanış satırları); 18:00 sonrası onaylı run sonu paneli
        // G: karne ipucu (CEO 2026-12-18): bu run'da son kademeye çıkmış, evrimi açılmamış çift; görülen tarif kayda
        const hv = this.evoRule?.hidden
          ? karneHint({ w: this.w, evoLv: this.tier?.evoLv }, sv, this.ban?.w)
          : null;
        if (hv) markEvoHint(sv, hv.to);
        hint = hv ? envText('hint', recipeVars(hv)) : null;
        const text = iv.done
          ? SURVIVOR.text.sizi.end
          : this.lineRule?.fired === false
            ? loseText(this.killer, this.lineRule) // fesih/kapanış satırı yok; ölüm sebebi kapıdan geçerse
            : overText(
                sv,
                false,
                false,
                null,
                this.killer,
                closeLines(sv, firedHour(this.t, null), () => this.rng.next()),
              );
        return { fx, text };
      });
    Save.write();
    this.events.emit('over', {
      win: iv.done,
      total: fx.pay.total,
      pay: fx.pay,
      twist: null,
      weekEnd: false,
      killer: this.killer,
      best: MetaSettings.best(this.t),
      text,
      finale: false,
      storyEnd: false,
      goals: fx.goals,
      iv: {
        done: iv.done,
        hidden: iv.hidden,
        badgeNew: fx.badgeNew,
        endure: e.endure,
        idle: this.pendingLv,
        hint,
        form: fx.form, // Aday Beyan Formu: kademe, ₺ çarpanı, ilk bitiş primi (karne satırları)
      },
      ach: fx.ach, // karne başarım bandı (UIScene)
      // E: rapor satırları (mod verisi `karne`; kapalı profilde alan yok). Sim bittikten sonra salt okuma, RNG yok
      report: this.karneOut(iv.done),
    });
  }
  /** Run sonu karnesi rapor satırları (systems/karne-report.ts); profil yoksa null. */
  private karneOut(done: boolean) {
    const rule = karneRuleOf(this.cfg);
    return rule
      ? karneReport(rule, { stats: this.stats, w: this.w, killer: this.killer, t: this.t, done })
      : null;
  }

  /** Gün kuralı (Survivor, eğitim): tutanak, akşam kapanışı, "Kal?" kartı. */
  endDay(win: boolean) {
    ptEnd(this, win ? 'win' : 'dead'); // T23 (Fazla Mesai 'otOver' olayından)
    this.over = true;
    this.joy = null;
    if (win) Sound.event('closing');
    else Audio.sfx('lose');
    if (win) Haptic.win();
    else Haptic.lose();
    const p = this.p,
      friday = Save.dayIdx() === 4,
      run = this.runResult(win);
    const res: ShiftResult = {
      rule: 'day',
      run,
      friday,
      goals: this.runGoals(),
      // F4B: Hikâye dilimi (ocak bayrağı + Survivor/Hikâye + Pınar): Cuma sabit twist'i + pano
      slice: this.sliceNow() ? this.cfg.mode : null,
    };
    const sv = Save.data,
      fx = applyResult(sv, this.cfg, res) as Extract<ResultFx, { rule: 'day' }>,
      { pay, twist, weekEnd, finale, storyEnd, goals } = fx;
    // F4E/F4F: Hikâye finalinde gövde boş (yeniden yapılanma, hafta sonu, twist yok; son karardan sonra oynar)
    // T28b: kaybedince kapanış + yarın satırı (ölüm saatinin dilimi; son 4 satır tekrar etmez, kayda yazılır)
    const text = dayText(fx, () =>
      overText(
        sv,
        win,
        weekEnd,
        twist,
        this.killer,
        win ? [] : closeLines(sv, firedHour(this.t, null), () => this.rng.next()),
      ),
    );
    Save.write();
    const best = MetaSettings.best(this.t);
    const msg = {
      win,
      total: pay.total,
      pay,
      twist,
      weekEnd,
      killer: this.killer,
      best,
      text,
      finale,
      storyEnd,
      goals,
    };
    const over = () => this.events.emit('over', msg);
    // kazanınca: önce "18:00 · MESAİ BİTTİ" kartı (dünya donuk), sonra akşam kapanışı (twist, Cuma ayrı),
    // en son mesai sonu tutanağı. Oldu bittiye gelmesin diye net bir kapanış anı (Cenk 2026-11-29).
    const evening = () => {
      if (win && this.cutsOn()) {
        Flow.overlay(this, 'Cut', {
          list: [...eveningList(friday, twist, this.persona), ...(finale && !storyEnd ? FINAL.intro : [])],
          persona: this.persona,
          ev: true,
          onDone: over,
        });
        this.scene.bringToTop('Cut');
      } else over();
    };
    // Fazla Mesai (systems/overtime-fx.ts): kazanılan gün primi ödendikten sonra "Kal?" kartı (UIScene); kural
    // overtime.ts stayOk (openForAll iken her kazanılan gün, değilse 1. hafta Cuma kilidi). Kal → aynı sahnede startOvertime('stay'); Eve git / mod bitince → akşam akışı.
    const ask = stayOffer(this, win, finale, this.gmStory);
    let dayDone = false;
    this.dayDone = () => {
      if (dayDone) return;
      dayDone = true;
      evening();
    };
    const afterCard = () => {
      if (this.ot) return; // bot/test kartı beklemeden kaldı
      if (ask) this.events.emit('otAsk');
      else this.dayDone?.();
    };
    if (win) this.events.emit('shiftend', { kills: p.kills, level: p.level, onDone: afterCard });
    else over();
  }
}

/** Kural başına mesai sonu (gösterim; kayıt etkisi `applyResult`). */
const END_RULE: Record<ResultRule, (g: GameScene, win: boolean) => void> = {
  day: (g, win) => g.endDay(win),
  // Fazla Mesai: ölüm günü geri almaz (gün zaten kazanıldı)
  overtime: (g, win) => void otFinish(g, win ? 'won' : 'dead'),
  // R21 Günün Vakası: asıl gün sonu (applyDayEnd) yok; yalnız stats.daily + ilk deneme primi
  daily: (g, win) => {
    ptEnd(g, win ? 'win' : 'dead');
    if (g.daily) dailyEnd(g, g.daily, g.dailyFirst, win);
  },
  // ADR 0022 Survivor Mülakat Günü: takvimsiz tek gün (systems/interview-result.ts)
  interview: (g, win) => (g.iv ? g.endInterview(win) : g.endDay(win)),
};

export type { Option };

/**
 * Gem dokusu (renk ve boy başına bir kez): kristal çizimi `art/pickup-art.ts gemPix` (dış çizgili, ışık sol üst).
 * `size` 0 küçük, 1 orta, 2 büyük (kasa/altın), 3 kırılabilirden düşen büyük (loot `halo`). Ölçek yok: pixel art.
 */
function gemTexture(scene: Phaser.Scene, color: number, size = 0) {
  const key = `gem_${color.toString(16)}_${size}`;
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, gemCanvas(color, size));
  return key;
}
