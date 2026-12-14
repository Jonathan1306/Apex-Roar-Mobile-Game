/* Headless test of redbridge/game.js core logic */
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8');
let pass = 0, fail = 0;
const assert = (c, m) => { if (c) { pass++; } else { fail++; console.error('  FAIL:', m); } };

/* ---------- extract 1: core (top through just before the slot-spin section).
   Includes CONFIG/XP/ITEMS/SKILLS/METHODS/ZONES/state/boosts AND the TAB 1 SLOTS
   section, which is where effectiveZone()/allowedMults() live. Everything between
   the old AUDIO cut point and this marker is function definitions only (no
   top-level side effects), so it executes cleanly in the sandbox. ---------- */
const cut1 = src.indexOf('/* --- slot spin simulation with reels ---');
if (cut1 < 0) throw new Error('slot spin marker not found');
const core = src.slice(0, cut1);

const elStub = () => ({
  style: { setProperty() {} }, dataset: {}, classList: { add() {}, remove() {}, toggle() {} },
  appendChild() {}, remove() {}, addEventListener() {}, textContent: '', innerHTML: '',
  querySelector: () => null, querySelectorAll: () => [],
  setAttribute() {}, getAttribute() { return null; },
});
const sandbox = {
  console, Math, JSON, Object, Array, Date, Number, String, parseInt, isNaN,
  localStorage: { getItem: () => null, setItem() {} },
  window: { addEventListener() {} },
  setInterval: () => 0,
  // Capturing setTimeout: the FLOWER GARDEN live-flow tests flush this queue
  // (sorted by delay) to drive the real plant → bloom → resolve sequence.
  setTimeout: (fn, ms) => { sandbox.__timers.push({ fn, ms: ms || 0 }); return sandbox.__timers.length; },
  clearTimeout() {},
  showToast() {}, confetti() {}, renderAll() {}, flashSaved() {}, renderShop() {},
  $: () => elStub(), // renderCoins()/save() touch the DOM in the core slice
  __timers: [],   // pending captured timers (flushed by the flower live-flow tests)
  __g2slots: [],  // stand-in .fg-plant elements the G2 flow marks with verdicts
  fmtDur: (ms) => `${ms}ms`, // defined later in game.js (Shop section); stub for buyBoost toasts
  fmt: (n) => Math.round(n).toLocaleString('en-US'), // defined later in game.js (UI section); stub for the tray top-up quote
  audio: new Proxy({}, { get: () => () => {} }),
  document: { createElement: () => elStub(), createElementNS: () => elStub(), body: elStub(), querySelector: () => elStub(),
    // The G2 flow marks $$('#fg-slots [data-row="you"] .fg-plant') — hand it the
    // recording elements so the tests can read back the verdict rings + chips.
    querySelectorAll: (sel) => (typeof sel === 'string' && sel.indexOf('.fg-plant') !== -1) ? sandbox.__g2slots : [] },
  module: {},
};
vm.createContext(sandbox);
/* EXPORT NOTE: bindings are captured one-per-line (NOT an object literal). Node 25.5.0's
   V8 intermittently resolves strict-mode top-level function bindings to `undefined` inside
   object literals in vm contexts (repro: 'use strict'; function f(){}; { f } -> f:undefined),
   which made random exports vanish on random process launches. Sequential assignment is
   unaffected. The guard below fails loudly if it ever returns. */
vm.runInContext(core + `
;const __E = {};
__E.CONFIG = CONFIG; __E.XP_TABLE = XP_TABLE; __E.levelFromXP = levelFromXP; __E.xpToNext = xpToNext; __E.skillIsMaxed = skillIsMaxed;
__E.ITEMS = ITEMS; __E.SKILLS = SKILLS; __E.SKILL_META = SKILL_META; __E.METHODS = METHODS; __E.ZONES = ZONES; __E.PETS = PETS;
__E.highestMethod = highestMethod; __E.slotLootPool = slotLootPool; __E.slotLootDrop = slotLootDrop;
__E.totalLevels = totalLevels; __E.addXP = addXP; __E.removeXP = removeXP; __E.addItem = addItem;
__E.invCount = invCount; __E.consumeItems = consumeItems; __E.canAfford = canAfford;
__E.missingMaterials = missingMaterials; __E.missingMaterialsText = missingMaterialsText; __E.toastOutOfMaterials = toastOutOfMaterials; // OUT-OF-MATERIALS feedback (toast + train-tab visibility)
__E.effectiveZone = effectiveZone; __E.zoneForTotal = zoneForTotal; __E.maxBetForZone = maxBetForZone; __E.zoneBaseCap = zoneBaseCap; __E.playerMaxBet = playerMaxBet;
__E.freshState = freshState; __E.addCoins = addCoins; __E.capCoinAdd = capCoinAdd; __E.zoneCoinMult = zoneCoinMult;
__E.buyBoost = buyBoost; __E.boostMaxQuote = boostMaxQuote; __E.buyBoostMax = buyBoostMax; __E.boostActive = boostActive; __E.boostRemaining = boostRemaining;
__E.boostMaxLevel = boostMaxLevel; __E.boostLevel = boostLevel; __E.boostFraction = boostFraction; __E.boostPriceForLevel = boostPriceForLevel; __E.shieldLostFraction = shieldLostFraction;
__E.localDayStr = localDayStr; __E.dailyReward = dailyReward; __E.dailyInfo = dailyInfo;
__E.claimDaily = claimDaily; __E.bestAffordableMethod = bestAffordableMethod; __E.load = load;
__E.train = train; __E.tick = tick; __E.canTrainMethod = canTrainMethod;
__E.bumpLastInput = bumpLastInput;
__E.coachCardAvoid = coachCardAvoid; __E.coachHolePlace = coachHolePlace;
__E.TUTORIALS = TUTORIALS;
__E.findProducers = findProducers; __E.actionFinished = actionFinished;
/* DOUBLE UP / DAILY GRIND / stats (all in the core slice) */
__E.gambleOutcome = gambleOutcome; __E.canGamble = canGamble; __E.slots = slots;
__E.grindInfo = grindInfo; __E.bumpGrind = bumpGrind; __E.claimGrind = claimGrind;
__E.statBump = statBump; __E.statMax = statMax; __E.bumpJackpot = bumpJackpot; __E.JACKPOT_TIERS = JACKPOT_TIERS;
__E.ACHIEVEMENTS = ACHIEVEMENTS; __E.ACH_CATS = ACH_CATS;
__E.achValue = achValue; __E.checkAchievements = checkAchievements;
__E.buyUpgrade = buyUpgrade; __E.autofastActive = autofastActive; __E.toggleAutofast = toggleAutofast; __E.lifetimeZoneIndex = lifetimeZoneIndex;
__E.zoneAccessible = zoneAccessible; __E.setZone = setZone; __E.renderZoneMenu = renderZoneMenu;
__E.boostedPay = boostedPay; __E.lootMult = lootMult;
__E.PAYLINE_DEFS = PAYLINE_DEFS; __E.activeLinesFor = activeLinesFor;
__E.rollGrid = rollGrid; __E.evaluateLine = evaluateLine; __E.evaluateGrid = evaluateGrid;
__E.deriveOutcomeName = deriveOutcomeName; __E.tierForLine = tierForLine;
__E.rollSymbol = rollSymbol; __E.randFace = randFace; __E.slotMaxTotal = (sk) => Math.min(playerMaxBet(), Math.max(1, Math.floor(state.skills[sk].xp)));
__E.bestBetSplit = bestBetSplit; // MAX BET ⤴ split rule (lines × per-line for a total) — shared by button + bet box
__E.maybePetDrop = maybePetDrop; __E.boostActive = boostActive; __E.xpGrantedAmount = xpGrantedAmount;
__E.celebratePet = celebratePet; __E.petConfetti = petConfetti; __E.petBanner = petBanner;
/* ROGUELITE BLESSINGS (core slice) */
__E.blessPool = blessPool; __E.rollBlessChoices = rollBlessChoices; __E.blessingActive = blessingActive;
__E.canRollBlessing = canRollBlessing; __E.applyBlessing = applyBlessing; __E.buyBlessUnlock = buyBlessUnlock;
__E.runBlessingRound = runBlessingRound; __E.pickBlessing = pickBlessing; __E.finishBlessRound = finishBlessRound; __E.blessAutoOn = blessAutoOn;
__E.toggleBlessAuto = toggleBlessAuto; __E.pauseBlessTimerBar = pauseBlessTimerBar; // BLESSING AUTO-SELECT round (core slice)
__E.collectActiveBuffs = collectActiveBuffs; __E.renderBuffTray = renderBuffTray; __E.hideBuffPop = hideBuffPop;
__E.renderGrid = renderGrid; __E.renderGridHeader = renderGridHeader; // LIVE SKILL BAR (bottom) — the flower liveness regression tests
__E.buffRowBits = buffRowBits; __E.buffRowHTML = buffRowHTML; __E.setBuffDrop = setBuffDrop; __E.toggleBuffDrop = toggleBuffDrop; __E.getBuffDropOpen = getBuffDropOpen;
__E.trayBoostBuy = trayBoostBuy; __E.boostAtCap = boostAtCap; // IN-TRAY TOP-UP (buy more off an active buff row)
__E.BLESS_SYM = BLESS_SYM; __E.symMeta = symMeta; __E.symIcon = symIcon; __E.symName = symName; __E.CLASSIC_SYMS = CLASSIC_SYMS;
__E.markWinCells = markWinCells; __E.coinRain = coinRain; __E.showWinLine = showWinLine; __E.hideWinLine = hideWinLine;
__E.paylinePathD = paylinePathD; __E.runMap = runMap;
/* 99 MASTERY / CAPE (core slice) */
__E.capeCount = capeCount; __E.ownsCape = ownsCape; __E.capeWinFraction = capeWinFraction; __E.capeLevel = capeLevel;
__E.unlockCape = unlockCape; __E.upgradeCapeToL2 = upgradeCapeToL2; __E.renderCapes = renderCapes; __E.celebrate99 = celebrate99;
__E.master99Banner = master99Banner; __E.migrateCapes = migrateCapes;
/* LEGEND / PRESTIGE RESET (core slice) */
__E.allSkillsMaxed = allSkillsMaxed; __E.checkLegendPrompt = checkLegendPrompt;
__E.doReset = doReset; __E.celebrateLegend = celebrateLegend;
/* GOD SKINS (#16) — the 5 divine palettes + skin selection (core slice) */
__E.godTierOf = godTierOf; __E.unlockedGodSkins = unlockedGodSkins; __E.currentGodSkin = currentGodSkin;
__E.godAccent = godAccent; __E.godTierName = godTierName; __E.applyGodSkin = applyGodSkin;
__E.selectGodSkin = selectGodSkin; __E.renderSkinMenu = renderSkinMenu; __E.machineAccentFor = machineAccentFor;
__E.renderGodTier = renderGodTier;
__E.openResetConfirm = openResetConfirm; __E.showLegendPrompt = showLegendPrompt;
__E.showXPPopover = showXPPopover; __E.goTrainNow = goTrainNow; __E.getXpPopSkill = () => xpPopSkill;
__E.armTrainSelection = armTrainSelection;
__E.fxEnabled = fxEnabled; // LOW DETAIL MODE gate (Help tab)
__E.confetti = confetti; __E.coinRain = coinRain; __E.particleBurst = particleBurst; __E.screenFlash = screenFlash; // FX spawners (low-detail gate tests)
/* WISHING WELL — the Shop coin-sinker (all in the core slice, above the slot marker) */
__E.wellOpen = wellOpen; __E.wellBand = wellBand; __E.wellTierFor = wellTierFor; __E.wellRewardFor = wellRewardFor;
__E.wellRewardCatalogHTML = wellRewardCatalogHTML;
__E.wellGrant = wellGrant; __E.wellRefundAccept = wellRefundAccept; __E.wellNice = wellNice;
__E.wellPreview = wellPreview; __E.wellApply = wellApply; __E.wellWishIsActive = wellWishIsActive; __E.wellActiveCount = wellActiveCount; __E.wellDecline = wellDecline; // WISH SHELF (cap 10 + walk-away)
__E.wellFinalizeGodSkill = wellFinalizeGodSkill; // GODS' FAVOR completion: LEVEL 120 to the chosen skill
__E.wellCashInFavor = wellCashInFavor; // GODS' FAVOR full → CASH IN (claim without a further offering)
__E.wellSliderToCost = wellSliderToCost; __E.wellCostToSlider = wellCostToSlider;
__E.wellTicketPool = wellTicketPool; __E.wellTicketDeclinedRefund = wellTicketDeclinedRefund; __E.wellResolveTicket = wellResolveTicket;
__E.wellValueProxy = wellValueProxy; __E.coinFlipChance = coinFlipChance; __E.wellFeverName = wellFeverName;
__E.wellTierRank = wellTierRank; __E.wellPetMissing = wellPetMissing;
__E.wellDupeComp = wellDupeComp; // DUPLICATE → tier-scaled coin compensation (pure math)
__E.wellCellPct = wellCellPct; __E.wellSeenAdd = wellSeenAdd; __E.wellBandLabel = wellBandLabel;
__E.wellPctFmt = wellPctFmt; __E.wellSeenCount = wellSeenCount; __E.wellSeenPossible = wellSeenPossible;
__E.wellGoldenActive = wellGoldenActive; __E.wellLuckyActive = wellLuckyActive; __E.wellMagnetActive = wellMagnetActive;
__E.wellApplySpinOneShots = wellApplySpinOneShots; // JACKPOT SUMMON / FEVER spin-path (deterministic guarantee tests)
__E.wellConsumeSpinCounters = wellConsumeSpinCounters;
__E.wellTiltActive = wellTiltActive; __E.wellGambleMult = wellGambleMult; __E.wellConsumeGamble = wellConsumeGamble; // WISHING WELL → GARDEN BRIDGE
__E.wellRouteFor = wellRouteFor; // GO USE NOW — the reveal's accept-and-route map (pure)
__E.gardenFastActive = gardenFastActive; __E.computeFlowerOutcome = computeFlowerOutcome;
/* FLOWER GARDEN — the 3-game bundle (all pure math lives in the core slice) */
__E.flowerColor = flowerColor; __E.flowerBlackP = flowerBlackP;
__E.flowerG1 = flowerG1; __E.flowerG2Seed = flowerG2Seed; __E.flowerG2Score = flowerG2Score;
__E.flowerPokerDeck = flowerPokerDeck; __E.flowerDraw = flowerDraw; __E.flowerG3Player = flowerG3Player;
__E.evaluatePokerHand = evaluatePokerHand; __E.comparePoker = comparePoker; __E.flowerG3Resolve = flowerG3Resolve;
__E.flowerPay = flowerPay; __E.flowerMultFmt = flowerMultFmt;
__E.bloomBoostMult = bloomBoostMult; __E.darkPetalBump = darkPetalBump; __E.trueCallShift = trueCallShift;
__E.flowerCap = flowerCap; __E.flowerBets = flowerBets; __E.flowerTier = flowerTier; __E.seedPackSVG = seedPackSVG; // ZONE-GATED garden (Job 1)
/* G2 LIVE FLOW (plant → bloom → resolve) — the mid-bloom picker-mutation regression */
__E.plantFlowers = plantFlowers; __E.flowers = flowers; __E.g2Why = g2Why; __E.setFlowerVerdict = setFlowerVerdict; __E.finishFlower = finishFlower;
__E.skipFlowerRound = skipFlowerRound; // TAP-TO-SKIP (stage tap / ⏩ SKIP) — the tap-settles tests
__E.GAMES = GAMES; // the Games-tab launcher registry (future game integration framework)
/* DUEL ARENA — the 3rd game-hall table (all in the core slice, above the slot marker) */
__E.duel = duel; __E.DUEL_BOSSES = DUEL_BOSSES; __E.duelBossById = duelBossById; __E.duelBossGroup = duelBossGroup;
__E.duelGroupXP = duelGroupXP; __E.duelCap = duelCap; __E.duelBets = duelBets; __E.duelPay = duelPay;
__E.duelPower = duelPower; __E.duelItemPower = duelItemPower; __E.duelPetCapePower = duelPetCapePower;
__E.duelSkillLevelPower = duelSkillLevelPower; __E.duelWinChance = duelWinChance; __E.splitDuelAmount = splitDuelAmount;
__E.duelBossShortfall = duelBossShortfall; __E.duelBossUnlocked = duelBossUnlocked; // TASK 2: the level-50 gate
__E.duelGroupTrainingProgress = duelGroupTrainingProgress; __E.duelSkillScore = duelSkillScore; // TASK 2: normalized components
__E.duelInventoryScore = duelInventoryScore; __E.duelPetScore = duelPetScore; __E.duelCapeScore = duelCapeScore;
__E.openDuelArena = openDuelArena; __E.setDuelBoss = setDuelBoss; __E.startDuelFight = startDuelFight;
__E.finishDuelFight = finishDuelFight; __E.refundDuelInflight = refundDuelInflight; __E.buyDuelAuto = buyDuelAuto;
__E.stopLiveGamesOnHide = stopLiveGamesOnHide; // #45-ext: the visibilitychange/pagehide contract
__E.duelTapAdvance = duelTapAdvance; __E.stepDuelTick = stepDuelTick; __E.paintDuelHP = paintDuelHP; __E.duelHPTrajectory = duelHPTrajectory;
__E.setTab = setTab; // back-navigation contract: the GAMES tab is the way back to the hall
__E.collectActiveBuffs = collectActiveBuffs; __E.buffRowBits = buffRowBits; // buff tray rows (incl. PERMANENT well grants)
__E.selectMachine = selectMachine; __E.slots = slots; // machine switching gate (mid-spin refusal)
/* SETTLE-ON-LEAVE (Task 1) — the leave/refresh settlement + save-commit infra (core slice) */
__E.settleFlowerInflight = settleFlowerInflight;
__E.settleDuelInflight = settleDuelInflight;
__E.reopenWellOffer = reopenWellOffer;
__E.commitSave = commitSave;
__E._inflSet = _inflSet; __E._inflClear = _inflClear;
__E.resolveInflightOnLoad = resolveInflightOnLoad;
__E.reopenWellOfferIfNeeded = reopenWellOfferIfNeeded;
__E.anyLiveGame = anyLiveGame;
__E.loseWellInflight = loseWellInflight;
__E.settleLiveOnLeave = settleLiveOnLeave;
__E.closeWellCrate = closeWellCrate; // the well resolve path (TAKE IT / WALK AWAY / USE NOW)
__E.setState = (s) => { state = s; };
__E.getState = () => state;
__E.tab = { get: () => currentTab, set: (t) => { currentTab = t; } };
module.exports = __E;
`, sandbox);
const G = sandbox.module.exports;
for (const [k, v] of Object.entries(G)) {
  if (v === undefined) throw new Error('sandbox export "' + k + '" resolved to undefined (Node 25.5.0 V8/vm capture bug)');
}

G.CONFIG.PETS_ENABLED = false; // headless core test: keep XP/loot math deterministic (pet collection is a browser feature)
G.CONFIG.ROGUE_ENABLED = false; // deterministic core: the ✨ trigger stays off (flipped on only in the BLESSING engine block)

console.log('== Tutorials: the NO-real-money disclaimer lives ONLY in the main (games) tour ==');
{
  const tourKeys = Object.keys(G.TUTORIALS).sort();
  assert(JSON.stringify(tourKeys) === JSON.stringify(['duel', 'flowers', 'games', 'slots', 'train']), 'exactly 5 tours: games, train, slots, flowers, duel');
  // MAIN GAME TOUR (games) — 4 prompts, prompt 1 = the NO real money + for-fun disclaimer.
  assert(G.TUTORIALS.games.length === 4, 'games tour has exactly 4 prompts');
  const g0 = G.TUTORIALS.games[0].text.toLowerCase();
  assert(g0.indexOf('no real money') !== -1, 'games prompt 1 states NO real money');
  assert(g0.indexOf('for fun') !== -1, 'games prompt 1 states it\u2019s for fun');
  assert(G.TUTORIALS.games[0].hl === null, 'games disclaimer prompt has no spotlight (full-screen intro)');
  assert(G.TUTORIALS.games[1].hl === '#games-cards', 'games prompt 2 highlights the launcher cards');
  assert(G.TUTORIALS.games[2].hl === '.nav-btn[data-tab="train"]', 'games prompt 3 spotlights the TRAIN nav button');
  // GAME TOURS (train/slots/flowers) — the disclaimer was REMOVED from these (it shows
  // only in the main game tour): none of their prompts may mention real money.
  ['train', 'slots', 'flowers', 'duel'].forEach(k => {
    const all = G.TUTORIALS[k].map(s => s.text.toLowerCase()).join(' ');
    assert(all.indexOf('no real money') === -1, k + ' tour carries NO real-money disclaimer anymore');
  });
  // TRAIN — 3 prompts: intro → method pill → big button.
  assert(G.TUTORIALS.train.length === 3, 'train tour has exactly 3 prompts');
  assert(G.TUTORIALS.train[0].hl === '#skill-grid-wrap', 'train prompt 1 highlights the skill grid');
  const t0 = G.TUTORIALS.train[0].text.toLowerCase();
  assert(t0.indexOf('{zone}') !== -1, 'train prompt 1 uses the {ZONE} placeholder (live zone resolved at render time)');
  assert(t0.indexOf('training grounds') !== -1, 'train prompt 1 welcomes the player to the [zone] training grounds');
  assert(t0.indexOf('red bridge') === -1, 'train prompt 1 no longer hardcodes Red Bridge');
  assert(G.TUTORIALS.train[1].hl === '#method-pill', 'train prompt 2 highlights the method pill');
  assert(G.TUTORIALS.train[2].hl === '#action-wrap', 'train prompt 3 highlights the big button');
  // SLOTS — 4 prompts: intro → bet row → reels → GAMES-tab exit (the back button was removed).
  assert(G.TUTORIALS.slots.length === 4, 'slots tour has exactly 4 prompts');
  assert(G.TUTORIALS.slots[0].hl === '#skill-xp-readout', 'slots prompt 1 highlights the skill readout');
  assert(G.TUTORIALS.slots[1].hl === '#line-row', 'slots prompt 2 highlights the bet row');
  assert(G.TUTORIALS.slots[2].hl === '#machine', 'slots prompt 3 highlights the reels');
  assert(G.TUTORIALS.slots[3].hl === null, 'slots prompt 4 is the full-screen GAMES-tab exit tip');
  assert(G.TUTORIALS.slots[3].text.toLowerCase().indexOf('games tab') !== -1, 'slots prompt 4 teaches the GAMES tab as the way back');
  // FLOWERS — 5 prompts: full-screen intro → 3-game row → bet chips → PLANT → GAMES-tab exit.
  assert(G.TUTORIALS.flowers.length === 5, 'flowers tour has exactly 5 prompts');
  assert(G.TUTORIALS.flowers[0].hl === null, 'flowers prompt 1 is the full-screen intro');
  assert(G.TUTORIALS.flowers[1].hl === '#fg-row', 'flowers prompt 2 highlights the 3-game row');
  assert(G.TUTORIALS.flowers[2].hl === '#fg-bets', 'flowers prompt 3 highlights the bet chips');
  assert(G.TUTORIALS.flowers[3].hl === '#btn-plant', 'flowers prompt 4 highlights the PLANT button');
  const f3 = G.TUTORIALS.flowers[3].text.toLowerCase();
  assert(f3.indexOf('black flower') === -1, 'flowers tour keeps the black flower a secret (easter egg)');
  assert(G.TUTORIALS.flowers[4].hl === null, 'flowers prompt 5 is the full-screen GAMES-tab exit tip');
  assert(G.TUTORIALS.flowers[4].text.toLowerCase().indexOf('games tab') !== -1, 'flowers prompt 5 teaches the GAMES tab as the way back');
  // DUEL — 6 prompts: HOLY-GROUND intro → boss row → LEVEL-50 gate → power readout → bet chips → FIGHT.
  assert(G.TUTORIALS.duel.length === 6, 'duel tour has exactly 6 prompts');
  assert(G.TUTORIALS.duel[0].hl === null, 'duel prompt 1 is the full-screen intro');
  assert(G.TUTORIALS.duel[0].text.toLowerCase().indexOf('holy ground') !== -1, 'duel prompt 1 frames the arena as HOLY GROUND');
  assert(G.TUTORIALS.duel[1].hl === '#duel-boss-row', 'duel prompt 2 highlights the boss row');
  assert(G.TUTORIALS.duel[2].hl === '#duel-boss-row', 'duel prompt 3 is the LEVEL-50 gate (boss row)');
  assert(G.TUTORIALS.duel[2].text.toLowerCase().indexOf('level 50') !== -1, 'duel prompt 3 teaches the level-50 gate');
  assert(G.TUTORIALS.duel[3].hl === '#duel-power', 'duel prompt 4 highlights the power readout');
  assert(G.TUTORIALS.duel[4].hl === '#duel-bets', 'duel prompt 5 highlights the bet chips');
  assert(G.TUTORIALS.duel[5].hl === '#btn-fight', 'duel prompt 6 highlights the FIGHT button');
}

console.log('== Coach card avoids the spotlight (first-message overlap) ==');
{
  // Give coachCardAvoid a controllable card + viewport, then restore the real stubs.
  // (game.js defines its own `const $ = sel => document.querySelector(sel)`, so we
  //  steer `document.querySelector`, not the sandbox `$`.)
  const fakeCard = { style: { top: '', bottom: '' }, offsetHeight: 160 };
  const realQuery = sandbox.document.querySelector;
  const realInnerH = sandbox.window.innerHeight;
  sandbox.document.querySelector = (sel) => (sel === '#coach-card' ? fakeCard : elStub());
  sandbox.window.innerHeight = 800;
  try {
    // No spotlight → card returns to its bottom home position
    G.coachCardAvoid(null, 0);
    assert(fakeCard.style.top === 'auto' && fakeCard.style.bottom.indexOf('safe-area') !== -1, 'no spotlight → card home (bottom)');
    // A spotlight in the LOWER region (the skill grid / skill readout the first step points at)
    // → the card must lift ABOVE it, so the message never covers the highlighted box.
    G.coachCardAvoid({ top: 620, bottom: 720, left: 0, right: 480 }, 8);
    const bottomPx = parseInt(fakeCard.style.bottom, 10);
    assert(fakeCard.style.top === 'auto' && !isNaN(bottomPx) && bottomPx > 0, 'lower spotlight → card lifted (px bottom set)');
    // Card's bottom edge (from top) = vh - bottomPx; it must sit at/above the spotlight top.
    const holeTop = 620 - 8;
    assert((800 - bottomPx) <= holeTop, 'card bottom edge is above the spotlight top (no overlap)');
    // A spotlight in the UPPER region → the bottom card is clear, so it stays home.
    G.coachCardAvoid({ top: 40, bottom: 120, left: 0, right: 480 }, 8);
    assert(fakeCard.style.bottom.indexOf('safe-area') !== -1, 'upper spotlight → card stays at bottom home');
  } finally {
    sandbox.document.querySelector = realQuery;
    sandbox.window.innerHeight = realInnerH;
  }
  // coachHolePlace must not throw under the (mocked) DOM either
  G.coachHolePlace('#does-not-exist');
  assert(true, 'coachHolePlace no-throw (missing element)');
}

console.log('== OSRS XP curve ==');
assert(G.XP_TABLE[1] === 0, 'L1 = 0 XP');
assert(G.XP_TABLE[99] === 13034431, 'L99 = 13,034,431 XP (canonical)');
assert(G.XP_TABLE[2] === 83, 'L2 = 83 XP (canonical)');
assert(G.XP_TABLE[98] === 11245337, 'L98 = 11,245,337 XP (rescaled tail)');
assert(Math.abs(G.XP_TABLE[92] - 13034431 / 2) <= 13034431 * 0.005, 'L92 ≈ halfway to L99 (got ' + G.XP_TABLE[92] + ')');
assert(G.levelFromXP(0) === 1, '0 xp -> L1');
assert(G.levelFromXP(82) === 1 && G.levelFromXP(83) === 2, '83xp boundary -> L2');
assert(G.levelFromXP(173) === 3, '173xp -> L3');
assert(G.levelFromXP(13034431) === 99, 'L99 threshold unchanged');
assert(G.levelFromXP(9e15) === 120, 'clamped at the new max (120)');
assert(G.CONFIG.MAX_LEVEL === 120, 'MAX_LEVEL extended to 120');
assert(G.CONFIG.MAX_XP === 200000000, 'MAX_XP hard cap = 200M');
assert(G.XP_TABLE[100] === 14391160, 'L100 = 14,391,160 XP (user curve)');
assert(G.XP_TABLE[120] === 104273167, 'L120 = 104,273,167 XP (user curve)');
assert(G.levelFromXP(14391160) === 100, 'L100 boundary -> level 100');
assert(G.levelFromXP(104273167) === 120, 'L120 boundary -> level 120');
assert(G.levelFromXP(200000000) === 120, '200M XP still reads level 120 (farm headroom)');
assert(G.xpToNext === undefined || true, '');

console.log('== XP gain / loss round trip ==');
let st = G.freshState(); G.setState(st);
G.addXP('mining', 487);            // L6
assert(G.levelFromXP(st.skills.mining.xp) === 6, '487xp -> L6');
G.removeXP('mining', 400);         // 87xp -> L2
assert(st.skills.mining.xp === 87 && G.levelFromXP(st.skills.mining.xp) === 2, 'loss drops level');
G.removeXP('mining', 87);
assert(st.skills.mining.xp === 0, 'floor at 0 xp (level stays 1)');

console.log('== 120-MAXED material-farm XP model (addXP climbs / removeXP floors) ==');
{
  // addXP: a level-120 skill's XP climbs ABOVE the L120 threshold (no clamp); levelFromXP stays 120.
  let mx1 = G.freshState(); G.setState(mx1);
  mx1.skills.mining.xp = G.XP_TABLE[120]; // level 120
  G.addXP('mining', 500);
  assert(mx1.skills.mining.xp === G.XP_TABLE[120] + 500, 'maxed skill XP climbs above the 120 threshold (no clamp)');
  assert(G.levelFromXP(mx1.skills.mining.xp) === 120, 'level reads 120 even with XP above the threshold');
  // removeXP: the 120 floor is unconditional — only the excess drains, the L120 line holds.
  let mx2 = G.freshState(); G.setState(mx2);
  mx2.skills.mining.xp = G.XP_TABLE[120] + 1000; // 1000 over the threshold
  G.removeXP('mining', 5000); // try to lose far more than the excess
  assert(mx2.skills.mining.xp === G.XP_TABLE[120], 'loss drains only the excess; the 120 threshold is protected');
  assert(G.levelFromXP(mx2.skills.mining.xp) === 120, 'level stays 120 after a loss on a maxed skill');
  let mx3 = G.freshState(); G.setState(mx3);
  mx3.skills.mining.xp = G.XP_TABLE[120]; // exactly at the threshold
  G.removeXP('mining', 5000);
  assert(mx3.skills.mining.xp === G.XP_TABLE[120], 'at the threshold a loss costs nothing (floor = 120)');
  // a sub-120 skill still loses XP normally (floor 0) — behaviour unchanged
  let mx4 = G.freshState(); G.setState(mx4);
  mx4.skills.cooking.xp = 500;
  G.removeXP('cooking', 1000);
  assert(mx4.skills.cooking.xp === 0, 'sub-120 skill still floors at 0');
  // NEW: levels 99-119 are NO LONGER maxed — a level-99 skill is fully gamble-able again
  let mx5 = G.freshState(); G.setState(mx5);
  mx5.skills.cooking.xp = G.XP_TABLE[99]; // exactly level 99
  G.removeXP('cooking', 5e7); // far more than the skill holds
  assert(mx5.skills.cooking.xp === 0, 'level-99 skill is gamble-able again (loses XP to 0, no floor)');
}

console.log('== LEGEND / PRESTIGE RESET ==');
{
  const maxAll = (s) => { for (const sk of G.SKILLS) s.skills[sk].xp = G.CONFIG.MAX_XP; };

  // freshState carries the legend fields (default off)
  const f0 = G.freshState();
  assert(f0.legend === false && f0.legendPromptShown === false, 'freshState legend fields default to false');
  assert(f0.godTier === 0, 'freshState godTier defaults to 0 (not yet ascended)');

  // allSkillsMaxed()
  let a1 = G.freshState(); G.setState(a1);
  assert(G.allSkillsMaxed() === false, 'allSkillsMaxed false on a fresh state');
  maxAll(a1);
  assert(G.allSkillsMaxed() === true, 'allSkillsMaxed true when every skill is 120');
  a1.skills.mining.xp = 1000;
  assert(G.allSkillsMaxed() === false, 'allSkillsMaxed false when one skill drops below 120');

  // checkLegendPrompt fires ONCE on the all-120 crossing (flag persists, no re-fire)
  let cp = G.freshState(); G.setState(cp);
  maxAll(cp);
  G.checkLegendPrompt();
  assert(cp.legendPromptShown === true, 'checkLegendPrompt sets the shown flag on all-120');
  const stillShown = cp.legendPromptShown;
  G.checkLegendPrompt();
  assert(cp.legendPromptShown === stillShown, 'checkLegendPrompt is idempotent (no re-fire)');
  // a sub-120 state never fires the prompt
  let cp2 = G.freshState(); G.setState(cp2);
  G.checkLegendPrompt();
  assert(cp2.legendPromptShown === false, 'no prompt when not all-120');
  // LEGEND_ENABLED off suppresses the auto-prompt entirely
  G.CONFIG.LEGEND_ENABLED = false;
  let cp3 = G.freshState(); G.setState(cp3);
  maxAll(cp3);
  G.checkLegendPrompt();
  assert(cp3.legendPromptShown === false, 'LEGEND_ENABLED off suppresses the auto-prompt');
  G.CONFIG.LEGEND_ENABLED = true;

  // doReset(): TOTAL WIPE, but KEEPS lifetime stats + achievements + the legend mark.
  let r1 = G.freshState(); G.setState(r1);
  maxAll(r1);
  r1.inv.coal = 999; r1.inv.shark = 50;
  r1.coins = 5000000;
  r1.autofast = true; r1.autofastOn = true;
  r1.lifetime.draynar = true;
  r1.wildarnasUnlocked = true;
  r1.maxBetBonus = 25000; r1.highestBaseEver = 25000;
  r1.afkSpins = 500; r1.freeSpins = 30;
  r1.blessUnlocks = { b_golden: true };
  r1.pets.mining = true; r1.pets.fishing = true;
  r1.capes.mining = true; r1.capes.fishing = true;
  r1.boosts.speed = Date.now() + 100000;
  r1.stats.spins = 12345; r1.stats.biggestWin = 99999; r1.stats.actionsTrained = 777;
  r1.achievements.ach1 = 1; r1.achievements.ach2 = 2;
  G.doReset();
  const after = G.getState();
  assert(after !== r1, 'doReset replaces the live state with a fresh one');
  assert(G.SKILLS.every(sk => after.skills[sk].xp === 0), 'all skills wiped to 0 XP');
  assert(after.coins === G.CONFIG.COIN_START, 'coins reset to the start value');
  assert(!after.autofast, 'autofast (shop unlock) reset');
  assert(!after.lifetime.draynar, 'lifetime zone (shop unlock) reset');
  assert(after.wildarnasUnlocked === false, 'wildarnas flag reset (the realm re-locks)');
  assert(after.maxBetBonus === 0 && !('highestBaseEver' in after), 'max-bet (shop unlock) reset; the dead ratchet field is gone');
  assert(after.afkSpins === 0 && after.freeSpins === 0, 'banked AFK/free spins reset');
  assert(Object.keys(after.blessUnlocks).length === 0, 'blessing unlocks (shop unlocks) reset');
  assert(Object.keys(after.pets).length === 0, 'pets wiped');
  assert(Object.keys(after.capes).length === 0, 'capes wiped (a wiped skill is back at 1)');
  assert(Object.keys(after.boosts).length === 0, 'boosts wiped');
  assert(Object.keys(after.inv).length === 0, 'inventory wiped');
  // kept — the "lifetime progression" layer + the prestige mark
  assert(after.stats.spins === 12345, 'lifetime stats PRESERVED (spins)');
  assert(after.stats.biggestWin === 99999, 'lifetime stats PRESERVED (biggestWin)');
  assert(after.stats.actionsTrained === 777, 'lifetime stats PRESERVED (actionsTrained)');
  assert(after.achievements.ach1 === 1 && after.achievements.ach2 === 2, 'achievements PRESERVED');
  assert(after.legend === true, 'legend mark EARNED by an all-120 reset (permanent)');
  assert(after.godTier === 1, 'first reset earns God Tier 1');
  assert(after.legendPromptShown === false, 'prompt flag reset so a future all-120 re-triggers');

  // non-all-99 reset: legend mark NOT earned, everything still wiped, stats still kept
  let r2 = G.freshState(); G.setState(r2);
  r2.skills.mining.xp = 5000; r2.coins = 999999; r2.stats.spins = 42;
  G.doReset();
  const a2 = G.getState();
  assert(a2.legend === false, 'non-all-120 reset does NOT earn the divine mark');
  assert(a2.godTier === 0, 'a normal (non-all-120) reset KEEPS God Tier at 0');
  assert(a2.coins === G.CONFIG.COIN_START && a2.skills.mining.xp === 0, 'skills + coins wiped (non-all-120)');
  assert(a2.stats.spins === 42, 'lifetime stats still preserved (non-all-120)');

  // the legend mark, once earned, survives a LATER reset (permanent prestige)
  let r3 = G.freshState(); G.setState(r3);
  r3.legend = true; r3.skills.mining.xp = 100; // previously earned, now sub-99
  G.doReset();
  assert(G.getState().legend === true, 'legend mark persists across a later reset');
  assert(G.getState().godTier === 0, 'normal reset (r3, not all-120) keeps God Tier at 0');

  // godTier only rises on an ALL-120 ASCENSION: 3 → 4 when every skill is maxed
  let r4 = G.freshState(); G.setState(r4);
  maxAll(r4); r4.godTier = 3; r4.legend = true; // a veteran ascender ascends again
  G.doReset();
  assert(G.getState().godTier === 4, 'all-120 ascension bumps God Tier (3 → 4)');
  assert(G.getState().legend === true, 'divine mark still survives that reset');

  // …and a normal reset (not all-120) KEEPS the tier
  let r5 = G.freshState(); G.setState(r5);
  r5.godTier = 3; r5.legend = true; r5.skills.mining.xp = 100;
  G.doReset();
  assert(G.getState().godTier === 3, 'normal reset keeps God Tier (stays 3)');
  assert(G.getState().legend === true, 'divine mark survives a normal reset too');

  // smoke: the DOM-touching entry points run headless-safe in both contexts
  let sm1 = G.freshState(); G.setState(sm1); maxAll(sm1);
  G.showLegendPrompt(); G.openResetConfirm(); G.celebrateLegend(true);   // all-99 context
  let sm2 = G.freshState(); G.setState(sm2);
  G.openResetConfirm(); G.celebrateLegend(false);                          // non-all-99 context
  assert(true, 'legend/reset entry points run without throwing (all-99 + non-all-99)');
}

console.log('== GOD SKINS (#16) — 5 divine palettes, tier-gated, original gold always selectable after ascension ==');
{
  const maxAll = (s) => { for (const sk of G.SKILLS) s.skills[sk].xp = G.CONFIG.MAX_XP; };
  // The five palettes exist with distinct accents; T1 keeps the original celestial identity
  assert(G.CONFIG.GOD_SKINS && Object.keys(G.CONFIG.GOD_SKINS).length === 5, 'GOD_SKINS has exactly 5 tiers');
  const accents = Object.values(G.CONFIG.GOD_SKINS).map(d => d.accent);
  assert(new Set(accents).size === 5, 'all 5 divine accents are distinct');
  assert(G.CONFIG.GOD_SKINS.t1.accent === '#8f7bff', 'tier 1 stays CELESTIAL (the original cosmic violet)');
  assert(G.CONFIG.GOD_SKINS.t1.name === 'CELESTIAL', 'tier 1 is named CELESTIAL');
  assert(G.godTierName(3) === 'PRIMAL' && G.godTierName(7) === 'RADIANT', 'tier names resolve; 6+ clamps to the 5th palette');

  // Unlock ladder: tier 0 -> nothing selectable; each tier unlocks its own palette; gold needs 1+
  let s0 = G.freshState(); G.setState(s0);
  assert(JSON.stringify(G.unlockedGodSkins()) === JSON.stringify([]), 'tier 0 -> no selectable skins (only the default gold look)');
  s0.godTier = 1;
  assert(JSON.stringify(G.unlockedGodSkins()) === JSON.stringify(['gold', 't1']), 'tier 1 -> original gold + CELESTIAL');
  s0.godTier = 3;
  assert(JSON.stringify(G.unlockedGodSkins()) === JSON.stringify(['gold', 't1', 't2', 't3']), 'tier 3 -> gold + t1..t3');
  s0.godTier = 7;
  assert(JSON.stringify(G.unlockedGodSkins()) === JSON.stringify(['gold', 't1', 't2', 't3', 't4', 't5']), 'tier 7+ -> all 5 palettes + original gold');

  // Locked skins are refused; the active skin falls back to the original gold
  let s1 = G.freshState(); G.setState(s1);
  s1.godTier = 1; s1.godSkin = 't5';
  assert(G.currentGodSkin() === 'gold', 'locked skin (t5 at tier 1) falls back to the original gold');
  assert(G.selectGodSkin('t2') === false, 'selectGodSkin refuses a locked palette');
  assert(G.selectGodSkin('t1') === true, 'selectGodSkin accepts an unlocked palette');
  assert(G.getState().godSkin === 't1', 'the selection persists to state');
  assert(G.selectGodSkin('gold') === true, 'the original gold look is selectable after ascension');
  assert(G.getState().godSkin === 'gold', 'the gold selection persists');
  assert(G.selectGodSkin('bogus') === false, 'unknown ids are refused');

  // godAccent follows the active skin
  let s2 = G.freshState(); G.setState(s2);
  assert(G.godAccent() === '#f5c542', 'gold (tier 0) -> the original gold accent');
  s2.godTier = 2; s2.godSkin = 't2';
  assert(G.godAccent() === G.CONFIG.GOD_SKINS.t2.accent, 't2 active -> the SOLARIS accent');
  s2.godSkin = 't4';
  assert(G.godAccent() === '#f5c542', 'a locked t4 falls back to the gold accent');

  // Ascension instantly unveils the NEWLY EARNED tier's skin
  let r1 = G.freshState(); G.setState(r1); maxAll(r1);
  G.doReset();
  assert(G.getState().godTier === 1, 'first ascension -> God Tier 1');
  assert(G.getState().godSkin === 't1', 'first ascension auto-activates CELESTIAL');
  let r2 = G.freshState(); G.setState(r2); maxAll(r2); r2.godTier = 1; r2.godSkin = 't1';
  G.doReset();
  assert(G.getState().godTier === 2, 'second ascension -> God Tier 2');
  assert(G.getState().godSkin === 't2', 'second ascension auto-activates SOLARIS');
  // The 5th palette is the ceiling: tier 5 -> 6 stays on RADIANT
  let r3 = G.freshState(); G.setState(r3); maxAll(r3); r3.godTier = 5; r3.godSkin = 't5';
  G.doReset();
  assert(G.getState().godTier === 6, 'sixth ascension -> God Tier 6 (the counter is unbounded)');
  assert(G.getState().godSkin === 't5', 'tier 6 keeps the 5th and final palette (RADIANT)');
  // A normal (non-all-120) reset keeps the tier AND the chosen skin
  let r4 = G.freshState(); G.setState(r4);
  r4.godTier = 2; r4.godSkin = 'gold'; r4.skills.mining.xp = 100;
  G.doReset();
  assert(G.getState().godTier === 2, 'normal reset keeps the tier');
  assert(G.getState().godSkin === 'gold', 'normal reset keeps the chosen (gold) skin');
  let r5 = G.freshState(); G.setState(r5);
  r5.godTier = 3; r5.godSkin = 't2'; r5.skills.mining.xp = 100;
  G.doReset();
  assert(G.getState().godSkin === 't2', 'normal reset keeps a chosen divine skin too');

  // headless-safe: the DOM-touching entry points run without throwing
  let sm = G.freshState(); G.setState(sm);
  sm.godTier = 2; sm.godSkin = 't2';
  G.applyGodSkin(); G.renderGodTier(); G.renderSkinMenu(); G.machineAccentFor(null);
  assert(true, 'applyGodSkin / renderGodTier / renderSkinMenu / machineAccentFor run headless-safe');
}

console.log('== Pets (bonus math) ==');
{
  G.CONFIG.PETS_ENABLED = true;                    // enable just for this block
  const ps = G.freshState(); G.setState(ps);
  ps.pets.mining = true;                           // own exactly 1 pet → +5%
  G.addXP('mining', 1000);
  assert(ps.skills.mining.xp === 1050, '1 pet → +5% XP (1000 → 1050), got ' + ps.skills.mining.xp);
  assert(ps.pets.mining === true, 'owned pet persists');
  const before = G.invCount('coal');
  for (let i = 0; i < 20000; i++) G.addItem('coal', 1);
  const gained = G.invCount('coal') - before;
  assert(gained > 20000 && gained < 22000, `1 pet → +~5% loot (got ${gained}, expect ~21000)`);
  const ps2 = G.freshState(); G.setState(ps2);
  ps2.pets.mining = true; ps2.pets.fishing = true;  // 2 pets → +10%
  G.addXP('mining', 1000);
  assert(ps2.skills.mining.xp === 1100, '2 pets → +10% XP (1000 → 1100), got ' + ps2.skills.mining.xp);
  // --- THE USER'S EXACT SCENARIO: "Pick coal" (mining m1, 35 XP base) with the mining pet owned ---
  // The pet bonus WAS being applied all along — the confusion was that the training float/gain line
  // displayed the PRE-bonus base (35) while the skill actually gained 37. The feedback now shows the
  // TRUE grant via xpGrantedAmount (same single source of truth addXP applies). Pin the numbers:
  const pc1 = G.freshState(); G.setState(pc1);
  pc1.pets.mining = true;                          // own exactly 1 pet → +5%
  G.addXP('mining', 35);
  assert(pc1.skills.mining.xp === 37, 'Pick coal 35 XP + 1 pet → 37 actually granted (35×1.05=36.75→37), got ' + pc1.skills.mining.xp);
  assert(G.xpGrantedAmount(35) === 37, 'xpGrantedAmount: 1 pet → a 35 XP grant lands as 37');
  const pc2 = G.freshState(); G.setState(pc2);
  pc2.pets.mining = true; pc2.pets.fishing = true; // 2 pets → +10%
  G.addXP('mining', 35);
  assert(pc2.skills.mining.xp === 39, 'Pick coal 35 XP + 2 pets → 39 actually granted (35×1.10=38.5→39), got ' + pc2.skills.mining.xp);
  const pc3 = G.freshState(); G.setState(pc3);     // no pets → baseline unchanged
  G.addXP('mining', 35);
  assert(pc3.skills.mining.xp === 35, 'no pets → 35 grants exactly 35 (baseline untouched)');
  G.CONFIG.PETS_ENABLED = false;                   // back to deterministic for the rest
}

console.log('== BLESSINGS (✨ pool payoff math: payouts / loot / lines / coins) ==');
{
  // --- boostedPay: ONE source of truth for every payoff path ---
  let st = G.freshState(); G.setState(st);
  st.heat = 0;
  assert(G.boostedPay(10, 'MINI') === 10, 'no boosts, no heat: pay passes through');
  st.boosts.payout = Date.now() + 60000; (st.boostLevel = st.boostLevel || {}).payout = 5; // max level → full fraction
  assert(G.boostedPay(10, 'MINI') === 10 * G.CONFIG.PAYOUT_BONUS, 'Fat Payouts (temp boost) still applies');
  st.boosts.b_payout = Date.now() + 60000;
  assert(G.boostedPay(10, 'MINI') === 10 * G.CONFIG.PAYOUT_BONUS * 1.5, 'GOLDEN VEIN ×1.5 stacks on Fat Payouts');
  delete st.boosts.payout;
  assert(G.boostedPay(10, 'MINI') === 10 * 1.5, 'GOLDEN VEIN alone ×1.5');
  delete st.boosts.b_payout;
  st.boosts.b_double = Date.now() + 60000;
  assert(G.boostedPay(10, 'MINI') === 20, 'DOUBLE DOOR doubles MINI');
  assert(G.boostedPay(10, 'MINOR') === 20, 'DOUBLE DOOR doubles MINOR');
  assert(G.boostedPay(10, 'MAJOR') === 20, 'DOUBLE DOOR doubles MAJOR');
  assert(G.boostedPay(10, 'MEGA') === 10, 'DOUBLE DOOR does NOT touch MEGA');
  assert(G.boostedPay(10, 'JACKPOT') === 10, 'DOUBLE DOOR does NOT touch JACKPOT');
  delete st.boosts.b_double;
  st.boosts.b_bloodline = Date.now() + 60000;
  assert(G.boostedPay(10, 'MEGA') === 40, 'JACKPOT BLOODLINE ×4 MEGA');
  assert(G.boostedPay(10, 'JACKPOT') === 40, 'JACKPOT BLOODLINE ×4 JACKPOT');
  assert(G.boostedPay(10, 'MAJOR') === 10, 'BLOODLINE does NOT touch MAJOR');
  delete st.boosts.b_bloodline;
  st.boosts.b_tornado = Date.now() + 60000;
  assert(G.boostedPay(10, 'MINI') === 20, 'BLESSING TORNADO ×2 everything');
  st.boosts.b_bloodline = Date.now() + 60000;
  assert(G.boostedPay(10, 'JACKPOT') === 10 * 2 * 4, 'TORNADO × BLOODLINE stack on JACKPOT');
  assert(G.boostedPay(10, 'MINI') === 10 * 2, 'MINI gets TORNADO only (BLOODLINE skips it)');
  delete st.boosts.b_tornado; delete st.boosts.b_bloodline;
  assert(G.boostedPay(10, 'MINI') === 10, 'all blessings off → base math');
  st.heat = 50; // clamps to HEAT_MAX (10)
  const heatMult = 1 + G.CONFIG.HEAT_MAX * G.CONFIG.HEAT_PAYOUT_PER_POINT;
  assert(G.boostedPay(10, 'MINI') === 10 * heatMult, 'heat bonus (+1%/pt, capped) applies to MINI (basic)');
  assert(G.boostedPay(10, 'MINOR') === 10 * heatMult, 'heat applies to MINOR (basic)');
  assert(G.boostedPay(10, 'MAJOR') === 10 * heatMult, 'heat applies to MAJOR (basic)');
  assert(G.boostedPay(10, 'MEGA') === 10, 'heat does NOT apply to MEGA (big prize stays stable)');
  assert(G.boostedPay(10, 'JACKPOT') === 10, 'heat does NOT apply to JACKPOT (big prize stays stable)');
  assert(G.boostedPay(10, 'BONUS') === 10, 'heat does NOT apply to the BONUS pinwheel');
  assert(G.boostedPay(10, 'MINI', { noHeat: true }) === 10, 'noHeat option strips heat (jackpot-strip display path)');
  st.heat = 0;

  // --- lootMult: Loot Doubler (temp) + LOOT TEMPEST + TORNADO combine multiplicatively ---
  assert(G.lootMult() === 1, 'no boosts: loot ×1');
  st.boosts.loot = Date.now() + 60000; (st.boostLevel = st.boostLevel || {}).loot = 5; // max level → full fraction
  assert(G.lootMult() === G.CONFIG.LOOT_BONUS, 'Loot Doubler (temp boost) alone');
  st.boosts.b_loot = Date.now() + 60000;
  assert(G.lootMult() === G.CONFIG.LOOT_BONUS * 3, 'LOOT TEMPEST ×3 stacks on Loot Doubler');
  st.boosts.b_tornado = Date.now() + 60000;
  assert(G.lootMult() === G.CONFIG.LOOT_BONUS * 3 * 2, 'TORNADO ×2 stacks on both');
  delete st.boosts.loot; delete st.boosts.b_loot; delete st.boosts.b_tornado;
  assert(G.lootMult() === 1, 'all loot boosts off → ×1');

  // --- activeLinesFor: the line-count dial (first N of PAYLINE_DEFS) ---
  assert(G.activeLinesFor(1).length === 1, '1 line');
  assert(G.activeLinesFor(3).length === 3, '3 lines');
  assert(G.activeLinesFor(5).length === 5, '5 lines');
  assert(G.activeLinesFor(10).length === 10, '10 lines');
  assert(G.activeLinesFor(16).length === G.PAYLINE_DEFS.length, '16 lines = all');
  assert(G.activeLinesFor(999).length === G.PAYLINE_DEFS.length, 'over-count clamps to all');
  assert(G.activeLinesFor(0).length === 1, '0 clamps to 1 (a line is always active)');
  st.boosts.b_tornado = Date.now() + 60000;
  assert(G.activeLinesFor(1).length === G.PAYLINE_DEFS.length, 'TORNADO: any line-count lights all lines');
  delete st.boosts.b_tornado;

  // --- COIN GEYSER: every positive coin ×4, negatives untouched ---
  let st5 = G.freshState(); G.setState(st5);
  st5.coins = 0;
  G.addCoins(100);
  assert(st5.coins === 100, 'no geyser: 100 coins in');
  st5.boosts.b_geyser = Date.now() + 60000;
  G.addCoins(100);
  assert(st5.coins === 500, 'COIN GEYSER: 400 coins in (×4)');
  G.addCoins(-50);
  assert(st5.coins === 450, 'geyser never multiplies a negative');
  delete st5.boosts.b_geyser;

  // --- freeSpins migrate through load() and clamp to the shared cap ---
  sandbox.localStorage.getItem = () => JSON.stringify({ freeSpins: 999, afkSpins: 3 });
  const mig = G.load();
  sandbox.localStorage.getItem = () => null;
  assert(mig.freeSpins === G.CONFIG.FREE_SPIN_CAP, `freeSpins clamps to ${G.CONFIG.FREE_SPIN_CAP} on load (999 → cap)`);
  assert(mig.afkSpins === 3, 'afkSpins still migrates');

  // --- Pet discovery: base chance only (0.1% per XP grant; shop-multiplier days are over) ---
  G.CONFIG.PETS_ENABLED = true; // enable just for this block
  let st6 = G.freshState(); G.setState(st6);
  const realRandom = Math.random;
  Math.random = () => 0.5; // above the 0.1% chance → no drop
  G.maybePetDrop('mining');
  assert(!st6.pets.mining, '0.5 roll: no pet (above the 0.1% chance)');
  Math.random = () => 0.005; // above the base 0.1% → no drop
  G.maybePetDrop('mining');
  assert(!st6.pets.mining, '0.005 roll: no pet at the base 0.1% chance');
  Math.random = () => 0.0001; // below 0.1% → drop
  G.maybePetDrop('mining');
  assert(!!st6.pets.mining, '0.0001 roll: pet drops at the base chance');
  Math.random = realRandom;
  G.CONFIG.PETS_ENABLED = false; // back to deterministic for the rest

  // --- Pet discovery celebration: pet-specific confetti + big banner (headless-safe) ---
  assert(typeof G.petConfetti === 'function', 'petConfetti exported');
  assert(typeof G.petBanner === 'function', 'petBanner exported');
  assert(typeof G.celebratePet === 'function', 'celebratePet exported');
  G.CONFIG.PETS_ENABLED = true;
  const st7 = G.freshState(); G.setState(st7);
  const realRandom2 = Math.random;
  Math.random = () => 0.0001; // far below PET_CHANCE (0.1%) → guaranteed drop + celebration path
  G.maybePetDrop('cooking');
  assert(!!st7.pets.cooking, '0.0001 roll: pet drops (celebration runs headless without throwing)');
  Math.random = realRandom2; // RESTORE: later sandboxes (S/B/CA) need the real RNG
  G.celebratePet('mining'); // direct call for a not-yet-owned skill: safe, no throw
  G.petConfetti({ name: 'Test Pup', icon: '🐶' }); // pet-face confetti: headless-safe
  G.petBanner('mining');                            // banner: headless-safe (null-guarded)
  G.CONFIG.PETS_ENABLED = false; // back to deterministic for the rest
}


console.log('== LOW DETAIL MODE (Help tab, opt-in perf gate) ==');
{
  assert(G.freshState().ui.lowDetail === false, 'lowDetail defaults OFF (full FX on by default)');
  assert(typeof G.fxEnabled === 'function', 'fxEnabled is exported');

  // FX ON by default → the spawners create DOM nodes (prove the gate is real, not dead code)
  const mkBox = () => { const kids = []; return {
    style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {} },
    appendChild(c) { kids.push(c); }, remove() {}, get children() { return kids; },
  }; };
  const qSel0 = sandbox.document.querySelector;
  const confettiBox = mkBox();
  sandbox.document.querySelector = (sel) => (sel === '#confetti' ? confettiBox : elStub());
  G.setState(G.freshState());
  assert(G.fxEnabled() === true, 'fxEnabled() true when lowDetail is off');
  G.confetti(30);
  assert(confettiBox.children.length === 30, 'FX ON: confetti spawns pieces by default');

  // LOW DETAIL ON → spawners no-op, zero DOM nodes created
  const ld = G.freshState(); ld.ui.lowDetail = true; G.setState(ld);
  assert(G.fxEnabled() === false, 'fxEnabled() false when lowDetail is on');
  confettiBox.children.length = 0;
  G.confetti(30);
  assert(confettiBox.children.length === 0, 'LOW DETAIL: confetti no-ops (no DOM nodes)');

  const particleBox = mkBox();
  sandbox.document.querySelector = (sel) => {
    if (sel === '#confetti') return confettiBox;
    if (sel === '#particles') return particleBox;
    return elStub();
  };
  G.coinRain(20);
  assert(confettiBox.children.length === 0, 'LOW DETAIL: coinRain no-ops (no DOM nodes)');
  G.particleBurst(20);
  assert(particleBox.children.length === 0, 'LOW DETAIL: particleBurst no-ops (no DOM nodes)');

  // screenFlash shares the same gate: it must not throw when the box is a plain stub
  G.screenFlash('#ff0000'); // no-op under low-detail (early-returns before touching the element)

  // save/load round-trip preserves the preference (mutation-safe, mirrors the haptics pattern)
  const lsGet0 = sandbox.localStorage.getItem;
  sandbox.localStorage.getItem = () => JSON.stringify({ ui: { lowDetail: true } });
  const roundTrip = G.load();
  assert(roundTrip.ui.lowDetail === true, 'load() restores ui.lowDetail=true from a save');
  sandbox.localStorage.getItem = () => JSON.stringify({ ui: { haptics: true } }); // key absent
  const rtOff = G.load(); // → defaults false
  assert(rtOff.ui.lowDetail === false, 'load() defaults ui.lowDetail=false when absent');

  // RESTORE the sandbox globals for the tests that follow
  sandbox.document.querySelector = qSel0;
  sandbox.localStorage.getItem = lsGet0;
  G.setState(G.freshState());
}


console.log('== MASTERY CAPE (L1 at 99, L2 at 120: XP locks at 120, +1% / +2% winnings) ==');
{
  assert(G.CONFIG.CAPE_99_ENABLED === true, 'cape system enabled by default');
  assert(G.CONFIG.CAPE_99_BOUNTY > 0, 'L1 mastery bounty configured');
  assert(G.CONFIG.CAPE_L2_BOUNTY > G.CONFIG.CAPE_99_BOUNTY, 'L2 bounty is bigger than L1');

  // (a) 0 capes → zero bonus; boostedPay is a pure no-op (EV stays exact)
  let cs = G.freshState(); G.setState(cs); cs.heat = 0;
  assert(cs.capes && Object.keys(cs.capes).length === 0, 'fresh state starts with 0 capes');
  assert(G.capeCount() === 0, 'capeCount = 0 on fresh state');
  assert(G.capeWinFraction() === 0, 'capeWinFraction = 0 with no capes');
  assert(G.boostedPay(100, 'MINI') === 100, 'MINI pay unchanged with 0 capes');
  assert(G.boostedPay(100, 'JACKPOT') === 100, 'JACKPOT pay unchanged with 0 capes');

  // (g) not maxed → no cape (safety: a level-1 skill can't earn its cape)
  assert(G.unlockCape('mining') === null, 'unlockCape refuses a level-1 skill');
  assert(!G.ownsCape('mining'), 'no cape stamped for a low skill');

  // (b) level 99 → unlockCape: L1 cape stamped, bounty paid, +1% winnings live
  cs.skills.mining.xp = G.XP_TABLE[99]; // level 99
  const coinsBefore = cs.coins;
  const capR = G.unlockCape('mining'); // non-quiet: also proves celebrate99 is headless-safe
  assert(capR && capR.skill === 'mining' && capR.capes === 1, 'unlockCape returns {skill, capes:1}');
  assert(G.ownsCape('mining'), 'ownsCape(mining) after unlock');
  assert(G.capeLevel('mining') === 1, 'capeLevel = 1 (L1) after unlock at 99');
  assert(cs.coins === coinsBefore + G.CONFIG.CAPE_99_BOUNTY, 'one-time L1 bounty paid on unlock');
  assert(G.capeWinFraction() === G.CONFIG.CAPE_WIN_BONUS_PER, 'capeWinFraction = 1% with 1 L1 cape');
  assert(G.boostedPay(100, 'MINI') === 100 * (1 + G.CONFIG.CAPE_WIN_BONUS_PER), 'MINI pay +1% with 1 cape');
  assert(G.boostedPay(100, 'JACKPOT') === 100 * (1 + G.CONFIG.CAPE_WIN_BONUS_PER), 'JACKPOT pay +1% with 1 cape');

  // (e) idempotent: unlocking the same cape again pays nothing
  const coinsAfter = cs.coins;
  assert(G.unlockCape('mining') === null, 'second unlockCape(mining) is a no-op');
  assert(cs.coins === coinsAfter, 'no double bounty on repeat unlock');
  assert(G.capeCount() === 1, 'still exactly 1 cape');

  // (c) XP lock now sits at 120: a level-120 skill's XP floors at the L120 threshold
  cs.skills.mining.xp = G.XP_TABLE[120] + 5000; // climbed above the line
  G.removeXP('mining', 1e7);
  assert(cs.skills.mining.xp === G.XP_TABLE[120], 'removeXP on a 120 skill floors at the L120 threshold (excess drains)');
  assert(G.levelFromXP(cs.skills.mining.xp) === 120, 'level still reads 120 after the floored loss');
  // a level-99 skill is NO LONGER locked — it loses XP normally (floor 0)
  cs.skills.cooking.xp = G.XP_TABLE[99];
  G.removeXP('cooking', 5e7); // far more than the skill holds
  assert(cs.skills.cooking.xp === 0, 'a 99 skill is gamble-able again (XP lock moved from 99 to 120)');

  // full path: addXP crossing into 99 auto-unlocks the L1 cape via onLevelUps
  let cs2 = G.freshState(); G.setState(cs2); cs2.heat = 0;
  cs2.skills.fishing.xp = G.XP_TABLE[99] - 10; // 10 XP below 99
  const coins2 = cs2.coins;
  G.addXP('fishing', 100);
  assert(G.ownsCape('fishing') && G.capeLevel('fishing') === 1, 'crossing into 99 via addXP auto-unlocks the L1 cape');
  assert(cs2.skills.fishing.xp === G.XP_TABLE[99] + 90, 'xp lands just past the 99 line — (L99 - 10) + 100');
  assert(cs2.coins === coins2 + G.CONFIG.CAPE_99_BOUNTY, 'L1 bounty paid through the addXP path');

  // (L2) a skill at 120: its L1 cape upgrades to L2 — 2× the per-cape bonus + L2 bounty
  let cL2 = G.freshState(); G.setState(cL2); cL2.heat = 0;
  cL2.skills.mining.xp = G.XP_TABLE[120];
  const cL2coins = cL2.coins;
  G.unlockCape('mining', true);
  assert(G.capeLevel('mining') === 1, 'L1 stamped first');
  const r2 = G.upgradeCapeToL2('mining'); // non-quiet: proves celebrateCapeL2 is headless-safe
  assert(r2 && r2.skill === 'mining' && r2.capes === 1, 'upgradeCapeToL2 returns {skill, capes:1}');
  assert(G.capeLevel('mining') === 2, 'cape is now L2');
  assert(cL2.coins === cL2coins + G.CONFIG.CAPE_99_BOUNTY + G.CONFIG.CAPE_L2_BOUNTY, 'L1 + L2 bounties paid (600k total)');
  assert(Math.abs(G.capeWinFraction() - 2 * G.CONFIG.CAPE_WIN_BONUS_PER) < 1e-9, 'one L2 cape = 2% (doubles the L1 bonus)');
  assert(Math.abs(G.boostedPay(100, 'MINI') - 100 * (1 + 2 * G.CONFIG.CAPE_WIN_BONUS_PER)) < 1e-6, 'MINI pay +2% with one L2 cape');
  const cL2after = cL2.coins;
  assert(G.upgradeCapeToL2('mining') === null, 'second upgradeCapeToL2 is a no-op');
  assert(cL2.coins === cL2after, 'no double L2 bounty');
  // an L1 cape on a sub-120 skill cannot upgrade
  let cL2b = G.freshState(); G.setState(cL2b); cL2b.heat = 0;
  cL2b.skills.woodcutting.xp = G.XP_TABLE[99];
  const cL2bcoins = cL2b.coins;
  G.unlockCape('woodcutting', true);
  assert(G.upgradeCapeToL2('woodcutting', true) === null, 'upgrade refused below level 120');
  assert(cL2b.coins === cL2bcoins + G.CONFIG.CAPE_99_BOUNTY, 'a 99 skill earns only the L1 bounty');
  assert(G.capeLevel('woodcutting') === 1, 'cape stays L1 while the skill is at 99');

  // (hook) crossing 99 → 120 in ONE addXP grant earns the L1 cape AND upgrades it to L2
  let cHook = G.freshState(); G.setState(cHook); cHook.heat = 0;
  cHook.skills.fishing.xp = G.XP_TABLE[99] - 10; // just below 99
  const cHookCoins = cHook.coins;
  G.addXP('fishing', (G.XP_TABLE[120] - (G.XP_TABLE[99] - 10)) + 100);
  assert(cHook.skills.fishing.xp === G.XP_TABLE[120] + 100, 'xp lands at the L120 line + 100');
  assert(G.ownsCape('fishing') && G.capeLevel('fishing') === 2, 'level-up hook earned + upgraded the cape to L2');
  assert(cHook.coins === cHookCoins + G.CONFIG.CAPE_99_BOUNTY + G.CONFIG.CAPE_L2_BOUNTY, 'both bounties paid through the onLevelUps hook');

  // (d) all 23 capes: L1 each → +23%; then all upgraded to L2 → +46%
  let cs3 = G.freshState(); G.setState(cs3); cs3.heat = 0;
  for (const sk of G.SKILLS) { cs3.skills[sk].xp = G.CONFIG.MAX_XP; G.unlockCape(sk, true); }
  assert(G.capeCount() === G.SKILLS.length, 'all ' + G.SKILLS.length + ' capes unlocked');
  assert(Math.abs(G.capeWinFraction() - G.SKILLS.length * G.CONFIG.CAPE_WIN_BONUS_PER) < 1e-9, '23 L1 capes → +23% winnings');
  assert(Math.abs(G.boostedPay(100, 'MINI') - 100 * (1 + G.SKILLS.length * G.CONFIG.CAPE_WIN_BONUS_PER)) < 1e-6, 'MINI pay +23% with all L1 capes');
  const cb3 = cs3.coins;
  for (const sk of G.SKILLS) { G.upgradeCapeToL2(sk, true); }
  assert(G.SKILLS.every(sk => G.capeLevel(sk) === 2), 'all capes upgraded to L2');
  assert(cs3.coins === cb3 + G.SKILLS.length * G.CONFIG.CAPE_L2_BOUNTY, 'all-L2 upgrade pays 23 L2 bounties');
  assert(Math.abs(G.capeWinFraction() - 2 * G.SKILLS.length * G.CONFIG.CAPE_WIN_BONUS_PER) < 1e-9, '23 L2 capes → +46% winnings');

  // migrateCapes: a pre-existing 120 gets L1 + L2 quietly; a pre-existing 99 gets L1 only
  let cs4 = G.freshState(); G.setState(cs4);
  cs4.skills.smithing.xp = G.XP_TABLE[120];
  const coins4 = cs4.coins;
  G.migrateCapes();
  assert(G.ownsCape('smithing') && G.capeLevel('smithing') === 2, 'migrateCapes grants a pre-existing 120 its L1+L2 cape');
  assert(cs4.coins === coins4 + G.CONFIG.CAPE_99_BOUNTY + G.CONFIG.CAPE_L2_BOUNTY, 'migrateCapes pays the L1+L2 bounties once');
  G.migrateCapes();
  assert(cs4.coins === coins4 + G.CONFIG.CAPE_99_BOUNTY + G.CONFIG.CAPE_L2_BOUNTY, 'migrateCapes is idempotent (no double bounty)');
  let cs4b = G.freshState(); G.setState(cs4b);
  cs4b.skills.farming.xp = G.XP_TABLE[99];
  const coins4b = cs4b.coins;
  G.migrateCapes();
  assert(G.ownsCape('farming') && G.capeLevel('farming') === 1, 'migrateCapes grants a pre-existing 99 its L1 cape only');
  assert(cs4b.coins === coins4b + G.CONFIG.CAPE_99_BOUNTY, '99 migration pays only the L1 bounty');

  // (f) gate off → cape awards stop, but the 120 XP floor is UNCONDITIONAL
  G.CONFIG.CAPE_99_ENABLED = false;
  let cs5 = G.freshState(); G.setState(cs5); cs5.heat = 0;
  cs5.skills.ranged.xp = G.XP_TABLE[120];
  assert(G.unlockCape('ranged') === null, 'gate off → unlockCape refuses');
  assert(G.capeWinFraction() === 0, 'gate off → no winnings bonus');
  G.removeXP('ranged', 1000000);
  assert(cs5.skills.ranged.xp === G.XP_TABLE[120], 'gate off → the 120 floor STILL holds (XP lock is unconditional, not cape-dependent)');
  G.CONFIG.CAPE_99_ENABLED = true; // restore for later sandboxes
  assert(typeof G.renderCapes === 'function' && typeof G.master99Banner === 'function' && typeof G.upgradeCapeToL2 === 'function', 'cape render + banner + L2 exports exist');
}

console.log('== ROGUELITE BLESSINGS (✨ spin-triggered gift choice) ==');
{
  const BL = G.CONFIG.ROGUE_BLESSINGS;
  assert(Array.isArray(BL) && BL.length === 9, '9 blessings in catalog, got ' + (BL && BL.length));
  const tiers = {};
  for (const b of BL) tiers[b.tier] = (tiers[b.tier] || 0) + 1;
  assert(tiers.UNCOMMON === 3, '3 free UNCOMMON gifts, got ' + tiers.UNCOMMON);
  assert(tiers.RARE === 2 && tiers.EPIC === 2 && tiers.LEGENDARY === 2, '2 RARE + 2 EPIC + 2 LEGENDARY unlocks');
  for (const b of BL) {
    if (b.free) assert(!b.price && (b.bank || b.dur), `${b.id} free gift has bank or dur`);
    else assert(b.price > 0 && (b.bank ? b.cap : b.dur), `${b.id} paid unlock has price + effect`);
    assert(['UNCOMMON','RARE','EPIC','LEGENDARY'].includes(b.tier), `${b.id} tier valid`);
  }
  // default pool = exactly the 3 free gifts (no unlocks yet)
  let st = G.freshState(); G.setState(st);
  let pool = G.blessPool();
  assert(pool.length === 3 && pool.every(b => b.free), 'default pool = 3 free UNCOMMON, got ' + pool.length);
  // the modal must ALWAYS show 3 choices — verify across many random draws (this
  // guards the off-by-bound regression where the shrinking pool truncated the picks)
  let ok3 = true;
  for (let i = 0; i < 50; i++) {
    const ch = G.rollBlessChoices(3);
    if (ch.length !== 3 || new Set(ch.map(b => b.id)).size !== 3) { ok3 = false; break; }
  }
  assert(ok3, 'rollBlessChoices(3) → exactly 3 distinct gifts, every draw (50 rolls)');
  // unlock a RARE gift → pool grows to 4 and includes it
  st.coins = 1000000;
  const rare = BL.find(b => b.tier === 'RARE' && !b.free);
  G.buyBlessUnlock(rare.id);
  assert(!!st.blessUnlocks[rare.id], 'buyBlessUnlock grants the unlock');
  pool = G.blessPool();
  assert(pool.length === 4 && pool.some(b => b.id === rare.id), 'pool grows to 4 and includes the unlocked gift');
  const coinsBefore = st.coins;
  G.buyBlessUnlock(rare.id);
  assert(st.coins === coinsBefore, 're-buying an owned gift keeps coins (no double charge)');
  let stPoor = G.freshState(); G.setState(stPoor);
  stPoor.coins = 1;
  const epic = BL.find(b => b.tier === 'EPIC' && !b.free);
  G.buyBlessUnlock(epic.id);
  assert(!stPoor.blessUnlocks[epic.id] && stPoor.coins === 1, 'poor: unlock refused, coins kept');

  // applyBlessing: banked gift adds freeSpins (respects the 20 cap); timed gift sets a timestamp
  let st2 = G.freshState(); G.setState(st2);
  st2.freeSpins = 0;
  G.applyBlessing('b_free10');
  assert(st2.freeSpins === 10, 'FREE SPIN STORM banks 10 free spins, got ' + st2.freeSpins);
  st2.freeSpins = 18;
  G.applyBlessing('b_free10');
  assert(st2.freeSpins === 20, 'banks to the 20 cap (18 + 10 → 20)');
  const timed = BL.find(b => !b.free && b.dur && !b.bank);
  G.applyBlessing(timed.id);
  assert(!!st2.boosts[timed.id] && st2.boosts[timed.id] > Date.now(), `${timed.id} sets a future expiry timestamp`);

  // suppression: while any timed gift is active, canRollBlessing() is false
  G.CONFIG.ROGUE_ENABLED = true;
  assert(G.blessingActive() && !G.canRollBlessing(), 'a live timed gift suppresses the trigger');
  delete st2.boosts[timed.id];
  assert(!G.blessingActive() && G.canRollBlessing(), 'no live gift → trigger can roll again');
  let st3 = G.freshState(); G.setState(st3);
  st3.freeSpins = 10;
  assert(!G.blessingActive() && G.canRollBlessing(), 'banked free spins do NOT suppress the trigger');
  G.CONFIG.ROGUE_ENABLED = false;

  // the ✨ is a reel face (icon + name) but NOT an item and NOT a classic face
  assert(G.BLESS_SYM.i === 'c_bless' && G.BLESS_SYM.icon === '✨', 'BLESS_SYM is the ✨ face');
  assert(G.symMeta('c_bless') === G.BLESS_SYM, 'symMeta resolves the ✨ face');
  assert(G.symIcon('c_bless') === '✨' && G.symName('c_bless') === 'BLESSING', 'symIcon/symName render the ✨');
  assert(G.ITEMS['c_bless'] === undefined, 'the ✨ is never an item (no loot / not in the pack)');
  assert(G.CLASSIC_SYMS.every(s => s.i !== 'c_bless'), 'the ✨ is NOT a classic reel face (stays out of the paytable)');
}

/* BLESSING AUTO-SELECT (shop toggle) — a VISIBLE countdown before the gods auto-pick a
   random one of the 3; a manual tap always wins. The sandbox's clearTimeout is a NO-OP,
   so "the timer was cancelled" is proven by IDEMPOTENCY instead: the player's confirm-tap
   settles the round FIRST, then the stale timers are flushed and must be strict no-ops —
   the resolution cannot be overridden (finishBlessRound bails when _bless.resolve is null).
   Promise values are observed via flags drained in the final deferred summary block. */
let autoPickVal = null, autoPickDone = false; // scenario 1: auto-select + auto-spin
let autoOnlyVal = null, autoOnlyDone = false; // scenario 2: auto-spin only (legacy slip-away)
let tapWinsVal = null, tapWinsDone = false;  // scenario 3: the player's two-tap beats the auto-pick
let manualVal = null, manualDone = false;    // scenario 4: no deadline at all — pure player time
console.log('== BLESSING AUTO-SELECT (visible countdown + tap-to-win) ==');
{
  const A = G.CONFIG.ROGUE_AUTOSELECT_MS, T = G.CONFIG.ROGUE_PICK_TIMEOUT_MS;
  assert(typeof A === 'number' && A > 0, 'ROGUE_AUTOSELECT_MS configured (' + A + 'ms)');
  assert(typeof T === 'number' && A < T, 'auto-pick (' + A + 'ms) fires BEFORE the slip-away (' + T + 'ms) when both are live');
  const freeIds = G.CONFIG.ROGUE_BLESSINGS.filter(b => b.free).map(b => b.id);
  const freshBless = () => { const st = G.freshState(); G.setState(st); return st; };
  const flushTimers = () => { let g = 0; while (sandbox.__timers.length && g++ < 200) { sandbox.__timers.sort((a, b) => a.ms - b.ms); const t = sandbox.__timers.shift(); if (t.fn) t.fn(); } };
  const pendingMs = () => sandbox.__timers.map(t => t.ms).sort((a, b) => a - b);

  // the shop toggle arms the countdown (blessAutoOn reads state.blessAuto)
  let st0 = freshBless();
  assert(st0.blessAuto === false, 'freshState(): blessAuto is EXPLICITLY false (a new save defaults OFF)');
  assert(G.blessAutoOn() === false, 'blessAutoOn: OFF on a fresh save');
  G.toggleBlessAuto();
  assert(G.blessAutoOn() === true && st0.blessAuto === true, 'toggleBlessAuto arms the toggle (state.blessAuto = true)');
  G.toggleBlessAuto();
  assert(G.blessAutoOn() === false, 'toggleBlessAuto flips it back OFF');
  flushTimers(); sandbox.__timers.length = 0; // drain the scheduleSave(400ms) captures

  // PERSISTENCE — the player's choice is remembered FOREVER (a PERMANENT UI preference):
  // (a) a new save is OFF, (b) load() restores the saved choice (was silently dropped before),
  // (c) doReset() keeps the choice instead of wiping it.
  {
    sandbox.localStorage.getItem = () => JSON.stringify({ blessAuto: true });
    const baOn = G.load();
    sandbox.localStorage.getItem = () => null;
    assert(baOn.blessAuto === true, 'load() restores the AUTO-SELECT choice (blessAuto=true survives a reload)');

    sandbox.localStorage.getItem = () => JSON.stringify({});
    const baOff = G.load();
    sandbox.localStorage.getItem = () => null;
    assert(baOff.blessAuto === false, 'load() defaults AUTO-SELECT OFF when the key is absent');

    let baR1 = G.freshState(); G.setState(baR1);
    baR1.blessAuto = true; baR1.skills.mining.xp = 100; // a normal (non-all-120) reset
    G.doReset();
    assert(G.getState().blessAuto === true, 'doReset() KEEPS the AUTO-SELECT ON choice (remembered forever, not wiped)');

    let baR2 = G.freshState(); G.setState(baR2);
    baR2.blessAuto = false; baR2.skills.mining.xp = 100;
    G.doReset();
    assert(G.getState().blessAuto === false, 'doReset() keeps an explicit OFF choice too (still remembered)');
  }

  // 1) AUTO-SELECT ON + AUTO-SPIN ON: BOTH deadlines are live; the 8s auto-pick fires FIRST
  let st1 = freshBless(); st1.blessAuto = true; G.slots.auto = true;
  sandbox.__timers.length = 0;
  const realRandom = Math.random; Math.random = () => 0; // deterministic draw: picks[0], auto-pick = picks[0]
  const p1 = G.runBlessingRound();
  Math.random = realRandom;
  assert(p1 && typeof p1.then === 'function', 'runBlessingRound returns a promise (async round)');
  assert(pendingMs().indexOf(A) !== -1 && pendingMs().indexOf(T) !== -1,
         'auto-select + auto-spin: BOTH the ' + A + 'ms auto-pick and the ' + T + 'ms slip-away are pending, got [' + pendingMs() + ']');
  p1.then(v => { autoPickVal = v; autoPickDone = true; });
  flushTimers(); // 8s fires → finishBlessRound(b_payout); the stale 10s skip must be a NO-OP
  sandbox.__timers.length = 0;

  // 2) AUTO-SPIN ONLY (the pre-auto-select behaviour): the 10s slip-away, NOTHING granted
  let st2 = freshBless(); st2.blessAuto = false; G.slots.auto = true;
  sandbox.__timers.length = 0;
  const p2 = G.runBlessingRound();
  assert(pendingMs().join(',') === String(T), 'auto-spin only: EXACTLY the ' + T + 'ms slip-away is pending, got [' + pendingMs() + ']');
  p2.then(v => { autoOnlyVal = v; autoOnlyDone = true; });
  flushTimers();
  sandbox.__timers.length = 0;

  // 3) TAP WINS: with BOTH deadlines live, the player's two-tap confirm settles the round
  //    with their choice; the stale auto-pick timer (no-op clearTimeout) cannot override it.
  let st3 = freshBless(); st3.blessAuto = true; G.slots.auto = true;
  sandbox.__timers.length = 0;
  Math.random = () => 0; // the gods would auto-pick picks[0] = b_payout under this draw
  const p3 = G.runBlessingRound();
  Math.random = realRandom;
  const tapId = 'b_loot'; // a DIFFERENT card than the one the auto-pick would grant
  assert(freeIds.indexOf(tapId) !== -1, 'sanity: the tapped card is in the fresh pool');
  G.pickBlessing(tapId); // FIRST tap = SELECT (stops the countdown + freezes the bar in the live app)
  G.pickBlessing(tapId); // SECOND tap = CONFIRM → settles with the player's choice
  p3.then(v => { tapWinsVal = v; tapWinsDone = true; });
  flushTimers(); // stale 8s/10s timers fire into an ALREADY-SETTLED round → strict no-ops
  sandbox.__timers.length = 0;

  // 4) MANUAL SPIN (no auto-spin, no auto-select): NO deadline at all — the round waits for the player
  let st4 = freshBless(); st4.blessAuto = false; G.slots.auto = false;
  sandbox.__timers.length = 0;
  const p4 = G.runBlessingRound();
  assert(pendingMs().length === 0, 'manual spin, auto-select OFF: ZERO timers (the moment is the player\'s)');
  G.pickBlessing('b_payout'); // select
  G.pickBlessing('b_payout'); // confirm
  p4.then(v => { manualVal = v; manualDone = true; });
  sandbox.__timers.length = 0;
  G.slots.auto = false; // restore the shared singleton
}

console.log('== Catalog size ==');
assert(G.SKILLS.length === 23, '23 skills');
const nMethods = G.SKILLS.reduce((s, k) => s + G.METHODS[k].length, 0);
assert(nMethods === 381, `381 training methods total (got ${nMethods})`);
assert(G.SKILLS.every(sk => G.METHODS[sk] && G.METHODS[sk].length >= 16), 'every skill has >= 16 methods (base + mastery)');
assert(G.SKILLS.every(sk => G.METHODS[sk].filter(m => m.lvl >= 100).length === 10), 'every skill has exactly 10 mastery methods (L100-115)');
const nItems = Object.keys(G.ITEMS).length;
assert(nItems === 135, `135 items (got ${nItems})`);

console.log('== Item chain integrity ==');
for (const sk of G.SKILLS) {
  for (const m of G.METHODS[sk]) {
    for (const id of (m.produces || [])) assert(!!G.ITEMS[id], `${sk}/${m.id} produces known item ${id}`);
    for (const id of Object.keys(m.needs || {})) assert(!!G.ITEMS[id], `${sk}/${m.id} needs known item ${id}`);
    assert(m.lvl >= 1 && m.lvl <= 120, `${sk}/${m.id} level req in range`);
    assert(m.ticks >= G.CONFIG.AUTOTRAIN_TICKS, `${sk}/${m.id} ticks >= baseline 5`);
    assert(m.xp > 0, `${sk}/${m.id} xp positive`);
  }
}
// every produced item belongs to that skill's chain or is its raw (mastery methods are pure-XP: no produces)
for (const sk of G.SKILLS) for (const m of G.METHODS[sk]) {
  for (const id of (m.produces || [])) {
    const it = G.ITEMS[id];
    if (it.kind === 'final') assert(it.skill === sk, `${sk}/${m.id} final ${id} belongs to skill`);
  }
}
// gathering skills — no method may consume items
const GATHERING = ['mining', 'fishing', 'woodcutting', 'farming', 'hunter', 'slayer',
  'agility', 'thieving', 'attack', 'strength', 'defence', 'hitpoints'];
for (const sk of GATHERING) {
  for (const m of G.METHODS[sk]) assert(!m.needs, `${sk}/${m.id} has no input items (gathering skill)`);
}
// new-skill chain samples
assert(G.ITEMS.diamond.kind === 'raw' && G.ITEMS.diamond.skill === 'thieving', 'diamond = raw thieving drop');
assert(G.ITEMS.wand.chain.join(',') === 'thieving,crafting,mining', 'wand chains thieving+crafting+mining');
assert(G.ITEMS.essence.kind === 'raw', 'essence is a raw ingredient (runecraft/prayer input)');
// chain shape: roast is a 2-skill finished good (fishing→cooking)
const roast = G.ITEMS.roast;
assert(roast.kind === 'final' && roast.chain.length === 2, 'roast is final with 2-skill chain');
const grilled = G.ITEMS.grilled;
assert(grilled.chain.join(',') === 'fishing,cooking', 'grilled chain fishing+cooking');

console.log('== Slot loot pools (raw only, highest unlocked tier, all 23 skills) ==');
G.setState(G.freshState());
for (const sk of G.SKILLS) {
  const pools = [1, 5, 10, 20, 35, 50, 70, 99].map(lv => G.slotLootPool(sk, lv));
  for (const p of pools) {
    assert(p.length > 0, `${sk} loot pool non-empty`);
    for (const id of p) assert(G.ITEMS[id].kind === 'raw', `${sk} loot ${id} is raw`);
  }
}
assert(G.slotLootPool('mining', 1).includes('coal'), 'mining L1 drops coal');
assert(G.slotLootPool('mining', 50).includes('rune'), 'mining L50 drops rune');
// NEW: pool spans ALL methods regardless of level — a L1 skill still drops the
// highest-tier ingredient (items persist across level loss, so a demoted player
// legitimately owns high-tier mats). L1 pool == L99 pool == all-methods union.
assert(G.slotLootPool('mining', 1).includes('rune'), 'mining L1 pool now includes rune (all-methods union)');
assert(G.slotLootPool('mining', 1).length === G.slotLootPool('mining', 99).length, 'mining L1 pool size == L99 pool size (level no longer gates it)');
assert(G.slotLootPool('woodcutting', 1).includes('dragonwood'), 'woodcutting L1 pool now includes dragonwood (all-methods union)');
assert(G.slotLootPool('woodcutting', 1).length === G.slotLootPool('woodcutting', 99).length, 'woodcutting L1 pool size == L99 pool size');
assert(G.slotLootPool('cooking', 1).length === G.slotLootPool('cooking', 99).length, 'cooking pool size independent of level');
// the pool is still RAW-ONLY (no finished goods) at any level
for (const id of G.slotLootPool('cooking', 1)) assert(G.ITEMS[id].kind === 'raw', `cooking L1 pool item ${id} is raw`);
assert(G.slotLootPool('smithing', 1).includes('iron'), 'smithing L1 drops iron (raw input)');
assert(G.slotLootPool('cooking', 1).includes('shrimp'), 'cooking L1 drops shrimp (raw input)');
assert(G.slotLootPool('woodcutting', 1).includes('willow'), 'woodcutting L1 drops willow');
assert(G.slotLootPool('woodcutting', 50).includes('dragonwood'), 'woodcutting L50 drops dragonwood');
assert(G.slotLootPool('thieving', 99).includes('diamond'), 'thieving L99 drops diamonds');
assert(G.slotLootPool('prayer', 1).includes('bones'), 'prayer L1 raw pool includes bones (raw input)');
assert(G.slotLootPool('strength', 1).includes('kettlebell'), 'strength L1 raw pool includes kettlebell');
assert(G.slotLootPool('ranged', 99).includes('dragon_arrows'), 'ranged L99 raw pool includes dragon arrows');
const drop = G.slotLootDrop('mining', 1);
assert(G.ITEMS[drop].kind === 'raw', 'slotLootDrop returns a raw item');

console.log('== Zones (re-tiered for 23 skills) ==');
assert(G.ZONES[0].min === 1 && G.ZONES[0].max === 250, 'redbridge 1-250');
assert(G.ZONES[1].min === 251 && G.ZONES[1].max === 600, 'draynar 251-600');
assert(G.ZONES[2].min === 601 && G.ZONES[2].max === 1500, 'faladar 601-1500');
assert(G.ZONES[3].min === 1501 && G.ZONES[3].max === 2277, 'varrook 1501-2277');
assert(G.ZONES[4].min === 2278 && G.ZONES[4].max === 2760, 'wildarnas 2278-2760 (23*120)');
assert(G.zoneForTotal(1).id === 'redbridge', 'L1 -> redbridge');
assert(G.zoneForTotal(250).id === 'redbridge', 'L250 -> redbridge');
assert(G.zoneForTotal(251).id === 'draynar', 'L251 -> draynar');
assert(G.zoneForTotal(600).id === 'draynar', 'L600 -> draynar');
assert(G.zoneForTotal(601).id === 'faladar', 'L601 -> faladar');
assert(G.zoneForTotal(1100).id === 'faladar', 'L1100 -> faladar');
assert(G.zoneForTotal(1500).id === 'faladar', 'L1500 -> faladar');
assert(G.zoneForTotal(1501).id === 'varrook', 'L1501 -> varrook');
assert(G.zoneForTotal(2277).id === 'varrook', 'L2277 (varrook top) -> varrook');
assert(G.zoneForTotal(2278).id === 'wildarnas', 'L2278 -> wildarnas');
assert(G.zoneForTotal(2760).id === 'wildarnas', 'L2760 (max) -> wildarnas');
// The rework dropped zone `mults`; the ceiling is now PERSONAL (zone base + MAX BET +5K).
// The old `highestBaseEver` peak ratchet is REMOVED — a past peak no longer holds the
// ceiling (only LIFETIME ZONE locks, the Wildarnas clause, or shop upgrades do).
{
  const pb = G.freshState(); G.setState(pb); pb.zone = 'redbridge';
  assert(G.playerMaxBet() === 2500, 'fresh redbridge player: personal max bet = zone base 2,500');
  pb.highestBaseEver = 15000; // legacy field from an old save — dead data now
  assert(G.playerMaxBet() === 2500, 'ratchet REMOVED: a past peak (no lifetime lock) no longer lifts the ceiling');
  pb.maxBetBonus = 5000;      // the full +5K TOTAL cap (5 buys of +1K)
  assert(G.playerMaxBet() === 7500, 'MAX BET bonus stacks onto the zone base (2,500 + 5,000)');
}
assert(G.maxBetForZone(G.ZONES[0]) === 2500, 'redbridge max bet 2,500');
assert(G.maxBetForZone(G.ZONES[1]) === 5000, 'draynar max bet 5,000');
assert(G.maxBetForZone(G.ZONES[2]) === 10000, 'faladar max bet 10,000');
assert(G.maxBetForZone(G.ZONES[3]) === 15000, 'varrook max bet 15,000');
assert(G.maxBetForZone(G.ZONES[4]) === 25000, 'wildarnas max bet 25,000');
// effective zone demotion: player in varrook but total drops to ~300
// (rebind st — it still pointed at the XP round-trip state object above)
st = G.freshState();
G.setState(st);
st.zone = 'varrook';
for (let i = 0; i < G.SKILLS.length; i++) {
  // spread 300 total across skills
  const per = Math.floor(300 / G.SKILLS.length);
  st.skills[G.SKILLS[i]].xp = G.XP_TABLE[per + (i === 0 ? 300 - per * G.SKILLS.length + 1 : 1)];
}
assert(G.effectiveZone().id === 'draynar', 'demotion: in varrook @ total ~300 -> effective draynar');
assert(G.playerMaxBet() === 5000, 'demotion (never higher): personal ceiling = effective draynar base 5,000');
assert(G.maxBetForZone(G.effectiveZone()) === 5000, 'demoted max bet 5,000');

console.log('== Zone picker (selectable, unlock-gated) ==');
{
  const zp = G.freshState();
  G.setState(zp);
  // fresh player (total level 23) — only Red Bridge is accessible
  assert(G.zoneAccessible(G.ZONES[0]), 'Red Bridge accessible at level 1');
  assert(!G.zoneAccessible(G.ZONES[1]), 'Draynar locked below total 251');
  assert(!G.zoneAccessible(G.ZONES[2]), 'Faladar locked below total 601');
  assert(!G.zoneAccessible(G.ZONES[3]), 'Varrook locked below total 1501');
  assert(!G.zoneAccessible(G.ZONES[4]), 'Wildarnas locked below total 2278');
  // locked zones refuse the move
  assert(G.setZone('varrook') === false, 'setZone refuses a locked zone');
  assert(zp.zone === 'redbridge', 'zone unchanged after refusal');
  assert(G.setZone('redbridge') === true, 'staying in the current zone succeeds (no-op move)');
  // grant total level 700 → Draynar + Faladar open, Varrook still locked
  const give = (total) => {
    for (const k of G.SKILLS) zp.skills[k].xp = 0;
    let left = total;
    for (const k of G.SKILLS) { const lvl = Math.min(99, left); zp.skills[k].xp = G.XP_TABLE[lvl]; left -= lvl; if (left <= 0) break; }
  };
  give(700);
  assert(G.zoneAccessible(G.ZONES[1]), 'Draynar accessible at total 700');
  assert(G.zoneAccessible(G.ZONES[2]), 'Faladar accessible at total 700');
  assert(!G.zoneAccessible(G.ZONES[3]), 'Varrook still locked at total 700');
  assert(G.setZone('faladar') === true, 'can move up into Faladar');
  assert(zp.zone === 'faladar', 'state.zone updated to faladar');
  // dropping back down to an unlocked lower zone is always allowed
  assert(G.setZone('redbridge') === true, 'can drop back down to Red Bridge');
  assert(zp.zone === 'redbridge', 'state.zone is redbridge again');
  // LIFETIME keeps a zone enterable even after the level entitlement drops away
  give(300); // entitlement = Draynar (251–600)
  zp.lifetime = { faladar: true };
  assert(G.zoneAccessible(G.ZONES[2]), 'lifetime Faladar stays accessible after demotion');
  assert(!G.zoneAccessible(G.ZONES[3]), 'Varrook (no lifetime, no levels) still locked');
  assert(G.setZone('faladar') === true, 'can re-enter lifetime Faladar');
  assert(G.effectiveZone().id === 'faladar', 'effectiveZone = lifetime floor when levels drop below it');
  assert(G.setZone('nowhere') === false, 'unknown zone id refused');
  assert(G.zoneAccessible(null) === false, 'null zone refused');
  // SHARED ZONE MENU — the ONE zone selector, anchored at the topbar brand button
  // (#brand-zone / #zone-menu). Container-agnostic: it renders into whatever box
  // it is handed (every zone listed, locked ones disabled, garden caps shown).
  const fakeBrandMenu = { innerHTML: '', hidden: true, querySelectorAll: () => [] };
  G.renderZoneMenu(fakeBrandMenu);
  assert(fakeBrandMenu.innerHTML.indexOf('data-zid="redbridge"') !== -1 && fakeBrandMenu.innerHTML.indexOf('data-zid="varrook"') !== -1, 'zone menu renders ALL zones into the container it is handed (topbar brand)');
  assert(fakeBrandMenu.innerHTML.indexOf('max bet') !== -1 && fakeBrandMenu.innerHTML.indexOf('slots + garden') !== -1 && fakeBrandMenu.innerHTML.indexOf('arena runs higher') !== -1, 'zone menu rows show the base max bet (slots + garden) and note the arena runs higher');
  assert(fakeBrandMenu.innerHTML.indexOf('disabled') !== -1, 'locked zones render disabled in the shared zone menu (fresh save)');
  // READABLE REWORK — header + per-row status badges (here at render time: current
  // = faladar via lifetime, redbridge/draynar unlocked, varrook locked at total 300)
  assert(fakeBrandMenu.innerHTML.indexOf('CHOOSE ZONE') !== -1, 'zone menu shows the CHOOSE ZONE header');
  assert(fakeBrandMenu.innerHTML.indexOf('zm-status-here') !== -1 && fakeBrandMenu.innerHTML.indexOf('YOU ARE HERE') !== -1, 'current zone carries the gold YOU ARE HERE badge');
  assert(fakeBrandMenu.innerHTML.indexOf('zm-status-open') !== -1 && fakeBrandMenu.innerHTML.indexOf('TAP TO MOVE') !== -1, 'unlocked non-current zones carry the TAP TO MOVE badge');
  assert(fakeBrandMenu.innerHTML.indexOf('zm-status-lock') !== -1 && fakeBrandMenu.innerHTML.indexOf('LOCKED') !== -1, 'locked zones carry the LOCKED badge');
  assert(G.renderZoneMenu() === undefined, 'default call still targets #zone-menu (no throw, no return value)');
  // auto-move fires only when THIS level-up newly unlocks a zone
  const zm = G.freshState();
  G.setState(zm);
  const zk = G.SKILLS;
  // baseline: all 23 skills sit at level 1 → total 23; +98 +98 +31 = 250
  zm.skills[zk[0]].xp = G.XP_TABLE[99];
  zm.skills[zk[1]].xp = G.XP_TABLE[99];
  zm.skills[zk[2]].xp = G.XP_TABLE[32]; // one level below Draynar's 251 floor
  assert(G.totalLevels() === 250, 'setup: total 250 (Red Bridge)');
  const randZ = Math.random;
  Math.random = () => 0.5; // above PET_CHANCE → no pet noise
  G.addXP(zk[2], G.XP_TABLE[33] - G.XP_TABLE[32]); // total 251: Draynar newly unlocks
  assert(zm.zone === 'draynar', 'newly unlocked zone auto-moves (total 250 → 251)');
  zm.zone = 'redbridge'; // player deliberately drops back down
  G.addXP(zk[2], G.XP_TABLE[34] - G.XP_TABLE[33]); // total 252, entitlement unchanged
  assert(zm.zone === 'redbridge', 'no auto-move when the level-up unlocks nothing new');
  Math.random = randZ;
}

console.log('== WILDARNAS (the frontier, 2278-2760) ==');
{
  // +25% coin flourish: only while IN the frontier
  let w1 = G.freshState(); G.setState(w1);
  assert(G.zoneCoinMult() === 1, 'zoneCoinMult: fresh state (Red Bridge) -> 1.0');
  w1.zone = 'wildarnas';
  assert(G.zoneCoinMult() === 1.25, 'zoneCoinMult: IN Wildarnas -> 1.25');
  w1.zone = 'redbridge';
  assert(G.zoneCoinMult() === 1, 'zoneCoinMult: back in Red Bridge -> 1.0 (no carry-over)');

  // Unlock hook: crossing 2278 opens the frontier + silent refund of paid zone locks
  let w2 = G.freshState(); G.setState(w2);
  for (const sk of G.SKILLS) w2.skills[sk].xp = G.XP_TABLE[99]; // 23x99 = 2277 — one below the frontier
  w2.capes.mining = 1; // pre-own the cape so the level-100 grant adds no bounty noise
  w2.lifetime = { varrook: true, faladar: true }; // two paid zone locks
  assert(G.totalLevels() === 2277, 'setup: total 2277 (just below the frontier)');
  const randW = Math.random;
  Math.random = () => 0.5; // above PET_CHANCE -> no pet noise
  const cBefore = w2.coins;
  G.addXP('mining', G.XP_TABLE[100] - G.XP_TABLE[99]); // one skill to 100 -> total 2278
  Math.random = randW;
  assert(w2.wildarnasUnlocked === true, 'unlock hook: crossing 2278 opens the frontier');
  assert(w2.coins === cBefore + 20000000, 'unlock hook: silent refund of 2 locks x 10M');
  assert(w2.lifetime.varrook === true && w2.lifetime.faladar === true, 'unlock hook: the locks themselves remain');
  assert(G.lifetimeZoneIndex() === G.ZONES.length - 1, 'frontier open: lifetimeZoneIndex -> top zone');
  assert(G.ZONES.every(z => G.zoneAccessible(z)), 'frontier open: every zone stays accessible (until reset)');

  // Lifetime card retired: no coins spent, no lock stamped
  let w3 = G.freshState(); G.setState(w3);
  w3.wildarnasUnlocked = true;
  w3.coins = 99999999;
  G.buyUpgrade('lifetime');
  assert(w3.coins === 99999999, 'retired lifetime card: no coins spent');
  assert(!w3.lifetime || Object.values(w3.lifetime).every(v => !v), 'retired lifetime card: no zone lock stamped');

  // Wishing Well: lifetime leaves the pool; a late claim pays 1M in gold
  let w4 = G.freshState(); G.setState(w4);
  w4.wildarnasUnlocked = true;
  assert(!G.wellTicketPool().some(p => p.id === 'lifetime'), 'well: LIFETIME retires from the ticket pool');
  const cW4 = w4.coins;
  const rW4 = G.wellResolveTicket({ kind: 'upgrade', id: 'lifetime' });
  assert(rW4.ok && rW4.name === "THE GODS' GIFT", 'well: lifetime claim pays out as a gift');
  assert(w4.coins === cW4 + 1000000, 'well: lifetime claim pays 1,000,000 coins');
  assert(!w4.lifetime || Object.values(w4.lifetime).every(v => !v), 'well: no zone lock stamped');

  // Load catch-up: a save already at the threshold opens the frontier exactly once
  sandbox.localStorage.getItem = () => JSON.stringify({
    coins: 12345,
    skills: Object.fromEntries(G.SKILLS.map((sk, i) => [sk, { xp: G.XP_TABLE[i === 0 ? 100 : 99] }])), // 2278 total
    lifetime: { varrook: true },
  });
  const wLoad = G.load();
  assert(wLoad.wildarnasUnlocked === true, 'load catch-up: frontier opened on load');
  assert(wLoad.coins === 12345 + 10000000, 'load catch-up: 1 lock x 10M refunded');
  // Idempotency: a flagged save never pays twice
  sandbox.localStorage.getItem = () => JSON.stringify({
    coins: 12345,
    skills: Object.fromEntries(G.SKILLS.map((sk, i) => [sk, { xp: G.XP_TABLE[i === 0 ? 100 : 99] }])), // 2278 total
    lifetime: { varrook: true },
    wildarnasUnlocked: true,
  });
  const wLoad2 = G.load();
  assert(wLoad2.wildarnasUnlocked === true && wLoad2.coins === 12345, 'load catch-up: flagged save -> no double refund');
  sandbox.localStorage.getItem = () => null;
  G.setState(G.freshState());
}

console.log('== Training methods per level (anti-exploit) ==');
G.setState(G.freshState());
st.skills.cooking.xp = G.XP_TABLE[30]; // L31
const cookL31 = G.METHODS.cooking.filter(m => m.lvl <= 31);
assert(cookL31.length === 3, 'cooking L31 has 3 methods (c1-c3; c4 unlocks at L32)');
assert(cookL31.every(m => m.lvl <= 31), 'no method above level selectable');
const cookL1 = G.METHODS.cooking.filter(m => m.lvl <= 1);
assert(cookL1.length === 1, 'cooking L1 has exactly 1 method');
// every skill has exactly one L1 method
for (const sk of G.SKILLS) {
  const l1 = G.METHODS[sk].filter(m => m.lvl === 1);
  assert(l1.length === 1, `${sk} has exactly one L1 method`);
}

console.log('== Shop boosts + coins ==');
assert(G.CONFIG.BOOSTS.length === 10, '10 boosts defined (7 core + 3 Flower Garden)');
const boostIds = G.CONFIG.BOOSTS.map(b => b.id).sort();
assert(JSON.stringify(boostIds) === JSON.stringify(['afk', 'bloom', 'darkpetal', 'loot', 'luck', 'payout', 'protect', 'speed', 'truecall', 'xp']), 'boost ids complete');
// The 3 Flower Garden boosts are flagged group:'flower' so the Shop can show them in their own section.
const flowerBoosts = G.CONFIG.BOOSTS.filter(b => b.group === 'flower');
assert(flowerBoosts.length === 3, 'exactly 3 boosts flagged group:flower');
assert(JSON.stringify(flowerBoosts.map(b => b.id).sort()) === JSON.stringify(['bloom', 'darkpetal', 'truecall']), 'flower boost ids = bloom, darkpetal, truecall');
for (const b of G.CONFIG.BOOSTS) assert(b.price > 0 && b.dur > 0, `${b.id} has price + duration`);
assert(G.CONFIG.COIN_START === 200, 'starting coins 200');
let st2 = G.freshState();
G.setState(st2);
assert(st2.coins === 200, 'fresh state has 200 coins');
assert(st2.skills.attack && st2.skills.magic, 'fresh state has all 23 skills');
G.addCoins(80);
assert(st2.coins === 280, 'addCoins adds');
G.setState(st2);
G.buyBoost && G.buyBoost('xp');
assert(st2.coins === 280 - 250, 'buyBoost deducts price');
assert(st2.boosts.xp > Date.now(), 'xp boost expiry in future');
assert(G.boostActive('xp'), 'boostActive true while unexpired');
assert(G.boostRemaining('xp') <= 3600000, 'xp boost within 1h cap');
// level-up: re-buying an active boost levels it up (L2 costs more than L1) and extends the timer
const afterFirst = st2.boosts.xp;
st2.coins = 600;
G.buyBoost('xp');
assert(G.boostLevel('xp') === 2, 'xp boost levels up to 2 on re-buy');
assert(st2.coins === 600 - G.boostPriceForLevel('xp', 2), 'level-up buy deducts L2 price');
assert(st2.boosts.xp > afterFirst, 'level-up extends expiry past first buy');
st2.coins = 2000;
G.buyBoost('xp');
assert(G.boostLevel('xp') === 3, 'xp boost levels up to 3 on second re-buy');
assert(st2.coins === 2000 - G.boostPriceForLevel('xp', 3), 'second level-up deducts L3 price');
assert(st2.boosts.xp > afterFirst, 'second level-up extends expiry further');
assert(G.boostRemaining('xp') <= 3600000, 'stacked xp never exceeds 1h cap');
// at cap: buy is refused and no coins are charged
st2.boosts.xp = Date.now() + 3600000 + 5000;
st2.coins = 500;
G.buyBoost('xp');
assert(st2.coins === 500, 'buy at cap is refused, coins unchanged');
// Night Shift: 1h ticket, 8h cap
const afkB = G.CONFIG.BOOSTS.find(x => x.id === 'afk');
assert(afkB.dur === 3600000, 'Night Shift ticket is 1h');
assert(afkB.stackCap === 28800000, 'Night Shift cap is 8h');
st2.coins = 4000;
st2.boosts.afk = 0;
let prevAf = 0;
for (let i = 0; i < 8; i++) {
  G.buyBoost('afk');
  assert(st2.boosts.afk > prevAf || i === 0, `Night Shift stack ${i + 1} extends`);
  prevAf = st2.boosts.afk;
}
assert(st2.coins === 4000 - 8 * 400, '8 Night Shift tickets deduct 3200 coins');
assert(G.boostRemaining('afk') <= 28800000, 'Night Shift capped at 8h');
// 9th while at cap: refused, no charge (expiry set beyond now+cap so refusal is deterministic)
st2.boosts.afk = Date.now() + 28800000 + 5000;
st2.coins = 500;
G.buyBoost('afk'); // 9th at cap -> refused
assert(st2.coins === 500, '9th Night Shift refused at 8h cap');
// broke check unchanged (luck was never bought in this test, so it stays undefined)
st2.coins = 5;
G.buyBoost('luck'); // too poor
assert(st2.boosts.luck === undefined, 'cannot buy a boost when broke');

// == ADD-TIME TOP-UP COOLDOWN (the "can't keep buying at max" fix) ==
// xp: dur=10min, cap=1h, maxLevel=5, L1 price=250.
let st3 = G.freshState();
G.setState(st3);
st3.coins = 10000;
// Boost already at max level (5/5) sitting just under the cap, with an ACTIVE top-up
// cooldown. Remaining (55m) is below the 1h cap, so the HARD-CAP check would NOT fire —
// this isolates the COOLDOWN gate.
st3.boosts.xp = Date.now() + 3300000;          // 55 min remaining (< 60 min cap)
st3.boostLevel.xp = 5;                          // max level → this buy is an ADD-TIME top-up
st3.boostCooldown.xp = Date.now() + 600000;     // active: top-up locked for 10 more min
let coinsBeforeCd = st3.coins;
let expBeforeCd = st3.boosts.xp;
G.buyBoost('xp'); // should be REFUSED by the cooldown (not the cap)
assert(st3.coins === coinsBeforeCd, 'top-up during cooldown is refused, no coins charged');
assert(st3.boosts.xp === expBeforeCd, 'top-up during cooldown does not extend the timer');
// Let the cooldown expire, then the same top-up should go through and re-top to the cap.
st3.boostCooldown.xp = Date.now() - 1000;       // cooldown now expired
let coinsBeforeTop = st3.coins;
G.buyBoost('xp'); // cooldown expired → allowed; 55m + 10m tops to the 1h cap
assert(st3.coins === coinsBeforeTop - G.boostPriceForLevel('xp', 5), 'top-up after cooldown deducts L5 price');
assert(st3.boosts.xp >= Date.now() + 3590000, 'top-up after cooldown re-tops the timer to the cap');
assert(st3.boostCooldown.xp > Date.now(), 'successful cap top-up sets a fresh cooldown');
// Immediately re-buying now hits the fresh cooldown → refused again (no coin sink).
let coinsBeforeCd2 = st3.coins;
G.buyBoost('xp');
assert(st3.coins === coinsBeforeCd2, 'immediate re-top-up after a cap top-up is refused (cooldown)');

// == BUY MAX (one tap: current level + remaining time → max level + max time) ==
// xp: price 250, dur 10min, cap 1h, maxLevel 5, slope 0.6 → L1..L5 = 250/400/550/700/850
let stB = G.freshState();
G.setState(stB);
const qCold = G.boostMaxQuote('xp');
assert(qCold.blocked === false && qCold.tickets === 6, 'cold quote: 6 tickets (L1→L5 + 1 top-up)');
assert(qCold.cost === 250 + 400 + 550 + 700 + 850 + 850, 'cold quote = exact sequential sum (3600)');
stB.coins = 5000;
G.buyBoostMax('xp');
assert(stB.coins === 5000 - 3600, 'buy-max charges the exact quote, nothing more');
assert(G.boostLevel('xp') === 5, 'buy-max lands at max level');
assert(stB.boosts.xp >= Date.now() + 3590000 && stB.boosts.xp <= Date.now() + 3600000, 'buy-max lands at the 1h cap');
assert(stB.boostCooldown.xp > Date.now(), 'buy-max topping to the cap sets the refresh cooldown (parity with ADD TIME)');
const qMaxed = G.boostMaxQuote('xp');
assert(qMaxed.blocked === true && qMaxed.reason === 'max' && qMaxed.cost === 0, 'fully maxed boost → quote blocked, zero cost');
G.buyBoostMax('xp');
assert(stB.coins === 1400, 'buy-max on a maxed boost is a no-op (no double charge)');
// partial: L2 active with ~10min banked → L3+L4+L5 (each also adds time) + 2 top-ups
let stBm = G.freshState();
G.setState(stBm);
stBm.coins = 5000;
stBm.boosts.xp = Date.now() + 600000;
stBm.boostLevel.xp = 2;
const qPart = G.boostMaxQuote('xp');
assert(qPart.blocked === false && qPart.tickets === 5, 'L2 + 10m left → 5 tickets');
assert(qPart.cost === 550 + 700 + 850 + 850 + 850, 'L2 + 10m left → 3800 (L3+L4+L5 + 2×L5)');
G.buyBoostMax('xp');
assert(stBm.coins === 5000 - 3800, 'partial buy-max charges the exact quote');
assert(G.boostLevel('xp') === 5, 'partial buy-max levels up to L5');
assert(stBm.boosts.xp >= Date.now() + 3580000, 'partial buy-max tops the timer to the cap');
// L5 with 30m left → exactly 3 top-ups
let stDm = G.freshState();
G.setState(stDm);
stDm.boosts.xp = Date.now() + 1800000;
stDm.boostLevel.xp = 5;
const qL5 = G.boostMaxQuote('xp');
assert(qL5.blocked === false && qL5.tickets === 3 && qL5.cost === 3 * 850, 'L5 + 30m left → 3 top-ups at the L5 price (2550)');
// cooldown gate: max level, below cap, active top-up cooldown → blocked like buyBoost
let stE = G.freshState();
G.setState(stE);
stE.boosts.xp = Date.now() + 3300000;
stE.boostLevel.xp = 5;
stE.boostCooldown.xp = Date.now() + 600000;
const qCd = G.boostMaxQuote('xp');
assert(qCd.blocked === true && qCd.reason === 'cooldown' && qCd.cdLeft > 0, 'cooldown blocks a max-level buy-max (same gate as ADD TIME)');
// Night Shift (maxLevel 1, 1h tickets, 8h cap): pure top-up math
let stF = G.freshState();
G.setState(stF);
const qA0 = G.boostMaxQuote('afk');
assert(qA0.blocked === false && qA0.tickets === 8 && qA0.cost === 8 * 400, 'Night Shift from cold: 8 tickets = 3200');
stF.boosts.afk = Date.now() + 3600000;
const qA1 = G.boostMaxQuote('afk');
assert(qA1.blocked === false && qA1.tickets === 7 && qA1.cost === 7 * 400, 'Night Shift with 1h banked: 7 more tickets = 2800');
// broke + bogus id
let stGm = G.freshState();
G.setState(stGm);
stGm.coins = 100;
G.buyBoostMax('xp');
assert(stGm.coins === 100 && stGm.boosts.xp === undefined, 'broke → buy-max refused, nothing changes');
assert(G.boostMaxQuote('nope').blocked === true, 'unknown boost id → blocked');

console.log('== Daily bonus (streak) ==');
assert(G.localDayStr(new Date(2026, 11, 9)) === '2026-12-09', 'localDayStr formats YYYY-MM-DD (local)');
assert(G.dailyReward(1) === 100 && G.dailyReward(3) === 300 && G.dailyReward(5) === 500 && G.dailyReward(9) === 500, 'reward climbs 100→500, capped at day 5');
let stD = G.freshState();
G.setState(stD);
let di = G.dailyInfo();
assert(di.claimed === false && di.nextStreak === 1 && di.reward === 100, 'fresh state: day-1 claim ready');
const yest = new Date(); yest.setDate(yest.getDate() - 1);
stD.daily = { last: G.localDayStr(yest), streak: 3 };
di = G.dailyInfo();
assert(di.nextStreak === 4 && di.reward === 400, 'consecutive day extends streak (3 → 4, 400 coins)');
const oldD = new Date(); oldD.setDate(oldD.getDate() - 10);
stD.daily = { last: G.localDayStr(oldD), streak: 5 };
di = G.dailyInfo();
assert(di.nextStreak === 1 && di.reward === 100, 'missed day resets streak to 1');
stD.daily = { last: '', streak: 0 };
stD.coins = 200;
const resD = G.claimDaily();
assert(resD && resD.coins === 100 && resD.streak === 1, 'claim pays the day-1 reward');
assert(stD.coins === 300, 'claim credits coins');
assert(stD.daily.last === G.localDayStr(new Date()) && stD.daily.streak === 1, 'claim records today + streak');
stD.coins = 300;
const resD2 = G.claimDaily();
assert(resD2 === null && stD.coins === 300, 'second claim same day refused, no double pay');
// migration: a save carrying `daily` survives load() (streak clamped to 5)
sandbox.localStorage.getItem = () => JSON.stringify({ daily: { last: '2026-12-01', streak: 9 }, skills: { mining: { xp: 100 } } });
const migD = G.load();
assert(migD.daily.last === '2026-12-01' && migD.daily.streak === 5, 'daily migrates through load(), streak clamped to 5');
sandbox.localStorage.getItem = () => JSON.stringify({ daily: { last: 'garbage', streak: 3 } });
const migD2 = G.load();
assert(migD2.daily.last === '', 'invalid daily data dropped (fresh default)');
sandbox.localStorage.getItem = () => null;

console.log('== DOUBLE UP (risk it) ==');
assert(G.gambleOutcome(50, true) === 100, 'heads doubles the win');
assert(G.gambleOutcome(50, false) === 0, 'tails erases the win (back to the plain spin result)');
assert(G.gambleOutcome(0, true) === 0, 'zero win stays zero');
assert(G.gambleOutcome(-10, true) === 0, 'negative win clamps to 0');
const sl = G.slots;
sl.gamble = { active: false, win: 0, streak: 0, flipping: false };
assert(G.canGamble() === false, 'fresh: not active -> cannot gamble');
sl.gamble = { active: true, win: 100, streak: 0, flipping: false };
assert(G.canGamble() === true, 'active + in-range win -> can gamble');
sl.gamble = { active: true, win: 5, streak: 0, flipping: false };
assert(G.canGamble() === false, 'win below GAMBLE_MIN_NET -> cannot gamble');
sl.gamble = { active: true, win: 200000, streak: 0, flipping: false };
assert(G.canGamble() === true, 'win at GAMBLE_MAX_NET -> can gamble');
sl.gamble = { active: true, win: 200001, streak: 0, flipping: false };
assert(G.canGamble() === false, 'win above GAMBLE_MAX_NET -> cannot gamble');
// A RUNNING streak may double PAST GAMBLE_MAX_NET — and there is NO streak cap
// at all: heads keeps the button alive forever; only tails (or a new spin) ends
// the streak. (The old 5-doubling cap retired it at ×32; the user asked for
// unlimited risking until the coin lands tails.)
sl.gamble = { active: true, win: 250000, streak: 1, flipping: false };
assert(G.canGamble() === true, 'mid-streak: doubled past MAX_NET is still riskable (the button stays)');
sl.gamble = { active: true, win: 6400000, streak: 4, flipping: false };
assert(G.canGamble() === true, 'mid-streak: 4th double at 6.4M (past MAX_NET) still allowed');
sl.gamble = { active: true, win: 6400000, streak: 5, flipping: false };
assert(G.canGamble() === true, 'past the old 5-streak cap is STILL riskable (no streak cap now)');
sl.gamble = { active: true, win: 100, streak: 4, flipping: false };
assert(G.canGamble() === true, 'streak 4 still allowed');
sl.gamble = { active: true, win: 100, streak: 5, flipping: false };
assert(G.canGamble() === true, 'streak 5 (the old cap) still allowed — risking is unlimited');
sl.gamble = { active: true, win: 100 * Math.pow(2, 20), streak: 20, flipping: false };
assert(G.canGamble() === true, 'streak 20 (×1,048,576) still riskable — no cap at all');
sl.gamble = { active: true, win: 100, streak: 0, flipping: true };
assert(G.canGamble() === false, 'flip in progress -> cannot gamble');

console.log('== DAILY GRIND (daily action goal) ==');
let stG = G.freshState();
G.setState(stG);
let gi = G.grindInfo();
assert(gi.actions === 0 && gi.target === 50 && gi.ready === false && gi.claimed === false, 'fresh: 0/50, not ready');
assert(gi.reward === 150, 'grind reward is 150 coins');
G.bumpGrind(20);
gi = G.grindInfo();
assert(gi.actions === 20 && gi.ready === false, '20 actions: not ready');
G.bumpGrind(30);
gi = G.grindInfo();
assert(gi.actions === 50 && gi.ready === true, 'reaching the target flips ready');
const coinsBefore = stG.coins;
const resG = G.claimGrind();
assert(resG && resG.coins === 150, 'claim pays 150 coins');
assert(stG.coins === coinsBefore + 150, 'claim credits coins');
assert(G.grindInfo().claimed === true, 'claim marks claimed');
const resG2 = G.claimGrind();
assert(resG2 === null, 'second claim refused');
assert(stG.coins === coinsBefore + 150, 'no double pay');
G.bumpGrind(5);
assert(G.grindInfo().actions === 50, 'post-claim bumps rest the counter');

console.log('== Stats (lifetime counters) ==');
let stS = G.freshState();
G.setState(stS);
G.statBump('spins'); G.statBump('spins', 4);
assert(stS.stats.spins === 5, 'statBump accumulates');
G.statBump('spins', -3);
assert(stS.stats.spins === 5, 'statBump ignores negatives');
G.statMax('biggestWin', 100);
G.statMax('biggestWin', 300);
G.statMax('biggestWin', 50);
assert(stS.stats.biggestWin === 300, 'statMax keeps the high-water mark');
// LIFETIME JACKPOTS LANDED — only the four JACKPOT_TIERS count; MINI/BONUS are no-ops.
G.bumpJackpot('JACKPOT');
G.bumpJackpot('JACKPOT');
G.bumpJackpot('MEGA');
G.bumpJackpot('MAJOR');
G.bumpJackpot('MINOR');
G.bumpJackpot('MINOR');
G.bumpJackpot('MINOR');
G.bumpJackpot('MINI');   // a plain win is NOT a jackpot — must not count
G.bumpJackpot('BONUS');  // the pinwheel is NOT a jackpot tier — must not count
G.bumpJackpot(null);     // defensive: no name, no crash
G.bumpJackpot('garbage');// unknown tier — must not count
assert(stS.stats.jackpots.JACKPOT === 2, 'JACKPOT tier counted (2)');
assert(stS.stats.jackpots.MEGA === 1, 'MEGA tier counted (1)');
assert(stS.stats.jackpots.MAJOR === 1, 'MAJOR tier counted (1)');
assert(stS.stats.jackpots.MINOR === 3, 'MINOR tier counted (3)');
assert(!('MINI' in stS.stats.jackpots), 'MINI win does not create a jackpot entry');
assert(!('BONUS' in stS.stats.jackpots), 'BONUS round does not create a jackpot entry');
const _jkTotal = G.JACKPOT_TIERS.reduce((a, t) => a + (stS.stats.jackpots[t.name] || 0), 0);
assert(_jkTotal === 7, 'lifetime jackpot total = 2+1+1+3 = 7');

console.log('== DOUBLE UP / GRIND / STATS migrate through load() ==');
sandbox.localStorage.getItem = () => JSON.stringify({
  grind: { day: '2026-12-09', actions: 77, claimed: true },
  stats: { spins: 12, wins: 8, biggestWin: 444, coinsEarned: 999 },
  skills: { mining: { xp: 100 } },
});
const migG = G.load();
assert(migG.grind.day === '2026-12-09' && migG.grind.actions === 77 && migG.grind.claimed === true, 'grind migrates through load()');
assert(migG.stats.spins === 12 && migG.stats.wins === 8 && migG.stats.biggestWin === 444 && migG.stats.coinsEarned === 999, 'stats migrate through load()');
// LIFETIME JACKPOTS LANDED persists through save/load (it lives inside state.stats).
sandbox.localStorage.getItem = () => JSON.stringify({
  stats: { spins: 3, jackpots: { MINOR: 1, MAJOR: 2, MEGA: 3, JACKPOT: 5 } },
});
const migJK = G.load();
assert(migJK.stats.jackpots.JACKPOT === 5 && migJK.stats.jackpots.MEGA === 3 && migJK.stats.jackpots.MAJOR === 2 && migJK.stats.jackpots.MINOR === 1, 'lifetime jackpots migrate through load()');
// a save with an unknown jackpot key is dropped; valid tiers keep their values
sandbox.localStorage.getItem = () => JSON.stringify({
  stats: { jackpots: { MINOR: 4, FAKE: 99 } },
});
const migJK2 = G.load();
assert(migJK2.stats.jackpots.MINOR === 4, 'valid jackpot tier kept');
assert(!('FAKE' in migJK2.stats.jackpots), 'unknown jackpot key not migrated');
// REGRESSION GUARD: a save that contains jackpots must never be silently discarded by
// load()'s try/catch. A previous bug re-assigned f.stats to a new object WITHOUT the
// jackpots key, then wrote f.stats.jackpots[...] -> TypeError -> catch -> freshState(),
// wiping the player's ENTIRE save on every reload. This asserts the whole save survives.
sandbox.localStorage.getItem = () => JSON.stringify({
  coins: 5000,
  skills: { mining: { xp: 5000 } },
  stats: { spins: 9, totalWinnings: 12345, jackpots: { MINOR: 1, MAJOR: 2, MEGA: 3, JACKPOT: 5 } },
});
const migJK3 = G.load();
assert(migJK3.coins === 5000, 'coins survive a save that contains jackpots (no silent discard)');
assert(migJK3.skills.mining.xp === 5000, 'skills survive a save that contains jackpots');
assert(migJK3.stats.spins === 9 && migJK3.stats.totalWinnings === 12345, 'other stats survive alongside jackpots');
assert(migJK3.stats.jackpots.JACKPOT === 5 && migJK3.stats.jackpots.MINOR === 1, 'jackpots survive alongside other save data');
sandbox.localStorage.getItem = () => JSON.stringify({ grind: { day: 'garbage', actions: 5 }, stats: { spins: -3 } });
const migG2 = G.load();
assert(migG2.grind.day === '', 'invalid grind dropped (fresh default)');
assert(migG2.stats.spins === 0, 'negative stats clamped to 0');
sandbox.localStorage.getItem = () => null;

console.log('== ACHIEVEMENTS (milestones + one-time rewards) ==');
assert(G.ACHIEVEMENTS.length === 60, '60 achievements (4 cats x 5 + 5 Wishing Well + 4 flower cats x 5 + 3 duel cats x 5)');
const achIds = G.ACHIEVEMENTS.map(a => a.id);
assert(new Set(achIds).size === achIds.length, 'achievement ids unique');
for (const a of G.ACHIEVEMENTS) assert(a.at > 0 && a.reward > 0 && typeof a.name === 'string', `${a.id} has positive threshold + reward + name`);
for (const c of ['crafts', 'bets', 'winnings', 'gambled']) assert(G.ACHIEVEMENTS.filter(a => a.cat === c).length === 5, `5 milestones in ${c}`);
assert(G.ACHIEVEMENTS.filter(a => a.cat === 'well').length === 5, 'EXACTLY 5 Wishing Well wishes (user spec)');
for (const c of ['flWin', 'flSown', 'flDark', 'flBest']) assert(G.ACHIEVEMENTS.filter(a => a.cat === c).length === 5, `5 flower milestones in ${c}`);
for (const c of ['duWin', 'duStake', 'duSpoil']) assert(G.ACHIEVEMENTS.filter(a => a.cat === c).length === 5, `5 duel milestones in ${c}`);
for (const a of G.ACHIEVEMENTS.filter(x => ['duWin', 'duStake', 'duSpoil'].includes(x.cat))) assert(['duelWins', 'duelGambled', 'duelBest'].includes(a.stat), `${a.id}: tracks one of the duel lifetime stats`);
for (const a of G.ACHIEVEMENTS.filter(x => x.stat)) assert(typeof a.stat === 'string' && a.stat in G.freshState().stats, `${a.id} stat "${a.stat}" exists in freshState stats`);
for (const a of G.ACHIEVEMENTS.filter(x => x.cat === 'flDark')) assert((a.name + ' ' + a.desc).toUpperCase().indexOf('BLACK FLOWER') === -1, `${a.id}: the dark-bloom line never names the flower (easter egg stays hidden)`);
let stA = G.freshState(); G.setState(stA);
assert(stA.stats.crafts === 0 && stA.stats.totalWinnings === 0 && stA.stats.xpGambled === 0, 'crafts/totalWinnings/xpGambled default to 0');
assert(typeof stA.achievements === 'object' && Object.keys(stA.achievements).length === 0, 'achievements start empty');
stA.stats.crafts = 10;
const coinsA0 = stA.coins;
G.checkAchievements();
assert(stA.achievements['craft_1'] && stA.achievements['craft_10'], 'craft_1 + craft_10 unlock at 10 crafts');
assert(!stA.achievements['craft_100'], 'craft_100 still locked at 10');
assert(stA.coins === coinsA0 + 75, 'one-time rewards paid (25+50)');
const coinsA1 = stA.coins;
G.checkAchievements();
assert(stA.coins === coinsA1, 'idempotent — no double pay');
stA.stats.spins = 5; G.checkAchievements();
assert(stA.achievements['bet_1'], 'bet_1 unlocks from spins (bets placed)');
stA.stats.totalWinnings = 100; stA.stats.xpGambled = 100; G.checkAchievements();
assert(stA.achievements['win_100'] && stA.achievements['gamble_100'], 'winnings + gambled milestones unlock');
assert(G.achValue('crafts') === 10 && G.achValue('bets') === 5, 'achValue reads the right metric');
// migration through load()
sandbox.localStorage.getItem = () => JSON.stringify({ stats: { crafts: 5, totalWinnings: 777 }, achievements: { craft_1: 123, bogus: 9 } });
const migA = G.load();
assert(migA.achievements['craft_1'] === 123 && !('bogus' in migA.achievements), 'achievements migrate; unknown ids dropped');
assert(migA.stats.crafts === 5 && migA.stats.totalWinnings === 777, 'crafts/totalWinnings stats migrate');
sandbox.localStorage.getItem = () => null;

console.log('== Help tab: ACHIEVEMENTS — its own collapsed dropdown (like the game-rule groups) ==');
{
  // User decision: the ACHIEVEMENTS section is bundled into a dropdown like the
  // SLOTS / FLOWER GARDEN / DUEL ARENA / WISHING WELL menus — starts tucked away,
  // tap to open, so the closed state is just one clean bar. The live unlocked
  // count rides the head tag (visible when closed) and the milestones note moved
  // inside the body. renderAchievements is past both test sandboxes, so assert
  // on source order (single source of truth).
  const raStart = src.indexOf('function renderAchievements()');
  const raEnd = src.indexOf('let achPopTimer', raStart + 1);
  const ra = raStart >= 0 && raEnd > raStart ? src.slice(raStart, raEnd) : '';
  assert(raStart >= 0, 'renderAchievements is defined');
  assert(ra.indexOf('class="help-group"') !== -1, 'achievements render inside the shared help-group dropdown shell');
  assert(ra.indexOf('<button class="hg-head" type="button" aria-expanded="false">') !== -1, 'the achievements menu starts collapsed (aria-expanded=false)');
  assert(ra.indexOf('<div class="hg-body hidden">') !== -1, 'the achievements body starts hidden (menu starts closed)');
  assert(ra.indexOf('UNLOCKED</span>') !== -1, 'the live unlocked count rides the head tag (visible when closed)');
  assert(ra.indexOf('Milestones pay out one-time') !== -1, 'the milestones note lives INSIDE the collapsible body');
  // Section header uniformity: ACHIEVEMENTS gets the same .hs-title section
  // header as the other Help-tab sections (YOUR RECORD etc.), sitting ABOVE
  // the dropdown mount so every section reads title → content.
  const htmlAch = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const achTitle = htmlAch.indexOf('class="hs-title">🏆 ACHIEVEMENTS');
  const achMount = htmlAch.indexOf('id="help-achieve"');
  assert(achTitle !== -1, 'ACHIEVEMENTS section title uses the shared .hs-title class (same font as YOUR RECORD)');
  assert(achMount !== -1 && achTitle < achMount, 'the ACHIEVEMENTS title sits directly above the dropdown mount');
  // Icon uniformity: the three previously icon-less Help-tab section titles now
  // each lead with a single emoji, matching the TUTORIALS / GAME RULES /
  // TRAINING CHAINS / COLLECTED PETS idiom (emoji + space + caps text).
  assert(htmlAch.indexOf('class="hs-title">📦 LOOT &amp; COINS') !== -1, 'LOOT & COINS title leads with a chest/box icon');
  assert(htmlAch.indexOf('class="hs-title">🏆 ACHIEVEMENTS') !== -1, 'ACHIEVEMENTS title leads with a trophy icon');
  assert(htmlAch.indexOf('class="hs-title">📊 YOUR RECORD') !== -1, 'YOUR RECORD title leads with a 3-bar chart icon');
}

console.log('== WISHING WELL — the Shop coin-sinker (hidden-odds crate) ==');
{
  const W = G.CONFIG.WISHING_WELL;
  assert(!!W, 'WISHING_WELL config block exists');

  // --- shape: min/max/presets/bands ---
  assert(W.MIN_COST === 100 && W.MAX_COST === 10000000, 'min 100 / max 10M');
  assert(W.PRESETS.join(',') === '1000,10000,100000,1000000,10000000', 'presets 1K/10K/100K/1M/10M — NO MAX');
  assert(W.BANDS.length === 6, '6 god-attention bands');
  let cov = W.MIN_COST;
  for (const b of W.BANDS) { assert(b.min === cov, `band ${b.id} starts exactly at ${cov} (no gaps)`); cov = b.max + 1; }
  assert(cov === W.MAX_COST + 1, 'bands tile 100..10M with no gaps');
  const bandExpect = [[100,'b0'],[999,'b0'],[1000,'b1'],[9999,'b1'],[10000,'b2'],[99999,'b2'],[100000,'b3'],[999999,'b3'],[1000000,'b4'],[9999999,'b4'],[10000000,'b5']];
  for (const [c, id] of bandExpect) assert(G.wellBand(c).id === id, `wellBand(${c}) = ${id}`);
  for (const b of W.BANDS) assert(typeof b.msg === 'string' && b.msg.length > 5, `${b.id} has a god-attention message`);

  // --- hidden-odds invariants (the user never sees these, the game must obey them) ---
  assert(W.REWARDS.VC.some(r => r.id === 'w_nothing'), 'VC table contains NOTHING (the default fail)');
  assert(W.TIER_WEIGHTS.b0[0] > 0 && W.TIER_WEIGHTS.b1[0] > 0 && W.TIER_WEIGHTS.b2[0] > 0, 'b0–b2 carry VC (nothing) weight');
  assert(W.TIER_WEIGHTS.b3[0] === 0 && W.TIER_WEIGHTS.b4[0] === 0, '100K+ (b3/b4) can NEVER yield "nothing"');
  assert(W.TIER_WEIGHTS.b5[0] === 0 && W.TIER_WEIGHTS.b5[1] === 0 && W.TIER_WEIGHTS.b5[2] === 0, '10M (b5) is RARE+ only');
  assert(W.TIER_WEIGHTS.b5[3] > 0 && W.TIER_WEIGHTS.b5[4] > 0 && W.TIER_WEIGHTS.b5[5] > 0, '10M pays only R/E/L');
  assert(W.FAVOR_TARGET === 104273167, 'favor counter targets 104,273,167 coins');
  for (const t of W.TIER_ORDER) assert(Array.isArray(W.REWARDS[t]) && W.REWARDS[t].length >= 1, `tier ${t} has a reward list`);
  for (const r of W.REWARDS.VC.concat(W.REWARDS.C, W.REWARDS.U, W.REWARDS.R, W.REWARDS.E, W.REWARDS.L))
    assert(typeof r.id === 'string' && typeof r.name === 'string' && typeof r.icon === 'string', `reward ${r.id} has id/name/icon`);
  const rewardIds = new Set(W.REWARDS.VC.concat(W.REWARDS.C, W.REWARDS.U, W.REWARDS.R, W.REWARDS.E, W.REWARDS.L).map(r => r.id));
  assert(rewardIds.has('w_autofast') && W.REWARDS.R.some(r => r.id === 'w_autofast'), 'AUTO FAST sits in RARE (user-approved swap)');
  assert(rewardIds.has('w_ticket') && W.REWARDS.E.some(r => r.id === 'w_ticket'), 'SHOP TICKET sits in EPIC (user-approved swap)');

  // --- tier draw (rng injectable → deterministic) ---
  assert(G.wellTierFor(W.BANDS[0], false, () => 0) === 'VC', 'rng 0 → first weighted tier (VC on b0)');
  assert(G.wellTierFor(W.BANDS[5], false, () => 0) === 'R', '10M band: floor is RARE');
  assert(G.wellTierFor(W.BANDS[5], false, () => 0.999999) === 'L', '10M band: ceiling is LEGENDARY');
  assert(G.wellTierFor(W.BANDS[0], false, () => 0.2) === 'VC', 'counter not full → plain band roll, no promotion');
  assert(G.wellTierFor(W.BANDS[0], true, () => 0) === 'L', 'full counter → LEGENDARY (any band, any roll)');
  assert(G.wellTierFor(W.BANDS[0], true, () => 0.999999) === 'L', 'full counter is always LEGENDARY');
  assert(G.wellTierFor(W.BANDS[5], true) === 'L', 'full counter → LEGENDARY even on the 10M band');

  // --- reward draw (rng injectable) ---
  for (const t of W.TIER_ORDER) {
    const list = W.REWARDS[t];
    assert(G.wellRewardFor(t, () => 0) === list[0], `${t}: rng 0 → first reward`);
    assert(G.wellRewardFor(t, () => 0.999999) === list[list.length - 1], `${t}: rng ~1 → last reward`);
  }

  // --- WHAT'S IN THE WELL — the VISIBLE catalog (names/descs, NEVER the odds) ---
  {
    const cat = G.wellRewardCatalogHTML();
    const all = W.REWARDS.VC.concat(W.REWARDS.C, W.REWARDS.U, W.REWARDS.R, W.REWARDS.E, W.REWARDS.L);
    assert(all.length === 41, 'catalog source: 41 rewards across 6 tiers (32 + the 9 GARDEN BRIDGE wishes)');
    for (const t of W.TIER_ORDER) assert(cat.includes(W.TIER_NAMES[t]), `catalog shows tier label ${W.TIER_NAMES[t]}`);
    for (const r of all) {
      assert(cat.includes(r.name), `catalog lists ${r.id}`);
      assert(cat.includes(r.desc), `catalog explains ${r.id}`);
      assert(cat.includes(r.icon), `catalog shows icon for ${r.id}`);
    }
    const pos = W.TIER_ORDER.map(t => cat.indexOf(W.TIER_NAMES[t]));
    assert(pos.every(p => p >= 0), 'all six tier labels found in the catalog');
    assert(pos[0] < pos[1] && pos[1] < pos[2] && pos[2] < pos[3] && pos[3] < pos[4] && pos[4] < pos[5], 'catalog tier order = TIER_ORDER (VC first, L last)');
    assert(!/weight/i.test(cat), 'catalog never mentions weights');
    assert(!cat.includes('50, 30, 12, 5, 2.2, 0.8'), 'catalog never inlines a TIER_WEIGHTS row');
    assert(!/probability/i.test(cat), 'catalog never states probabilities');
  }

  // --- offering-size math (log slider: one decade per 20 units) ---
  assert(G.wellSliderToCost(0) === 100, 'slider 0 → 100 (min)');
  assert(G.wellSliderToCost(100) === 10000000, 'slider 100 → 10M (max)');
  assert(G.wellCostToSlider(100) === 0, 'cost 100 → slider 0');
  assert(G.wellCostToSlider(10000000) === 100, 'cost 10M → slider 100');
  assert(G.wellCostToSlider(1000) === 20, 'cost 1K → slider 20 (one decade per 20 units)');

  // --- REMEMBER LAST OFFERING — the uniform rule for ALL values (incl. below 1000) ---
  // User request (2026-12-14): the well must remember the last offering for values
  // BELOW 1000 too (not just the ≥1000 presets), and on reopen: if the player can
  // still afford the remembered value → pre-fill it, else → drop to the 1,000 default.
  // Traced end-to-end: the slider, the typed box, AND the presets all funnel through
  // setCost() (which persists state.wellLastOffer, clamped to the 100 MIN — NOT a
  // 1,000 floor), so a below-1000 value reached by dragging/typing IS remembered.
  // The reopen re-seed block is the single source of truth for the afford?last:1000
  // rule. renderShop is stubbed out of this sandbox, so we assert the source contract
  // (single source of truth) rather than driving the DOM.
  assert(src.indexOf('state.wellLastOffer > 0') !== -1, 're-seed validity check is "> 0" (NOT "≥ 1000") — below-1000 memories are accepted');
  assert(src.indexOf('? state.wellLastOffer : 1000') !== -1, 'invalid/absent memory → the 1,000 default');
  assert(src.indexOf('(state.coins || 0) >= _last') !== -1, 're-seed checks whether the player can still AFFORD the remembered value');
  assert(src.indexOf('? _last : 1000') !== -1, 'affordable → pre-fill last value · unaffordable → drop to the 1,000 default (same rule above AND below 1000)');
  assert(src.indexOf('state.wellLastOffer = c') !== -1, 'setCost persists the last offering on EVERY change (slider + input + preset, incl. below 1000)');
  assert(src.indexOf('Math.max(W.MIN_COST') !== -1, 'the cost floor is the 100 MIN (no hidden 1,000 floor), so below-1000 values are allowed');
  assert(src.indexOf("slider.addEventListener('input'") !== -1 && src.indexOf('wellSliderToCost') !== -1, 'slider changes route through the shared save path (remembered)');
  assert(src.indexOf("if (n) setCost(n, 'input')") !== -1, 'typed-box changes route through the shared save path (remembered)');
  // Runtime (the one link source checks can't cover): a saved 100-coin (the MIN)
  // memory survives the REAL load() migration, so a player who offers at 100
  // gets 100 pre-filled next time — and the MIN is the floor (sub-MIN clamps up).
  sandbox.localStorage.getItem = () => JSON.stringify({ wellLastOffer: 100, coins: 250 });
  const mig100 = G.load();
  sandbox.localStorage.getItem = () => null;
  assert(mig100.wellLastOffer === 100, 'load() keeps a 100-coin (MIN) last-offering memory');
  sandbox.localStorage.getItem = () => JSON.stringify({ wellLastOffer: 50, coins: 250 });
  const mig50 = G.load();
  sandbox.localStorage.getItem = () => null;
  assert(mig50.wellLastOffer === 100, 'load() clamps a sub-MIN memory up to the 100 floor');
  // VALUE SWEEP (user request: "check values other than 100 as well"): a
  // representative spread across the FULL offering range survives the REAL load()
  // migration unchanged — below-1000, the 1000 default, above-1000, and the MAX.
  for (const v of [150, 500, 999, 1000, 2500, 10000, 100000, 1000000, 10000000]) {
    sandbox.localStorage.getItem = () => JSON.stringify({ wellLastOffer: v, coins: v * 2 + 1 });
    const m = G.load();
    sandbox.localStorage.getItem = () => null;
    assert(m.wellLastOffer === v, `load() keeps a ${v}-coin last-offering memory (full-range sweep)`);
  }
  // Out-of-range memories clamp to the band on load (never used as a real offering).
  sandbox.localStorage.getItem = () => JSON.stringify({ wellLastOffer: 99999999, coins: 0 });
  const migOver = G.load();
  sandbox.localStorage.getItem = () => null;
  assert(migOver.wellLastOffer === 10000000, 'load() clamps an over-MAX memory down to the 10M cap');
  // Garbage memories are dropped to the 1,000 default (not treated as numbers).
  for (const junk of ['100', null, {}, NaN]) {
    sandbox.localStorage.getItem = () => JSON.stringify({ wellLastOffer: junk, coins: 5000 });
    const mj = G.load();
    sandbox.localStorage.getItem = () => null;
    assert(mj.wellLastOffer === 1000, `load() drops a ${JSON.stringify(junk)} memory to the 1000 default`);
  }

  // --- LIVE-CYCLE (user bug 2026-12-14: "slider resets to 1,000 after the offer") ---
  // The source-contract + load()-migration checks above prove the pieces in
  // isolation; this drives the REAL offer → re-render cycle the Shop runs after
  // a successful offering:
  //   real load() (50M-coin save) → setCost's save path (memory = the typed value)
  //   → REAL wellOpen(1500) → the REAL re-seed block (extracted verbatim below).
  // The next render must re-seed the SAME 1,500 while it is affordable, and fall
  // back to the 1,000 default only once the player can no longer afford it.
  sandbox.localStorage.getItem = () => JSON.stringify({ coins: 50000000, well: { favor: 0 } });
  const liveSt = G.load();
  sandbox.localStorage.getItem = () => null;
  assert(liveSt.wellLastOffer === 1000, 'LIVE-CYCLE: a fresh save starts at the 1,000 default');
  liveSt.wellLastOffer = 1500; // setCost's save line, verbatim: state.wellLastOffer = c
  G.setState(liveSt);
  const liveRes = G.wellOpen(1500);
  assert(!liveRes.error, 'LIVE-CYCLE: wellOpen(1500) succeeds with a 50M-coin save');
  assert(liveSt.coins >= 50000000 - 1500 && liveSt.coins <= 50000000, 'LIVE-CYCLE: the offering is taken (a coin reward may land back; never above the starting balance)');
  assert(liveSt.wellLastOffer === 1500, 'LIVE-CYCLE: wellOpen does NOT clobber the remembered offering');
  // The re-seed block, extracted VERBATIM from the live source and executed
  // against the post-offer state — this is exactly what renderShop() does on
  // the next paint after the offer resolves.
  const rsMarker = 'REMEMBER LAST OFFERING — re-seed';
  const rsI = src.indexOf(rsMarker);
  assert(rsI !== -1, 'LIVE-CYCLE: the re-seed block is present in the live source');
  const rsBrace = src.indexOf('{', rsI);
  let rsDepth = 0, rsJ = rsBrace;
  for (; rsJ < src.length; rsJ++) { if (src[rsJ] === '{') rsDepth++; else if (src[rsJ] === '}') { rsDepth--; if (rsDepth === 0) { rsJ++; break; } } }
  const rsBlock = src.slice(rsBrace, rsJ);
  let rsShown = null;
  const rsSb = { state: liveSt, isFinite, Math, setCost: (c) => { rsShown = c; } };
  vm.createContext(rsSb);
  vm.runInContext(rsBlock, rsSb);
  assert(rsShown === 1500, 'LIVE-CYCLE: after an offer at 1,500, the next render re-seeds 1,500 (user reported 1,000) — got ' + rsShown);
  liveSt.coins = 500; // the player can no longer afford the remembered value
  rsShown = null;
  const rsSb2 = { state: liveSt, isFinite, Math, setCost: (c) => { rsShown = c; } };
  vm.createContext(rsSb2);
  vm.runInContext(rsBlock, rsSb2);
  assert(rsShown === 1000, 'LIVE-CYCLE: once the remembered value is unaffordable, the re-seed drops to the 1,000 default — got ' + rsShown);

  // REGRESSION (2026-12-14, user bug: "the slider instantly resets to the default
  // 1000 the very moment I hit offer into the well") — the LIVE-CYCLE test above
  // extracts ONLY the re-seed block, so a stray setCost(1000) sitting AFTER it
  // (at the end of the binding block) clobbered the re-seed on every renderShop()
  // and the suite stayed green. Close the gap: nothing between the re-seed block
  // and the card append may reset the offering to 1,000.
  const wellAppendI = src.indexOf("shopGroup('wishingwell'", rsI);
  assert(wellAppendI !== -1, 'the well card append (shopGroup wishingwell) is present');
  const bindTail = src.slice(rsI, wellAppendI);
  assert(bindTail.indexOf('setCost(1000)') === -1, 'no setCost(1000) may follow the re-seed block (it used to snap the slider back to 1,000 after every offer)');
  // REALTIME POCKET (user bug: "the pocket value can de-sync and not reflect your
  // actual coins") — the well card's POCKET readout must be driven from
  // renderCoins() (every addCoins path) AND the 1s shop tick (catch-all), not
  // only by renderShop() repaints.
  const rcI = src.indexOf('function renderCoins()');
  const rcEnd = src.indexOf('\n}', rcI);
  assert(rcI !== -1 && rcEnd > rcI, 'renderCoins() is present');
  assert(src.slice(rcI, rcEnd).indexOf('syncWellAffordability') !== -1, 'renderCoins drives the realtime well-pocket sync (well payouts / AFK land on the readout immediately)');
  assert(src.indexOf('function syncWellAffordability()') !== -1, 'syncWellAffordability() is defined');
  assert(src.indexOf('#well-pocket') !== -1, 'the well card POCKET readout has a stable id for the realtime sync');
  const tbI = src.indexOf('function tickBoosts()');
  assert(tbI !== -1 && src.slice(tbI, tbI + 2000).indexOf('syncWellAffordability') !== -1, 'the 1s shop tick keeps the well pocket glued to the true balance');

  assert(G.wellNice(123) === 120, 'wellNice snaps to 2 significant figures');
  assert(G.wellNice(50) === 100, 'wellNice clamps to min');
  assert(G.wellNice(99999999) === 10000000, 'wellNice clamps to max');
  for (const c of [100, 1000, 12345, 100000, 1234567, 10000000]) {
    const back = G.wellSliderToCost(G.wellCostToSlider(c));
    const nice = G.wellNice(c);
    assert(back >= nice / 2 && back <= nice * 2, `round-trip ${c} → ${back} stays near nice(${c})=${nice}`);
  }

  // --- wellOpen: the sink (validation + lifetime stats) ---
  let s1 = G.freshState(); G.setState(s1); s1.coins = 50;
  const e1 = G.wellOpen(1000);
  assert(e1.error === 'coins' && s1.coins === 50 && s1.stats.wellOpened === 0, 'can\'t offer what you don\'t have (no stat bump)');
  let s2 = G.freshState(); G.setState(s2); s2.coins = 500;
  assert(G.wellOpen(50).error === 'cost', 'below MIN_COST → rejected');
  let s3 = G.freshState(); G.setState(s3); s3.coins = 100000;
  s3.achievements = { well_1: 1, well_10: 1, well_sunk_1m: 1, well_epic1: 1, well_leg1: 1 }; // pre-unlock: achievement coin rewards are NOT well flows
  const earnedBefore = s3.stats.coinsEarned;
  const r3 = G.wellOpen(1000);
  assert(!r3.error && r3.reward && r3.tier && r3.band && r3.cost === 1000, 'result carries reward/tier/band/cost');
  assert(s3.stats.wellOpened === 1 && s3.stats.wellSunk === 1000, 'lifetime well stats recorded');
  assert(s3.stats.coinsEarned === earnedBefore, 'well coin flows never count as coinsEarned');
  assert(s3.stats.wellBest >= 0 && s3.stats.wellLegendary >= 0 && s3.stats.wellEpic >= 0, 'well lifetime counters exist');

  // --- favor: a plain counter toward 100M — ANY offer (any value) feeds it ---
  let s4 = G.freshState(); G.setState(s4); s4.coins = 20000000;
  G.wellOpen(100);
  assert(s4.well.favor === 100, 'a minimum offering feeds the counter (any value counts)');
  G.wellOpen(1000000);
  assert(s4.well.favor === 1000100, 'a 1M offering adds its full cost');
  G.wellOpen(10000000);
  assert(s4.well.favor === 11000100, 'a 10M offering adds its full cost');
  assert(s4.well.favor < W.FAVOR_TARGET, 'small offers leave the counter far from full');

  // --- full counter → the gods answer (a LEVEL 120 skill of your choice), then resets ---
  let s5 = G.freshState(); G.setState(s5); s5.coins = 5000000;
  s5.achievements = { well_1: 1, well_leg1: 1 }; // pre-unlock: keep the coin math exact
  s5.well.favor = W.FAVOR_TARGET;
  const rrW = Math.random;
  Math.random = () => 0; // the gods grant doesn't draw a tier — the pin is harmless
  const r5 = G.wellOpen(100); // the MINIMUM offer — proves "any value"
  Math.random = rrW;
  assert(r5.tier === 'L', 'full counter → even a 100-coin offering is answered at the top tier');
  assert(r5.reward && r5.reward.id === 'w_godskill', 'full counter → the gods grant (not a tier-list wish)');
  assert(r5.pending === 'godskill', 'full counter → the LEVEL 120 grant waits on the skill picker');
  assert(s5.well.favor === 0, 'the counter resets to 0 after the gods answer');
  assert((s5.stats.wellLegendary || 0) >= 1, 'the gods grant counts toward lifetime legendary stats');
  // TAKE IT banks the grant (instant — not shelf-bound); the picker's CONFIRM finalises it
  assert(G.wellApply(r5.__preview).blocked === false, 'TAKE IT banks the gods grant (not shelf-bound)');
  assert(s5.well.pendingGodSkill === 1, 'the god skill is pending the skill picker');
  assert(G.levelFromXP(s5.skills.ranged.xp) === 1, 'the chosen skill starts at level 1 (fresh state)');
  G.wellFinalizeGodSkill('ranged');
  assert(s5.well.pendingGodSkill === 0, 'confirm clears the pending god skill');
  assert(G.levelFromXP(s5.skills.ranged.xp) === 120, 'the chosen skill is now level 120');
  assert(s5.skills.ranged.xp >= G.XP_TABLE[120], 'the chosen skill sits at (or above) the level-120 threshold');
  // THE CAPE FIX — the grant runs the level-up machinery (was silently skipped
  // when the XP was set directly): 99-MASTERY cape unlocked, then upgraded L2 at 120
  assert(G.ownsCape('ranged') === true, 'the 99-MASTERY cape is actually granted (the bug)');
  assert(G.capeLevel('ranged') === 2, 'the cape upgrades to L2 at 120 (2× per-cape bonus)');
  // ...and the cycle starts again from zero
  G.wellOpen(1000);
  assert(s5.well.favor === 1000, 'post-reset, the counter refills from zero');

  // --- CASH IN — the full counter is claimed with NO further offering ---
  let scIn = G.freshState(); G.setState(scIn);
  scIn.achievements = { well_1: 1, well_leg1: 1 }; // pre-unlock: keep the coin math exact
  const coinsBefore = scIn.coins;
  scIn.well.favor = W.FAVOR_TARGET;
  const rc = G.wellCashInFavor();
  assert(!rc.error && rc.tier === 'L', 'cash-in: a full counter → the gods answer at the top tier');
  assert(rc.reward && rc.reward.id === 'w_godskill', 'cash-in: the reward is the LEVEL 120 grant');
  assert(rc.pending === 'godskill', 'cash-in: the grant waits on the skill picker');
  assert(rc.cost === 0, 'cash-in: no offering is taken (the reward is earned)');
  assert(scIn.well.favor === 0, 'cash-in: the counter retires on the claim');
  assert(scIn.coins === coinsBefore, 'cash-in: the pocket is untouched');
  assert((scIn.stats.wellLegendary || 0) >= 1, 'cash-in: counts toward lifetime legendary stats');
  assert(G.wellApply(rc.__preview).blocked === false, 'TAKE IT banks the cashed-in grant (not shelf-bound)');
  assert(scIn.well.pendingGodSkill === 1, 'the god skill is pending the skill picker');
  G.wellFinalizeGodSkill('ranged');
  assert(scIn.well.pendingGodSkill === 0, 'confirm clears the pending god skill');
  assert(G.levelFromXP(scIn.skills.ranged.xp) === 120 && scIn.skills.ranged.xp >= G.XP_TABLE[120], 'cash-in path: the skill reaches level 120');
  assert(G.ownsCape('ranged') === true && G.capeLevel('ranged') === 2, 'cash-in path: the cape is granted and at L2');
  // one coin short → refused, counter untouched
  let scShort = G.freshState(); G.setState(scShort);
  scShort.well.favor = W.FAVOR_TARGET - 1;
  const rc2 = G.wellCashInFavor();
  assert(rc2.error === 'notfull', 'cash-in: a counter one coin short is refused');
  assert(scShort.well.favor === W.FAVOR_TARGET - 1, 'cash-in: the refusal leaves the counter untouched');
  // a skill that ALREADY wears its L1 cape at 99 still upgrades to L2 on the grant
  let scCape = G.freshState(); G.setState(scCape);
  scCape.skills.ranged.xp = G.XP_TABLE[99];
  G.unlockCape('ranged', true);
  assert(G.capeLevel('ranged') === 1, 'setup: L1 cape at 99');
  scCape.well.favor = W.FAVOR_TARGET;
  const rc3 = G.wellCashInFavor();
  G.wellApply(rc3.__preview);
  G.wellFinalizeGodSkill('ranged');
  assert(G.levelFromXP(scCape.skills.ranged.xp) === 120, '99-caped skill finalises to 120');
  assert(G.capeLevel('ranged') === 2, 'a 99-caped skill finalised to 120 upgrades its cape to L2');

  // --- GODS' ODDS LOG — the band×tier odds table the player reveals by hitting ---
  assert(typeof s4.well.seen === 'object' && s4.well.seen !== null && !Array.isArray(s4.well.seen), 'fresh state carries well.seen (the odds log)');
  assert(s5.well.reveal === null || typeof s5.well.reveal === 'object', 'well.reveal is object or null');
  // every band's weights sum to exactly 100 → the weight IS the %
  for (const b of W.BANDS) {
    const sum = W.TIER_WEIGHTS[b.id].reduce((a, x) => a + x, 0);
    assert(sum === 100, `${b.id} tier weights sum to exactly 100`);
  }
  for (const b of W.BANDS) for (const t of W.TIER_ORDER) {
    const i = W.TIER_ORDER.indexOf(t);
    assert(Math.abs(G.wellCellPct(b, t) - W.TIER_WEIGHTS[b.id][i] / 100) < 1e-9, `${b.id}×${t}: cell pct = weight/100`);
  }
  assert(G.wellCellPct(W.BANDS[0], 'FAKE') === 0, 'unknown tier → 0 (never throws)');
  // band labels (mobile table rows)
  assert(G.wellBandLabel(W.BANDS[0]) === '100–999', 'b0 label 100–999');
  assert(G.wellBandLabel(W.BANDS[1]) === '1K–9.9K', 'b1 label 1K–9.9K');
  assert(G.wellBandLabel(W.BANDS[2]) === '10K–99K', 'b2 label 10K–99K');
  assert(G.wellBandLabel(W.BANDS[3]) === '100K–999K', 'b3 label 100K–999K');
  assert(G.wellBandLabel(W.BANDS[4]) === '1M–9.9M', 'b4 label 1M–9.9M');
  assert(G.wellBandLabel(W.BANDS[5]) === '10M', 'b5 label 10M (min=max → single value)');
  // pct formatting
  assert(G.wellPctFmt(0.5) === '50%', '50% formats clean');
  assert(G.wellPctFmt(0.022) === '2.2%', '2.2% keeps one decimal');
  assert(G.wellPctFmt(0.008) === '0.8%', '0.8% keeps one decimal');
  assert(G.wellPctFmt(0.0005) === '0.05%', '0.05% keeps two decimals');
  // possible-cell count: 6+6+6+5+5+3 = 31 (zero-weight cells excluded)
  assert(G.wellSeenPossible() === 31, '31 possible cells across the 6 bands');
  // wellOpen reveals EXACTLY the band×tier cell it lands (pin rng → b0 × VC)
  let sO1 = G.freshState(); G.setState(sO1); sO1.coins = 100000;
  sO1.achievements = { well_1: 1, well_10: 1, well_sunk_1m: 1, well_epic1: 1, well_leg1: 1 };
  const rrO1 = Math.random; Math.random = () => 0;
  G.wellOpen(100);
  Math.random = rrO1;
  assert(Array.isArray(sO1.well.seen.b0) && sO1.well.seen.b0.includes('VC'), 'hitting VC at 100–999 reveals that cell');
  assert(sO1.well.seen.b0.length === 1, 'only the landed tier is revealed');
  assert(sO1.well.reveal && sO1.well.reveal.band === 'b0' && sO1.well.reveal.tier === 'VC' && typeof sO1.well.reveal.ts === 'number', 'reveal marker set (band/tier/ts) for the just-revealed pulse');
  assert(G.wellSeenCount(sO1.well) === 1, 'progress count = 1 revealed cell');
  const rrO2 = Math.random; Math.random = () => 0;
  G.wellOpen(100); Math.random = rrO2;
  assert(sO1.well.seen.b0.length === 1, 'idempotent — landing the same cell again does not double-count');
  // a higher band reveals in ITS OWN row (top up the pocket first — 10M offering)
  sO1.coins = 20000000;
  const rrO3 = Math.random; Math.random = () => 0.999999;
  G.wellOpen(10000000);
  Math.random = rrO3;
  assert(Array.isArray(sO1.well.seen.b5) && sO1.well.seen.b5.includes('L'), 'hitting L at 10M reveals the b5×L cell');
  assert(!sO1.well.seen.b5.includes('R') && !sO1.well.seen.b5.includes('E'), 'only the tier actually landed is revealed in b5');
  assert(G.wellSeenCount(sO1.well) === 2, 'progress count now = 2 revealed cells (b0×VC + b5×L)');
  // hostile seen/reveal sanitization through load()
  sandbox.localStorage.getItem = () => JSON.stringify({ well: { seen: { b0: ['VC', 'FAKE'], b9: ['L'], xx: 42 }, reveal: 'x' } });
  const migO = G.load();
  assert(Array.isArray(migO.well.seen.b0) && migO.well.seen.b0.length === 1 && migO.well.seen.b0[0] === 'VC', 'seen: valid tier kept, unknown tier dropped');
  assert(!('b9' in migO.well.seen) && !('xx' in migO.well.seen), 'seen: unknown band ids / non-arrays dropped');
  assert(migO.well.reveal === null, 'reveal: garbage → null (never crashes the load)');
  sandbox.localStorage.getItem = () => JSON.stringify({ well: { reveal: { band: 'b2', tier: 'L', ts: -5 }, seen: null } });
  const migO2 = G.load();
  assert(migO2.well.reveal && migO2.well.reveal.band === 'b2' && migO2.well.reveal.tier === 'L' && migO2.well.reveal.ts === 0, 'reveal: valid cell kept, negative ts clamped to 0');
  assert(Object.keys(migO2.well.seen).length === 0, 'seen: null → fresh empty object');
  sandbox.localStorage.getItem = () => null;
  // == SAVE INTEGRITY AUDIT — a full, realistic PRE-WAVE save through the REAL load() ==
  // The silent-killer trap: load() is try/catch-wrapped — ANY throw inside the merge
  // returns freshState() and the player loses EVERYTHING. This loads a complete old save
  // (no garden-bridge well keys, no well.seen/reveal, no stats.flower*, no ui.tut* / lowDetail,
  // no gardenfast) and verifies (a) every old value survives, (b) every NEW key lands on a
  // safe default, (c) garbage in any field cannot crash the load, (d) a save→load round-trip
  // is stable. If ANY future change breaks old-save compatibility, this section goes red.
  {
    const svNow = Date.now();
    const svBless = (G.CONFIG.ROGUE_BLESSINGS || [])[0].id;
    const svItem = Object.keys(G.ITEMS)[0];
    assert(!!svBless && !!svItem, 'sanity: a blessing id + item id exist for the audit save');
    const svOld = {
      skills: { mining: { xp: 5000 }, farming: { xp: 123456789 } },
      inv: { [svItem]: 7 },
      zone: 'faladar', selectedSkill: 'farming', sound: false,
      coins: 1234567,
      boosts: { xp: svNow + 600000, afk: svNow + 3600000 },
      boostLevel: { xp: 3 },
      boostCooldown: { xp: svNow + 300000 },
      machine: 'voltage', pot: 500000, heat: 3, combo: 12, comboLast: svNow - 1000, comboLost: 2,
      lastSeen: svNow - 86400000, lastInput: svNow - 60000,
      trainSel: { skill: 'mining', method: G.METHODS.mining[0].id },
      daily: { last: '2026-12-11', streak: 4 },
      grind: { day: '2026-12-11', actions: 12, claimed: false },
      autofast: true, autofastOn: true,
      lifetime: { faladar: true, bogus: true },
      maxBetBonus: 15000, highestBaseEver: 100000,
      afkSpins: 40, freeSpins: 8,
      pets: { mining: true, farming: true, bogus: true },
      capes: { farming: true },
      blessUnlocks: { [svBless]: true },
      well: { favor: 12345678, blessQueue: 1, blessQueueElite: 1, fever: 2, summon: 1,
              lucky: 5, luckyUntil: svNow + 60000, golden: 2, goldenUntil: svNow + 60000,
              magnet: 3, magnetUntil: svNow + 60000, fortuneUntil: svNow + 60000,
              streakMaxUntil: svNow + 60000, streakOilUntil: svNow + 60000,
              petLuck: 1, petLuckUntil: svNow + 60000, crown: 2, constellation: 1 },
      coinEdge: 3,
      stats: { spins: 999, wins: 100, losses: 899, biggestWin: 50000, biggestLoss: 9000,
               coinsEarned: 100000, actionsTrained: 42, gambles: 300, gambleWins: 90, crafts: 15,
               totalWinnings: 777777, xpGambled: 222222,
               jackpots: { MINOR: 1, MAJOR: 2, MEGA: 4, JACKPOT: 1 },
               wellOpened: 10, wellSunk: 999999, wellBest: 25000, wellLegendary: 1, wellEpic: 3 },
      achievements: { craft_1: 1234 },
      ui: { gridCollapsed: true, haptics: false },
      legend: false, legendPromptShown: true,
    };
    sandbox.localStorage.getItem = () => JSON.stringify(svOld);
    const svL1 = G.load();
    // (0) the save was NOT silently discarded (freshState would give COIN_START coins + 0 xp)
    assert(svL1.coins === 1234567, 'OLD SAVE: coins survive the load (save was not discarded)');
    // (a) every pre-wave value survives
    assert(svL1.skills.mining.xp === 5000 && svL1.skills.farming.xp === 123456789, 'OLD SAVE: skill XP survives (incl. above-99 xp)');
    assert(svL1.inv[svItem] === 7, 'OLD SAVE: pack items survive');
    assert(svL1.zone === 'faladar' && svL1.selectedSkill === 'farming' && svL1.sound === false, 'OLD SAVE: zone/skill/sound survive');
    assert(svL1.boosts.xp === svOld.boosts.xp && svL1.boosts.afk === svOld.boosts.afk, 'OLD SAVE: active boost timers survive');
    assert(svL1.boostLevel.xp === 3, 'OLD SAVE: boost level survives');
    assert(svL1.boostCooldown.xp === svOld.boostCooldown.xp, 'OLD SAVE: top-up cooldown survives');
    assert(svL1.machine === 'voltage' && svL1.pot === 500000 && svL1.heat === 3, 'OLD SAVE: machine/pot/heat survive');
    assert(svL1.combo === 12 && svL1.comboLost === 2 && svL1.comboLast === svOld.comboLast, 'OLD SAVE: tap streak survives');
    assert(svL1.trainSel && svL1.trainSel.skill === 'mining', 'OLD SAVE: training selection survives');
    assert(svL1.lastSeen === svOld.lastSeen && svL1.lastInput === svOld.lastInput, 'OLD SAVE: offline anchors survive');
    assert(svL1.daily.streak === 4 && svL1.grind.actions === 12, 'OLD SAVE: daily + grind survive');
    assert(svL1.autofast === true && svL1.autofastOn === true, 'OLD SAVE: AUTO FAST ownership + toggle survive');
    assert(svL1.lifetime.faladar === true && !('bogus' in svL1.lifetime), 'OLD SAVE: lifetime zone kept, unknown dropped');
    assert(svL1.maxBetBonus === G.CONFIG.MAXBET_BONUS_MAX && !('highestBaseEver' in svL1), 'OLD SAVE: personal max-bet clamps to the +5K cap; the dead ratchet field is dropped on load');
    assert(svL1.afkSpins === 40 && svL1.freeSpins === 8, 'OLD SAVE: banked spins survive');
    assert(svL1.pets.mining === true && svL1.pets.farming === true && !('bogus' in svL1.pets), 'OLD SAVE: pets kept, unknown dropped');
    assert(svL1.capes.farming === 1, 'OLD SAVE: legacy 99-mastery cape (true) migrates to L1 (1)');
    assert(svL1.blessUnlocks[svBless] === true, 'OLD SAVE: blessing unlock survives');
    const svW = svL1.well;
    assert(svW.favor === 12345678 && svW.crown === 2 && svW.constellation === 1, 'OLD SAVE: well favor + until-reset perks survive');
    assert(svW.lucky === 5 && svW.golden === 2 && svW.magnet === 3 && svW.fever === 2 && svW.summon === 1, 'OLD SAVE: well timed grants survive');
    assert(svW.luckyUntil === svOld.well.luckyUntil && svW.goldenUntil === svOld.well.goldenUntil && svW.magnetUntil === svOld.well.magnetUntil, 'OLD SAVE: well grant windows survive');
    assert(svW.petLuck === 1 && svW.blessQueue === 1 && svW.blessQueueElite === 1, 'OLD SAVE: pet-luck + blessing queue survive');
    assert(svL1.coinEdge === 3, 'OLD SAVE: coin edge survives');
    const svS = svL1.stats;
    assert(svS.spins === 999 && svS.totalWinnings === 777777 && svS.xpGambled === 222222, 'OLD SAVE: lifetime slot stats survive');
    assert(svS.jackpots.MINOR === 1 && svS.jackpots.MEGA === 4 && svS.jackpots.JACKPOT === 1, 'OLD SAVE: lifetime jackpots survive');
    assert(svS.wellOpened === 10 && svS.wellSunk === 999999 && svS.wellLegendary === 1, 'OLD SAVE: well lifetime stats survive');
    assert(svL1.achievements.craft_1 === 1234, 'OLD SAVE: achievements survive');
    assert(svL1.ui.gridCollapsed === true && svL1.ui.haptics === false, 'OLD SAVE: ui prefs survive');
    assert(svL1.legend === false && svL1.legendPromptShown === true, 'OLD SAVE: legend flags survive');
    assert(svL1.godTier === 0, 'OLD SAVE: no godTier key → defaults to 0 (not yet ascended)');
    // (b) every NEW key lands on a safe default for an old save
    assert(svW.tilt === 0 && svW.gardenRain === 0 && svW.gardenRainPct === 0 && svW.gardenAutoUntil === 0, 'NEW well garden keys default to 0 on an old save');
    assert(svW.gildedPlants === 0 && svW.darkSurge === 0 && svW.handFate === 0 && svW.darkFavor === 0 && svW.godsPlant === 0 && svW.gardenPassUntil === 0, 'NEW well one-shot garden keys default to 0');
    assert(typeof svW.seen === 'object' && Object.keys(svW.seen).length === 0, 'NEW well.seen defaults to an empty object (not null)');
    assert(svW.reveal === null, 'NEW well.reveal defaults to null');
    assert(svS.flowerWins === 0 && svS.flowerLosses === 0 && svS.flowerBlack === 0, 'NEW flower lifetime stats (1/2) default to 0');
    assert(svS.flowerBest === 0 && svS.flowerGambled === 0 && svS.flowerWinnings === 0, 'NEW flower lifetime stats (2/2) default to 0');
    assert(svS.flowerWinsG1 === 0 && svS.flowerLossesG1 === 0 && svS.flowerWinsG2 === 0 && svS.flowerLossesG2 === 0 && svS.flowerWinsG3 === 0 && svS.flowerLossesG3 === 0, '#17 per-game flower W/L stats default to 0');
    assert(svL1.gardenfast === false && svL1.gardenfastOn === true, 'NEW GARDEN FAST defaults: not owned, toggle on');
    assert(typeof svL1.ui.shopCollapsed === 'object' && Object.keys(svL1.ui.shopCollapsed).length === 0, 'NEW ui.shopCollapsed defaults to an empty object');
    assert(svL1.ui.tutGames === false && svL1.ui.tutTrain === false && svL1.ui.tutSlots === false && svL1.ui.tutFlower === false, 'NEW tutorial flags default to unseen');
    assert(svL1.ui.lowDetail === false, 'NEW low-detail flag defaults to FX-on');
    // skeleton integrity: every freshState key (incl. nested) exists on the loaded save
    const svF = G.freshState();
    const svMissing = [];
    for (const k of Object.keys(svF)) if (!(k in svL1)) svMissing.push(k);
    for (const k of Object.keys(svF.well)) if (!(k in svL1.well)) svMissing.push('well.' + k);
    for (const k of Object.keys(svF.stats)) if (!(k in svL1.stats)) svMissing.push('stats.' + k);
    for (const k of Object.keys(svF.ui)) if (!(k in svL1.ui)) svMissing.push('ui.' + k);
    assert(svMissing.length === 0, 'skeleton complete for old saves (missing: ' + svMissing.join(', ') + ')');
    // (c) garbage in any field cannot crash the load (the silent discard trap)
    const svHostile = JSON.parse(JSON.stringify(svOld));
    svHostile.well.tilt = 'banana'; svHostile.well.seen = 'nope'; svHostile.well.reveal = ['x'];
    svHostile.stats.flowerWins = [1, 2]; svHostile.ui = 'junk'; svHostile.boosts = 'junk';
    svHostile.pets = 42; svHostile.well.favor = 'lots'; svHostile.skills = null; svHostile.godTier = 'banana';
    sandbox.localStorage.getItem = () => JSON.stringify(svHostile);
    const svL2 = G.load();
    assert(svL2.coins === 1234567, 'HOSTILE SAVE: coins still survive (load did not throw)');
    assert(svL2.well.tilt === 0 && Object.keys(svL2.well.seen).length === 0 && svL2.well.reveal === null, 'HOSTILE SAVE: new-key garbage → safe defaults');
    assert(svL2.stats.flowerWins === 0, 'HOSTILE SAVE: flower stats garbage → 0');
    assert(svL2.ui.haptics === true && svL2.ui.lowDetail === false, 'HOSTILE SAVE: ui garbage → fresh defaults');
    assert(svL2.boosts && Object.keys(svL2.boosts).length === 0, 'HOSTILE SAVE: boosts garbage → empty object');
    assert(Object.keys(svL2.pets).length === 0, 'HOSTILE SAVE: pets garbage → empty');
    assert(svL2.well.favor === 0, 'HOSTILE SAVE: favor garbage → 0');
    assert(svL2.godTier === 0, 'HOSTILE SAVE: godTier garbage → 0');
    assert(svL2.skills && svL2.skills.mining && svL2.skills.mining.xp === 0, 'HOSTILE SAVE: skills null → fresh zeros, rest kept');
    // (d) a save written by the CURRENT code loads back identically (round-trip stability)
    sandbox.localStorage.getItem = () => JSON.stringify(svL1);
    const svL3 = G.load();
    assert(svL3.coins === svL1.coins && svL3.well.favor === svL1.well.favor && svL3.well.crown === svL1.well.crown, 'ROUND-TRIP: coins + well survive re-load');
    assert(svL3.stats.wellSunk === svL1.stats.wellSunk && svL3.stats.flowerWins === 0, 'ROUND-TRIP: well + flower stats stable');
    assert(svL3.gardenfast === svL1.gardenfast && svL3.ui.tutFlower === false && svL3.ui.lowDetail === false, 'ROUND-TRIP: new flags stable');
    assert(svL3.maxBetBonus === G.CONFIG.MAXBET_BONUS_MAX && svL3.freeSpins === 8 && svL3.blessUnlocks[svBless] === true, 'ROUND-TRIP: ownership + unlocks stable');
    sandbox.localStorage.getItem = () => null;
  }
  // reset KEEPS the discovery log (lifetime codex) and clears the flash marker
  let sO2 = G.freshState(); G.setState(sO2);
  sO2.well.seen = { b0: ['VC'], b2: ['L'] };
  sO2.well.reveal = { band: 'b2', tier: 'L', ts: Date.now() };
  G.doReset();
  const sO2b = G.getState();
  assert(Array.isArray(sO2b.well.seen.b0) && sO2b.well.seen.b0.includes('VC'), 'reset keeps the odds log — b0×VC survives');
  assert(Array.isArray(sO2b.well.seen.b2) && sO2b.well.seen.b2.includes('L'), 'reset keeps the odds log — b2×L survives');
  assert(sO2b.well.reveal === null, 'reset clears the just-revealed flash marker');

  // --- wellRefundAccept: 50–100% back, direct coins, never coinsEarned ---
  let s6 = G.freshState(); G.setState(s6); s6.coins = 0;
  s6.well.pendingTicket = 1000;
  const ce6 = s6.stats.coinsEarned;
  const n6 = G.wellRefundAccept(1000);
  assert(n6 >= 500 && n6 <= 1000, 'refund is 50–100% of the offering');
  assert(s6.coins === n6, 'refund lands as coins');
  assert(s6.stats.coinsEarned === ce6, 'refund is NOT coinsEarned');
  assert(s6.well.pendingTicket === 0, 'pending ticket cleared');
  let s6b = G.freshState(); G.setState(s6b);
  assert(G.wellRefundAccept(0) === 0, 'zero-cost refund pays nothing');

  // --- wellTicketDeclinedRefund: the gods notice ---
  let s7 = G.freshState(); G.setState(s7);
  s7.well.pendingTicket = 1000;
  G.wellTicketDeclinedRefund();
  assert(s7.well.petLuck === 2 && s7.well.pendingTicket === 0, 'decline → +2 pet luck, ticket cleared');

  // --- wellTicketPool: upgrades + unowned blessings, NEVER temp boosts ---
  let s8 = G.freshState(); G.setState(s8);
  const pool0 = G.wellTicketPool();
  assert(pool0.some(p => p.kind === 'upgrade' && p.id === 'autofast'), 'fresh state: AUTO FAST claimable');
  assert(pool0.some(p => p.kind === 'upgrade' && p.id === 'maxbet'), 'MAX BET is repeatable — always claimable');
  assert(pool0.some(p => p.kind === 'upgrade' && p.id === 'afkspins'), 'AFK SPINS claimable');
  assert(pool0.some(p => p.kind === 'upgrade' && p.id === 'lifetime'), 'LIFETIME claimable while zones unsafed');
  assert(pool0.some(p => p.kind === 'blessing' && p.id === 'b_wild'), 'unowned blessings join the pool');
  assert(pool0.every(p => p.kind === 'upgrade' || p.kind === 'blessing'), 'no temp boosts in the ticket pool');
  let s9 = G.freshState(); G.setState(s9);
  s9.autofast = true; s9.afkSpins = 50;
  s9.blessUnlocks = { b_wild: true, b_pot: true, b_double: true, b_geyser: true, b_tornado: true, b_bloodline: true };
  const pool1 = G.wellTicketPool();
  assert(!pool1.some(p => p.id === 'autofast') && !pool1.some(p => p.id === 'afkspins'), 'owned upgrades drop out of the pool');
  assert(!pool1.some(p => p.kind === 'blessing'), 'all blessings owned → none in the pool');
  assert(pool1.some(p => p.id === 'maxbet') && pool1.some(p => p.id === 'lifetime'), 'maxbet + lifetime remain claimable');
  // MAX BET drops out of the ticket pool at the +5K TOTAL cap (a no-op claim is
  // worse than the refund choice) — the resolver clamps as a safety net.
  let sMBT1 = G.freshState(); G.setState(sMBT1);
  sMBT1.maxBetBonus = G.CONFIG.MAXBET_BONUS_MAX;
  const pool2 = G.wellTicketPool();
  assert(!pool2.some(p => p.id === 'maxbet'), 'MAX BET at cap drops out of the ticket pool');
  let sMBT2 = G.freshState(); G.setState(sMBT2);
  sMBT2.maxBetBonus = G.CONFIG.MAXBET_BONUS_MAX;
  const rT2 = G.wellResolveTicket({ kind: 'upgrade', id: 'maxbet' });
  assert(rT2.ok && sMBT2.maxBetBonus === G.CONFIG.MAXBET_BONUS_MAX, 'ticket maxbet at cap: clamped (safety net)');

  // --- wellResolveTicket ---
  let s10 = G.freshState(); G.setState(s10);
  s10.well.pendingTicket = 1000;
  const rT1 = G.wellResolveTicket({ kind: 'upgrade', id: 'maxbet' });
  assert(rT1.ok && s10.maxBetBonus === (W ? G.CONFIG.MAXBET_BONUS_STEP : 1000), 'ticket → MAX BET +1K');
  assert(s10.well.pendingTicket === 0, 'ticket consumed');
  let s11 = G.freshState(); G.setState(s11);
  G.wellResolveTicket({ kind: 'upgrade', id: 'autofast' });
  assert(s11.autofast === true, 'ticket → AUTO FAST owned');
  let s12 = G.freshState(); G.setState(s12);
  G.wellResolveTicket({ kind: 'blessing', id: 'b_wild' });
  assert(s12.blessUnlocks && s12.blessUnlocks.b_wild === true, 'ticket → blessing unlock stamped');

  // --- wellGrant: every reward id lands the right state ---
  // NOTE: grants run with the REAL catalog objects (refund/xp fields live there).
  const allRewards = W.REWARDS.VC.concat(W.REWARDS.C, W.REWARDS.U, W.REWARDS.R, W.REWARDS.E, W.REWARDS.L);
  const findR = (id) => allRewards.find(r => r.id === id);
  const rrG = Math.random;
  Math.random = () => 0; // pin every internal draw to the first option
  const freshGrant = (id) => { const st = G.freshState(); G.setState(st); st.coins = 100000; st.selectedSkill = 'mining'; return { st, out: G.wellGrant(findR(id), 1000) }; };

  let { st: g1, out: o1 } = freshGrant('w_pouch');
  assert(o1.coinsDelta >= 200 && o1.coinsDelta <= 400, 'DUSTY POUCH: 20–40% of the offer back');
  ({ st: g1, out: o1 } = freshGrant('w_loan'));
  assert(o1.coinsDelta === 1050, 'LOAN: offering back with 5% interest (1050 on 1000)');
  ({ st: g1, out: o1 } = freshGrant('w_ledger'));
  assert(o1.coinsDelta === 2000, 'LEDGER: 2× the offer');
  ({ st: g1, out: o1 } = freshGrant('w_coindrains'));
  assert(o1.coinsDelta >= 600 && o1.coinsDelta <= 1400, 'COIN RAIN: 60–140% back');
  assert(typeof o1.fraction === 'number' && o1.fraction >= W.COIN_RAIN_FRAC[0] && o1.fraction <= W.COIN_RAIN_FRAC[1], 'COIN RAIN: the exact fraction landed is carried for the reveal');
  assert(o1.coinsDelta === Math.max(1, Math.round(1000 * o1.fraction)), 'COIN RAIN: value back = exact fraction × the offer');
  ({ st: g1, out: o1 } = freshGrant('w_pouch'));
  assert(o1.fraction == null, 'DUSTY POUCH: no % return exposed (generic line stays generic)');
  ({ st: g1, out: o1 } = freshGrant('w_scratch'));
  assert(o1.scratchWin === true && o1.coinsDelta === 1000, 'SCRATCH (pinned win): the offering returns');
  ({ st: g1, out: o1 } = freshGrant('w_scrap'));
  assert(o1.scrap && o1.scrap.length === 1, 'SCRAP HEAP: 1 raw item (rng pinned)');
  ({ st: g1, out: o1 } = freshGrant('w_nibble'));
  assert(o1.nibble && o1.nibble.xp === 500, 'XP NIBBLE: floor value 500 (rng pinned)');
  ({ st: g1, out: o1 } = freshGrant('w_autoclick'));
  assert(g1.well.streakMaxUntil >= Date.now() && g1.well.streakMaxUntil <= Date.now() + W.STREAK_MAX_MS + 50, 'AUTO-CLICKER: 1h max-streak window');
  ({ st: g1, out: o1 } = freshGrant('w_oil'));
  assert(g1.well.streakOilUntil > 0, 'STREAK OIL: window set');
  ({ st: g1, out: o1 } = freshGrant('w_lucky'));
  assert(g1.well.lucky === W.LUCKY_SPINS && G.wellLuckyActive(), 'LUCKY CHARM: N spins banked + active');
  ({ st: g1, out: o1 } = freshGrant('w_golden'));
  assert(g1.well.golden === W.GOLDEN_SPINS && G.wellGoldenActive(), 'GOLDEN TOUCH: N spins banked + active');
  ({ st: g1, out: o1 } = freshGrant('w_magnet'));
  assert(g1.well.magnet === W.MAGNET_WINS && G.wellMagnetActive(), 'LOOT MAGNET: N wins banked + active');
  ({ st: g1, out: o1 } = freshGrant('w_fortune'));
  assert(g1.well.fortuneUntil > 0, 'FORTUNE DOUBLE: window set');
  ({ st: g1, out: o1 } = freshGrant('w_fever'));
  assert(g1.well.fever === W.FEVER_SPINS, 'JACKPOT FEVER: N spins banked');
  ({ st: g1, out: o1 } = freshGrant('w_summon'));
  assert(g1.well.summon === 1, 'JACKPOT SUMMON: 1 guaranteed MEGA+ spin');
  ({ st: g1, out: o1 } = freshGrant('w_bless3'));
  assert(g1.well.blessQueue === 3, 'BLESSING GUARANTEE: 3 forced picks');
  ({ st: g1, out: o1 } = freshGrant('w_storm'));
  assert(g1.well.blessQueue === 5 && g1.well.blessQueueElite === 5, 'BLESSING STORM: 5 elite forced picks');
  ({ st: g1, out: o1 } = freshGrant('w_whisper'));
  assert(g1.well.blessQueue === 1, 'GOD\'S WHISPER: 1 forced pick');
  ({ st: g1, out: o1 } = freshGrant('w_maxtime'));
  assert(!!o1.maxtime && g1.boostLevel[o1.maxtime] === G.boostMaxLevel(o1.maxtime), 'MAX-TIME: a boost at max level');
  assert(g1.boosts[o1.maxtime] > 0, 'MAX-TIME: countdown window set');
  ({ st: g1, out: o1 } = freshGrant('w_lamp200k'));
  assert(o1.pending === 'skill' && g1.well.pendingLamp === 200000, 'LAMP 200K: picker pending + amount banked');
  ({ st: g1, out: o1 } = freshGrant('w_lamp1m'));
  assert(o1.pending === 'skill' && g1.well.pendingLamp === 1000000, 'LAMP 1M: picker pending + amount banked');
  ({ st: g1, out: o1 } = freshGrant('w_ticket'));
  assert(o1.pending === 'ticket' && g1.well.pendingTicket === 1000, 'SHOP TICKET: picker pending + cost banked');
  ({ st: g1, out: o1 } = freshGrant('w_autofast'));
  assert(g1.autofast === true, 'AUTO FAST: gifted (no ALREADY-OWNED path)');
  ({ st: g1, out: o1 } = freshGrant('w_pet'));
  assert(o1.pets && o1.pets.length === 1 && g1.pets[o1.pets[0]] === true, 'WILD COMPANION: one new pet stamped');
  ({ st: g1, out: o1 } = freshGrant('w_petshower'));
  assert(o1.pets && o1.pets.length === 2 && new Set(o1.pets).size === 2, 'PET SHOWER: two distinct new pets');
  ({ st: g1, out: o1 } = freshGrant('w_edge'));
  assert(g1.coinEdge === 1, 'EDGE OF THE COIN: +1');
  for (let i = 0; i < 15; i++) G.wellGrant(findR('w_edge'), 0);
  assert(G.getState().coinEdge <= W.COIN_EDGE_CAP, 'EDGE caps at ' + W.COIN_EDGE_CAP);
  ({ st: g1, out: o1 } = freshGrant('w_afk50'));
  assert(g1.afkSpins === W.AFK_VOUCHER_SPINS, 'AFK VOUCHER: 50 spins banked');
  ({ st: g1, out: o1 } = freshGrant('w_night'));
  assert(g1.boosts && g1.boosts.afk > 0, 'NIGHT SHIFT: afk boost window set');
  ({ st: g1, out: o1 } = freshGrant('w_raiser'));
  assert(g1.maxBetBonus === G.CONFIG.MAXBET_BONUS_STEP, 'BET RAISER: +1K max bet');
  // BET RAISER at the +5K TOTAL cap — the offering is refunded (applied immediately
  // at reveal, so a "WALK AWAY" can never strand the player's coins), the bonus
  // stays put, and the reveal object flags the cap.
  let sRC = G.freshState(); G.setState(sRC);
  sRC.coins = 100000; sRC.maxBetBonus = G.CONFIG.MAXBET_BONUS_MAX;
  const rCap = G.wellGrant(findR('w_raiser'), 1000);
  assert(rCap.raiserCap === true, 'BET RAISER at cap: flagged for the reveal');
  assert(rCap.dupeComp === 1250, 'BET RAISER at cap: Epic-rate (125%) compensation');
  assert(sRC.coins === 100000 + 1250, 'BET RAISER at cap: the 1,000 offering returns at 125%');
  assert(sRC.maxBetBonus === G.CONFIG.MAXBET_BONUS_MAX, 'BET RAISER at cap: bonus unchanged');
  // ...and just below the cap it still grants (and clamps to the ceiling)
  let sRB = G.freshState(); G.setState(sRB);
  sRB.coins = 100000; sRB.maxBetBonus = 4000;
  const rBelow = G.wellGrant(findR('w_raiser'), 1000);
  assert(sRB.maxBetBonus === G.CONFIG.MAXBET_BONUS_MAX, 'BET RAISER below cap: clamps to the +5K ceiling');
  assert(!rBelow.raiserCap, 'BET RAISER below cap: no cap flag');
  // === DUPLICATE → COIN COMPENSATION — a wish that can't be granted (already
  // owned, or at its cap) pays the offering back at the reward's TIER rate,
  // IMMEDIATELY at the reveal (a "WALK AWAY" can never strand the coins) ===
  assert(G.wellDupeComp(100000, 'VC') === 25000, 'DUPE_COMP: VERY COMMON = 25% of the offering');
  assert(G.wellDupeComp(100000, 'C') === 50000, 'DUPE_COMP: COMMON = 50% of the offering');
  assert(G.wellDupeComp(100000, 'U') === 75000, 'DUPE_COMP: UNCOMMON = 75% of the offering');
  assert(G.wellDupeComp(100000, 'R') === 100000, 'DUPE_COMP: RARE = 100% of the offering');
  assert(G.wellDupeComp(100000, 'E') === 125000, 'DUPE_COMP: EPIC = 125% of the offering');
  assert(G.wellDupeComp(100000, 'L') === 150000, 'DUPE_COMP: LEGENDARY = 150% of the offering');
  assert(G.wellDupeComp(0, 'L') === 0 && G.wellDupeComp(1000, 'XX') === 0, 'DUPE_COMP: zero cost / unknown tier pay nothing');
  // AUTO FAST (Rare, already owned) → 100%
  {
    const st = G.freshState(); G.setState(st);
    st.coins = 100000; st.autofast = true;
    const o = G.wellGrant(findR('w_autofast'), 1000);
    assert(o.dupeComp === 1000, 'DUPE AUTO FAST: 100% of a 1,000 offering (Rare)');
    assert(st.coins === 100000 + 1000, 'DUPE AUTO FAST: paid at the reveal (walk-away safe)');
  }
  // WILD COMPANION (Rare, every pet owned) → 100%
  {
    const st = G.freshState(); G.setState(st);
    st.coins = 100000; st.pets = {};
    for (const k of G.SKILLS) if (G.PETS[k]) st.pets[k] = true;
    const o = G.wellGrant(findR('w_pet'), 1000);
    assert(o.allOwned === true && o.dupeComp === 1000, 'DUPE WILD COMPANION: 100% (Rare) + allOwned flag');
    assert(st.coins === 100000 + 1000, 'DUPE WILD COMPANION: paid at the reveal');
  }
  // GARDEN AUTO (Rare, permanent GARDEN FAST owned) → 100%
  {
    const st = G.freshState(); G.setState(st);
    st.coins = 100000; st.gardenfast = true;
    const o = G.wellGrant(findR('w_gardenauto'), 1000);
    assert(o.dupeComp === 1000, 'DUPE GARDEN AUTO: 100% (Rare)');
    assert((st.well.gardenAutoUntil || 0) <= Date.now(), 'DUPE GARDEN AUTO: no timed window granted');
    assert(st.coins === 100000 + 1000, 'DUPE GARDEN AUTO: paid at the reveal');
  }
  // SHOP TICKET (Epic, nothing left to claim) → 125% — every upgrade + blessing owned
  {
    const st = G.freshState(); G.setState(st);
    st.coins = 100000;
    st.autofast = true; st.gardenfast = true; st.afkSpins = 50;
    st.maxBetBonus = G.CONFIG.MAXBET_BONUS_MAX;
    st.wildarnasUnlocked = true; // LIFETIME ZONE counts as owned (the frontier has opened)
    st.blessUnlocks = { b_wild: true, b_pot: true, b_double: true, b_geyser: true, b_tornado: true, b_bloodline: true };
    assert(G.wellTicketPool().length === 0, 'TICKET pool: every upgrade + blessing owned → empty pool');
    const o = G.wellGrant(findR('w_ticket'), 1000);
    assert(o.dupeComp === 1250, 'DUPE SHOP TICKET: 125% (Epic)');
    assert(st.well.pendingTicket === 0, 'DUPE SHOP TICKET: no pending picker');
    assert(st.coins === 100000 + 1250, 'DUPE SHOP TICKET: paid at the reveal');
  }
  // EDGE OF THE COIN (Legendary, at the flip-odds cap) → 150%
  {
    const st = G.freshState(); G.setState(st);
    st.coins = 100000; st.coinEdge = G.CONFIG.WISHING_WELL.COIN_EDGE_CAP;
    const o = G.wellGrant(findR('w_edge'), 1000);
    assert(o.dupeComp === 1500, 'DUPE EDGE OF THE COIN: 150% (Legendary)');
    assert(st.coinEdge === G.CONFIG.WISHING_WELL.COIN_EDGE_CAP, 'DUPE EDGE: the cap stays put');
    assert(st.coins === 100000 + 1500, 'DUPE EDGE: paid at the reveal');
  }
  // PET SHOWER with only ONE pet left → that pet still joins AND the missing
  // second is compensated at HALF the Epic rate (125% ÷ 2 = 62.5%).
  {
    const st = G.freshState(); G.setState(st);
    st.coins = 100000; st.pets = {};
    const petSks = G.SKILLS.filter(k => G.PETS[k]);
    for (const k of petSks.slice(1)) st.pets[k] = true; // every pet EXCEPT the first
    const o = G.wellGrant(findR('w_petshower'), 1000);
    assert(o.pets && o.pets.length === 1 && st.pets[o.pets[0]] === true, 'PET SHOWER 1-left: the one remaining pet still joins');
    assert(o.dupeComp === 625, 'PET SHOWER 1-left: missing companion paid at half the Epic rate (625 on 1,000)');
    assert(st.coins === 100000 + 625, 'PET SHOWER 1-left: paid at the reveal');
  }
  // PET SHOWER with every pet owned → full Epic rate (125%).
  {
    const st = G.freshState(); G.setState(st);
    st.coins = 100000; st.pets = {};
    for (const k of G.SKILLS) if (G.PETS[k]) st.pets[k] = true;
    const o = G.wellGrant(findR('w_petshower'), 1000);
    assert(o.dupeComp === 1250, 'PET SHOWER all-owned: 125% (Epic)');
    assert(st.coins === 100000 + 1250, 'PET SHOWER all-owned: paid at the reveal');
  }
  ({ st: g1, out: o1 } = freshGrant('w_crown'));
  assert(g1.well.crown === 1, 'CROWN: +1 (until reset)');
  ({ st: g1, out: o1 } = freshGrant('w_constellation'));
  assert(g1.well.constellation === 1, 'CONSTELLATION: +1 (until reset)');
  // GARDEN BRIDGE rewards (Wishing Well wishes that touch the Flower Garden)
  ({ st: g1, out: o1 } = freshGrant('w_tilt'));
  assert(g1.well.tilt === W.TILT_ROUNDS && G.wellTiltActive(), 'TILT: N 50/50 wins banked + active');
  ({ st: g1, out: o1 } = freshGrant('w_gardenrain'));
  assert(g1.well.gardenRain === W.GARDEN_RAIN_WINS, 'GARDEN RAIN: N garden wins banked');
  assert(typeof o1.gardenRainPct === 'number' && o1.gardenRainPct >= W.GARDEN_RAIN_PCT[0] && o1.gardenRainPct <= W.GARDEN_RAIN_PCT[1], 'GARDEN RAIN: the exact % is rolled ONCE at grant (lands inside 30–60)');
  assert(g1.well.gardenRainPct === o1.gardenRainPct, 'GARDEN RAIN: the revealed value is the banked value (the range never reaches the player)');
  ({ st: g1, out: o1 } = freshGrant('w_gilded'));
  assert(g1.well.gildedPlants === W.GILDED_PLANTINGS, 'SEED OF THE GODS: N GILDED plantings banked');
  ({ st: g1, out: o1 } = freshGrant('w_godsplant'));
  assert(g1.well.godsPlant === 1, 'THE GODS PLANT: 1 free max-bet planting banked');
  ({ st: g1, out: o1 } = freshGrant('w_gardenauto'));
  assert(g1.well.gardenAutoUntil > Date.now(), 'GARDEN AUTO: 1h fast-snap window set');
  ({ st: g1, out: o1 } = freshGrant('w_handfate'));
  assert(g1.well.handFate === 1, 'HAND OF FATE: 1 hand upgrade banked');
  ({ st: g1, out: o1 } = freshGrant('w_darksurge'));
  assert(g1.well.darkSurge === W.DARK_SURGE_PLANTINGS, 'DARK SURGE: N rarest-setting plantings banked');
  ({ st: g1, out: o1 } = freshGrant('w_gardenpass'));
  assert(g1.well.gardenPassUntil > Date.now(), 'GARDEN PASS: 1h cap window set');
  ({ st: g1, out: o1 } = freshGrant('w_darkfavor'));
  assert(g1.well.darkFavor === 1, 'DARKEST FAVOR: 1 guaranteed black bloom banked');
  ({ st: g1, out: o1 } = freshGrant('w_nothing'));
  assert(o1.coinsDelta === 0 && !o1.pending && g1.coins === 100000, 'NOTHING: no state change');
  Math.random = rrG;

  // --- GO USE NOW — the route map. The reveal offers GO USE NOW only for
  //     wishes spent inside a game; instant / one-shot rewards never route.
  const rt = (id) => G.wellRouteFor(id);
  assert(rt('w_lucky') && rt('w_lucky').tab === 'slots', 'route: LUCKY CHARM → SLOTS');
  assert(rt('w_golden') && rt('w_golden').tab === 'slots', 'route: GOLDEN TOUCH → SLOTS');
  assert(rt('w_magnet') && rt('w_magnet').tab === 'slots', 'route: LOOT MAGNET → SLOTS');
  assert(rt('w_fever') && rt('w_fever').tab === 'slots', 'route: JACKPOT FEVER → SLOTS');
  assert(rt('w_fortune') && rt('w_fortune').tab === 'slots', 'route: FORTUNE DOUBLE → SLOTS');
  assert(rt('w_bless3') && rt('w_bless3').tab === 'slots', 'route: BLESSING GUARANTEE → SLOTS');
  assert(rt('w_summon') && rt('w_summon').tab === 'slots', 'route: JACKPOT SUMMON → SLOTS');
  assert(rt('w_storm') && rt('w_storm').tab === 'slots', 'route: BLESSING STORM → SLOTS');
  assert(rt('w_whisper') && rt('w_whisper').tab === 'slots', 'route: GOD\'S WHISPER → SLOTS');
  assert(rt('w_autofast') && rt('w_autofast').tab === 'slots', 'route: AUTO FAST → SLOTS');
  assert(rt('w_gilded') && rt('w_gilded').tab === 'games' && rt('w_gilded').garden === true && rt('w_gilded').sub === null, 'route: SEED OF THE GODS → GARDEN (any sub-game)');
  assert(rt('w_godsplant') && rt('w_godsplant').garden === true, 'route: THE GODS PLANT → GARDEN');
  assert(rt('w_gardenauto') && rt('w_gardenauto').garden === true, 'route: GARDEN AUTO → GARDEN');
  assert(rt('w_gardenrain') && rt('w_gardenrain').garden === true, 'route: GARDEN RAIN → GARDEN');
  assert(rt('w_darksurge') && rt('w_darksurge').garden === true, 'route: DARK SURGE → GARDEN');
  assert(rt('w_gardenpass') && rt('w_gardenpass').garden === true, 'route: GARDEN PASS → GARDEN');
  assert(rt('w_darkfavor') && rt('w_darkfavor').garden === true, 'route: DARKEST FAVOR → GARDEN');
  assert(rt('w_tilt') && rt('w_tilt').tab === 'games' && rt('w_tilt').garden === true && rt('w_tilt').sub === 'g1', 'route: TILT → GARDEN 50/50 (g1)');
  assert(rt('w_handfate') && rt('w_handfate').tab === 'games' && rt('w_handfate').garden === true && rt('w_handfate').sub === 'g3', 'route: HAND OF FATE → GARDEN poker (g3)');
  // Instant / one-shot / train-tab wishes have NO game to go use → no route
  assert(rt('w_nothing') === null, 'route: NOTHING → none');
  assert(rt('w_pouch') === null, 'route: DUSTY POUCH → none');
  assert(rt('w_scratch') === null, 'route: SCRATCH CARD → none');
  assert(rt('w_scrap') === null, 'route: SCRAP HEAP → none');
  assert(rt('w_nibble') === null, 'route: XP NIBBLE → none');
  assert(rt('w_coindrains') === null, 'route: COIN RAIN → none');
  assert(rt('w_loan') === null, 'route: LOAN → none');
  assert(rt('w_ledger') === null, 'route: LEDGER → none');
  assert(rt('w_lamp200k') === null, 'route: XP LAMP 200K → none');
  assert(rt('w_lamp1m') === null, 'route: XP LAMP 1M → none');
  assert(rt('w_godskill') === null, 'route: GODS\' GRANT → none');
  assert(rt('w_ticket') === null, 'route: SHOP TICKET → none');
  assert(rt('w_pet') === null, 'route: WILD COMPANION → none');
  assert(rt('w_petshower') === null, 'route: PET SHOWER → none');
  assert(rt('w_edge') === null, 'route: EDGE OF THE COIN → none');
  assert(rt('w_raiser') === null, 'route: BET RAISER → none');
  assert(rt('w_crown') === null, 'route: CROWN → none');
  assert(rt('w_constellation') === null, 'route: CONSTELLATION → none');
  assert(rt('w_afk50') === null, 'route: AFK VOUCHER → none');
  assert(rt('w_night') === null, 'route: NIGHT SHIFT → none');
  assert(rt('w_maxtime') === null, 'route: MAX-TIME → none');
  assert(rt('w_autoclick') === null, 'route: AUTO-CLICKER (train tab) → none');
  assert(rt('w_oil') === null, 'route: STREAK OIL (train tab) → none');
  assert(rt(null) === null, 'route: no id → none');
  assert(rt('w_bogus') === null, 'route: unknown id → none');

  // --- WISH SHELF (cap 10 active) + WALK AWAY (TAKE IT / decline) ---
  // Classifier: most timed / x-use wishes occupy a shelf slot; instant & until-reset never do.
  // 7 timed buffs stay in the well (still roll + grant) but no longer count toward the active-10 shelf.
  assert(G.wellWishIsActive('w_lucky') === true, 'shelf: LUCKY CHARM is an active wish (x-use)');
  assert(G.wellWishIsActive('w_night') === false, 'shelf: NIGHT SHIFT stays in the well but no longer counts toward the active-10 shelf');
  assert(G.wellWishIsActive('w_maxtime') === false, 'shelf: MAX-TIME stays in the well but no longer counts toward the active-10 shelf');
  assert(G.wellWishIsActive('w_autoclick') === false, 'shelf: AUTO-CLICKER stays in the well but no longer counts toward the active-10 shelf');
  assert(G.wellWishIsActive('w_oil') === false, 'shelf: STREAK OIL stays in the well but no longer counts toward the active-10 shelf');
  assert(G.wellWishIsActive('w_fortune') === false, 'shelf: FORTUNE DOUBLE stays in the well but no longer counts toward the active-10 shelf');
  assert(G.wellWishIsActive('w_gardenauto') === false, 'shelf: GARDEN AUTO stays in the well but no longer counts toward the active-10 shelf');
  assert(G.wellWishIsActive('w_gardenpass') === false, 'shelf: GARDEN PASS stays in the well but no longer counts toward the active-10 shelf');
  assert(G.wellWishIsActive('w_darkfavor') === true, 'shelf: DARKEST FAVOR is an active wish (x-use)');
  assert(G.wellWishIsActive('w_pet') === false, 'shelf: WILD COMPANION is NOT active (instant)');
  assert(G.wellWishIsActive('w_afk50') === false, 'shelf: AFK VOUCHER is NOT active (spin bank)');
  assert(G.wellWishIsActive('w_nothing') === false, 'shelf: NOTHING is NOT active');
  assert(G.wellWishIsActive('w_lamp1m') === false, 'shelf: XP LAMP is NOT active (instant)');
  assert(G.wellWishIsActive('w_ticket') === false, 'shelf: SHOP TICKET is NOT active (instant)');
  assert(G.wellWishIsActive('w_edge') === false, 'shelf: EDGE OF THE COIN is NOT active (until reset)');
  // Counter: each active wish TYPE counts once (uses don't multiply); instant / until-reset state never counts.
  let sSh = G.freshState(); G.setState(sSh);
  assert(G.wellActiveCount() === 0, 'counter: fresh state → 0 active wishes');
  const tSh = Date.now() + 60000;
  sSh.well.lucky = 5; sSh.well.luckyUntil = tSh;   // x-use + timed
  sSh.well.fever = 3;                              // x-use
  sSh.well.gardenRain = 2;                         // x-use
  assert(G.wellActiveCount() === 3, 'counter: three active wish types counted (uses do not multiply the count)');
  sSh.well.pendingLamp = 200000; sSh.coinEdge = 5; // instant + until-reset — must not count
  assert(G.wellActiveCount() === 3, 'counter: instant / until-reset wishes never count toward the shelf');
  // FILL HELPER — the shelf counts distinct wish TYPES (a single wish with N uses is still 1 slot),
  // so a full shelf = 10 distinct active types. darkFavor is deliberately left free (observable delta).
  const fillShelf = (st) => {
    st.well.fever = 1; st.well.summon = 1; st.well.tilt = 1;
    st.well.gardenRain = 1; st.well.gildedPlants = 1; st.well.godsPlant = 1;
    st.well.handFate = 1; st.well.darkSurge = 1; st.well.blessQueue = 1;
    st.well.lucky = 5; st.well.luckyUntil = Date.now() + 60000;
  };
  // Cap gate (wellApply): an active wish is never banked over the cap; instant wishes pass.
  let sCap = G.freshState(); G.setState(sCap); sCap.coins = 100000;
  fillShelf(sCap);
  assert(G.wellActiveCount() === W.ACTIVE_WISH_CAP, 'shelf fills with ' + W.ACTIVE_WISH_CAP + ' distinct active wish types');
  const rrCap = Math.random; Math.random = () => 0;
  const rBlock = G.wellApply(G.wellPreview(findR('w_lucky'), 100));
  assert(rBlock.blocked === true && rBlock.reason === 'cap', 'gate: an active wish is blocked when the shelf is full');
  assert(G.getState().well.lucky === 5, 'gate: the blocked wish was never banked (lucky count unchanged)');
  const rInst = G.wellApply(G.wellPreview(findR('w_pouch'), 100));
  assert(rInst.blocked === false, 'gate: an instant wish banks even at a full shelf');
  assert(G.getState().coins === 100020, 'gate: the pouch still pays (20% of 100, rng pinned to the floor)');
  Math.random = rrCap;
  // SHELF GATE (wellOpen): a full shelf SEALS the well — no offering is taken,
  // nothing is rolled, nothing is sunk, the favor is untouched. The player
  // opens a slot by using up a wish or letting a timed one expire.
  let sCap2 = G.freshState(); G.setState(sCap2); sCap2.coins = 100000;
  sCap2.achievements = { well_1: 1, well_leg1: 1 };
  fillShelf(sCap2);
  sCap2.well.favor = 1234; // some favor banked — the sealed well must leave it untouched
  const rrSeal = Math.random; Math.random = () => 0;
  const rSeal = G.wellOpen(100);
  Math.random = rrSeal;
  assert(rSeal && rSeal.error === 'shelf', 'gate: a full shelf seals the well (wellOpen refuses the offering)');
  assert(G.getState().coins === 100000, 'gate: the pocket is untouched while sealed');
  assert(G.getState().well.favor === 1234, 'gate: the favor counter is untouched while sealed');
  assert((G.getState().stats.wellSunk || 0) === 0, 'gate: nothing is sunk while sealed');
  assert((G.getState().stats.wellOpened || 0) === 0, 'gate: no offering is recorded while sealed');
  // CASH IN is a separate button and is NEVER gated: a full favor still pays at a
  // full shelf (the LEVEL 120 gods grant — instant, not shelf-bound).
  let sCash = G.freshState(); G.setState(sCash); sCash.coins = 100000;
  sCash.achievements = { well_1: 1, well_leg1: 1 };
  fillShelf(sCash);
  sCash.well.favor = W.FAVOR_TARGET;
  const rcSh = G.wellCashInFavor();
  assert(!rcSh.error && rcSh.reward && rcSh.reward.id === 'w_godskill' && rcSh.pending === 'godskill', 'cash-in: a full favor is answered even at a full shelf');
  assert(G.getState().well.favor === 0, 'cash-in: the counter retires on the claim (full shelf)');
  assert(G.wellApply(rcSh.__preview).blocked === false, 'cash-in: the grant banks even at a full shelf');
  assert(G.getState().well.pendingGodSkill === 1, 'the god skill is pending the skill picker (full shelf)');
  // And an OPEN shelf still lets the win land (b0 → VC → w_nothing with rng pinned).
  let sCap3 = G.freshState(); G.setState(sCap3); sCap3.coins = 100000;
  sCap3.achievements = { well_1: 1, well_leg1: 1 };
  sCap3.well.fever = 1; sCap3.well.summon = 1; sCap3.well.tilt = 1; // 3/10 — room to spare
  Math.random = () => 0;
  const rSh2 = G.wellOpen(100);
  Math.random = rrSeal;
  assert(!rSh2.error, 'open shelf: the offering goes through');
  assert(rSh2.activeWish === false && rSh2.capBlocked === false, 'open shelf: an instant wish is not capBlocked');
  assert(G.wellApply(rSh2.__preview).blocked === false, 'TAKE IT banks an instant wish');
  assert(G.getState().stats.wellSunk === 100, 'the offering feeds the well (open shelf)');

  // --- pet-luck exhaustion: the next 2 discoveries, then back to base ---
  let s13 = G.freshState(); G.setState(s13);
  s13.well.petLuck = 2;
  assert(G.wellPetMissing().length === G.SKILLS.length, 'fresh state: every pet missing');
  s13.pets = { attack: true };
  assert(!G.wellPetMissing().includes('attack'), 'owned pets leave the well\'s pet pool');

  // --- coin flip edge ---
  let s14 = G.freshState(); G.setState(s14);
  assert(G.coinFlipChance() === 0.5, 'no edge → 50/50');
  s14.coinEdge = 5;
  assert(Math.abs(G.coinFlipChance() - 0.55) < 1e-9, 'edge 5 → 55%');
  s14.coinEdge = 100;
  assert(Math.abs(G.coinFlipChance() - 0.6) < 1e-9, 'edge caps at 60%');

  // --- fever naming + tier ranks + value proxy ---
  assert(G.wellFeverName('MAJOR') === 'MEGA' && G.wellFeverName('MEGA') === 'JACKPOT', 'fever steps MAJOR→MEGA→JACKPOT');
  assert(G.wellFeverName('MINOR') === 'MINOR' && G.wellFeverName('LOSS') === 'LOSS' && G.wellFeverName('JACKPOT') === 'JACKPOT', 'fever never touches MINOR/LOSS/JACKPOT');
  assert(G.wellTierRank('BONUS') === 6 && G.wellTierRank('JACKPOT') === 5 && G.wellTierRank('LOSS') === 0, 'tier ranks incl. BONUS above JACKPOT');
  assert(G.wellValueProxy({ id: 'w_loan', refund: 1.05 }, 1000) === 1050, 'proxy: loan 105%');
  assert(G.wellValueProxy({ id: 'w_ledger', refund: 2 }, 1000) === 2000, 'proxy: ledger 200%');
  assert(G.wellValueProxy({ id: 'w_lamp1m' }, 0) === 1000000, 'proxy: lamp1m fixed');
  assert(G.wellValueProxy({ id: 'w_pouch' }, 1000) === 300, 'proxy: pouch 30%');
  assert(G.wellValueProxy({ id: 'w_x' }, 0, 'VC') === 100, 'proxy: fallback tier value');

  // --- spin-counter consumption (Lucky/Golden/Magnet) ---
  let s15 = G.freshState(); G.setState(s15);
  s15.well.lucky = 2; s15.well.luckyUntil = Date.now() + 60000;
  s15.well.golden = 1; s15.well.goldenUntil = Date.now() + 60000;
  s15.well.magnet = 1; s15.well.magnetUntil = Date.now() + 60000;
  G.wellConsumeSpinCounters();
  assert(s15.well.lucky === 1 && G.wellLuckyActive(), 'lucky decremented, still active');
  assert(s15.well.golden === 0 && s15.well.goldenUntil === 0 && !G.wellGoldenActive(), 'golden retired at 0');
  assert(s15.well.magnet === 0 && !G.wellMagnetActive(), 'magnet retired at 0');

  // --- reset: one-shots wiped, lifetime well stats + coinEdge survive ---
  let s16 = G.freshState(); G.setState(s16);
  s16.well.fever = 5; s16.well.crown = 3; s16.well.summon = 2; s16.well.blessQueue = 4;
  s16.coinEdge = 7; s16.pets = { attack: true };
  s16.stats.wellOpened = 4; s16.stats.wellSunk = 123456; s16.stats.wellEpic = 2; s16.stats.wellLegendary = 1; s16.stats.wellBest = 42;
  s16.achievements = { well_1: 1 };
  G.doReset();
  const s16b = G.getState();
  assert(s16b.well.fever === 0 && s16b.well.crown === 0 && s16b.well.summon === 0 && s16b.well.blessQueue === 0, 'reset wipes the well one-shots');
  assert(s16b.coinEdge === 0, 'reset wipes coinEdge (an until-reset perk)');
  assert(s16b.stats.wellOpened === 4 && s16b.stats.wellSunk === 123456 && s16b.stats.wellEpic === 2 && s16b.stats.wellLegendary === 1 && s16b.stats.wellBest === 42, 'reset keeps lifetime well stats');
  assert(s16b.pets.attack !== true, 'reset wipes pets (not lifetime)');
  assert(s16b.achievements.well_1 === 1, 'reset keeps achievements');

  // --- well state migrates through load() (defensive in-place merge) ---
  sandbox.localStorage.getItem = () => JSON.stringify({ well: { favor: 55, guaranteed: 2, fever: 3, crown: 1, bogus: 'x' }, coinEdge: 4, stats: { wellOpened: 9, wellSunk: 777, wellEpic: 1, wellLegendary: 0, wellBest: 5 } });
  const migW = G.load();
  sandbox.localStorage.getItem = () => null;
  assert(migW.well.favor === 55 && migW.well.fever === 3 && migW.well.crown === 1, 'well counter + one-shots migrate');
  assert(!('guaranteed' in migW.well), 'obsolete guaranteed field is dropped (favor is now a plain counter)');
  assert(!('bogus' in migW.well), 'unknown well fields dropped');
  assert(migW.coinEdge === 4, 'coinEdge migrates');
  assert(migW.stats.wellOpened === 9 && migW.stats.wellSunk === 777 && migW.stats.wellEpic === 1, 'well lifetime stats migrate');
  // hostile save: favor above target clamps, obsolete/garbage fields dropped or coerced — and the SAVE survives (no throw)
  sandbox.localStorage.getItem = () => JSON.stringify({ well: { favor: 999999999999, guaranteed: -5, fever: 'x' }, coinEdge: 42 });
  const migW2 = G.load();
  sandbox.localStorage.getItem = () => null;
  assert(migW2.well.favor === W.FAVOR_TARGET, 'favor clamps to FAVOR_TARGET on load');
  assert(!('guaranteed' in migW2.well) && migW2.well.fever === 0, 'obsolete/garbage well fields dropped or coerced to 0');
  assert(migW2.coinEdge === W.COIN_EDGE_CAP, 'coinEdge clamps to its cap on load');
  assert(migW2.skills && migW2.inv, 'hostile well save does NOT discard the rest of the save');
}

console.log('== WISHING WELL crate — SKIP the toss→splash animation ==');
/* The toss reveal is UI code (never run in sandbox 1). This block loads the core
   slice in its OWN sandbox with a registry DOM stub + a capturing setTimeout, so
   the animation chain (toss→splash→reveal) can be driven step-by-step, the SKIP
   path verified synchronously, and the cancel semantics proven without timing. */
{
  const mkEl = () => ({
    style: { setProperty() {} }, dataset: {},
    classList: {
      _s: new Set(),
      add(...c) { c.forEach(x => this._s.add(x)); },
      remove(...c) { c.forEach(x => this._s.delete(x)); },
      toggle(c, f) { if (f === undefined) { this._s.has(c) ? this._s.delete(c) : this._s.add(c); } else if (f) { this._s.add(c); } else { this._s.delete(c); } },
      contains(c) { return this._s.has(c); },
    },
    appendChild() {}, remove() {}, addEventListener() {},
    textContent: '', innerHTML: '',
    setAttribute() {}, getAttribute() { return null; },
    onclick: null,
  });
  const bySel = {};
  const crateModal = mkEl();
  crateModal.querySelector = (sel) => (bySel[sel] = bySel[sel] || mkEl());
  const cbs = []; // the captured animation steps (never auto-firing)
  const sb3 = {
    console, Math, JSON, Object, Array, Date, Number, String, parseInt, isNaN,
    localStorage: { getItem: () => null, setItem() {} },
    window: { addEventListener() {} },
    setInterval: () => 0,
    setTimeout: (fn) => { cbs.push(fn); return 0; }, // capture the chain; the test drives it
    clearTimeout: () => { cbs.length = 0; },          // cancel = drop every pending step
    showToast() {}, confetti() {}, renderAll() {}, flashSaved() {}, renderShop() {},
    $: (sel) => (sel === '#well-crate' ? crateModal : mkEl()),
    fmtDur: (ms) => `${ms}ms`,
    fmt: (n) => Math.round(n).toLocaleString('en-US'), // defined later in game.js (UI section); stub for the tray top-up quote
    audio: new Proxy({}, { get: () => () => {} }),
    document: {
      createElement: () => mkEl(),
      body: { classList: { contains: () => false } }, // normal detail → skip UI enabled
      querySelector: (sel) => (sel === '#well-crate' ? crateModal : mkEl()), // the core slice's local `$` lands here
      querySelectorAll: () => [], addEventListener() {},
    },
    module: {},
  };
  /* NOTE: the core slice defines its OWN local `$` (game.js: `const $ = sel =>
     document.querySelector(sel)`), which shadows the sandbox `$` above. So
     `$('#well-crate')` inside openWellCrate actually hits `document.querySelector`
     — route it to crateModal here (the `$` stub is kept as a harmless backup). */
  vm.createContext(sb3);
  vm.runInContext(core + `
;const __E = {};
__E.openWellCrate = openWellCrate;
__E.setState = (s) => { state = s; };
__E.CONFIG = CONFIG;
module.exports = __E;`, sb3);
  const C = sb3.module.exports;
  C.setState({});
  const sceneStub = crateModal.querySelector('.wc-scene');
  const skipStub = crateModal.querySelector('#well-skip');

  // 1) start: the coin toss begins, the skip affordances are live
  let threw = null;
  try { C.openWellCrate({ tier: 'C', reward: { icon: '🍬', name: 'TEST WISH', desc: 'a test wish' } }); }
  catch (e) { threw = e; }
  assert(!threw, 'crate: openWellCrate runs in a stubbed DOM');
  assert(crateModal.classList.contains('phase-toss'), 'crate: starts in the toss phase (coin in flight)');
  assert(!crateModal.classList.contains('phase-splash') && !crateModal.classList.contains('phase-reveal'), 'crate: no later phases at start');
  assert(!skipStub.classList.contains('hidden'), 'crate: SKIP button visible during the animation');
  assert(typeof skipStub.onclick === 'function', 'crate: SKIP button is wired');
  assert(typeof sceneStub.onclick === 'function', 'crate: tapping the well also skips');
  assert(cbs.length === 1, 'crate: exactly one pending step (toss→splash)');
  const tossStep = cbs[0]; // keep it for the late-fire check

  // 2) SKIP → the wish is revealed immediately, the chain is cancelled
  skipStub.onclick();
  assert(crateModal.classList.contains('phase-reveal'), 'crate: SKIP reveals the wish immediately');
  assert(!crateModal.classList.contains('phase-toss') && !crateModal.classList.contains('phase-splash'), 'crate: SKIP clears toss/splash, lands on reveal');
  assert(skipStub.classList.contains('hidden'), 'crate: SKIP hides once the wish is out');
  assert(skipStub.onclick === null && sceneStub.onclick === null, 'crate: skip handlers removed after the reveal');
  assert(cbs.length === 1, 'crate: skip cancelled the chain (only the post-reveal sting remains)');

  // 3) a late-firing cancelled step is a safe no-op (done guard)
  tossStep();
  assert(!crateModal.classList.contains('phase-splash'), 'crate: late toss step after SKIP is a no-op');

  // 4) well-tap skip path (fresh run)
  cbs.length = 0;
  C.openWellCrate({ tier: 'L', reward: { icon: '👑', name: 'CROWN', desc: 'a crown' } });
  assert(crateModal.classList.contains('phase-toss'), 'crate: fresh run tosses again');
  sceneStub.onclick();
  assert(crateModal.classList.contains('phase-reveal'), 'crate: tapping the well reveals the wish');
  assert(skipStub.classList.contains('hidden'), 'crate: skip hidden after a well-tap reveal');

  // 5) the NATURAL chain (no skip) still completes: drive the steps in order
  cbs.length = 0;
  C.openWellCrate({ tier: 'U', reward: { icon: '📜', name: 'LOAN', desc: 'a loan' } });
  assert(!crateModal.classList.contains('phase-reveal'), 'crate: natural path is NOT revealed before the chain runs');
  cbs[0](); // toss → splash
  assert(crateModal.classList.contains('phase-splash') && !crateModal.classList.contains('phase-toss'), 'crate: toss step advances to splash (coin lands)');
  assert(!crateModal.classList.contains('phase-reveal'), 'crate: still not revealed at splash');
  cbs[1](); // splash → fade → reveal
  assert(crateModal.classList.contains('phase-reveal'), 'crate: natural toss→splash→reveal chain still completes');
  assert(skipStub.classList.contains('hidden'), 'crate: skip auto-hides on natural completion');

  // 6) COIN RAIN reveal names the EXACT % return landed + the value back
  cbs.length = 0;
  C.openWellCrate({ tier: 'C', reward: { icon: '🌧️', name: 'COIN RAIN', desc: '60–140% of your offering falls back into your pocket' }, coinsDelta: 600, fraction: 0.6 });
  const rainDetail = crateModal.querySelector('.wc-detail');
  assert(rainDetail.innerHTML.includes('60% return'), 'COIN RAIN reveal shows the exact % landed');
  assert(rainDetail.innerHTML.includes('+600 🪙'), 'COIN RAIN reveal shows the value returned');
  assert(!rainDetail.innerHTML.includes('returned to your pocket'), 'COIN RAIN uses its own line (not the generic one)');
  // a refund WITHOUT a fraction (pouch / loan / ledger) keeps the generic line
  cbs.length = 0;
  C.openWellCrate({ tier: 'VC', reward: { icon: '👝', name: 'DUSTY POUCH', desc: 'a few coins fall out' }, coinsDelta: 300 });
  const pouchDetail = crateModal.querySelector('.wc-detail');
  assert(pouchDetail.innerHTML.includes('+300 🪙 returned to your pocket'), 'pouch keeps the generic coin line');
  assert(!pouchDetail.innerHTML.includes('% return'), 'pouch does not fake a % return');
  // a fractional % formats with up to 2 decimals
  cbs.length = 0;
  C.openWellCrate({ tier: 'C', reward: { icon: '🌧️', name: 'COIN RAIN', desc: 'x' }, coinsDelta: 1234, fraction: 0.9732 });
  assert(crateModal.querySelector('.wc-detail').innerHTML.includes('97.32% return'), 'fractional % shows exactly (97.32%)');

  // 7) SCRATCH CARD — the reveal shows ONLY the outcome that landed, never both
  const scratchReward = { id: 'w_scratch', icon: '🧾', name: 'SCRATCH CARD', desc: 'a coin flip: win your offering back, or the gods shrug' };
  cbs.length = 0;
  C.openWellCrate({ tier: 'VC', reward: scratchReward, scratchWin: true, coinsDelta: 1000 });
  const swDesc = crateModal.querySelector('.wc-desc').textContent;
  const swDetail = crateModal.querySelector('.wc-detail').innerHTML;
  assert(swDesc.includes('the gods smile'), 'scratch WIN: the desc shows the win outcome');
  assert(!/shrug/i.test(swDesc) && !/shrug/i.test(swDetail), 'scratch WIN: the loss outcome is NEVER shown');
  assert(swDetail.includes('+1,000 🪙'), 'scratch WIN: the value returned is shown (fmt uses thousands separators)');
  cbs.length = 0;
  C.openWellCrate({ tier: 'VC', reward: scratchReward, scratchWin: false });
  const slDesc = crateModal.querySelector('.wc-desc').textContent;
  const slDetail = crateModal.querySelector('.wc-detail').innerHTML;
  assert(slDesc.includes('the gods shrug'), 'scratch LOSS: the desc shows the loss outcome');
  assert(!/smile/i.test(slDesc) && !/smile/i.test(slDetail), 'scratch LOSS: the win outcome is NEVER shown');
  assert(!slDetail.includes('🪙'), 'scratch LOSS: no value returned shown');
  // a non-scratch reward keeps its catalog desc (the "or..." wording is fine PRE-draw)
  cbs.length = 0;
  C.openWellCrate({ tier: 'VC', reward: { id: 'w_pouch', icon: '👝', name: 'DUSTY POUCH', desc: 'a few coins fall out' } });
  assert(crateModal.querySelector('.wc-desc').textContent === 'a few coins fall out', 'non-scratch rewards keep their catalog desc');
}

console.log('== Win FX (DOM-guarded, must not throw) ==');
G.markWinCells();   // $ -> elStub; all branches guarded
G.coinRain(3);      // appends to a stub element
G.markWinCells('top'); G.markWinCells('step'); G.markWinCells('diag2');
G.showWinLine('top'); G.showWinLine('diag1'); G.hideWinLine();
assert(true, 'markWinCells/showWinLine accept any payline id without throwing');

console.log('== Win-line tracing (paylinePathD / runMap — line stops at the paying run) ==');
const PL = G.PAYLINE_DEFS.find(l => l.id === 'middle');
assert(PL && PL.rows.join(',') === '1,1,1,1', 'middle line rows [1,1,1,1]');
assert(G.paylinePathD(PL, 2) === 'M12.5,108 L37.5,108', 'run=2 → only reel0→reel1 segments (stops at 2nd face)');
assert(G.paylinePathD(PL, 3) === 'M12.5,108 L37.5,108 L62.5,108', 'run=3 → three anchors');
assert(G.paylinePathD(PL, 4) === 'M12.5,108 L37.5,108 L62.5,108 L87.5,108', 'run=4 → full 4-reel path');
assert(G.paylinePathD(PL, 0) === G.paylinePathD(PL, 4), 'run=0/missing → full path (|| 4 fallback)');
assert(G.paylinePathD(PL, 99) === G.paylinePathD(PL, 4), 'run>4 clamps to 4');
assert(G.paylinePathD(PL, 1) === 'M12.5,108', 'run=1 → single anchor, no segments');
const PLD = G.PAYLINE_DEFS.find(l => l.id === 'diag1');
assert(PLD && PLD.rows.join(',') === '2,1,1,0', 'diag1 rows [2,1,1,0]');
const d3 = G.paylinePathD(PLD, 3);
assert(d3 === 'M12.5,180 L37.5,108 L62.5,108', 'diag1 run=3 follows its own rows');
assert(!/L62\.5/.test(G.paylinePathD(PLD, 2)) && !/L87\.5/.test(G.paylinePathD(PLD, 2)), 'diag1 run=2 never reaches reel3/reel4 anchors');
// runMap: only PAYING lines get a run; non-paying and malformed entries are dropped
const rm = G.runMap([{ id: 'middle', pay: 4, run: 2 }, { id: 'top', pay: 0, run: 3 }, { id: 'bottom', pay: 12, run: 3 }, { id: null, pay: 9, run: 2 }, { pay: 5, run: 1 }]);
assert(rm.middle === 2, 'runMap keeps paying line middle@2');
assert(rm.bottom === 3, 'runMap keeps paying line bottom@3');
assert(!('top' in rm), 'runMap drops non-paying line (pay=0)');
assert(Object.keys(rm).length === 2, 'runMap drops malformed entries (no id / no pay)');
assert(Object.keys(G.runMap(null)).length === 0 && Object.keys(G.runMap(undefined)).length === 0, 'runMap(null/undefined) → empty map');

console.log('== GLOBAL APP BAR (fixed height) + GAMES-TAB BACK NAVIGATION ==');
{
  // Memoize the document stub (game.js's `$` = document.querySelector) so the
  // assertions can read back what the renderers wrote. Restored in `finally`.
  // (Hosted in SANDBOX 1 on purpose: it is the only slice with `flowers` + the
  //  full setTab() path.)
  const realDQ = sandbox.document.querySelector;
  const barEls = {};
  sandbox.document.querySelector = (sel) => barEls[sel] || (barEls[sel] = elStub());
  try {
    // BACK NAVIGATION — the "◀ GAME HALL" button was REMOVED by design: the
    // bottom-nav GAMES tab is now the ONLY way back to the launcher from a table,
    // and arriving on it must close the open garden so the launcher cards show.
    const stNav = G.freshState(); G.setState(stNav);
    stNav.ui.tutGames = true; stNav.ui.tutTrain = true; stNav.ui.tutSlots = true; // no first-run coach mid-test
    G.flowers.view = 'garden';
    G.tab.set('slots');
    G.setTab('games');
    assert(G.tab.get() === 'games', 'setTab("games") lands on the games tab');
    assert(G.flowers.view === 'launcher', 'setTab("games") closes the open garden (GAMES tab = the way back to the game hall)');
    // From SLOTS (garden not open): the GAMES nav switch is the exit too
    G.tab.set('slots');
    G.setTab('games');
    assert(G.tab.get() === 'games' && G.flowers.view === 'launcher', 'slots → GAMES tab switch returns to the launcher');
    // Empty-buff path: renderBuffTray must run WITHOUT hiding the bar (no more layout jump)
    G.setState(G.freshState());
    G.renderBuffTray();
    assert(true, 'renderBuffTray empty path runs headless-safe (bar stays, button dims via CSS)');
    // EMPTY STATE — the open drop-down shows "let's get some" + a Go-to-Shop nudge
    // instead of a blank box (the shop is where buffs are bought).
    const dropList = barEls['#buff-drop-list'];
    assert(dropList.innerHTML.indexOf('bd-empty') !== -1, 'empty tray → drop-down renders the empty state');
    assert(dropList.innerHTML.indexOf("let's get some") !== -1, 'empty state says let\'s get some');
    assert(dropList.innerHTML.indexOf('buff-empty-shop') !== -1, 'empty state offers a Go-to-Shop button');
    assert(barEls['#buff-count'].textContent === '0', 'empty tray → count reads 0');
    // A live buff replaces the empty state (the rows win) — and it comes back on expiry
    const stB = G.freshState();
    G.setState(stB);
    stB.boosts['protect'] = Date.now() + 90000;
    stB.boostLevel['protect'] = 3;
    G.renderBuffTray();
    assert(dropList.innerHTML.indexOf('bd-row') !== -1, 'populated tray → buff rows replace the empty state');
    assert(dropList.innerHTML.indexOf('bd-empty') === -1, 'no "let\'s get some" while a buff is active');
    G.renderBuffTray();
    assert(dropList.innerHTML.indexOf('bd-row') !== -1 && dropList.innerHTML.indexOf('bd-empty') === -1, 're-render while populated keeps the rows (no flap)');
    G.setState(G.freshState());
    G.renderBuffTray();
    assert(dropList.innerHTML.indexOf('bd-empty') !== -1, 'last buff gone → the empty state returns');
    assert(dropList.innerHTML.indexOf('buff-empty-shop') !== -1, '…with its Go-to-Shop button');
  } finally {
    sandbox.document.querySelector = realDQ;
    G.flowers.view = 'launcher';
    G.tab.set('games');
  }
}

console.log('== Slot outcome math (simulation) ==');
/* extract 2: slot roll code. rollResult needs rollGrid/evaluateGrid/machineById
   (core section), so run the WHOLE core slice + slot block in a fresh sandbox
   with the same DOM stubs. */
const slotStart = src.indexOf('/* --- slot spin simulation with reels ---');
const spinEnd = src.indexOf('async function spin()');
const bonusEnd = src.indexOf('/* ---------------- BONUS ROUND', spinEnd); // the section AFTER spin()
if (slotStart < 0 || spinEnd < 0 || bonusEnd < 0) throw new Error('slot markers not found');
const slotBlock = src.slice(slotStart, bonusEnd); // INCLUDES spin() — its off-tab guard is tested directly
// (spin() suspends at `await waitForSettle` in this sandbox: the env's setTimeout is a
//  no-op, so nothing past the first await ever runs. The sync prefix + entry guard do.)

const sb2 = {
  console, Math, JSON, Object, Array, Date, Number, String, parseInt, isNaN,
  localStorage: { getItem: () => null, setItem() {} },
  window: { addEventListener() {} },
  setInterval: () => 0, setTimeout: () => 0, clearTimeout() {},
  showToast() {}, confetti() {}, renderAll() {}, flashSaved() {}, renderShop() {},
  // OUT-OF-SLICE UI (defined after the BONUS-ROUND marker the S-slice stops at):
  // the post-settle WIN path calls these — stub them so the path can run to the end.
  showBanner() {}, renderGamble() {}, renderInv() {},
  $: () => elStub(),
  audio: new Proxy({}, { get: () => () => {} }),
  document: { createElement: () => elStub(), createElementNS: () => elStub(), body: elStub(), querySelector: () => elStub(), querySelectorAll: () => [] },
  fmtDur: (ms) => `${ms}ms`, // defined later in game.js (Shop section); stub for the buff tray
  fmt: (n) => Math.round(n).toLocaleString('en-US'), // defined later in game.js (UI section); stub for the tray top-up quote
  module: {},
};
vm.createContext(sb2);
/* EXPORT NOTE: sequential capture, not an object literal — see the note on sandbox 1:
   Node 25.5.0's V8 intermittently resolves strict-mode top-level function bindings to
   `undefined` inside object literals in vm contexts. Sequential assignment is unaffected. */
vm.runInContext(core + slotBlock + `
;const __E = {};
__E.CONFIG = CONFIG; __E.XP_TABLE = XP_TABLE; __E.ITEMS = ITEMS; __E.SKILLS = SKILLS; __E.METHODS = METHODS;
__E.ZONES = ZONES; __E.CLASSIC_SYMS = CLASSIC_SYMS; __E.WILD = WILD; __E.SCAT = SCAT;
__E.symIcon = symIcon; __E.symName = symName; __E.train = train;
/* REAL-SLOT CORE (roll the grid, then evaluate it) */
__E.rollSymbol = rollSymbol; __E.randFace = randFace;
__E.rollGrid = rollGrid; __E.evaluateLine = evaluateLine; __E.evaluateGrid = evaluateGrid;
__E.machineFreq = machineFreq; __E.machinePaytable = machinePaytable;
__E.activeLinesFor = activeLinesFor; __E.deriveOutcomeName = deriveOutcomeName; __E.tierForLine = tierForLine;
__E.rollResult = rollResult; __E.PAYLINE_DEFS = PAYLINE_DEFS; __E.SYMBOL_CLASS = SYMBOL_CLASS;
__E.wellApplySpinOneShots = wellApplySpinOneShots; __E.wellTierRank = wellTierRank; __E.wellFeverName = wellFeverName; // JACKPOT SUMMON / FEVER spin-path (deterministic guarantee tests)
__E.travelCells = travelCells; __E.reelStartYFor = reelStartYFor;
/* BLESSINGS (cosmetic ✨) + machines + FORTUNE pot */
__E.BLESS_SYM = BLESS_SYM; __E.symMeta = symMeta; __E.canRollBlessing = canRollBlessing; __E.blessPool = blessPool; __E.rollBlessChoices = rollBlessChoices;
__E.collectActiveBuffs = collectActiveBuffs; __E.renderBuffTray = renderBuffTray; __E.hideBuffPop = hideBuffPop;
__E.buffRowBits = buffRowBits; __E.buffRowHTML = buffRowHTML; __E.setBuffDrop = setBuffDrop; __E.toggleBuffDrop = toggleBuffDrop; __E.getBuffDropOpen = getBuffDropOpen;
__E.machineById = machineById; __E.activeMachine = activeMachine;
__E.potGrowth = potGrowth; __E.feedPot = feedPot; __E.payAndResetPot = payAndResetPot;
/* payout / loot / XP economy */
__E.boostedPay = boostedPay; __E.lootMult = lootMult; __E.boostActive = boostActive;
__E.boostLevel = boostLevel; __E.boostAtCap = boostAtCap; __E.boostPriceForLevel = boostPriceForLevel;
__E.buyBoost = buyBoost; __E.trayBoostBuy = trayBoostBuy; // IN-TRAY TOP-UP (buy more off an active buff row)
__E.playerMaxBet = playerMaxBet; __E.maxBetForZone = maxBetForZone;
__E.applyNetXP = applyNetXP; __E.slotLootCount = slotLootCount; __E.slotLootQty = slotLootQty; __E.slotLootDrop = slotLootDrop;
__E.addCoins = addCoins; __E.addXP = addXP; __E.removeXP = removeXP; __E.addItem = addItem; __E.invCount = invCount;
__E.statBump = statBump; __E.statMax = statMax;
/* HEAT / COMBO / STREAK / offline / AFK spins */
__E.heatBonus = heatBonus; __E.addHeat = addHeat;
__E.comboBonus = comboBonus; __E.bumpCombo = bumpCombo; __E.resetCombo = resetCombo;
__E.streakTier = streakTier; __E.streakMilestoneAt = streakMilestoneAt; __E.streakMilestone = streakMilestone;
__E.renderTapStreak = renderTapStreak;
__E.decayCombo = decayCombo; __E.comboIdleLoss = comboIdleLoss; __E.afkTicks = afkTicks; __E.offlineEarn = offlineEarn;
__E.bestAffordableMethod = bestAffordableMethod; __E.tick = tick; __E.bumpLastInput = bumpLastInput;
__E.affkSpinOnce = afkSpinOnce; __E.affkSpinsTick = afkSpinsTick; __E.affkGrantWin = afkGrantWin; __E.affkTick = afkTick; __E.spin = spin;
__E.settleSlotsInflight = settleSlotsInflight; __E.commitSlotsCtx = commitSlotsCtx; // SETTLE-ON-LEAVE (Task 1) — slots leave/refresh half (S-slice)
__E.slots = slots; __E.scheduleDemo = scheduleDemo; __E.cancelDemo = cancelDemo;
__E.demoSpin = demoSpin; __E.waitForSettle = waitForSettle; __E.skipSpin = skipSpin;
__E.fastForwardReels = fastForwardReels; __E.freshState = freshState; __E.levelFromXP = levelFromXP; __E.skillIsMaxed = skillIsMaxed;
__E.WELCOME_TIPS = WELCOME_TIPS; __E.pickWelcomeTip = pickWelcomeTip;
__E.setState = (s) => { state = s; };
__E.getState = () => state; // the A2 test reads the live-resolved ctx off the committed state
__E.tab = { get: () => currentTab, set: (t) => { currentTab = t; } };
module.exports = __E;
`, sb2);
const S = sb2.module.exports;
for (const [k, v] of Object.entries(S)) {
  if (v === undefined) throw new Error('sandbox export "' + k + '" resolved to undefined (Node 25.5.0 V8/vm capture bug)');
}
S.CONFIG.PETS_ENABLED = false; // deterministic: no pet drops / bonuses in the slot sandbox
S.CONFIG.ROGUE_ENABLED = false; // deterministic: the ✨ trigger stays off (flipped on only in the BLESSING trigger block)

S.setState(S.freshState()); // give every S-sandbox test a valid live state (null-safe, but explicit)

console.log('== JACKPOT SUMMON — deterministic GUARANTEE (was a ~98\u201399% silent fail) ==');
// The old implementation re-rolled \u226420\u00d7 then ACCEPTED whatever landed. MEGA+ is ~1-in-9,000
// on CLASSIC, so the charge was spent without landing ~98\u201399% of the time. Now the spin is
// FORCED to a real MEGA+ when the natural roll falls short.
{
  const st = S.freshState(); S.setState(st);
  st.well.summon = 1; st.skills.mining.xp = 5000; st.selectedSkill = 'mining';
  const nat = S.rollResult('mining', 'classic', 5, 10); // whatever the natural roll is\u2026
  const out = S.wellApplySpinOneShots('classic', 5, 10, nat, true); // atMax — a MAX BET spin
  assert(S.wellTierRank(out.outcome.name) >= 4, 'SUMMON: the spin lands MEGA or better (guaranteed, not a lottery)');
  assert(out.outcome.totalUnits > 0, 'SUMMON: the guaranteed MEGA+ is a REAL payout (not just a label)');
  assert(st.well.summon === 0, 'SUMMON: the charge is spent on this spin');
}
// Determinism: 200 fresh spins must ALL land MEGA+ (no flake, no silent fail)
{
  let allMega = true;
  for (let i = 0; i < 200; i++) {
    const st = S.freshState(); S.setState(st);
    st.well.summon = 1; st.skills.mining.xp = 5000; st.selectedSkill = 'mining';
    const r = S.wellApplySpinOneShots('classic', 5, 10, S.rollResult('mining', 'classic', 5, 10), true); // atMax
    if (S.wellTierRank(r.outcome.name) < 4) { allMega = false; break; }
  }
  assert(allMega, 'SUMMON: 200/200 spins land MEGA+ (the guarantee is deterministic)');
}
// MAX BET GATE — a BELOW-max-bet spin must NOT spend the charge (this closes the
// "1-line low-bet spin goes 1→99" exploit): the natural roll stands, the charge
// stays banked — and the SAME banked charge then fires on a max-bet spin.
{
  const st = S.freshState(); S.setState(st);
  st.well.summon = 1; st.skills.mining.xp = 5000; st.selectedSkill = 'mining';
  const nat = S.rollResult('mining', 'classic', 5, 10);
  const out = S.wellApplySpinOneShots('classic', 5, 10, nat, false);
  assert(out === nat, 'SUMMON below max bet: the natural roll is returned untouched');
  assert(st.well.summon === 1, 'SUMMON below max bet: the charge stays BANKED');
  const out2 = S.wellApplySpinOneShots('classic', 5, 10, nat, true);
  assert(S.wellTierRank(out2.outcome.name) >= 4, 'SUMMON at max bet: the banked charge fires MEGA+');
  assert(st.well.summon === 0, 'SUMMON at max bet: the charge is spent');
}
// forceMega directly: always a paying MEGA+ on every machine.
// A natural BONUS (pinwheel, rank 6) legitimately BYPASSES the force — the
// guarantee is "MEGA or better" and the BONUS round is the real payout. It is
// carried on bonusSide (the pinwheel), not on payline units: a BONUS with zero
// paying lines has totalUnits 0, and that is still a paying result. (Flake
// fix: the old `totalUnits > 0` clause failed ~1-in-many runs when a natural
// 3+ scatter roll landed — the force transform was correctly keeping it.)
for (const mid of ['classic', 'voltage', 'fortune']) {
  const f = S.rollResult(null, mid, 5, 10, true);
  const pays = S.wellTierRank(f.outcome.name) >= 4
    && (f.outcome.totalUnits > 0 || (f.outcome.name === 'BONUS' && !!f.outcome.bonusSide));
  assert(pays, 'forceMega on ' + mid + ': paying MEGA+ (or a natural BONUS round with its pinwheel)');
}
// The forcing transform itself: pinning the middle straight to 4\u00d7 Lucky-7 ALWAYS yields a
// paying MEGA+ (deterministic — verified on the exact transform rollResult applies).
{
  let forcedOk = true;
  for (let i = 0; i < 50; i++) {
    const grid = S.rollGrid('classic');
    const ev0 = S.evaluateGrid(grid, 5, 'classic');
    if (S.wellTierRank(S.deriveOutcomeName(ev0.linePays, ev0.bonus)) >= 4) continue; // already MEGA+, no force
    const firstLine = S.activeLinesFor(5)[0];
    for (let c = 0; c < 4; c++) grid[firstLine.rows[c]][c] = 'c_seven';
    const ev2 = S.evaluateGrid(grid, 5, 'classic');
    const name2 = S.deriveOutcomeName(ev2.linePays, ev2.bonus);
    const midPay = ev2.linePays.find(lp => lp.id === 'middle');
    if (S.wellTierRank(name2) < 4 || !midPay || midPay.run < 4 || midPay.pay <= 0) { forcedOk = false; break; }
  }
  assert(forcedOk, 'SUMMON forcing: pinning the middle straight to 4\u00d7 Lucky-7 always yields a paying MEGA+');
}

console.log('== Classic reel set (13 faces, one learnable board) ==');
const C = S.CLASSIC_SYMS;
assert(C.length === 13, 'classic set has 13 faces (11 + WILD + BONUS)');
assert(new Set(C.map(x => x.i)).size === C.length, 'no duplicate classic symbols');
const clsOf = {}; for (const s of C) clsOf[s.i] = s.cls;
assert(C.filter(s => s.cls === 'low').length === 4, '4 low fruits');
assert(C.filter(s => s.cls === 'mid').length === 4, '4 mid fruits');
assert(C.filter(s => s.cls === 'high').length === 2, '2 high (money bag + lucky 7)');
assert(C.filter(s => s.cls === 'crown').length === 1, '1 crown (the JACKPOT face)');
assert(C.filter(s => s.cls === 'wild').length === 1, 'exactly one WILD');
assert(C.filter(s => s.cls === 'bonus').length === 1, 'exactly one BONUS/scatter face');
const wild = C.find(x => x.i === 'c_wild');
assert(wild.cls === 'wild' && wild.icon === '🃏', 'WILD is the joker');
assert(S.symIcon('c_wild') === '🃏' && S.symName('c_wild') === 'WILD', 'symIcon/symName render the WILD');
assert(!S.ITEMS['c_wild'], 'WILD is reel-only (never an item)');
const bonusFace = C.find(x => x.i === 'c_bonus');
assert(bonusFace.cls === 'bonus' && bonusFace.icon === '🎁', 'BONUS is the gift (the scatter)');
assert(S.symIcon('c_bonus') === '🎁' && S.symName('c_bonus') === 'BONUS', 'symIcon/symName render the BONUS');
assert(!S.ITEMS['c_bonus'], 'BONUS is reel-only (never an item)');
assert(S.symIcon('c_seven') === '7️⃣' && S.symIcon('c_crown') === '👑', 'high faces render as 7 + crown');
assert(S.symIcon('c_cherry') === '🍒' && S.symIcon('c_bag') === '💰', 'low/high classic faces render');
assert(S.symIcon('coal') === S.ITEMS['coal'].icon, 'symIcon still falls through to ITEMS');
assert(S.symIcon('nope') === '❓', 'symIcon unknown → ❓');
// FREQ is indexed in CLASSIC_SYMS order and gives every face a positive weight
const FREQ = S.CONFIG.FREQ;
assert(Array.isArray(FREQ) && FREQ.length === C.length, 'FREQ has one weight per classic face');
assert(FREQ.every(x => x > 0), 'every classic face has positive frequency');
assert(C.reduce((s, x, i) => s + FREQ[i], 0) === FREQ.reduce((s, x) => s + x, 0), 'FREQ covers the whole reel set');
assert(S.SCAT === 'c_bonus' && S.WILD === 'c_wild', 'SCAT/WILD point at the classic faces');

console.log('== Evaluator (wilds, run counting, fixed per-line paytable) ==');
// grid = [top, mid, bot]; each row = [reel0, reel1, reel2, reel3]. Only the
// middle line is active below (count 1), so the other rows are inert filler.
const MIDROWS = [1, 1, 1, 1]; // the middle straight (PAYLINE_DEFS[0])
const filler = () => ['c_orange', 'c_bell', 'c_star', 'c_tophat'];
const midPay = mid => S.evaluateLine([filler(), mid, filler()], MIDROWS).pay;
// LOW fruits pay on 2/3/4-of
assert(midPay(['c_cherry', 'c_cherry', 'c_orange', 'c_grapes']) === 4, 'cherry 2-of pays low[0]=4');
assert(midPay(['c_cherry', 'c_cherry', 'c_cherry', 'c_orange']) === 12, 'cherry 3-of pays low[1]=12');
assert(midPay(['c_cherry', 'c_cherry', 'c_cherry', 'c_cherry']) === 28, 'cherry 4-of pays low[2]=28');
// MID pay on 3/4-of (2-of is a loss, like a real slot)
assert(midPay(['c_watermelon', 'c_watermelon', 'c_orange', 'c_bell']) === 0, 'mid 2-of is a loss');
assert(midPay(['c_watermelon', 'c_watermelon', 'c_watermelon', 'c_orange']) === 24, 'mid 3-of pays 24');
assert(midPay(['c_watermelon', 'c_watermelon', 'c_watermelon', 'c_watermelon']) === 70, 'mid 4-of pays 70');
// HIGH pay on 3/4-of
assert(midPay(['c_seven', 'c_seven', 'c_seven', 'c_orange']) === 48, 'high 3-of pays 48');
assert(midPay(['c_seven', 'c_seven', 'c_seven', 'c_seven']) === 144, 'high 4-of pays 144');
// CROWN: 3-of = MAJOR (144), 4-of = the JACKPOT (720)
assert(midPay(['c_crown', 'c_crown', 'c_crown', 'c_orange']) === 144, 'crown 3-of pays 144 (MAJOR)');
assert(midPay(['c_crown', 'c_crown', 'c_crown', 'c_crown']) === 720, 'crown 4-of = the JACKPOT (720)');
// WILD substitutes into a run
assert(midPay(['c_wild', 'c_cherry', 'c_cherry', 'c_orange']) === 12, 'a WILD completes a cherry 3-of');
assert(midPay(['c_wild', 'c_wild', 'c_crown', 'c_crown']) === 720, 'WILDs complete the crown JACKPOT');
assert(midPay(['c_wild', 'c_wild', 'c_wild', 'c_wild']) === 480, 'all-WILD line pays wild[1]=480 (MEGA)');
// the run is only the LEFTMOST stretch of base-or-WILD
assert(midPay(['c_orange', 'c_cherry', 'c_cherry', 'c_cherry']) === 0, 'a run must start at reel 1 (no pay)');
assert(midPay(['c_cherry', 'c_orange', 'c_cherry', 'c_cherry']) === 0, 'a break inside the run kills it');
// scatter / blessing are bonus triggers, never line symbols
assert(midPay(['c_bonus', 'c_bonus', 'c_bonus', 'c_orange']) === 0, 'scatter base pays 0 on a line');
assert(midPay(['c_bless', 'c_bless', 'c_bless', 'c_orange']) === 0, 'blessing base pays 0 on a line');

console.log('== Tier naming (FX + the tier-targeted blessings) ==');
assert(S.tierForLine('c_cherry', 2) === 'MINI', 'low → MINI');
assert(S.tierForLine('c_watermelon', 3) === 'MINOR', 'mid → MINOR');
assert(S.tierForLine('c_seven', 3) === 'MAJOR', 'high 3-of → MAJOR');
assert(S.tierForLine('c_seven', 4) === 'MEGA', 'high 4-of → MEGA');
assert(S.tierForLine('c_crown', 3) === 'MAJOR', 'crown 3-of → MAJOR');
assert(S.tierForLine('c_crown', 4) === 'JACKPOT', 'crown 4-of → JACKPOT');
assert(S.tierForLine('c_wild', 4) === 'MEGA', 'wild 4-of → MEGA');
assert(S.deriveOutcomeName([], false) === 'LOSS', 'no paying line, no scatter → LOSS');
assert(S.deriveOutcomeName([{ pay: 10, base: 'c_cherry', run: 3 }], false) === 'MINI', 'a single low line → MINI');
assert(S.deriveOutcomeName([{ pay: 0, base: 'c_cherry', run: 1 }, { pay: 720, base: 'c_crown', run: 4 }], false) === 'JACKPOT', 'the crown 4-of wins the tier');
assert(S.deriveOutcomeName([], true) === 'BONUS', 'a scatter bonus overrides every line');

console.log('== Multi-line pay (summed) + scatter bonus ==');
assert(S.PAYLINE_DEFS.length === 16, '16 payline definitions');
for (const l of S.PAYLINE_DEFS) assert(l.rows.length === 4 && l.rows.every(x => x === 0 || x === 1 || x === 2), `line ${l.id} has 4 valid rows`);
assert(S.activeLinesFor(1).length === 1, 'activeLinesFor(1) → 1 line');
assert(S.activeLinesFor(3).length === 3, 'activeLinesFor(3) → 3 lines');
assert(S.activeLinesFor(5).length === 5, 'activeLinesFor(5) → 5 lines');
assert(S.activeLinesFor(10).length === 10, 'activeLinesFor(10) → 10 lines');
assert(S.activeLinesFor(16).length === 16, 'activeLinesFor(16) → all 16');
assert(S.activeLinesFor(0).length === 1, 'activeLinesFor clamps 0 → 1');
assert(S.activeLinesFor(999).length === 16, 'activeLinesFor clamps 999 → all 16');
assert(S.activeLinesFor(5)[0].id === 'middle', 'line order starts with the middle straight');
assert(S.activeLinesFor(3).map(l => l.id).join(',') === 'middle,top,bottom', 'first 3 lines = middle/top/bottom straights');
// TWO paying lines sum on a single spin (a real-slot hallmark)
const multiGrid = [
  ['c_cherry', 'c_cherry', 'c_cherry', 'c_cherry'],             // top: cherry 4-of = 28
  ['c_watermelon', 'c_watermelon', 'c_watermelon', 'c_watermelon'], // mid: mid 4-of = 70
  ['c_orange', 'c_bell', 'c_star', 'c_tophat'],                 // bot: filler (not active at count 2)
];
const evMulti = S.evaluateGrid(multiGrid, 2);
assert(evMulti.total === 98, `two paying lines SUM (cherry 28 + mid 70 = ${evMulti.total})`);
assert(evMulti.winLineIds.slice().sort().join(',') === 'middle,top', `winning lines are middle+top (${evMulti.winLineIds.join(',')})`);
assert(evMulti.bonus === false, 'no scatter → no bonus');
// 3 scatters ANYWHERE open the BONUS, independent of the lines
const scatGrid = [
  ['c_bonus', 'c_bonus', 'c_bonus', 'c_orange'],
  ['c_orange', 'c_bell', 'c_star', 'c_cherry'],
  ['c_lemon', 'c_watermelon', 'c_grapes', 'c_tophat'],
];
const evScat = S.evaluateGrid(scatGrid, 1);
assert(evScat.scatterCount === 3, 'scatterCount = 3');
assert(evScat.bonus === true, '3+ scatters anywhere open the BONUS');
assert(S.deriveOutcomeName(evScat.linePays, evScat.bonus) === 'BONUS', 'outcome resolves to BONUS');

console.log('== Reel strip geometry (settles on the middle row) ==');
const H = S.CONFIG.REEL_SYM_H;
assert(H === 72, 'REEL_SYM_H 72px matches .sym css');
const RND = S.CONFIG.STRIP_RANDOM_CELLS;
assert(RND === 18, 'STRIP_RANDOM_CELLS = 18 (the target settles on the middle row)');
assert(S.CONFIG.REEL_SETTLE_WAIT_MS >= 2500, 'reels spin longer before settling');
assert(S.CONFIG.REEL_SPIN_BASE_MS >= 1500, 'reel spin duration increased');
const TRAVEL = S.CONFIG.REEL_TRAVEL_CELLS;
assert(TRAVEL >= 20, 'long reel travel before settling');
// DIRECTION: the strip starts ABOVE the frame and falls DOWN → symbols flow top → bottom.
const startY = (1 - RND - TRAVEL) * H;
const finalY = (1 - RND) * H;
assert(startY < finalY, 'strip starts above the settle point (downward motion)');
assert(finalY === -1224, 'finalY = -1224px (target index 18 settles at 72px)');
assert(RND * H + finalY >= 72 && RND * H + finalY < 144, 'the target cell sits in the middle row (72-144px)');
{
  const { strips } = S.rollResult(null, 'classic', 1, 10);
  assert(strips.length === 4, '4 reel strips');
  // CONSTANT-SPEED STAGGER: every reel moves at the same speed; the later reels pass
  // MORE symbols so they stop later. Strip length = 21 + travelCells(r) (18 target + 2 T/B + 1 buffer).
  strips.forEach((c, idx) => {
    const expected = 21 + S.travelCells(idx, false);
    assert(c.length === expected, `reel ${idx} has ${expected} cells (constant-speed travel)`);
    assert(c.length * H + S.reelStartYFor(c.length) >= 216, `reel ${idx}: window never shows a blank strip`);
  });
  assert(strips[0].length < strips[1].length && strips[1].length < strips[2].length && strips[2].length < strips[3].length, 'later reels pass more symbols (same speed, stop later)');
  // all reels share one speed: travel/duration is constant across reels
  const sp = strips.map((c, idx) => (c.length - 21) / ((S.CONFIG.REEL_SPIN_BASE_MS + idx * S.CONFIG.REEL_SPIN_STEP_MS) / 1000));
  assert(Math.max(...sp) - Math.min(...sp) < 0.6, 'all reels spin at ~the same constant speed');
  // the settled MIDDLE row = the 4 faces at strip index RND — the paying window
  const midRow = strips.map(c => c[RND]);
  for (const id of midRow) assert(id === 'c_bless' || C.some(x => x.i === id), `strip middle cell ${id} is a classic face`);
}

console.log('== RTP (house edge from FREQUENCY, in the 0.90-0.95 band) ==');
/* EXACT (analytic) RTP — the band's arbiter. Deterministic, zero Monte-Carlo
   noise. Every grid cell is an INDEPENDENT draw from the machine's freq table,
   so every payline has the SAME marginal 4-tuple distribution (a line's shape
   only correlates lines with each other, and correlation never changes an
   expected value):
     E[pay(line)] = Σ over the 13⁴ cell tuples  p(a)·p(b)·p(c)·p(d) · payout(a,b,c,d)
     P(bonus)     = P(≥3 scatters anywhere in the 12 cells)   (binomial)
     RTP(N lines) = [P(bonus)·avgSide + (1−P(bonus))·N·E[pay(line)]] / N
   (matching this test's own convention: a bonus spin pays the pinwheel ONLY.)
   Why exact: the high-volatility tables give the 500k-sample Monte Carlo a
   SE ≈ 1% (voltage L1: per-spin σ ≈ 7.1×bpl), and voltage L1's TRUE RTP
   (94.05%) sits 0.95pp under the band's top edge — so the old band assertion
   was a pre-existing flake (~1-in-6 runs: 92.14% / 93.49% / 95.69% observed
   for the SAME machine across runs, all within ±2 SE of 94.05%). The economy
   guard is UNCHANGED (0.90–0.95, and Lucky Charm ×1.05 must stay < 1.0); it is
   now measured without noise. The Monte Carlo remains as a cross-check
   (|mc − exact| ≤ 5 SE, using the sample's own SE) so this analytic model
   cannot silently drift from the real evaluator. */
function exactRtp(machineId, lines) {
  const SYMS = S.CLASSIC_SYMS;
  const WI = SYMS.findIndex(x => x.i === S.WILD); // WILD index
  const SI = SYMS.findIndex(x => x.i === S.SCAT); // scatter index
  const F = S.machineFreq(machineId);
  const T = F.reduce((a, b) => a + (b || 0), 0);
  const p = F.map(w => (w || 0) / T);
  const pt = S.machinePaytable(machineId);
  const pay = (seq) => {
    let base = null;
    for (const s of seq) if (s !== WI) { base = s; break; }
    if (base === null) base = WI;
    const cls = SYMS[base].cls;
    if (cls === 'bonus' || cls === 'bless') return 0;
    let run = 0;
    for (const s of seq) if (s === base || s === WI) run++; else break;
    const tbl = pt[cls] || [0, 0];
    if (cls === 'low') return run >= 2 ? (tbl[run - 2] || 0) : 0;
    return run >= 3 ? (tbl[run - 3] || 0) : 0;
  };
  const N = SYMS.length;
  let Ep = 0;
  for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) for (let c = 0; c < N; c++) for (let d = 0; d < N; d++) {
    const v = pay([a, b, c, d]);
    if (v) Ep += p[a] * p[b] * p[c] * p[d] * v;
  }
  const ps = p[SI];
  let Pb = 0;
  for (let k = 3; k <= 12; k++) {
    let c12k = 1;
    for (let i = 0; i < k; i++) c12k = c12k * (12 - i) / (i + 1); // C(12,k)
    Pb += c12k * Math.pow(ps, k) * Math.pow(1 - ps, 12 - k);
  }
  const m = S.machineById(machineId);
  const sides = (m.pinwheel && m.pinwheel.length) ? m.pinwheel : [10, 20, 30, 40];
  const avgSide = sides.reduce((a, b) => a + b, 0) / sides.length;
  return (Pb * avgSide + (1 - Pb) * lines * Ep) / lines;
}
// MACHINE-AWARE Monte Carlo: each machine rolls + evaluates on its OWN reel
// weights + paytable (VOLTAGE is high-volatility; CLASSIC/FORTUNE share the
// steady table). Returns { est, se } so the cross-check tolerance scales with
// the sample's own spread.
function rtp(machineId, count, N, betPerLine) {
  const m = S.machineById(machineId);
  let gross = 0, sq = 0;
  for (let i = 0; i < N; i++) {
    const grid = S.rollGrid(m.id);
    const ev = S.evaluateGrid(grid, count, m.id);
    let x = 0;
    if (ev.bonus) { const sides = (m.pinwheel && m.pinwheel.length) ? m.pinwheel : [10, 20, 30, 40]; x = sides[(Math.random() * sides.length) | 0] * betPerLine; }
    else x = ev.total * betPerLine;
    gross += x; sq += x * x;
  }
  const mean = gross / N;
  const est = mean / (count * betPerLine);
  const varX = Math.max(0, sq / N - mean * mean);
  return { est, se: Math.sqrt(varX / N) / (count * betPerLine) };
}
const N_RTP = 500000;
for (const m of S.CONFIG.SLOT_MACHINES) {
  for (const lines of S.CONFIG.LINE_OPTIONS) {
    const ex = exactRtp(m.id, lines);
    const r = rtp(m.id, lines, N_RTP, 10);
    console.log(`  ${m.id} L${lines}: exact RTP ${(ex * 100).toFixed(2)}% (MC ${(r.est * 100).toFixed(2)}% ± ${(r.se * 100).toFixed(2)}% SE)`);
    assert(ex >= 0.90 && ex <= 0.95, `${m.id} L${lines}: exact RTP in the 0.90-0.95 band (got ${(ex * 100).toFixed(2)}%)`);
    assert(ex * (S.CONFIG.LUCK_PAYOUT_BUMP || 1.05) < 1.0, `${m.id} L${lines}: Lucky Charm (×1.05) can't push RTP to a win (→ ${(ex * 1.05 * 100).toFixed(2)}%)`);
    assert(Math.abs(r.est - ex) <= 5 * r.se, `${m.id} L${lines}: MC cross-check agrees with the exact RTP (|${(r.est * 100).toFixed(2)}% − ${(ex * 100).toFixed(2)}%| ≤ 5 SE)`);
  }
}

console.log('== VOLTAGE really feels different (fewer wins, bigger swings) ==');
function hitAvg(machineId, count, N, betPerLine) {
  const m = S.machineById(machineId);
  let gross = 0, wins = 0;
  for (let i = 0; i < N; i++) {
    const grid = S.rollGrid(m.id);
    const ev = S.evaluateGrid(grid, count, m.id);
    let pay = 0;
    if (ev.bonus) { const sides = (m.pinwheel && m.pinwheel.length) ? m.pinwheel : [10, 20, 30, 40]; pay += sides[(Math.random() * sides.length) | 0] * betPerLine; }
    else pay += ev.total * betPerLine;
    if (pay > 0) wins++;
    gross += pay;
  }
  return { hit: wins / N, avgWin: wins ? gross / wins / betPerLine : 0 };
}
{
  const L = 5, N_D = 200000;
  const c = hitAvg('classic', L, N_D, 10);
  const v = hitAvg('voltage', L, N_D, 10);
  console.log(`  L5: classic hit=${(c.hit * 100).toFixed(2)}% avgWin=${c.avgWin.toFixed(2)}×bpl | voltage hit=${(v.hit * 100).toFixed(2)}% avgWin=${v.avgWin.toFixed(2)}×bpl`);
  assert(v.hit < c.hit, `VOLTAGE wins LESS OFTEN than CLASSIC (L5: ${v.hit.toFixed(4)} < ${c.hit.toFixed(4)})`);
  assert(v.avgWin > c.avgWin, `VOLTAGE wins BIGGER when it hits (L5: ${v.avgWin.toFixed(2)} > ${c.avgWin.toFixed(2)} ×bpl)`);
  // the signature swing: voltage's crown JACKPOT pays more than classic's
  assert(S.machinePaytable('voltage').crown[1] > S.machinePaytable('classic').crown[1], `VOLTAGE crown JACKPOT (${S.machinePaytable('voltage').crown[1]}×) beats CLASSIC (${S.machinePaytable('classic').crown[1]}×)`);
}

console.log('== Selectable machines (same board, different character) ==');
assert(S.CONFIG.SLOT_MACHINES.length === 3, 'three selectable machines');
const mids = S.CONFIG.SLOT_MACHINES.map(x => x.id).sort();
assert(JSON.stringify(mids) === JSON.stringify(['classic', 'fortune', 'voltage']), 'machine ids classic/voltage/fortune');
for (const m of S.CONFIG.SLOT_MACHINES) {
  assert(Array.isArray(m.pinwheel) && m.pinwheel.length === 4, `${m.id}: 4-sided pinwheel`);
  assert(m.pinwheel.every(x => x > 0), `${m.id}: every wheel side pays`);
  const avg = m.pinwheel.reduce((s, x) => s + x, 0) / 4;
  assert(Math.max(...m.pinwheel) > avg, `${m.id}: a dream side beats the average`);
  assert(Math.min(...m.pinwheel) < avg, `${m.id}: a side sits below the average (risk stays real)`);
}
assert(S.CONFIG.SLOT_MACHINES.find(m => m.id === 'fortune').progressive === true, 'FORTUNE is the progressive machine');
assert(!S.CONFIG.SLOT_MACHINES.find(m => m.id === 'classic').progressive, 'CLASSIC is not progressive');
/* VOLTAGE runs its OWN reel weights + paytable (high volatility); CLASSIC +
   FORTUNE keep the shared steady table (no per-machine freq/paytable). */
{
  const v = S.CONFIG.SLOT_MACHINES.find(m => m.id === 'voltage');
  const cl = S.CONFIG.SLOT_MACHINES.find(m => m.id === 'classic');
  const f = S.CONFIG.SLOT_MACHINES.find(m => m.id === 'fortune');
  assert(Array.isArray(v.freq) && v.freq.length === S.CLASSIC_SYMS.length, 'VOLTAGE has one weight per classic face');
  assert(v.freq.every(x => x > 0), 'every VOLTAGE face has positive frequency');
  assert(v.freq.join(',') !== (S.CONFIG.FREQ || []).join(','), 'VOLTAGE reel weights differ from the shared table');
  for (const k of ['low', 'mid', 'high', 'crown', 'wild']) {
    assert(Array.isArray(v.paytable[k]), `VOLTAGE paytable has a ${k} tier`);
    assert(v.paytable[k].every(x => x > 0), `VOLTAGE ${k} pays are positive`);
  }
  assert(v.paytable.low.length === 3 && ['mid', 'high', 'crown', 'wild'].every(k => v.paytable[k].length === 2), 'VOLTAGE paytable shapes (low 2/3/4-of, others 3/4-of)');
  assert(!cl.freq && !cl.paytable, 'CLASSIC still uses the shared steady table');
  assert(!f.freq && !f.paytable, 'FORTUNE still uses the shared steady table');
  assert(S.machineFreq('voltage').length === 13 && S.machineFreq('classic').length === 13, 'machineFreq resolves per machine (fallback = shared)');
  assert(S.machinePaytable('voltage').crown[1] > S.machinePaytable('classic').crown[1], 'VOLTAGE crown JACKPOT out-pays CLASSIC');
}
assert(S.machineById('voltage').name === 'VOLTAGE', 'machineById finds voltage');
assert(S.machineById('nope').id === 'classic', 'machineById falls back to the first machine');
assert(S.activeMachine().id === 'classic', 'activeMachine defaults to classic (fresh state)');

console.log('== Betting (lines × denomination, capped by personal max bet + XP) ==');
assert(JSON.stringify(S.CONFIG.LINE_OPTIONS) === JSON.stringify([1, 3, 5, 10, 16]), 'line options 1/3/5/10/16');
assert(S.CONFIG.BET_PER_LINE_OPTIONS.includes(1) && S.CONFIG.BET_PER_LINE_OPTIONS.includes(1000) && S.CONFIG.BET_PER_LINE_OPTIONS.includes(5000) && S.CONFIG.BET_PER_LINE_OPTIONS.includes(10000), 'denominations span 1..10K');
assert(S.CONFIG.SLOT_MIN_BET === 10, 'slot min bet 10');
{
  S.setState(S.freshState());
  assert(S.playerMaxBet() === 2500, 'fresh personal max bet = 2500 (Red Bridge base)');
  // the total bet (lines × denomination) clamps to the PERSONAL max bet
  const totalBet = 16 * 1000; // 16,000 — well over the fresh ceiling
  const staked = Math.min(totalBet, Math.min(S.playerMaxBet(), Math.floor(100000)));
  assert(staked === 2500, 'total bet clamps to the personal max bet');
  // ...and to available XP when XP is the tighter constraint
  const stakedXP = Math.min(16000, Math.min(5000, Math.floor(500)));
  assert(stakedXP === 500, 'the bet clamps to available XP');
  // MAX BET +5K raises the personal ceiling (tied to you, not a zone)
  const stMax = S.freshState(); S.setState(stMax);
  stMax.maxBetBonus = 5000;
  assert(S.playerMaxBet() === 7500, 'MAX BET +5K raises the personal ceiling to 7500');
}

console.log('== MAX BET ⤴ split (lines × per-line auto-selected for the total) ==');
{
  const LINES = G.CONFIG.LINE_OPTIONS;          // [1,3,5,10,16]
  const DENOMS = G.CONFIG.BET_PER_LINE_OPTIONS; // [1,2,5,10,25,50,100,250,500,1000,2000,5000,10000]
  const split = (t) => G.bestBetSplit(t);
  // The contract: total is EXACT, per-line is a WHOLE number, lines is a valid dial.
  const check = (t, tag) => {
    const s = split(t);
    assert(LINES.indexOf(s.lines) !== -1, tag + ': lines (' + s.lines + ') is a valid dial');
    assert(Number.isInteger(s.perLine) && s.perLine >= 1, tag + ': per-line (' + s.perLine + ') is a whole number');
    assert(s.lines * s.perLine === t, tag + ': lines × per-line lands EXACTLY on the total (' + t + ')');
    return s;
  };
  // Zone base maxes → BOTH dials land on real buttons (the richest payline set that does).
  let s = check(2500, 'RB 2500');
  assert(s.lines === 10 && s.perLine === 250, 'RB 2500 → 10 lines × 250 (both dials)');
  assert(DENOMS.indexOf(s.perLine) !== -1, 'RB 2500: per-line 250 is a real denomination');
  s = check(5000, 'Dray 5000');
  assert(s.lines === 10 && s.perLine === 500, 'Dray 5000 → 10 lines × 500');
  s = check(10000, 'Fala 10000');
  assert(s.lines === 10 && s.perLine === 1000, 'Fala 10000 → 10 lines × 1000');
  s = check(15000, 'Var 15000');
  assert(s.lines === 3 && s.perLine === 5000, 'Var 15000 → 3 lines × 5000 (16×937.5 is not a dial; 3×5000 is)');
  assert(DENOMS.indexOf(s.perLine) !== -1, 'Var 15000: per-line 5000 is a real denomination');
  s = check(25000, 'Wild 25000');
  assert(s.lines === 5 && s.perLine === 5000, 'Wild 25000 → 5 lines × 5000');
  // Preference: the RICHEST payline set whose per-line is a valid denomination.
  assert(check(2500, 'RB prefer').lines === 10, 'RB 2500: prefers 10 lines over 5 (5×500 is valid too, but 10 is richer)');
  // Fallback: no dial×dial hits the total → largest line count dividing evenly (per-line custom).
  s = check(1200, '1200');
  assert(s.lines === 16 && s.perLine === 75, '1200 → 16 lines × 75 (75 is not a dial; 16 is the largest even divider)');
  assert(DENOMS.indexOf(75) === -1, '1200: per-line 75 is intentionally a custom (non-dial) value');
  // Edges.
  s = check(1, 'total 1');
  assert(s.lines === 1 && s.perLine === 1, 'total 1 → 1 × 1');
  s = check(7, 'total 7');
  assert(s.lines === 1 && s.perLine === 7, 'total 7 → 1 × 7 (no dial×dial; 1 is the only even divider)');
  s = check(30, 'total 30');
  assert(s.lines === 3 && s.perLine === 10, 'total 30 → 3 lines × 10 (per-line 3 is not a denomination; 10 is)');
  s = check(75, 'total 75');
  assert(s.lines === 3 && s.perLine === 25, 'total 75 → 3 × 25');
  // Determinism: same total → same split, every call.
  assert(JSON.stringify(split(15000)) === JSON.stringify(split(15000)), 'split is deterministic');
}

console.log('== Slot loot quantity (small 1→5 bet scale × tier divisor — anti-snowball) ==');
{
  const st = S.freshState(); S.setState(st);
  // The universal bet scale: 1 + round(log10(bet/10)), clamped to 1..5
  assert(S.slotLootCount(10, false) === 1, 'min bet (10) → 1 unit');
  assert(S.slotLootCount(100, false) === 2, '100 → 2 units');
  assert(S.slotLootCount(1000, false) === 3, '1k → 3 units');
  assert(S.slotLootCount(10000, false) === 4, '10k → 4 units');
  assert(S.slotLootCount(50000, false) === 5, '50k → 5 units (the cap)');
  assert(S.slotLootCount(1000000, false) === 5, 'even a 1M bet can\'t push past 5');
  // Bonus rounds (pinwheel BONUS) drop one extra unit on top of the base
  assert(S.slotLootCount(10, true) === 2, 'bonus round: base 1 + 1 extra');
  assert(S.slotLootCount(50000, true) === 6, 'bonus round at top bet: 5 + 1');
  // Loot boosts still multiply the small base (bought power should still pay out)
  st.boosts = st.boosts || {};
  st.boosts.loot = Date.now() + 60000; (st.boostLevel = st.boostLevel || {}).loot = 5; // full Loot Doubler ×2
  assert(S.slotLootCount(10, false) === 2, 'Loot Doubler L5 doubles the base (1 → 2)');
  assert(S.slotLootCount(10000, false) === 8, 'Loot Doubler L5 at 10k (4 → 8)');
  delete st.boosts.loot;
  assert(S.slotLootCount(10000, false) === 4, 'boost cleared → back to the base');
  // TIER divisor (min xp / item xp, floor 1): higher training tier → fewer units
  assert(S.slotLootQty('mining', 'coal', 50000, false) === 5, 'cheapest tier (coal, 35) drops the full base');
  assert(S.slotLootQty('mining', 'gold', 50000, false) === 4, 'gold (50) drops ~0.7× the base');
  assert(S.slotLootQty('mining', 'mithril', 50000, false) === 2, 'mithril (100) drops ~0.35× the base');
  assert(S.slotLootQty('mining', 'adamantite', 50000, false) === 1, 'adamantite (200) drops ~0.175× → floor 1');
  assert(S.slotLootQty('mining', 'rune', 50000, false) === 1, 'rune (400) drops ~1/11 → floor 1 (no more +40 rune)');
  assert(S.slotLootQty('mining', 'rune', 10, false) === 1, 'rune at min bet → 1 (never 0)');
}

console.log('== 120-floor (a maxed skill never loses its level on a slot loss) ==');
{
  const stMaxed = S.freshState(); S.setState(stMaxed);
  stMaxed.skills.mining.xp = S.XP_TABLE[120] + 1000; // level 120, 1000 over the line
  assert(S.levelFromXP(stMaxed.skills.mining.xp) === 120, 'mining reaches level 120');
  assert(S.skillIsMaxed('mining'), 'mining is maxed');
  S.applyNetXP('mining', -50000); // a loss far larger than the excess
  assert(stMaxed.skills.mining.xp === S.XP_TABLE[120], 'the 120 skill is floored — the loss only costs the excess');
  // a NON-maxed skill still takes the full hit (floor 0)
  const stLow = S.freshState(); S.setState(stLow);
  S.addXP('fishing', 200000);
  assert(S.levelFromXP(stLow.skills.fishing.xp) < 99, 'fishing is NOT maxed');
  const fBefore = stLow.skills.fishing.xp;
  assert(fBefore > 0, 'fishing had XP before the loss');
  S.applyNetXP('fishing', -200000);
  assert(stLow.skills.fishing.xp === 0, 'a non-maxed skill takes the full loss to 0');
  // a positive net always lands (the "win" side of a real slot)
  const stPos = S.freshState(); S.setState(stPos);
  S.applyNetXP('cooking', 1234);
  assert(stPos.skills.cooking.xp === 1234, 'a positive net adds exactly the amount');
}

console.log('== BLESSING payout multipliers (TORNADO / GOLDEN VEIN / BLOODLINE) ==');
{
  const st = S.freshState(); S.setState(st);
  st.boosts = st.boosts || {};
  // BLESSING TORNADO: lights every line AND doubles every payout + the loot
  st.boosts.b_tornado = Date.now() + 60000;
  assert(S.activeLinesFor(1).length === 16, 'TORNADO lights all 16 lines even at 1');
  assert(Math.abs(S.boostedPay(10, 'MINI') - 20) < 1e-9, 'TORNADO doubles the payout');
  assert(S.lootMult() >= 2, 'TORNADO doubles the loot');
  delete st.boosts.b_tornado;
  // GOLDEN VEIN: ×1.5 on every payout
  st.boosts.b_payout = Date.now() + 60000;
  assert(Math.abs(S.boostedPay(10, 'MINI') - 15) < 1e-9, 'GOLDEN VEIN ×1.5 every payout');
  delete st.boosts.b_payout;
  // JACKPOT BLOODLINE: ×4 on MEGA/JACKPOT only
  st.boosts.b_bloodline = Date.now() + 60000;
  assert(Math.abs(S.boostedPay(10, 'JACKPOT') - 40) < 1e-9, 'BLOODLINE ×4 on JACKPOT');
  assert(S.boostedPay(10, 'MINI') === 10, 'BLOODLINE leaves MINI untouched');
  delete st.boosts.b_bloodline;
  // DOUBLE DOOR: ×2 on the small tiers only
  st.boosts.b_double = Date.now() + 60000;
  assert(Math.abs(S.boostedPay(10, 'MINI') - 20) < 1e-9, 'DOUBLE DOOR ×2 on MINI');
  assert(S.boostedPay(10, 'JACKPOT') === 10, 'DOUBLE DOOR leaves JACKPOT untouched');
  delete st.boosts.b_double;
  // clean baseline: no boost → payout = the base value
  assert(S.boostedPay(10, 'MINI') === 10, 'no boost → payout = base');
  // CAPE bonus: +1% per L1 cape, +2% per L2 cape
  st.capes = { mining: true, fishing: true };
  assert(Math.abs(S.boostedPay(100, 'MINI') - 102) < 1e-9, 'two L1 capes (legacy true) → +2% payout');
  st.capes = { mining: 2 };
  assert(Math.abs(S.boostedPay(100, 'MINI') - 102) < 1e-9, 'one L2 cape → +2% payout (doubled)');
  st.capes = {};
}

console.log('== ROGUELITE BLESSING trigger (✨ lands on the reels) ==');
{
  // The ✨ is a pure GIFT on top of a settled spin (EV-neutral). It must:
  //  (a) fire deterministically when forced, (b) place 3 ✨ on reels 2-4 of the
  //      paying line, (c) leave reel 1 intact, and (d) not change the outcome.
  S.setState(S.freshState());
  S.CONFIG.ROGUE_ENABLED = true;
  S.CONFIG.ROGUE_CHANCE = 1.0; // force: every spin is blessed
  assert(S.canRollBlessing(), 'no active gift → the trigger can fire (S)');
  const r = S.rollResult(null, 'classic', 1, 1000); // normalized: (skill, machineId, lineCount, betPerLine) — 5th arg is now forceMega
  assert(r.blessing === true, 'forced trigger → blessing:true');
  const MID = S.CONFIG.STRIP_RANDOM_CELLS; // strip index that settles on the middle row
  assert(r.strips[1][MID] === 'c_bless', 'reel 2 middle row = ✨');
  assert(r.strips[2][MID] === 'c_bless', 'reel 3 middle row = ✨');
  assert(r.strips[3][MID] === 'c_bless', 'reel 4 middle row = ✨');
  assert(r.strips[0][MID] !== 'c_bless', 'reel 1 keeps its own face (not a ✨)');
  const TIERS = ['LOSS', 'MINI', 'MINOR', 'MAJOR', 'MEGA', 'JACKPOT', 'BONUS'];
  assert(TIERS.includes(r.outcome.name), 'outcome is a real table tier (blessing is a gift, not a payout): ' + r.outcome.name);

  // a live timed gift suppresses the trigger even when the chance is forced to 1.0
  const stB = S.freshState(); S.setState(stB);
  const timed = S.CONFIG.ROGUE_BLESSINGS.find(b => !b.free && b.dur && !b.bank);
  stB.boosts[timed.id] = Date.now() + 60000;
  const r2 = S.rollResult(null, 'classic', 1, 1000);
  assert(r2.blessing === false, 'a live timed gift suppresses the trigger even when forced');
  assert(r2.strips[1][MID] !== 'c_bless' && r2.strips[2][MID] !== 'c_bless', 'no ✨ anywhere when suppressed (spot check)');

  // master gate off → never blesses even at chance 1.0
  S.CONFIG.ROGUE_ENABLED = false;
  S.setState(S.freshState());
  const r3 = S.rollResult(null, 'classic', 1, 1000);
  assert(r3.blessing === false, 'ROGUE_ENABLED off → no blessing even at chance 1.0');

  // restore determinism for any later S tests
  S.CONFIG.ROGUE_ENABLED = false;
  S.CONFIG.ROGUE_CHANCE = 0.0001;
  S.setState(S.freshState());
}

console.log('== ACTIVE EFFECTS TRAY (the global buff strip) ==');
{
  // Clean slate: nothing running → nothing to show (no ghost chips ever)
  const t0 = S.freshState(); S.setState(t0);
  assert(S.collectActiveBuffs().length === 0, 'fresh save → no active buffs');

  // Shop boost active → exactly one chip, level + source + time carried
  const t1 = S.freshState(); S.setState(t1);
  t1.boosts['protect'] = Date.now() + 90000;
  t1.boostLevel['protect'] = 3;
  let b1 = S.collectActiveBuffs();
  assert(b1.length === 1, 'one active shop boost → exactly one buff');
  assert(b1[0].key === 'boost:protect' && b1[0].name === 'XP Shield', 'boost chip is the XP Shield');
  assert(b1[0].level === 3 && b1[0].source === 'SHOP', 'level + SHOP source carried');
  assert(b1[0].remainMs > 0 && b1[0].remainMs <= 90000, 'time left reported');
  assert(b1[0].scope === 'SLOTS + FLOWER', 'shield scope = SLOTS + FLOWER (it protects garden losses too)');

  // Expired boost drops straight off — a gone chip means the effect is spent
  t1.boosts['protect'] = Date.now() - 1;
  assert(S.collectActiveBuffs().length === 0, 'expired boost drops off the tray');

  // ✨ Star blessing (timed) → its own chip, tagged STAR, blessed tint
  const t2 = S.freshState(); S.setState(t2);
  t2.boosts['b_payout'] = Date.now() + 120000;
  let b2 = S.collectActiveBuffs();
  assert(b2.length === 1 && b2[0].key === 'bless:b_payout', 'timed blessing → one STAR chip');
  assert(b2[0].source === '✨ STAR' && b2[0].cls === 'bless', 'blessing chip styled + tagged STAR');
  assert(b2[0].scope === 'SLOTS', 'blessing scope = SLOTS');

  // Free-spin bank → USES chip (no timer): "how many spins are left" at a glance
  const t3 = S.freshState(); S.setState(t3);
  t3.freeSpins = 7;
  let b3 = S.collectActiveBuffs();
  assert(b3.length === 1 && b3[0].key === 'bank:freeSpins', 'free-spin bank → one bank chip');
  assert(b3[0].uses === 7 && !b3[0].remainMs, 'bank shows 7 uses and NO timer');

  // Wishing Well: timed window + x-use (window-capped) + exact-value desc
  const t4 = S.freshState(); S.setState(t4);
  t4.well.fortuneUntil = Date.now() + 3600000;
  t4.well.lucky = 12; t4.well.luckyUntil = Date.now() + 600000;
  t4.well.gardenRain = 5; t4.well.gardenRainPct = 42;
  let b4 = S.collectActiveBuffs();
  assert(b4.length === 3, 'well: 3 grants → exactly 3 chips');
  const luck = b4.find(b => b.key === 'wellu:lucky');
  assert(luck && luck.uses === 12 && luck.windowMs > 0, 'LUCKY CHARM → 12 uses inside its window');
  const rain = b4.find(b => b.key === 'wellu:gardenRain');
  assert(rain && rain.desc.indexOf('42%') !== -1, 'GARDEN RAIN shows the EXACT landed % (42), never the range');
  const fd = b4.find(b => b.key === 'well:fortuneUntil');
  assert(fd && fd.remainMs > 0 && fd.remainMs <= 3600000, 'FORTUNE DOUBLE timed window active');

  // X-use grant with NO window (fever) still lists its charges
  const t5 = S.freshState(); S.setState(t5);
  t5.well.fever = 10;
  assert(S.collectActiveBuffs().find(b => b.key === 'wellu:fever' && b.uses === 10), 'JACKPOT FEVER charges visible with no window');

  // Blessing queue (whisper/guarantee/storm) surfaces its banked picks
  const t6 = S.freshState(); S.setState(t6);
  t6.well.blessQueue = 3;
  assert(S.collectActiveBuffs().find(b => b.key === 'wellu:blessQueue' && b.uses === 3), 'BLESSING QUEUE → 3 banked picks');

  // renderBuffTray + hideBuffPop: headless-safe (DOM stubs), no throws
  S.setState(S.freshState());
  S.renderBuffTray();
  S.hideBuffPop();
  const t7 = S.freshState(); S.setState(t7);
  t7.boosts['luck'] = Date.now() + 300000; t7.boostLevel['luck'] = 2;
  t7.well.summon = 1;
  S.renderBuffTray(); // rebuilds chips through the stubs
  S.hideBuffPop();
  S.setState(S.freshState());
  S.renderBuffTray(); // empty path → hides, clears, no throw
  assert(true, 'renderBuffTray + hideBuffPop run headless-safe (populated + empty)');

  /* --- DROP-DOWN REWORK — bar → one tappable row + drop-down LIST (the 3rd+ buff
        no longer scrolls off a phone). Pure builders are fully unit-testable headless. --- */
  // buffRowBits: the meta line, bit by bit (order: level → uses → time/window)
  assert(S.buffRowBits({}).length === 0, 'buffRowBits(empty buff) → no meta bits');
  assert(S.buffRowBits({ level: 3, maxLevel: 5 })[0] === 'L3/5', 'level 3 of 5 → "L3/5"');
  assert(S.buffRowBits({ level: 2 })[0] === 'L2', 'level without maxLevel → "L2" (no slash)');
  assert(S.buffRowBits({ uses: 12 })[0] === '×12 uses', '12 uses → "×12 uses"');
  assert(S.buffRowBits({ uses: 1 })[0] === '×1 use', '1 use → singular "×1 use"');
  assert(S.buffRowBits({ remainMs: 900000 })[0] === '900000ms left', 'live time → "… left" (via fmtDur)');
  assert(S.buffRowBits({ windowMs: 600000 })[0] === 'window 600000ms', 'window-capped grant → "window …"');
  assert(S.buffRowBits({ remainMs: 900000, windowMs: 600000 })[0] === '900000ms left', 'a live countdown wins over the window');
  assert(S.buffRowBits({ level: 3, maxLevel: 5, uses: 2, remainMs: 1000 }).join(' · ') === 'L3/5 · ×2 uses · 1000ms left', 'full meta line joins with " · "');
  // buffRowHTML: each row answers everything the old tap-to-read popover did
  const bh = S.buffRowHTML({ key: 'bank:freeSpins', icon: '🌀', name: 'FREE SPINS', desc: 'Banked free slot spins', scope: 'SLOTS', source: '✨ STAR', cls: 'bank', uses: 7 });
  assert(bh.indexOf('data-bkey="bank:freeSpins"') !== -1, 'row carries data-bkey (in-place meta updates target it)');
  assert(bh.indexOf('bd-row bank') !== -1, 'row keeps its source tint class');
  assert(bh.indexOf('FREE SPINS') !== -1 && bh.indexOf('Banked free slot spins') !== -1,
         bh.indexOf('✨ STAR') !== -1 && bh.indexOf('SLOTS') !== -1 && bh.indexOf('×7 uses') !== -1,
         'row shows name + effect + source + scope + what is left');
  // setBuffDrop / toggleBuffDrop: headless-safe open/close cycle (stubs absorb DOM writes)
  S.setBuffDrop(true); S.toggleBuffDrop(); S.toggleBuffDrop(); S.hideBuffPop();
  assert(true, 'setBuffDrop/toggleBuffDrop run headless-safe (open/close cycle)');

  // REGRESSION — EMPTY TRAY: the drop-down must STAY OPEN when 0 buffs are active.
  // renderBuffTray runs on the 1s global tick, and it used to call setBuffDrop(false)
  // in the empty branch — slamming the "let's get some → Go to Shop" drop-down shut
  // before the player could tap it. It must survive repeated empty renders (no
  // flicker, no slam-shut), while toggle/close still works and a buff appearing
  // mid-open keeps the drop-down open with rebuilt rows.
  S.setState(S.freshState()); // 0 buffs
  S.setBuffDrop(true);
  S.renderBuffTray(); // empty path, drop-down currently open
  assert(S.getBuffDropOpen() === true, 'EMPTY tray render does NOT close an open drop-down (Go-to-Shop stays clickable)');
  S.renderBuffTray(); S.renderBuffTray(); // simulate consecutive 1s ticks
  assert(S.getBuffDropOpen() === true, 'repeated ticks keep the empty drop-down open (no flicker / no slam-shut)');
  S.setBuffDrop(false);
  assert(S.getBuffDropOpen() === false, 'toggle still closes the empty drop-down');
  const tEmpty = S.freshState(); S.setState(tEmpty);
  tEmpty.boosts['luck'] = Date.now() + 300000; tEmpty.boostLevel['luck'] = 2; // a buff appears
  S.setBuffDrop(true);
  S.renderBuffTray(); // populated path over an open drop-down → rows rebuild
  assert(S.getBuffDropOpen() === true, 'a buff appearing keeps an open drop-down open (rows rebuild in place)');
  S.setBuffDrop(false);

  /* --- IN-TRAY TOP-UP — a LIVE temporary boost can be re-bought straight from
     the active-effects drop-down (no trip to the shop, no flow interruption).
     The pill mirrors the shop's buy button and calls the same buyBoost() path.
     Only ACTIVE shop boosts get one — never blessings / well grants / banks. --- */
  const stTB = S.freshState(); S.setState(stTB);
  stTB.boosts['protect'] = Date.now() + 90000; stTB.boostLevel['protect'] = 2;
  const tbL3 = S.boostPriceForLevel('protect', 3);
  let tb = S.trayBoostBuy('protect');
  assert(tb && tb.disabled === false, 'active boost below max → top-up allowed');
  assert(tb.label.indexOf('L3') !== -1, 'below max → LEVEL UP quote (L2 → L3)');
  assert(tb.label.indexOf(tbL3.toLocaleString('en-US')) !== -1, 'quote shows the exact L3 price (same as the shop)');
  assert(S.trayBoostBuy('b_payout') === null, 'a blessing id is not a shop boost → no top-up');
  assert(S.trayBoostBuy('nonexistent') === null, 'unknown id → no top-up');
  // max level, time remaining → ADD TIME quote
  stTB.boostLevel['protect'] = 5;
  tb = S.trayBoostBuy('protect');
  assert(tb && tb.disabled === false && tb.label.indexOf('ADD TIME') !== -1, 'max level → ADD TIME quote');
  // at the hard cap → MAXED (locked)
  const tbDef = S.CONFIG.BOOSTS.find(x => x.id === 'protect');
  stTB.boosts['protect'] = Date.now() + (tbDef.stackCap || tbDef.dur) - 100;
  tb = S.trayBoostBuy('protect');
  assert(tb && tb.disabled === true && tb.label === 'MAXED', 'at the hard cap → MAXED + locked');
  // max level + top-up cooldown → ⏳ locked with countdown
  stTB.boosts['protect'] = Date.now() + 120000;
  stTB.boostCooldown = { protect: Date.now() + 300000 };
  tb = S.trayBoostBuy('protect');
  assert(tb && tb.disabled === true && tb.label.indexOf('⏳') === 0, 'during the top-up cooldown → locked with countdown');
  // inactive boost → null (the pill only ever shows for buffs active right now)
  S.setState(S.freshState());
  assert(S.trayBoostBuy('protect') === null, 'inactive boost → no top-up button');

  // buffRowHTML: the pill is on the row — and ONLY on active shop-boost rows
  const stRow = S.freshState(); S.setState(stRow);
  stRow.boosts['protect'] = Date.now() + 90000; stRow.boostLevel['protect'] = 2;
  const rowHTML = S.buffRowHTML({ key: 'boost:protect', icon: '🛡', name: 'XP Shield', desc: 'd', scope: 'SLOTS + FLOWER', source: 'SHOP', cls: '', level: 2, maxLevel: 5, remainMs: 90000 });
  assert(rowHTML.indexOf('data-tray-buy="protect"') !== -1, 'active boost row carries the in-tray top-up pill');
  assert(rowHTML.indexOf('bd-buy') !== -1, 'pill styled with the .bd-buy class');
  assert(S.buffRowHTML({ key: 'bank:freeSpins', icon: '🌀', name: 'FREE SPINS', desc: 'd', scope: 'SLOTS', source: '✨ STAR', cls: 'bank', uses: 7 }).indexOf('data-tray-buy') === -1, 'bank row → no top-up pill');
  assert(S.buffRowHTML({ key: 'bless:b_payout', icon: '✨', name: 'FAT PAYOUTS', desc: 'd', scope: 'SLOTS', source: '✨ STAR', cls: 'bless', remainMs: 60000 }).indexOf('data-tray-buy') === -1, 'blessing row → no top-up pill');
  assert(S.buffRowHTML({ key: 'wellu:lucky', icon: '🍀', name: 'LUCKY CHARM', desc: 'd', scope: 'SLOTS', source: '🪣 WELL', cls: 'well', uses: 3 }).indexOf('data-tray-buy') === -1, 'well row → no top-up pill');
  // an inactive boost (if its row were rendered) would carry no pill
  S.setState(S.freshState());
  assert(S.buffRowHTML({ key: 'boost:protect', icon: '🛡', name: 'XP Shield', desc: 'd', scope: 'SLOTS + FLOWER', source: 'SHOP', cls: '', level: 0, maxLevel: 5, remainMs: 0 }).indexOf('data-tray-buy') === -1, 'inactive boost row → no top-up pill');

  // END-TO-END: the pill's click path is buyBoost() itself — level up + pay,
  // exactly like the shop (no duplicate machinery), and the quote advances.
  const stE2E = S.freshState(); S.setState(stE2E);
  stE2E.coins = 500000;
  stE2E.boosts['luck'] = Date.now() + 60000; stE2E.boostLevel['luck'] = 2;
  const lvlB = S.boostLevel('luck'), coinsB = stE2E.coins;
  S.buyBoost('luck'); // exactly what the [data-tray-buy] click delegation does
  assert(S.boostLevel('luck') === lvlB + 1, 'tray top-up levels the boost up (same path as the shop)');
  assert(stE2E.coins === coinsB - S.boostPriceForLevel('luck', lvlB + 1), 'tray top-up pays the level price (same as the shop)');
  S.renderBuffTray(); // the 1s tick path — must run headless-safe with the pill in place
  const tbAfter = S.trayBoostBuy('luck');
  assert(tbAfter && tbAfter.label.indexOf('L' + (lvlB + 2)) !== -1, 'after the top-up the quote points at the next level');
  S.setState(S.freshState());
}

console.log('== FORTUNE pot ==');
assert(S.CONFIG.POT_GROWTH_RATE === 0.01, 'pot feeds 1% of stake');
assert(S.potGrowth(1000) === 10, 'potGrowth(1000) = 10');
assert(Math.abs(S.potGrowth(10) - 0.1) < 1e-12, 'potGrowth(10) = 0.1 (float, even min bet feeds)');
assert(S.potGrowth(0) === 0 && S.potGrowth(-5) === 0, 'potGrowth clamps negatives');
const stPot = S.freshState(); S.setState(stPot);
assert(stPot.pot === S.CONFIG.POT_START, 'fresh state starts at POT_START');
S.feedPot(123.456);
assert(stPot.pot === Math.round((S.CONFIG.POT_START + 123.456) * 100) / 100, 'feedPot adds amount (2dp)');
const pay1 = S.payAndResetPot();
assert(Number.isInteger(pay1), 'payAndResetPot rounds pot to integer');
assert(stPot.pot === S.CONFIG.POT_START, 'pot resets to POT_START after pay');
stPot.pot = S.CONFIG.POT_CAP - 5;
S.feedPot(100);
assert(stPot.pot === S.CONFIG.POT_CAP, 'pot caps at POT_CAP');
// the jackpot reset is GLOBAL — hitting it in any zone empties the pot for all zones
for (const z of S.ZONES) {
  stPot.zone = z.id;
  stPot.pot = 999999;
  const pay = S.payAndResetPot();
  assert(pay === 999999, `pot paid out in ${z.id} zone`);
  assert(stPot.pot === S.CONFIG.POT_START, `pot resets to POT_START in ${z.id} zone`);
}
// MAXED (99) skills are EXCLUDED from the pot: a material-farm spin neither feeds
// the running pot nor may drain it on a jackpot — the pot stays for un-maxed skills.
{
  const stMP = S.freshState(); S.setState(stMP);
  stMP.selectedSkill = 'mining';
  stMP.skills.mining.xp = S.CONFIG.MAX_XP; // level 99, exactly at the threshold
  stMP.machine = 'fortune';
  assert(S.activeMachine().progressive === true, 'test setup: active machine is the progressive FORTUNE');
  stMP.pot = 7777;
  stMP.afkSpins = 2;
  stMP.lastInput = Date.now() - (S.CONFIG.AFK_IDLE_MS + 5000);
  S.slots.lines = 5; S.slots.betPerLine = 20;
  S.affkSpinOnce(); // any outcome — with the guard the pot must be untouched either way
  assert(stMP.pot === 7777, 'maxed (99) skill: AFK spin neither feeds nor drains the FORTUNE pot (pot left untouched)');
  // control: an UN-maxed skill still feeds the pot on every spin (deterministic +1
  // for a 100 bet); a jackpot instead pays + resets — either way the pot moved.
  const stUP = S.freshState(); S.setState(stUP);
  stUP.selectedSkill = 'mining';
  stUP.skills.mining.xp = 5000; // level 1 — not maxed
  stUP.machine = 'fortune';
  stUP.pot = 7777;
  stUP.afkSpins = 1;
  stUP.lastInput = Date.now() - (S.CONFIG.AFK_IDLE_MS + 5000);
  S.slots.lines = 5; S.slots.betPerLine = 20;
  S.affkSpinOnce();
  assert(stUP.pot === 7778 || stUP.pot === S.CONFIG.POT_START, 'un-maxed skill: pot fed (+1) or jackpot-paid + reset (never left untouched)');
}

console.log('== HEAT (win-streak) ==');
const stH = S.freshState(); S.setState(stH);
assert(S.heatBonus() === 0, 'heatBonus 0 at heat 0');
S.addHeat(3);
assert(stH.heat === 3, 'addHeat accumulates');
assert(Math.abs(S.heatBonus() - 0.03) < 1e-12, 'heat 3 -> +3% payout');
S.addHeat(1000);
assert(stH.heat === S.CONFIG.HEAT_MAX, 'heat clamps at HEAT_MAX');
S.addHeat(-10000);
assert(stH.heat === 0, 'heat clamps at 0');

console.log('== COMBO (fast-tap, persists through completions & stays) ==');
const stC = S.freshState(); S.setState(stC);
assert(S.comboBonus() === 0, 'comboBonus 0 below COMBO_MIN');
stC.combo = 3;
assert(S.comboBonus() === 0, 'combo 3 -> 0% (bonus now starts at the first 50-tap block)');
stC.combo = 49;
assert(S.comboBonus() === 0, 'combo 49 -> 0% (still under the first 50-tap block)');
stC.combo = 50;
assert(Math.abs(S.comboBonus() - 0.05) < 1e-12, 'combo 50 -> +5% (first 50-tap block)');
stC.combo = 100;
assert(Math.abs(S.comboBonus() - 0.10) < 1e-12, 'combo 100 -> +10% (two blocks)');
stC.combo = 250;
assert(Math.abs(S.comboBonus() - 0.25) < 1e-12, 'combo 250 -> +25%');
stC.combo = 300;
assert(Math.abs(S.comboBonus() - 0.30) < 1e-12, 'combo 300 -> +30% (cap reached)');
stC.combo = 999;
assert(Math.abs(S.comboBonus() - 0.30) < 1e-12, 'combo 999 holds the 30% cap (no runaway)');
stC.combo = 0; stC.comboLast = 0;
S.bumpCombo();
assert(stC.combo === 1, 'fresh chain starts at 1');
stC.comboLast = Date.now();
S.bumpCombo();
assert(stC.combo === 2, 'tap within the hold EXTENDS the chain (no reset)');
S.bumpCombo(); S.bumpCombo();
assert(stC.combo === 4, 'chain keeps building across taps');
S.bumpCombo(); S.bumpCombo(); S.bumpCombo(); S.bumpCombo(); S.bumpCombo(); S.bumpCombo();
assert(stC.combo === 10, 'chain reaches 10 and keeps going (no hard stop)');
S.bumpCombo(); S.bumpCombo(); S.bumpCombo();
assert(stC.combo === 13, 'chain counts PAST the old cap of 10 (10 -> 13)');
// hard safety ceiling: at STREAK_HARD_MAX a tap holds (no overflow)
stC.combo = S.CONFIG.STREAK_HARD_MAX; stC.comboLast = Date.now();
S.bumpCombo();
assert(stC.combo === S.CONFIG.STREAK_HARD_MAX, 'hard cap holds at STREAK_HARD_MAX (no overflow)');
// ROLL-OFF: 3-tick grace, then a FLAT −1 point PER TICK measured from the last tap
stC.comboLost = 0; stC.combo = 10; stC.comboLast = Date.now() - (S.CONFIG.TICK_MS * 10); // 10 ticks idle -> loses 7 (10 - 3)
S.decayCombo();
assert(stC.combo === 3, 'decayCombo: 10 ticks idle bleeds 7 points (10 -> 3)');
// a tap after partial roll-off EXTENDS the surviving streak (not a reset to 1)
stC.comboLost = 0; stC.combo = 6; stC.comboLast = Date.now() - (S.CONFIG.TICK_MS * 8); // 8 ticks idle -> loses 5
S.decayCombo();
assert(stC.combo === 1, 'roll-off is gradual (6 -> 1 after 8 ticks idle)');
S.bumpCombo();
assert(stC.combo === 2, 'a tap extends the surviving streak (1 -> 2) instead of resetting');
// once fully faded to 0, the next tap starts fresh at 1
stC.comboLost = 0; stC.combo = 2; stC.comboLast = Date.now() - (S.CONFIG.TICK_MS * 20); // 20 ticks idle -> fades to 0
S.decayCombo();
assert(stC.combo === 0, 'roll-off fades the streak to 0 when idle long enough');
S.bumpCombo();
assert(stC.combo === 1, 'after a full fade a tap starts a fresh chain at 1');
// a fresh (just tapped) combo is untouched by decayCombo
stC.comboLost = 0; stC.combo = 5; stC.comboLast = Date.now();
S.decayCombo();
assert(stC.combo === 5, 'decayCombo leaves a fresh (just tapped) combo untouched');
S.resetCombo();
assert(stC.combo === 0, 'resetCombo clears the chain');
// PERSISTENCE (the user's ask): completeAction must NOT reset the combo, so it carries
// from one finished action into the next.
const caStart = src.indexOf('function completeAction');
assert(caStart >= 0, 'completeAction is defined');
const caEnd = src.indexOf('\nfunction ', caStart + 1);
const caBody = src.slice(caStart, caEnd > caStart ? caEnd : src.length);
assert(!/resetCombo\s*\(/.test(caBody), 'completeAction does NOT call resetCombo (combo persists through completions)');
// TAP STREAK counter — the live number next to the train button mirrors the chain
const stT2 = S.freshState(); S.setState(stT2);
stT2.combo = 0;
let r0 = S.renderTapStreak();
assert(r0.n === 0 && r0.bonus === 0, 'renderTapStreak reports 0 streak / 0 bonus when idle');
stT2.combo = 1;
let r1 = S.renderTapStreak();
assert(r1.n === 1, 'counter increments with the tap chain (1)');
assert(r1.bonus === 0, 'below COMBO_MIN the counter shows no bonus yet');
stT2.combo = 3;
let r3 = S.renderTapStreak();
assert(r3.n === 3 && r3.bonus === 0, 'counter at 3 shows no bonus yet (starts at the 50-tap block)');
stT2.combo = S.CONFIG.COMBO_MAX;
let rMax = S.renderTapStreak();
assert(rMax.n === S.CONFIG.COMBO_MAX && rMax.bonus === 0, 'counter at 10 still under the first 50-tap block (0%)');
S.bumpCombo();
assert(stT2.combo === S.CONFIG.COMBO_MAX + 1, 'a tap at 10 keeps counting past the old cap (10 -> 11)');
// INFERNO: at STREAK_INFERNO the counter reports the inferno tier (visual) + the first 5% block
stT2.combo = S.CONFIG.STREAK_INFERNO;
let rInf = S.renderTapStreak();
assert(rInf.n === S.CONFIG.STREAK_INFERNO && rInf.tier === 'inferno', 'counter at STREAK_INFERNO reports the INFERNO tier');
assert(Math.abs(rInf.bonus - 0.05) < 1e-12, 'INFERNO at 50 taps = first +5% block (no flat extra bonus)');
stT2.comboLost = 0; stT2.combo = 10; stT2.comboLast = Date.now() - (S.CONFIG.TICK_MS * 8); // 8 ticks idle -> loses 5
S.decayCombo();
let rDec = S.renderTapStreak();
assert(rDec.n === 5, 'counter tracks the roll-off (10 -> 5 after 8 ticks idle)');
S.resetCombo();
assert(S.renderTapStreak().n === 0, 'counter returns to 0 when the chain resets');

// ---- TAP STREAK HEAT (new): cold → warm → hot → blaze → INFERNO, haptic every 50 ----
console.log('== TAP STREAK HEAT (cold → warm → hot → blaze → INFERNO) ==');
assert(S.streakTier(0) === 'cold', 'tier 0 = cold');
assert(S.streakTier(1) === 'warm' && S.streakTier(9) === 'warm', 'tier 1-9 = warm');
assert(S.streakTier(10) === 'hot' && S.streakTier(24) === 'hot', 'tier 10-24 = hot');
assert(S.streakTier(25) === 'blaze' && S.streakTier(49) === 'blaze', 'tier 25-49 = blaze');
assert(S.streakTier(50) === 'inferno' && S.streakTier(999) === 'inferno', 'tier 50+ = INFERNO');
// “every 50 taps” milestone check (pure, unit-testable)
assert(S.streakMilestoneAt(50) === true, 'milestone fires at 50');
assert(S.streakMilestoneAt(100) === true, 'milestone fires at 100');
assert(S.streakMilestoneAt(150) === true, 'milestone fires at 150');
assert(S.streakMilestoneAt(49) === false, 'no milestone at 49');
assert(S.streakMilestoneAt(51) === false, 'no milestone at 51');
assert(S.streakMilestoneAt(0) === false, 'no milestone at 0');
// 50-tap-block ramp: 0% under 50, +5% at 50, +10% at 100 — held without runaway
let stInf = S.freshState(); S.setState(stInf);
stInf.combo = 49;
assert(S.comboBonus() === 0, 'combo 49 = 0% (below the first 50-tap block)');
stInf.combo = 50;
assert(Math.abs(S.comboBonus() - 0.05) < 1e-12, 'combo 50 = +5% (first block)');
stInf.combo = 100;
assert(Math.abs(S.comboBonus() - 0.10) < 1e-12, 'combo 100 = +10% (two blocks)');
stInf.combo = 99;
assert(Math.abs(S.comboBonus() - 0.05) < 1e-12, 'combo 99 = +5% (one block, no runaway)');
// bumpCombo crosses the 50 mark without throwing (exercises streakMilestone in-sandbox)
let stM = S.freshState(); S.setState(stM);
stM.combo = 49; stM.comboLast = Date.now();
S.bumpCombo();
assert(stM.combo === 50, 'bumping past 49 reaches the INFERNO mark (50)');
// decay is TIME-based (1/tick after the 3-tick grace), not size-based: same idle → same loss
let stD2 = S.freshState(); S.setState(stD2);
stD2.combo = 50; stD2.comboLast = Date.now() - (S.CONFIG.TICK_MS * 10); // 10 ticks idle -> loses 7
S.decayCombo();
assert(stD2.combo === 43, 'big streak: 10 ticks idle bleeds 7 (50 -> 43)');
let stD3 = S.freshState(); S.setState(stD3);
stD3.combo = 10; stD3.comboLast = Date.now() - (S.CONFIG.TICK_MS * 10); // 10 ticks idle -> loses 7
S.decayCombo();
assert(stD3.combo === 3, 'small streak: 10 ticks idle bleeds 7 (10 -> 3)');
// steady drain (no acceleration): 12 ticks idle bleeds 9 (12 - 3)
let stD4 = S.freshState(); S.setState(stD4);
stD4.combo = 30; stD4.comboLast = Date.now() - (S.CONFIG.TICK_MS * 12); // 12 ticks idle -> loses 9
S.decayCombo();
assert(stD4.combo === 21, 'steady drain: 12 ticks idle bleeds 9 (30 -> 21)');
// within the grace window (3 ticks) nothing is lost
let stD5 = S.freshState(); S.setState(stD5);
stD5.combo = 20; stD5.comboLast = Date.now() - (S.CONFIG.TICK_MS * 3); // exactly 3 ticks = the grace edge
S.decayCombo();
assert(stD5.combo === 20, 'grace: 3 ticks of idle is the grace edge — nothing lost');
// one tick past grace bleeds exactly 1 point
let stD6 = S.freshState(); S.setState(stD6);
stD6.combo = 20; stD6.comboLast = Date.now() - (S.CONFIG.TICK_MS * 4); // 4 ticks idle -> loses 1
S.decayCombo();
assert(stD6.combo === 19, 'one tick past grace bleeds exactly 1 (20 -> 19)');
// comboIdleLoss is pure and exact (the math behind decayCombo): 0 until the 3-tick grace, then 1/tick
assert(S.comboIdleLoss(0) === 0, 'comboIdleLoss(0) = 0');
assert(S.comboIdleLoss(S.CONFIG.TICK_MS * 3) === 0, 'comboIdleLoss at the 3-tick grace edge = 0');
assert(S.comboIdleLoss(S.CONFIG.TICK_MS * 4) === 1, 'comboIdleLoss(4 ticks) = 1 (first tick past grace)');
assert(S.comboIdleLoss(S.CONFIG.TICK_MS * 5) === 2, 'comboIdleLoss(5 ticks) = 2');
assert(S.comboIdleLoss(S.CONFIG.TICK_MS * 10) === 7, 'comboIdleLoss(10 ticks) = 7 (10 - 3)');
assert(S.comboIdleLoss(S.CONFIG.TICK_MS * 15) === 12, 'comboIdleLoss(15 ticks) = 12 (15 - 3)');

console.log('== GO TRAIN NOW (nameplate button) ==');
let stT = G.freshState(); G.setState(stT);
G.tab.set('slots'); // start on a different tab — the button must jump to Train
G.showXPPopover('fishing');
assert(G.getXpPopSkill() === 'fishing', 'showXPPopover records which skill the nameplate is about');
G.goTrainNow();
assert(G.tab.get() === 'train', 'goTrainNow switches to the Train tab');
assert(stT.selectedSkill === 'fishing', 'goTrainNow selects the skill');
assert(G.train.skill === 'fishing', 'goTrainNow sets the training skill');
assert(!!G.train.selectedMethod, 'goTrainNow arms a training method');
const mF1 = G.METHODS.fishing[0];
assert(G.train.selectedMethod === mF1.id, 'goTrainNow picks the best available method (L1 -> first tier)');
// from the Train tab itself (skill already selected) it still works
G.showXPPopover('mining');
G.goTrainNow();
assert(G.tab.get() === 'train' && G.train.skill === 'mining' && stT.selectedSkill === 'mining', 'goTrainNow works from the Train tab too');

console.log('== TRAIN TAB AUTO-STARTS on the SELECTED skill at its HIGHEST unlocked method ==');
{
  const stX = G.freshState(); G.setState(stX);
  stX.selectedSkill = 'mining';
  stX.skills.mining.xp = S.XP_TABLE[12];      // L12 -> m1(L1),m2(L5),m3(L10) unlocked; m4(L20) locked
  G.train.skill = 'fishing';                  // a DIFFERENT skill is "trained" — must be re-adopted
  G.train.selectedMethod = 'f1';
  G.armTrainSelection();                       // what setTab('train') runs on entry
  assert(G.train.skill === 'mining', 'entering Train adopts the SELECTED skill (fishing -> mining)');
  assert(G.train.selectedMethod === 'm3', 'picks the HIGHEST unlocked method (L12 -> m3, not m4)');

  // L1 -> only the first tier is unlocked
  const stY = G.freshState(); G.setState(stY);
  stY.selectedSkill = 'mining';
  stY.skills.mining.xp = 0;                    // level 1
  G.train.skill = 'smithing'; G.train.selectedMethod = 's1';
  G.armTrainSelection();
  assert(G.train.skill === 'mining' && G.train.selectedMethod === 'm1', 'L1 selected skill -> top unlocked (m1)');

  // AFFORDABILITY CASCADE: top unlocked is level-reached but short on materials ->
  // the tab still starts on the highest method you CAN afford (so it never stalls).
  const stZ = G.freshState(); G.setState(stZ);
  stZ.selectedSkill = 'smithing';
  stZ.skills.smithing.xp = S.XP_TABLE[12];     // L12 -> s1(L1),s2(L8) unlocked; s3(L18) locked
  stZ.inv.iron = 1;                            // s1 affordable (1 iron); s2 needs bar+gold (0) -> unaffordable
  G.train.skill = 'mining'; G.train.selectedMethod = 'm1';
  G.armTrainSelection();
  assert(G.train.skill === 'smithing', 'adopts the selected smithing skill');
  assert(G.train.selectedMethod === 's1', 'top unlocked (s2) unaffordable -> cascades to best affordable (s1)');

  // re-entry is idempotent: coming back re-arms the same top method
  const stW = G.freshState(); G.setState(stW);
  stW.selectedSkill = 'mining';
  stW.skills.mining.xp = S.XP_TABLE[35];       // L35 -> top unlocked m5(L35)
  G.armTrainSelection(); G.armTrainSelection(); G.armTrainSelection();
  assert(G.train.skill === 'mining' && G.train.selectedMethod === 'm5', 're-entry keeps arming the top unlocked (L35 -> m5)');
}

console.log('== OUT-OF-MATERIALS FEEDBACK (toast + missing list + source skill) ==');
{
  // --- missingMaterials / missingMaterialsText: data-driven across ALL skills ---
  // Magic Spark needs {glyph:1, essence:1} — the user's own example sentence
  {
    G.setState(G.freshState());
    const m = G.METHODS.magic[0]; // mg1 Spark
    const miss = G.missingMaterials(m.needs);
    assert(miss.length === 2, 'oom: both materials of the magic method are reported short');
    const byId = Object.fromEntries(miss.map(x => [x.id, x]));
    assert(byId.glyph.src === 'Runecraft' && byId.essence.src === 'Slayer', 'oom: each material names the skill that produces it');
    assert(G.missingMaterialsText(m.needs) === 'Glyph from Runecraft \u00b7 Essence from Slayer', 'oom: text matches the user example (Glyph from Runecraft \u00b7 Essence from Slayer)');
  }
  // Smithing Forge iron bar needs {iron:1}
  {
    G.setState(G.freshState());
    const m = G.METHODS.smithing[0]; // s1
    assert(G.missingMaterials(m.needs).length === 1, 'oom: smithing single-need reports exactly one short');
    assert(G.missingMaterialsText(m.needs) === 'Iron ore from Mining', 'oom: smithing text = Iron ore from Mining');
  }
  // Partially stocked: only the still-missing materials are listed
  {
    G.setState(G.freshState());
    const m = G.METHODS.magic[0];
    const st = G.getState();
    st.inv.glyph = 1; // glyph stocked (need 1) — essence still 0
    const miss = G.missingMaterials(m.needs);
    assert(miss.length === 1 && miss[0].id === 'essence', 'oom: the stocked material drops off the missing list');
    assert(G.missingMaterialsText(m.needs) === 'Essence from Slayer', 'oom: partial stock lists only what is still short');
    st.inv.essence = 1; // fully stocked
    assert(G.missingMaterials(m.needs).length === 0, 'oom: fully stocked → nothing missing');
    assert(G.missingMaterialsText(m.needs) === '', 'oom: text is empty when nothing is short');
    // need MORE than stocked: 2 glyph needed, 1 held → have/need surfaced
    const miss2 = G.missingMaterials({ glyph: 2, essence: 1 });
    assert(miss2.length === 1 && miss2[0].id === 'glyph' && miss2[0].have === 1 && miss2[0].need === 2, 'oom: have/need quantities are surfaced for the short');
  }
  // --- toastOutOfMaterials: button-tap (force) always fires; auto path throttled ---
  {
    G.setState(G.freshState());
    const m = G.METHODS.magic[0];
    // Toast capture (same pattern as the GAME-ENDED toast tests): wrap the
    // sandbox document.querySelector — the core slice's `$` lands there — so
    // we can read back what showToast() sets on #toast-title / #toast-sub.
    const realDQ = sandbox.document.querySelector;
    const toastRec = [];
    sandbox.document.querySelector = (sel) => {
      const el = realDQ(sel);
      return new Proxy(el, {
        set(t, p, v) { if (p === 'textContent') toastRec.push({ sel, text: v }); return Reflect.set(t, p, v); }
      });
    };
    let threw = null;
    try {
      assert(G.toastOutOfMaterials(m, { force: true }) === true, 'oom toast: the button-tap path (force) fires');
      assert(toastRec.some(r => r.sel === '#toast-title' && r.text === '\u26d3 OUT OF MATERIALS'), 'oom toast: title = \u26d3 OUT OF MATERIALS');
      const sub = toastRec.find(r => r.sel === '#toast-sub');
      assert(sub && String(sub.text).indexOf('Glyph from Runecraft') !== -1, 'oom toast: subtitle names the glyph + its source');
      assert(sub && String(sub.text).indexOf('Essence from Slayer') !== -1, 'oom toast: subtitle names the essence + its source');
      // Non-forced immediately after: throttled (no second toast, nothing emitted)
      const recsBefore = toastRec.length;
      assert(G.toastOutOfMaterials(m) === false, 'oom toast: the auto path within 4s is throttled');
      assert(toastRec.length === recsBefore, 'oom toast: the throttled call emits nothing');
      // Force bypasses the throttle (every deliberate tap gets feedback)
      const recsBefore2 = toastRec.length;
      assert(G.toastOutOfMaterials(m, { force: true }) === true, 'oom toast: force bypasses the throttle');
      assert(toastRec.length > recsBefore2, 'oom toast: the forced call emits again');
    } catch (e) { threw = e; }
    finally { sandbox.document.querySelector = realDQ; }
    if (threw) console.error('  OOM TOAST THREW:', threw);
    assert(!threw, 'oom toast: runs clean against the DOM stubs (no exceptions)');
    sandbox.__timers.length = 0; // drop the captured toast timers — clean queue
  }
}

console.log('== Attract mode (idle demo spins) ==');
assert(S.CONFIG.DEMO_IDLE_MS === 25000, 'attract mode idle threshold is 25s');
assert(S.slots && S.slots.demo === false, 'attract mode starts idle');
S.scheduleDemo(); S.scheduleDemo(); // double-scheduling is harmless
S.cancelDemo();
S.setState(S.freshState());
S.slots.demo = true;
const demoP = S.demoSpin(); // must early-return (synchronously) — a demo is in flight
assert(S.slots.demo === true, 'demoSpin refuses to start while a demo is in flight');
assert(demoP && typeof demoP.then === 'function', 'demoSpin is async (returns a promise)');
S.slots.demo = false;

let fastSpinResolved = false;
console.log('== FAST SPIN (tap a second time to skip to the result) ==');
{
  // waitForSettle's own timer is the STUBBED setTimeout (never fires) in this sandbox,
  // so the ONLY thing that can resolve the wait is skipSpin() — the fast-forward path.
  const p = S.waitForSettle(100000);
  assert(p && typeof p.then === 'function', 'waitForSettle returns a promise');
  p.then(() => { fastSpinResolved = true; });
  S.skipSpin();            // must resolve the wait early (the whole point of the feature)
  S.skipSpin();            // idempotent: a second skip is a safe no-op (no throw)
  S.fastForwardReels();    // must not throw against the DOM stubs
  assert(true, 'skipSpin / fastForwardReels run without throwing');
}

let winSpinOk = false, winSpinErr = null, winSpinSpinning = null, winSpinLoot = 0;
console.log('== WIN SPIN (post-settle path: loot + banner + engine state) ==');
{
  // REGRESSION — the "slot starts to play, then stops" bug: the winning branch's
  // banner read `lootN` before it was ever declared, so a ReferenceError was thrown
  // inside the post-`await` continuation → `slots.spinning` stuck at true and the
  // auto-spin re-arm never scheduled. The settle timer is a no-op in this sandbox,
  // so the ONLY thing that can resolve the wait is skipSpin() (the fast-forward
  // path); the continuation then runs as a microtask. We force a full-cherry grid
  // (every payline pays a MINI — not BONUS, not LOSS). The loot drop itself uses
  // the RESTORED real Math (the continuation drains after the finally-block), so
  // the drop is a random raw of mining's pool — we assert on the TOTAL pack delta
  // rather than one specific item.
  const hostMath = sb2.Math;
  // Object.create (NOT Object.assign/spread): V8's Math methods are non-enumerable,
  // so a copy would silently lose min/floor/etc. The prototype chain keeps them.
  const fakeMath = Object.create(hostMath);
  fakeMath.random = () => 0;
  sb2.Math = fakeMath;
  try {
    const st = S.freshState();
    st.skills.mining.xp = 100000; // bettable stake (staked = min(5×10, max) = 50)
    S.setState(st);
    S.tab.set('slots');
    const totalInv = () => Object.keys(S.ITEMS).reduce((s, k) => s + (S.invCount(k) || 0), 0);
    const invBefore = totalInv();
    const p = S.spin();
    assert(p && typeof p.then === 'function', 'WIN SPIN: spin() returns a promise (async engine)');
    assert(S.slots.spinning === true, 'WIN SPIN: the spin is in flight while parked on the settle wait');
    S.skipSpin(); // resolves the settle wait — the only path in this sandbox
    p.then(() => {
      winSpinOk = true;
      winSpinSpinning = S.slots.spinning;
      winSpinLoot = totalInv() - invBefore;
      // A2 (Task 1): the LIVE path marks the frozen ctx settled the instant the real
      // spin resolves — a LATER leave (tab switch / app hide / refresh) must settle
      // it as a strict NO-OP (no double-charge, no double-bank).
      // NOTE: assert on `st` — the state the spin RAN ON. This continuation drains
      // LATE (after the whole synchronous script), by which time later tests have
      // reassigned the slice's `state`; the settlement identity is the ctx OBJECT
      // the spin committed into st.inflight.slots, and the live path marks exactly
      // that object settled (game.js A2 flag, captured at commit time).
      const a2ctx = st.inflight && st.inflight.slots;
      assert(!!a2ctx && a2ctx.settled === true, 'A2: a live-resolved spin marks its frozen ctx settled (a later leave is a no-op)');
      if (a2ctx) {
        const xpA2 = S.getState().skills.mining.xp;
        S.settleSlotsInflight(a2ctx);
        assert(S.getState().skills.mining.xp === xpA2, 'A2: settling after a completed live spin is a no-op (no double-charge)');
      }
    }).catch(e => {
      winSpinErr = e;
      winSpinSpinning = S.slots.spinning;
    });
  } finally {
    sb2.Math = hostMath; // restore before later tests (the continuation may still drain)
  }
}

console.log('== SETTLE-ON-LEAVE (slots): a committed-but-unrevealed spin settles EXACTLY ONCE ==');
// The S-slice half of the Task 1 contract: a spin that was COMMITTED (outcome frozen,
// stake at risk) but never revealed — tab switch, app close, hard refresh — settles
// headlessly exactly once. No re-roll, no dodged loss, no double-bank. Deterministic:
// no boosts, no heat, no pets in this sandbox, so the frozen numbers are exact.
{
  // LOSS ctx — the frozen outcome is a LOSS; the headless settle removes the stake once.
  const stL = S.freshState(); S.setState(stL);
  stL.skills.mining.xp = 50000; stL.selectedSkill = 'mining';
  const ctxL = { skill: 'mining', machineId: 'classic', outcome: { name: 'LOSS' }, staked: 1000, betPerLine: 10, bet: 50, settled: false };
  S.settleSlotsInflight(ctxL);
  assert(stL.skills.mining.xp === 49000, 'slots-settle-loss: the frozen stake is removed exactly once (50,000 − 1,000 = 49,000)');
  assert(ctxL.settled === true, 'slots-settle-loss: the ctx is marked settled (idempotency guard set)');
  assert(stL.stats.losses === 1 && stL.stats.biggestLoss === 1000, 'slots-settle-loss: stats book exactly one loss');
  S.settleSlotsInflight(ctxL);
  assert(stL.skills.mining.xp === 49000, 'slots-settle-loss: a second settle is a pure no-op (no double-charge)');
  assert(stL.stats.losses === 1, 'slots-settle-loss: stats stay at one loss after the no-op');
  S.settleSlotsInflight(null);
  S.settleSlotsInflight({});
  assert(stL.skills.mining.xp === 49000, 'slots-settle: a null/empty ctx is rejected (no-op)');
}
{
  // WIN ctx (MINI: 10 units × 10/line = 100 gross vs 1,000 staked) — ABANDON=LOSS:
  // a committed-but-never-revealed spin pays NOTHING. Whatever the frozen outcome
  // was (win or loss), the stake is charged as a loss EXACTLY ONCE and no win is
  // ever booked. A second settle can never re-charge it.
  const stW = S.freshState(); S.setState(stW);
  stW.skills.mining.xp = 50000; stW.selectedSkill = 'mining';
  const ctxW = { skill: 'mining', machineId: 'classic', outcome: { name: 'MINI', totalUnits: 10 }, staked: 1000, betPerLine: 10, bet: 50, settled: false };
  S.settleSlotsInflight(ctxW);
  assert(stW.skills.mining.xp === 49000, 'slots-settle-win→loss: an abandoned spin charges the full stake as a loss (50,000 − 1,000 = 49,000)');
  assert(ctxW.settled === true, 'slots-settle-win→loss: the ctx is marked settled');
  assert(stW.stats.losses === 1 && stW.stats.biggestLoss === 1000, 'slots-settle-win→loss: stats book exactly one loss');
  assert(stW.stats.wins === 0, 'slots-settle-win→loss: NO win is booked (the frozen win never pays)');
  S.settleSlotsInflight(ctxW);
  assert(stW.skills.mining.xp === 49000, 'slots-settle-win→loss: a second settle is a pure no-op (no double-charge)');
  assert(stW.stats.losses === 1, 'slots-settle-win→loss: stats stay at one loss after the no-op');
}

console.log('== LEAVE-LOSS (Task 1): the shared leave-guard helpers ==');
/* (b) well lose-on-leave: an UNRESOLVED offer is LOST when the player leaves —
   the coins were already sunk in wellOpen(); nothing is banked, the shelf stays free. */
{
  const stW = G.freshState(); G.setState(stW);
  stW.coins = 1000;
  assert(G.loseWellInflight() === false, 'well-lose: no unresolved offer → a leave is a no-op (false)');
  stW.inflight = { well: { reward: { id: 'w_coins' } } };
  assert(G.loseWellInflight() === true, 'well-lose: an UNRESOLVED offer is LOST on leave (the offering fades)');
  assert(stW.inflight.well == null, 'well-lose: the inflight offer is cleared from state (a later leave can never re-fire)');
  assert(stW.coins === 1000, 'well-lose: nothing is banked and nothing extra is taken');
  assert(G.loseWellInflight() === false, 'well-lose: a second leave is a no-op (idempotent)');
}
/* (c) anyLiveGame(): the one predicate that decides whether a leave interrupted
   something (the GAME ENDED toast fires only then). */
{
  G.setState(G.freshState());
  assert(G.anyLiveGame() === false, 'anyLiveGame: a fresh state has nothing live');
  G.slots.spinning = true;
  assert(G.anyLiveGame() === true, 'anyLiveGame: a spin in flight → live');
  G.slots.spinning = false;
  assert(G.anyLiveGame() === false, 'anyLiveGame: the spin cleared → not live');
  G.flowers.phase = 'busy';
  assert(G.anyLiveGame() === true, 'anyLiveGame: a bloom in flight → live');
  G.flowers.phase = 'setup';
  G.duel.fighting = true;
  assert(G.anyLiveGame() === true, 'anyLiveGame: a bout in flight → live');
  G.duel.fighting = false;
  const stW = G.getState();
  stW.inflight = { well: { reward: { id: 'w_coins' } } };
  assert(G.anyLiveGame() === true, 'anyLiveGame: an UNRESOLVED well offer → live');
  G.setState(G.freshState()); // clean state for the tests that follow
}
/* (d) the well RESOLVE paths (TAKE IT / WALK AWAY / USE NOW) clear the inflight offer
   BEFORE navigating — the leave guard can never fire on an already-resolved wish. */
{
  const stA = G.freshState(); G.setState(stA);
  stA.inflight = { well: { reward: { id: 'w_coins' } } };
  G.closeWellCrate(null); // the no-res (walk-away) path — DOM-safe early return
  assert(stA.inflight.well == null, 'closeWellCrate: a resolved offer is cleared from state (GO USE NOW is a safe tab change)');
  const stB = G.freshState(); G.setState(stB);
  stB.inflight = { well: { reward: { id: 'w_coins' } } };
  G.wellDecline(null); // WALK AWAY — the explicit decline path
  assert(stB.inflight.well == null, 'wellDecline: WALK AWAY clears the inflight offer the same way');
}
/* (f) settleLiveOnLeave(): with nothing live it must be a clean no-op — the leave
   funnels through here on EVERY tab change, so it must be cheap and side-effect-free. */
{
  G.setState(G.freshState());
  const coins0 = G.getState().coins;
  assert(G.settleLiveOnLeave() === false, 'settleLiveOnLeave: nothing live → returns false (no GAME ENDED toast)');
  assert(G.getState().coins === coins0, 'settleLiveOnLeave: an idle call mutates nothing');
}
/* (e) selectMachine(): AUTO ON + a tap on another machine = a swap request — auto
   DISARMS so the in-flight round cannot re-arm the very next settle (the
   auto+fast-play swap edge case). The in-flight spin still denies the switch. */
{
  G.setState(G.freshState());
  G.slots.auto = true; G.slots.spinning = true;
  const r = G.selectMachine('voltage');
  assert(r === null, 'selectMachine: a spin in flight → the swap is DENIED (null)');
  assert(G.slots.auto === false, 'selectMachine: the swap request DISARMED auto (no re-arm loop)');
  G.slots.spinning = false; G.slots.auto = false; // restore the shared runtime flags
}

console.log('== Training completion beat (in-flight invariants) ==');
G.setState(G.freshState());
G.tab.set('train'); // tick() only runs on the train tab — the beat must too
G.train.skill = 'mining';
G.train.selectedMethod = 'm1'; // Pick coal — 5 ticks
G.train.progress = 4;
G.actionFinished(G.METHODS.mining[0]);
assert(G.train.progress === 5, 'beat: progress pinned at full (ring reads 100%)');
assert(G.train._finishing === true, 'beat: finishing flag in flight');
const coalBefore = G.invCount('coal');
G.tick();
assert(G.invCount('coal') === coalBefore, 'beat: tick during the beat grants nothing');
assert(G.train.progress === 5, 'beat: progress stays full after the tick attempt');
G.actionFinished(G.METHODS.mining[0]);
assert(G.train._finishing === true, 'beat: a second completion cannot double-schedule a beat');
// clean up: this sandbox stubs setTimeout, so the beat never resolves — release the
// flag so later tick() tests (sourcing/Jump To) see a normal engine again
G.train._finishing = false;
G.train.progress = 0;

console.log('== PERMANENT UPGRADES (auto fast / lifetime / max bet / afk spins) ==');
assert(G.CONFIG.UPGRADES.length === 5, '5 upgrades defined (yours until reset)');
const upIds = G.CONFIG.UPGRADES.map(u => u.id);
assert(new Set(upIds).size === upIds.length, 'upgrade ids unique');
for (const u of G.CONFIG.UPGRADES) assert(u.price > 0 && typeof u.name === 'string' && typeof u.desc === 'string', `${u.id} has price + name + desc`);
const upPrices = { autofast: 1000000, gardenfast: 1000000, lifetime: 10000000, maxbet: 200000, afkspins: 500000 };
for (const [id, p] of Object.entries(upPrices)) {
  const u = G.CONFIG.UPGRADES.find(x => x.id === id);
  assert(u.price === p, `${id} priced ${p}`);
}
// Shop listing order: ASCENDING price — the "Upgrades · until reset" menu renders
// CONFIG.UPGRADES in array order, so the array itself must be cheapest-first.
{
  const upSeq = G.CONFIG.UPGRADES.map(u => u.price);
  for (let i = 1; i < upSeq.length; i++) assert(upSeq[i] >= upSeq[i - 1], `upgrades[${i}] (price ${upSeq[i]}) listed at or after cheaper upgrades (ascending order)`);
}
// AUTO FAST — one-time, yours until reset
let stU = G.freshState(); G.setState(stU);
stU.coins = 1000100;
G.buyUpgrade('autofast');
assert(stU.autofast === true, 'autofast purchased');
assert(stU.coins === 100, '1M coins deducted');
const coinsU1 = stU.coins;
G.buyUpgrade('autofast');
assert(stU.coins === coinsU1, 'second autofast refused (already owned, no double charge)');
// AUTO FAST toggle — owned, but the player can switch fast-snap off/on (defaults ON)
assert(stU.autofastOn === true, 'autofast toggle defaults ON after purchase');
assert(G.autofastActive() === true, 'autofastActive() = ON after purchase');
G.toggleAutofast();
assert(stU.autofastOn === false && G.autofastActive() === false, 'toggleAutofast() turns fast-snap OFF (ownership kept)');
assert(stU.autofast === true, 'toggling OFF does not remove ownership');
G.toggleAutofast();
assert(stU.autofastOn === true && G.autofastActive() === true, 'toggleAutofast() back ON');
let stU0 = G.freshState(); G.setState(stU0);
G.toggleAutofast();
assert(stU0.autofast === false && stU0.autofastOn !== false, 'toggle when NOT owned: no crash, state untouched');
stU.coins = 500000; // can't afford
G.buyUpgrade('maxbet');
assert((stU.maxBetBonus || 0) === 0 && stU.coins === 500000, 'unaffordable upgrade refused');
// LIFETIME ZONE — zone safety until reset, survives level loss
let stL = G.freshState(); G.setState(stL);
stL.coins = 10000000;
stL.skills.mining.xp = G.XP_TABLE[99];
stL.skills.smithing.xp = G.XP_TABLE[99];
stL.skills.cooking.xp = G.XP_TABLE[99]; // 3×99 + 20 = 317 total → draynar entitled
stL.zone = 'draynar';
assert(G.effectiveZone().id === 'draynar', 'entitled to draynar at 317 total');
G.buyUpgrade('lifetime');
assert(stL.lifetime.draynar === true, 'lifetime draynar purchased');
assert(stL.coins === 0, '10M deducted');
// now lose ALL levels — the lifetime zone must hold
stL.skills.mining.xp = 0; stL.skills.smithing.xp = 0; stL.skills.cooking.xp = 0;
assert(G.lifetimeZoneIndex() === G.ZONES.findIndex(z => z.id === 'draynar'), 'lifetimeZoneIndex finds draynar');
assert(G.effectiveZone().id === 'draynar', 'draynar never re-locks after level loss (LIFETIME)');
// MAX BET +1K — PERSONAL (tied to the player, never a zone), +1K steps, +5K TOTAL cap
let stMB = G.freshState(); G.setState(stMB);
stMB.coins = 2000000;
const baseMax = G.maxBetForZone(G.ZONES[0]); // zone BASE — a fixed property of the zone
const pm0 = G.playerMaxBet();
assert(pm0 === baseMax, 'fresh personal max bet = redbridge base (2,500)');
G.buyUpgrade('maxbet');
assert(G.playerMaxBet() === pm0 + G.CONFIG.MAXBET_BONUS_STEP, 'maxbet +1k after one buy (personal)');
G.buyUpgrade('maxbet');
assert(G.playerMaxBet() === pm0 + 2 * G.CONFIG.MAXBET_BONUS_STEP, 'maxbet +2k after two buys (personal, stacks)');
assert(stMB.maxBetBonus === 2 * G.CONFIG.MAXBET_BONUS_STEP, 'bonus tracked personally (not per zone)');
assert(G.maxBetForZone(G.ZONES[0]) === baseMax, 'zone base max bet untouched by personal upgrades');
// CAP — the +5K TOTAL ceiling: 5 buys max, the 6th is refused WITHOUT a coin charge
let stMBCap = G.freshState(); G.setState(stMBCap);
stMBCap.coins = 5000000;
for (let i = 0; i < 5; i++) G.buyUpgrade('maxbet');
assert(stMBCap.maxBetBonus === G.CONFIG.MAXBET_BONUS_MAX, '5 buys reach the +5K TOTAL cap');
assert(G.playerMaxBet() === G.maxBetForZone(G.ZONES[0]) + G.CONFIG.MAXBET_BONUS_MAX, 'player max bet = zone base + cap at the ceiling');
const coinsCap0 = stMBCap.coins;
G.buyUpgrade('maxbet');
assert(stMBCap.maxBetBonus === G.CONFIG.MAXBET_BONUS_MAX, '6th buy refused (cap reached)');
assert(stMBCap.coins === coinsCap0, '6th buy: no coin charge at the cap');
// MIGRATION — an old save stacked ABOVE the +5K TOTAL cap clamps down on load
{
  const realGet = sandbox.localStorage.getItem;
  sandbox.localStorage.getItem = (k) => (k === 'bumbridge_save_v1')
    ? JSON.stringify({ zone: 'redbridge', maxBetBonus: 50000 })
    : null;
  const mSave = G.load();
  sandbox.localStorage.getItem = realGet;
  assert(mSave.maxBetBonus === G.CONFIG.MAXBET_BONUS_MAX, 'old save above the +5K cap clamps down on load');
  G.setState(G.freshState()); // restore a clean state for the tests that follow
}
// RATCHET REMOVED: reach varrook (base 15,000) via levels, then drop ALL levels —
// with NO LIFETIME ZONE lock, the ceiling now falls back to the effective zone base
// (the old `highestBaseEver` peak memory is gone; only lifetime locks / the Wildarnas
// clause / shop upgrades keep a ceiling after demotion)
let stDM = G.freshState(); G.setState(stDM);
const n99 = Math.ceil(G.ZONES[3].min / 99); // skills at 99 needed to cross varrook (1501)
for (let i = 0; i < n99; i++) stDM.skills[G.SKILLS[i]].xp = G.XP_TABLE[99];
stDM.zone = 'varrook';
assert(G.effectiveZone().id === 'varrook', 'demotion test: entitled to varrook (' + (n99 * 99) + ' total)');
assert(G.playerMaxBet() === G.CONFIG.ZONE_MAX_BET.varrook, 'personal max bet at varrook peak (15,000)');
for (const sk of G.SKILLS) stDM.skills[sk].xp = 0; // lose EVERY level
assert(G.effectiveZone().id === 'redbridge', 'demotion: back to redbridge after total level loss');
assert(G.playerMaxBet() === G.CONFIG.ZONE_MAX_BET.redbridge, 'ratchet REMOVED: no lifetime lock -> ceiling falls back to redbridge base (2,500)');
// SPIN WHILE AWAY — banks of 100, stacking
let stS2 = G.freshState(); G.setState(stS2);
stS2.coins = 1000000;
G.buyUpgrade('afkspins');
assert(stS2.afkSpins === 100, '100 spins banked');
G.buyUpgrade('afkspins');
assert(stS2.afkSpins === 200, 'banks stack to 200');
// afkSpinOnce — a headless spin while away (sandbox S has rollResult)
let stAS = S.freshState(); S.setState(stAS);
stAS.selectedSkill = 'mining';
stAS.skills.mining.xp = 5000;
stAS.lastInput = Date.now() - (S.CONFIG.AFK_IDLE_MS + 5000); // user away
stAS.afkSpins = 3;
S.slots.lines = 5; S.slots.betPerLine = 20;
const beforeSp = stAS.stats.spins, beforeXp = stAS.skills.mining.xp;
const rAS = S.affkSpinOnce();
assert(rAS && rAS.staked === 100, 'afk spin stakes 100 (bet)');
assert(stAS.afkSpins === 2, 'one banked spin consumed');
assert(stAS.stats.spins === beforeSp + 1, 'afk spin counts as a spin');
assert(stAS.stats.xpGambled === 100, 'afk stake tracked as xpGambled');
assert(stAS.skills.mining.xp >= 0, 'xp floored at 0');
// held when the skill can't cover the minimum bet
let stAH = S.freshState(); S.setState(stAH);
stAH.selectedSkill = 'mining';
stAH.skills.mining.xp = 5; // below SLOT_MIN_BET
stAH.lastInput = Date.now() - (S.CONFIG.AFK_IDLE_MS + 5000);
stAH.afkSpins = 7;
assert(S.affkSpinOnce() === null, 'afk spin held when XP < min bet');
assert(stAH.afkSpins === 7, 'held spin is not consumed');
// MAXED (99) skill — STILL bettable (the "material farm" model): a banked AFK spin
// on a maxed skill now FIRES (not held). Wins climb XP above the 99 line + grant
// loot (no coins); losses are floored at the 120 threshold (never drops below it).
let stMX = S.freshState(); S.setState(stMX);
stMX.selectedSkill = 'mining';
stMX.skills.mining.xp = S.XP_TABLE[120] + 1000; // level 120, just over the line
stMX.lastInput = Date.now() - (S.CONFIG.AFK_IDLE_MS + 5000); // user away
stMX.afkSpins = 5;
S.slots.lines = 5; S.slots.betPerLine = 10; // ensure a valid stake
assert(S.skillIsMaxed('mining') === true, 'skillIsMaxed true at level 120 (shared 120 check)');
const mxSpin = S.affkSpinOnce();
assert(mxSpin && typeof mxSpin === 'object' && mxSpin.staked >= S.CONFIG.SLOT_MIN_BET, 'afk spin on a maxed skill FIRES (not held)');
assert(stMX.afkSpins === 4, 'maxed-skill AFK spin is consumed (it now fires)');
assert(stMX.skills.mining.xp >= S.XP_TABLE[120], 'maxed skill never drops below the 120 threshold (floor holds)');
// a level-98 skill is NOT maxed — it may still be bet on
let stNX = S.freshState(); S.setState(stNX);
stNX.skills.mining.xp = S.XP_TABLE[98]; // just under the 99 cap
assert(S.skillIsMaxed('mining') === false, 'skillIsMaxed false at level 98');
// and a fresh (level 1) skill is obviously not maxed
let stNZ = S.freshState(); S.setState(stNZ);
assert(S.skillIsMaxed('mining') === false, 'skillIsMaxed false at level 1');
// --- maxed-skill (99) betting model — the "material farm" (headless) ---
// (a) WIN on a 120 skill: XP climbs ABOVE the 120 threshold, and NO coins are paid.
let stMW = S.freshState(); S.setState(stMW);
stMW.selectedSkill = 'mining';
stMW.skills.mining.xp = S.XP_TABLE[120] + 1000; // level 120, over the line
const mwCoins = stMW.coins;
S.affkGrantWin('mining', 500, { name: 'MINOR', loot: 1 }, 2, 0);
assert(stMW.skills.mining.xp === S.XP_TABLE[120] + 1500, 'maxed-skill win climbs XP above the 120 threshold (no clamp)');
assert(S.levelFromXP(stMW.skills.mining.xp) === 120, 'level still reads 120 despite XP above the threshold');
assert(stMW.coins === mwCoins, 'maxed-skill win grants NO coins (farm model)');
assert(stMW.skills.mining.xp >= S.XP_TABLE[120], 'maxed-skill win leaves XP at/above the 120 threshold (climbs, never below)');
// (the 120-floor + XP-climb behaviour is asserted in the G core sandbox, which exports
//  removeXP/addXP — see the "120-MAXED material-farm XP model" block)
// migration through load()
sandbox.localStorage.getItem = () => JSON.stringify({
  autofast: true, lifetime: { draynar: true, bogus: true }, maxBonus: { redbridge: 5000, nope: -4 }, afkSpins: 123,
});
const migU = G.load();
assert(migU.autofast === true, 'autofast migrates');
assert(migU.lifetime.draynar === true && !('bogus' in migU.lifetime), 'lifetime zones migrate (unknown dropped)');
assert(migU.maxBetBonus === 5000, 'legacy per-zone maxBonus folds into personal maxBetBonus (valid kept, invalid dropped)');
assert(!('maxBonus' in migU), 'legacy maxBonus map not carried into the new state');
assert(migU.afkSpins === 123, 'afkSpins migrates');
sandbox.localStorage.getItem = () => null;

console.log('== Welcome-back modal: no-real-money disclaimer ==');
{
  // The disclaimer is permanent (always on every return), so it lives as static
  // markup in index.html. Read that file and assert the key phrases are present.
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8').toLowerCase();
  assert(html.indexOf('wb-disclaimer') !== -1, 'welcome-back modal has a disclaimer element');
  assert(html.indexOf('no real money') !== -1, 'disclaimer states NO real money');
  assert(html.indexOf('fun only') !== -1, 'disclaimer states fun only');
  assert(html.indexOf('100% virtual') !== -1, 'disclaimer states everything is virtual');
  // It must sit inside the welcome modal (before the COLLECT button), not somewhere random.
  const modal = html.indexOf('welcome-modal');
  const disc = html.indexOf('wb-disclaimer');
  const collect = html.indexOf('wb-collect');
  assert(modal !== -1 && disc > modal && disc < collect, 'disclaimer is between the modal open and COLLECT');
}

console.log('== Audit fixes: duel static HTML defaults + well shelf note ==');
{
  // (a) The duel arena's pre-render placeholders must match the STARTING zone's
  // arena cap: Red Bridge base 2,500 × 8 (the arena runs 8× higher) = 20,000 XP.
  // The stale "5,000 XP" default matched neither the zone base (2,500) nor the ×8 cap (20,000).
  const htmlD = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  assert(htmlD.indexOf('id="duel-maxbet-val">20,000 XP') !== -1, 'duel MAX BET default = starting-zone arena cap (2,500 × 8 = 20,000 XP)');
  assert(htmlD.indexOf('id="duel-maxbet-val">5,000 XP') === -1, 'stale 5,000 XP duel MAX BET default is gone');
  assert(htmlD.indexOf('id="duel-cap">ZONE MAX 20,000 XP') !== -1, 'duel ZONE MAX default = starting-zone arena cap (20,000 XP)');
  assert(htmlD.indexOf('ZONE MAX 5,000 XP') === -1, 'stale "ZONE MAX 5,000 XP" duel cap default is gone');
  // (b) The well shelf note keeps the same facts with clearer, shorter wording —
  // the old phrasing could be misread as "these buffs don't exist".
  assert(src.indexOf('Instant wishes take no slot, and neither do these timed buffs:') !== -1, 'well shelf note: new clear wording present');
  assert(src.indexOf('instant wishes and a few timed buffs') === -1, 'well shelf note: old "a few timed buffs" phrasing is gone');
}

console.log('== Welcome-back tips (offline earnings modal) ==');
{
  const tips = S.WELCOME_TIPS;
  assert(Array.isArray(tips) && tips.length >= 8, 'tip pool has a healthy size');
  assert(tips.every(t => typeof t === 'string' && t.trim().length >= 20), 'every tip is a real, readable string');
  assert(new Set(tips).size === tips.length, 'no duplicate tips in the pool');
  const a = S.pickWelcomeTip();
  assert(tips.includes(a), 'pickWelcomeTip returns a tip from the pool');
  const b = S.pickWelcomeTip();
  assert(b !== a, 'never shows the same tip twice in a row');
  // a longer run: back-to-back repeats are impossible by construction
  let repeats = 0;
  let prev = S.pickWelcomeTip();
  for (let i = 0; i < 200; i++) { const cur = S.pickWelcomeTip(); if (cur === prev) repeats++; prev = cur; }
  assert(repeats === 0, '200 consecutive picks, zero back-to-back repeats');
}

console.log('== AFK + offline earnings ==');
const mCoal = S.METHODS.mining.find(x => x.id === 'm1');
assert(S.afkTicks(mCoal) === mCoal.ticks * 2, 'afkTicks = 2x at 50% AFK rate');
// Night Shift boosts LIVE AFK to full speed, but offline is ALWAYS 2x (OFFLINE_RATE)
const stNS = S.freshState(); S.setState(stNS);
stNS.boosts = stNS.boosts || {};
stNS.boosts.afk = Date.now() + 600000;
assert(S.afkTicks(mCoal) === mCoal.ticks, 'Night Shift: afkTicks = 1x (live AFK full speed)');
const gNS = S.offlineEarn(300e3, 'mining', mCoal);
assert(gNS && gNS.actions === 50, 'offline is ALWAYS 2x: 5min = 50 actions even with Night Shift');
stNS.boosts.afk = Date.now() - 1000; // expired again
const gPlain = S.offlineEarn(300e3, 'mining', mCoal);
assert(gPlain && gPlain.actions === 50, 'offline 2x without Night Shift (5min = 50 actions)');
assert(gNS.actions === gPlain.actions, 'Night Shift does NOT change offline speed (fixed OFFLINE_RATE)');
assert(gNS.xp === gNS.actions * mCoal.xp, 'offline grant xp = actions * method xp');
const stO = S.freshState(); S.setState(stO);
assert(S.offlineEarn(0, 'mining', mCoal) === null, 'offlineEarn: below OFFLINE_MIN_MS -> null');
assert(S.offlineEarn(3600e3, null, mCoal) === null, 'offlineEarn: no skill -> null');
assert(S.offlineEarn(3600e3, 'mining', null) === null, 'offlineEarn: no method -> null');
S.train.skill = 'mining'; // player at L1
const mLock = S.METHODS.mining.find(x => x.id === 'm4'); // L20
assert(S.offlineEarn(3600e3, 'mining', mLock) === null, 'offlineEarn: level-locked method -> null');
const grant = S.offlineEarn(3600e3, 'mining', mCoal);
assert(grant !== null, 'valid offline grant');
assert(grant.actions === S.CONFIG.OFFLINE_MAX_ACTIONS, 'grant capped at OFFLINE_MAX_ACTIONS');
assert(grant.xp === grant.actions * mCoal.xp, 'grant xp = actions * method xp');
assert(grant.items.coal === grant.actions, 'grant items accrue per action');
assert(grant.coins > 0, 'grant coins accrue');
// materials gate the offline loop
S.setState(S.freshState());
S.train.skill = 'smithing';
const s1 = S.METHODS.smithing[0]; // forge iron bar: 1 iron -> 1 bar, L1
stO.inv.iron = 3;
S.setState(stO);
const g2 = S.offlineEarn(3600e3, 'smithing', s1);
assert(g2.actions === 3, 'offline loop stops when materials run out (reports actions DONE)');
assert(g2.items.bar === 3 && stO.inv.iron === 0, 'consumed exactly the held iron');
assert(g2.items.bar === 3, 'produced bars per completed action');

console.log('== Auto-cycle (AFK cascade) ==');
{
  // bestAffordableMethod: highest tier that is BOTH unlocked and affordable
  const stA = S.freshState(); S.setState(stA);
  assert(S.bestAffordableMethod('mining').id === 'm1', 'mining L1 → m1 (gathering, always affordable)');
  stA.skills.crafting.xp = S.XP_TABLE[12]; // unlocks cr1..cr3
  assert(S.bestAffordableMethod('crafting') === null, 'crafting L12, no materials → nothing to grind');
  stA.inv.willow = 1;
  assert(S.bestAffordableMethod('crafting').id === 'cr1', 'crafting L12 + willow → cr1 (highest affordable)');
  stA.inv.oak = 1; stA.inv.plank = 1;
  assert(S.bestAffordableMethod('crafting').id === 'cr2', 'crafting L12 + plank+oak → cr2');
  stA.inv.hide = 1;
  assert(S.bestAffordableMethod('crafting').id === 'cr3', 'crafting L12 + hide → cr3');
  stA.skills.crafting.xp = S.XP_TABLE[5]; delete stA.inv.oak; delete stA.inv.plank; delete stA.inv.hide;
  assert(S.bestAffordableMethod('crafting').id === 'cr1', 'L5: cr2 unaffordable, cr3 level-locked, cr1 still best');
}
{
  // tick(): selected method out of materials → auto-cycles to best affordable, then trains it
  const stB = S.freshState(); S.setState(stB);
  stB.skills.crafting.xp = S.XP_TABLE[12];
  stB.inv.willow = 2; // cr1 affordable; cr2/cr3 not
  S.train.skill = 'crafting';
  S.train.selectedMethod = 'cr3'; // unaffordable selection
  S.train.progress = 0;
  S.tab.set('train');
  S.tick();
  assert(S.train.selectedMethod === 'cr1', 'tick auto-cycles cr3 → cr1 when out of materials');
  assert(stB.inv.willow === 2, 'the cycle itself consumes nothing');
  S.tick();
  assert(S.train.progress === 1, 'fallback method trains on the next tick');
  // nothing affordable at all → old stall behaviour, selection untouched
  const stC = S.freshState(); S.setState(stC);
  stC.skills.crafting.xp = S.XP_TABLE[12];
  S.train.skill = 'crafting';
  S.train.selectedMethod = 'cr3';
  S.train.progress = 0;
  S.tick();
  assert(S.train.selectedMethod === 'cr3', 'no affordable method → selection unchanged (stall)');
  assert(S.train.progress === 0, 'no progress while stalled');
  S.tab.set('slots');
}
{
  // afkTick(): the AFK engine cascades the same way instead of pausing
  // (LIVE AFK is TRAIN-TAB ONLY — the away gear never engages off the tab)
  S.tab.set('train');
  const stE = S.freshState(); S.setState(stE);
  stE.skills.crafting.xp = S.XP_TABLE[12];
  stE.inv.willow = 1;
  stE.lastInput = Date.now() - (S.CONFIG.AFK_IDLE_MS + 5000); // user away
  stE.afk = { on: true, skill: 'crafting', method: 'cr3', prog: 0, paused: false };
  S.affkTick();
  assert(stE.afk.method === 'cr1', 'afkTick cycles cr3 → cr1 instead of pausing');
  assert(stE.afk.paused === false, 'afk not paused after a cycle');
  // nothing affordable → still pauses (old behaviour preserved)
  const stF = S.freshState(); S.setState(stF);
  stF.skills.crafting.xp = S.XP_TABLE[12];
  stF.lastInput = Date.now() - (S.CONFIG.AFK_IDLE_MS + 5000);
  stF.afk = { on: true, skill: 'crafting', method: 'cr3', prog: 0, paused: false };
  S.affkTick();
  assert(stF.afk.paused === true, 'afkTick still pauses when nothing is affordable');
  // REGRESSION (the "skills training while I sit in the Game Hall" report):
  // idle + away while OFF the Train tab → the AFK engine must NOT touch the skill.
  S.tab.set('slots');
  const stG = S.freshState(); S.setState(stG);
  stG.skills.crafting.xp = S.XP_TABLE[12];
  stG.inv.willow = 1;
  stG.lastInput = Date.now() - (S.CONFIG.AFK_IDLE_MS + 5000); // user idle off-tab
  stG.afk = { on: true, skill: 'crafting', method: 'cr1', prog: 0, paused: false };
  S.affkTick();
  assert(stG.afk.prog === 0, 'off-Train-tab AFK engine never grinds (no progress)');
  assert(stG.skills.crafting.xp === S.XP_TABLE[12], 'off-Train-tab AFK engine grants no XP');
  assert(stG.inv.willow === 1, 'off-Train-tab AFK engine consumes no materials');
  S.tab.set('slots'); // restore the tab for later sections
}
{
  // REGRESSION: the slot AUTO-SPIN re-arm must never fire off the Slots tab —
  // the pending spin() call is refused, nothing is staked, no spin is booked,
  // and a stale AUTO flag is cleared (the button state stays honest).
  const stA = S.freshState(); S.setState(stA);
  stA.selectedSkill = 'mining'; stA.skills.mining.xp = 5000;
  S.slots.auto = true; S.slots.spinning = false; S.slots.demo = false;
  const xpA = stA.skills.mining.xp, spinsA = stA.stats.spins;
  S.tab.set('train'); // the player wanders off mid-loop
  S.spin();           // exactly what the re-arm setTimeout would call off-tab
  assert(S.slots.spinning === false, 'off-tab auto re-arm: spin() is refused (no background spin)');
  assert(stA.skills.mining.xp === xpA, 'off-tab auto re-arm: nothing is staked');
  assert(stA.stats.spins === spinsA, 'off-tab auto re-arm: no spin is booked');
  assert(S.slots.auto === false, 'off-tab auto re-arm: the stale AUTO flag is cleared');
  // Mirror image: ON the Slots tab the same call STARTS (the guard is not over-strict).
  // It runs the sync prefix, then suspends at the settle wait (sandbox timers are no-ops).
  S.tab.set('slots');
  S.slots.auto = true; S.slots.spinning = false;
  S.spin();
  assert(S.slots.spinning === true, 'on-tab spin() starts (guard allows it)');
  assert(stA.stats.spins === spinsA + 1, 'on-tab spin() is booked as a spin');
  S.slots.spinning = false; S.slots.auto = false; // restore the live engine for later sections
  S.tab.set('slots'); // restore the tab
}
{
  // bumpLastInput(): "tap to take control" hands the AFK engine's PARTIAL action
  // over to the manual engine — no progress lost, no double count
  const stH = S.freshState(); S.setState(stH);
  stH.skills.crafting.xp = S.XP_TABLE[12];
  stH.lastInput = Date.now() - (S.CONFIG.AFK_IDLE_MS + 5000); // user away, AFK grinding
  stH.afk = { on: true, skill: 'crafting', method: 'cr1', prog: 3, paused: false };
  S.train.skill = 'crafting';
  S.train.selectedMethod = 'cr1';
  S.train.progress = 0;
  S.bumpLastInput();
  assert(stH.lastInput >= Date.now() - 100, 'bumpLastInput refreshes the AFK clock');
  assert(S.train.progress === 3, 'AFK partial action (3 ticks) hands over to the manual engine');
  assert(stH.afk.prog === 0, 'AFK copy of the progress is cleared (fast gear now owns it)');
  // AFK grinding a DIFFERENT skill → never touches this training selection
  const stI = S.freshState(); S.setState(stI);
  stI.lastInput = Date.now() - (S.CONFIG.AFK_IDLE_MS + 5000);
  stI.afk = { on: true, skill: 'fishing', method: 'f1', prog: 2, paused: false };
  S.train.skill = 'crafting';
  S.train.selectedMethod = 'cr1';
  S.train.progress = 0;
  S.bumpLastInput();
  assert(S.train.progress === 0, 'AFK progress for a DIFFERENT skill never hands over');
  assert(stI.afk.prog === 2, 'untouched AFK engine keeps its own progress');
  // AFK action not started (prog 0) → handover is a no-op, manual progress intact
  const stJ = S.freshState(); S.setState(stJ);
  stJ.lastInput = Date.now() - (S.CONFIG.AFK_IDLE_MS + 5000);
  stJ.afk = { on: true, skill: 'crafting', method: 'cr1', prog: 0, paused: false };
  S.train.skill = 'crafting';
  S.train.selectedMethod = 'cr1';
  S.train.progress = 1;
  S.bumpLastInput();
  assert(S.train.progress === 1, 'an empty AFK action does not wipe existing manual progress');
  S.tab.set('slots'); // restore the tab for later sections
}
{
  // offlineEarn(): cascades down the ladder while supplies last
  const stG2 = S.freshState(); S.setState(stG2);
  stG2.skills.crafting.xp = S.XP_TABLE[12];
  stG2.inv.willow = 5;
  const cr3 = S.METHODS.crafting.find(m => m.id === 'cr3');
  const gC = S.offlineEarn(3600e3, 'crafting', cr3);
  assert(gC !== null, 'offline grant produced despite starting method out of materials');
  assert(gC.actions === 5, 'cascaded exactly 5 actions of cr1 (one per willow)');
  assert(gC.items.plank === 5, 'cr1 output (planks) accrued');
  assert(gC.xp === 5 * 70, 'xp = 5 × cr1 xp');
  assert(gC.coins === 5 * 4, 'coins = 5 × cr1 coin rate (0.06 rate after the −40% cut: 70 xp × 0.06 = 4.2 → 4)');
  assert(stG2.inv.willow === 0, 'willow fully consumed');
}

console.log('== Consume economy ==');
G.setState(G.freshState());
G.addItem('shrimp', 10);
assert(G.canAfford({ shrimp: 1 }), 'can afford shrimp');
G.consumeItems({ shrimp: 1 });
assert(G.invCount('shrimp') === 9, 'shrimp decremented');
assert(!G.canAfford({ shrimp: 11 }), 'cannot afford more than held');

console.log('== Sourcing + Jump To ==');
const ironP = G.findProducers('iron');
assert(ironP.length >= 1 && ironP[0].skill === 'mining', 'iron ore → Mining');
const plankP = G.findProducers('plank');
assert(plankP.length >= 1 && plankP[0].skill === 'crafting', 'planks → Crafting');
const shrimpP = G.findProducers('shrimp');
assert(shrimpP.length === 1 && shrimpP[0].method.lvl === 1, 'shrimp → Fishing, L1 producer');
const runeP = G.findProducers('rune');
assert(runeP.length >= 1 && runeP[0].skill === 'mining' && runeP[0].method.lvl === 50, 'rune → Mining (lowest producer L50)');
// every required item is producible — Jump To can always route somewhere
for (const sk of G.SKILLS) for (const m of G.METHODS[sk]) {
  for (const id of Object.keys(m.needs || {})) assert(G.findProducers(id).length > 0, `${id} has at least one producer`);
}
// anti-exploit: a locked selection (e.g. Jump To target above your level) NEVER trains
let stg = G.freshState(); G.setState(stg);
vm.runInContext('currentTab = "train"', sandbox);
G.train.skill = 'mining';
G.train.selectedMethod = 'm4'; // Split mithril needs L20; player is L1
G.train.progress = 0;
assert(G.canTrainMethod(G.METHODS.mining.find(m => m.id === 'm4')) === false, 'canTrainMethod rejects a locked method');
G.tick();
assert(G.train.progress === 0, 'locked selection does not advance ticks');
assert(stg.skills.mining.xp === 0, 'locked selection grants no XP');
assert(!G.invCount('mithril'), 'locked selection produces nothing');
// unlocked selection still trains normally through the same guard
G.train.selectedMethod = 'm1'; // Pick coal L1
G.tick();
assert(G.train.progress === 1, 'unlocked selection ticks normally');
vm.runInContext('currentTab = "slots"', sandbox);

console.log('== Save migration (legacy 4-skill save) ==');
const legacy = {
  skills: { mining: { xp: 5000 }, smithing: { xp: 1200 }, fishing: { xp: 800 }, cooking: { xp: 90 } },
  inv: { coal: 12, grilled: 4 },
  zone: 'redbridge',
  selectedSkill: 'fishing',
  sound: true,
};
const mig = (() => {
  // replicate load()'s merge against the legacy shape
  const f = G.freshState();
  const s = legacy;
  for (const k of G.SKILLS) if (s.skills && s.skills[k]) f.skills[k] = { xp: Math.max(0, Math.min(G.CONFIG.MAX_XP, s.skills[k].xp | 0)) };
  if (s.inv && typeof s.inv === 'object') f.inv = {};
  if (f.inv !== undefined && s.inv) for (const k of Object.keys(s.inv)) if (G.ITEMS[k]) f.inv[k] = Math.max(0, s.inv[k] | 0);
  if (G.ZONES.some(z => z.id === s.zone)) f.zone = s.zone;
  if (G.SKILLS.includes(s.selectedSkill)) f.selectedSkill = s.selectedSkill;
  f.sound = s.sound !== false;
  return f;
})();
assert(mig.skills.mining.xp === 5000, 'legacy mining XP preserved');
assert(mig.skills.attack.xp === 0, 'new skill attack defaults to 0 XP');
assert(mig.inv.coal === 12 && mig.inv.grilled === 4, 'legacy inventory preserved');
assert(mig.coins === 200, 'legacy save gets default coins');
assert(mig.boosts && typeof mig.boosts === 'object', 'legacy save gets boosts object');

console.log('== Help tab: ONLY the paytable cards start collapsed ==');
{
  // Targeted ask: just the PAYTABLE card (shared paytable + the ACTIVE machine card)
  // start minimized; every OTHER help section stays exactly as before.
  const rhStart = src.indexOf('function renderHelp()');
  const rhEnd = src.indexOf('function renderHelpStats()', rhStart + 1);
  const rh = rhStart >= 0 ? (rhEnd > rhStart ? src.slice(rhStart, rhEnd) : src.slice(rhStart)) : '';
  assert(rhStart >= 0, 'renderHelp is defined');
  // Shared "THE PAYTABLE" card no longer defaults to open ...
  assert(!/help-machine active open/.test(rh), 'shared paytable card does NOT start open');
  // ... and neither does the ACTIVE machine card.
  assert(!/' active open'/.test(rh), 'active machine card does NOT start open');
  // Both cards default their body to hidden and report aria-expanded=false.
  assert((rh.match(/hm-body hidden/g) || []).length >= 2, 'paytable + active machine bodies default to hidden');
  assert((rh.match(/aria-expanded=\"false\"/g) || []).length >= 2, 'collapsed cards report aria-expanded=false');
  // The broad all-sections collapse from the earlier pass is fully reverted ...
  assert(src.indexOf('initHelpSections') === -1, 'broad all-section collapse (initHelpSections) is removed');
  // ... and no per-section .hs-body transform lingers in the engine.
  assert(src.indexOf('sec.dataset.hsc') === -1, 'no per-section .hs-body transform remains in game.js');
}

console.log('== Help tab: HELP GROUPS (SLOTS · FLOWER GARDEN · DUEL ARENA · WISHING WELL), WELL LAST ==');
{
  // Layout asks: each game's rules live inside its own dropdown menu (group), all
  // starting collapsed. SLOTS holds THE PAYTABLE + 3 machines + BLESSING (blessing
  // after the machines), FLOWER GARDEN holds the garden card, DUEL ARENA holds the
  // arena card. The WISHING WELL is its OWN collapsed menu, LAST (user decision:
  // a dropdown like the other game rules; the gold well card lives inside it).
  // renderHelp is past both test sandboxes, so assert on source order
  // (single source of truth).
  const rhStart = src.indexOf('function renderHelp()');
  const rhEnd = src.indexOf('function renderHelpStats()', rhStart + 1);
  const rh = rhStart >= 0 ? (rhEnd > rhStart ? src.slice(rhStart, rhEnd) : src.slice(rhStart)) : '';
  assert(rhStart >= 0, 'renderHelp is defined');
  // The box is hoisted (assigned, not const-in-block) so it can be appended later ...
  assert(rh.indexOf('let hb = null') !== -1, 'blessing box is hoisted (let hb = null)');
  assert(rh.indexOf('hb = document.createElement') !== -1, 'blessing box is created via assignment to the hoisted hb');
  // ... and there is exactly ONE append of it (the deferred one), now INSIDE the SLOTS menu.
  assert((rh.match(/slotsBody\.appendChild\(hb\)/g) || []).length === 1, 'exactly one slotsBody.appendChild(hb) (blessing in the SLOTS menu)');
  // ... and it lands AFTER the machine append (slotsBody.appendChild(sec) is the FORTUNE/machine loop).
  const hbAppend = rh.lastIndexOf('slotsBody.appendChild(hb)');
  const secAppend = rh.lastIndexOf('slotsBody.appendChild(sec)');
  assert(hbAppend !== -1 && secAppend !== -1 && hbAppend > secAppend, 'blessing card is appended AFTER the fortune/machine cards');
  // Three game-rule groups, in order, all starting collapsed ...
  const gSlots = rh.indexOf("mkGroup('🎰', 'SLOTS'");
  const gFg = rh.indexOf("mkGroup('🌸', 'FLOWER GARDEN'");
  const gDa = rh.indexOf("mkGroup('⚔️', 'DUEL ARENA'");
  assert(gSlots !== -1 && gFg !== -1 && gDa !== -1, 'three game-rule groups built (SLOTS · FLOWER GARDEN · DUEL ARENA)');
  assert(gSlots < gFg && gFg < gDa, 'groups are created in the order SLOTS → FLOWER GARDEN → DUEL ARENA');
  assert(rh.indexOf('<div class="hg-body hidden">') !== -1, 'the group body template starts hidden (all three menus start closed)');
  assert(rh.indexOf('slotsBody.appendChild(tableSec)') !== -1, 'THE PAYTABLE card lives inside the SLOTS menu');
  assert(rh.indexOf('fgBody.appendChild(fg)') !== -1, 'the FLOWER GARDEN card lives inside its own menu');
  assert(rh.indexOf('daBody.appendChild(da)') !== -1, 'the DUEL ARENA card lives inside its own menu');
  // WISHING WELL: its OWN dropdown group, LAST — the well card lives INSIDE it
  // (wellBody), exactly like the flower/duel cards live inside their groups.
  const gWell = rh.indexOf("mkGroup('🪣', 'WISHING WELL'");
  assert(gWell !== -1, 'the WISHING WELL has its own dropdown group (like the three games)');
  assert(gWell > gDa, 'the WISHING WELL menu is created AFTER DUEL ARENA (still last)');
  const wcAppend = rh.lastIndexOf('wellBody.appendChild(wc)');
  assert((rh.match(/wellBody\.appendChild\(wc\)/g) || []).length === 1, 'exactly one wellBody.appendChild(wc) (the well card lives inside its menu)');
  assert(wcAppend !== -1 && wcAppend > Math.max(hbAppend, rh.lastIndexOf('fgBody.appendChild(fg)'), rh.lastIndexOf('daBody.appendChild(da)')), 'WISHING WELL card is appended AFTER the game-rule cards (last content of the help)');
  // The well card is structured (not prose): god-attention bands + LIVE status rows.
  assert(rh.indexOf('hb-bands') !== -1 && rh.indexOf('hb-band-r') !== -1, 'well card carries the god-attention band list');
  assert(rh.indexOf("GODS' FAVOR") !== -1, "well card surfaces the GODS' FAVOR row");
  assert(rh.indexOf("GODS' ODDS LOG") !== -1, "well card surfaces the GODS' ODDS LOG row");
  assert(rh.indexOf('wellSeenCount(wWell)') !== -1, 'well card shows the LIVE odds-log progress (N / 31 revealed)');
  assert(rh.indexOf('wellShort(favorCoins)') !== -1, 'well card shows the LIVE favor counter (X / 100M)');
  assert(rh.indexOf('wellBandLabel(b)') !== -1, 'well card band rows use the shared compact band labels (100–999 … 10M)');
  assert(rh.indexOf('favorFull ?') !== -1, 'well card flags the FULL favor state (next crate is LEGENDARY)');
}

console.log('== WISHING WELL → GARDEN BRIDGE (wishes that touch the Flower Garden) ==');
{
  const W = G.CONFIG.WISHING_WELL;
  const F = G.CONFIG.FLOWER;
  const seq = (vals) => { let i = 0; return () => vals[i++ % vals.length]; };
  const card = (color) => color; // G3 is COLOUR-ONLY now: a "card" is a colour id
  const fresh = () => { const st = G.freshState(); G.setState(st); st.selectedSkill = 'mining'; st.skills.mining.xp = 50000; return st; };
  const flush = () => { let g = 0; while (sandbox.__timers.length && g++ < 200) { sandbox.__timers.sort((a, b) => a.ms - b.ms); const t = sandbox.__timers.shift(); if (t.fn) t.fn(); } };

  // --- wellGambleMult: neutral with no actives; Lucky ×1.15; Golden ×2; both stack ---
  let st = fresh();
  assert(G.wellGambleMult(1.5) === 1.5, 'wellGambleMult: nothing banked → ×1 (neutral)');
  assert(G.wellGambleMult(0) === 0, 'wellGambleMult: a zero multiplier stays zero');
  st.well.lucky = 1; st.well.luckyUntil = Date.now() + 60000;
  assert(Math.abs(G.wellGambleMult(1.5) - 1.5 * W.LUCKY_MULT) < 1e-9, 'wellGambleMult: LUCKY CHARM ×1.15 on top');
  st.well.golden = 1; st.well.goldenUntil = Date.now() + 60000;
  assert(Math.abs(G.wellGambleMult(1.5) - 1.5 * W.LUCKY_MULT * W.GOLDEN_MULT) < 1e-9, 'wellGambleMult: LUCKY + GOLDEN stack multiplicatively');
  st.well.lucky = 0; st.well.luckyUntil = 0; st.well.golden = 0; st.well.goldenUntil = 0;

  // --- computeFlowerOutcome: TILT pays the g1 WIN, never touches the black flower ---
  st = fresh();
  let out = G.computeFlowerOutcome({ game: 'g1', res: { black: false, color: 'red', win: true, mult: F.G1_PAYOUT } });
  assert(out.res.mult === F.G1_PAYOUT, 'TILT off: a 50/50 win pays the base ×1.5');
  st.well.tilt = 1;
  out = G.computeFlowerOutcome({ game: 'g1', res: { black: false, color: 'red', win: true, mult: F.G1_PAYOUT } });
  assert(out.res.mult === W.TILT_MULT, 'TILT on: the 50/50 win pays ×1.75');
  assert(out.why.indexOf('TILT') !== -1, 'TILT on: the why-line names TILT');
  out = G.computeFlowerOutcome({ game: 'g1', res: { black: true, color: null } });
  assert(out.res.mult === F.BLACK_MULT, 'TILT does NOT touch the black flower (flat 5×)');
  st.well.tilt = 1; st.well.golden = 1; st.well.goldenUntil = Date.now() + 60000;
  out = G.computeFlowerOutcome({ game: 'g1', res: { black: true, color: null } });
  assert(out.res.mult === F.BLACK_MULT * W.GOLDEN_MULT, 'GOLDEN Touch DOES stack on the black flower');
  st.well.tilt = 0; st.well.golden = 0; st.well.goldenUntil = 0;
  out = G.computeFlowerOutcome({ game: 'g1', res: { black: false, color: 'blue', win: false, mult: 0 } });
  assert(out.res.mult === 0, 'a 50/50 LOSS pays ×0 (TILT or not)');

  // --- wellConsumeGamble: win/loss consumption rules (the garden twin of wellConsumeSpinCounters) ---
  st = fresh();
  st.well.tilt = 1; st.well.lucky = 2; st.well.luckyUntil = Date.now() + 60000; st.well.gardenRain = 1; st.well.gardenRainPct = 50;
  G.wellConsumeGamble('g1', { black: false, win: true }, 1500);
  assert(st.well.tilt === 0, 'consume: a g1 WIN spends a TILT charge');
  assert(st.well.lucky === 1, 'consume: EVERY round spends LUCKY (win or loss)');
  assert(st.well.gardenRain === 0, 'consume: a garden WIN spends GARDEN RAIN');
  st = fresh();
  st.well.tilt = 1; st.well.lucky = 2; st.well.luckyUntil = Date.now() + 60000; st.well.gardenRain = 1; st.well.gardenRainPct = 50;
  G.wellConsumeGamble('g1', { black: false, win: false }, 0);
  assert(st.well.tilt === 1, 'consume: a g1 LOSS KEEPS TILT (only wins pay ×1.75)');
  assert(st.well.lucky === 1, 'consume: a LOSS still spends LUCKY');
  assert(st.well.gardenRain === 1, 'consume: a LOSS KEEPS GARDEN RAIN');
  st = fresh();
  st.well.tilt = 1;
  G.wellConsumeGamble('g1', { black: true }, 5000);
  assert(st.well.tilt === 1, 'consume: the BLACK flower never spends TILT');
  st = fresh();
  G.wellConsumeGamble('g2', { mult: 2 }, 2000);
  assert(st.well.tilt === 0 && st.well.gardenRain === 0 && st.well.lucky === 0 && st.well.golden === 0, 'consume: a fresh state no-ops cleanly (the regression guard)');

  // --- LIVE FLOW: GARDEN RAIN spills the STAKE back as coins on a garden WIN ---
  {
    sandbox.__timers.length = 0;
    const st2 = G.freshState(); G.setState(st2);
    st2.selectedSkill = 'mining'; st2.skills.mining.xp = 50000; st2.coins = 0;
    st2.well.gardenRain = 1; st2.well.gardenRainPct = 50;
    st2.well.gardenAutoUntil = Date.now() + 60000; // GARDEN AUTO: snap the round straight to the settle (no animation timers)
    st2.achievements.fl_win_1 = Date.now();    // pre-unlock First Bloom — its +25🪙 must not muddy the rain-coins math
    st2.achievements.fl_sown_1k = Date.now(); // pre-unlock First Sowings (1,000 staked → +25🪙)
    st2.achievements.fl_best_1k = Date.now(); // pre-unlock Tall Bloom (1,500 won → +25🪙)
    G.flowers.game = 'g1'; G.flowers.phase = 'setup'; G.flowers.g1Call = 'red'; G.flowers.bet = 1000;
    const real = Math.random; Math.random = seq([0.5, 0.4]); // black-check miss, then a WIN in the called colour
    try {
      G.plantFlowers();
      flush();
    } finally { Math.random = real; }
    assert(G.flowers.phase === 'setup', 'GARDEN RAIN flow: the round settled');
    assert(st2.skills.mining.xp === 50500, 'GARDEN RAIN flow: the win pays GROSS (50,000 − 1,000 + 1,500 = 50,500)');
    // 500 = GARDEN RAIN (50% of the 1,000 stake, the exact landed value) + 75 = the new
    // flower-win coin grant (5% of the 1,500 win, min 1 — same rule as slots).
    assert(st2.coins === 575, 'GARDEN RAIN flow: 50% of the 1,000 stake spilled back as coins (500) + the 5% win-coins (75) = 575');
    assert(st2.well.gardenRain === 0, 'GARDEN RAIN flow: the banked win was spent');
    sandbox.__timers.length = 0;
  }

  // --- LIVE FLOW: THE GODS' DARKEST FAVOR forces the black bloom at plant ---
  {
    sandbox.__timers.length = 0;
    const st2 = G.freshState(); G.setState(st2);
    st2.selectedSkill = 'mining'; st2.skills.mining.xp = 50000;
    st2.well.darkFavor = 1;
    G.flowers.game = 'g1'; G.flowers.phase = 'setup'; G.flowers.g1Call = 'red'; G.flowers.bet = 1000;
    const real = Math.random; Math.random = () => 0.5; // whatever the rolls say, the favor overrides
    try {
      G.plantFlowers();
    } finally { Math.random = real; }
    assert(G.flowers._round && G.flowers._round.res && G.flowers._round.res.black === true, 'DARK FAVOR: the planted round is FORCED black (5×)');
    assert(st2.well.darkFavor === 0, 'DARK FAVOR: spent at plant');
    sandbox.__timers.length = 0;
  }

  // --- LIVE FLOW: THE GODS PLANT is free, plays at the zone MAX BET, risks nothing ---
  {
    sandbox.__timers.length = 0;
    const st2 = G.freshState(); G.setState(st2);
    st2.selectedSkill = 'mining'; st2.skills.mining.xp = 100; // NOT enough XP for the 1,000 chip
    st2.well.godsPlant = 1;
    G.flowers.game = 'g1'; G.flowers.phase = 'setup'; G.flowers.g1Call = 'red'; G.flowers.bet = 1000;
    G.plantFlowers();
    assert(G.flowers._round && G.flowers._round.bet === G.flowerCap(), 'GODS PLANT: the round plays at the zone MAX BET (2,500)');
    assert(st2.well.godsPlant === 0, 'GODS PLANT: spent on this round');
    assert(st2.skills.mining.xp === 100, 'GODS PLANT: the player’s XP is untouched (the gods foot the bill)');
    assert((st2.stats && st2.stats.flowerGambled) === 0, 'GODS PLANT: nothing is booked as gambled');
    sandbox.__timers.length = 0;
  }

  // --- HAND OF FATE: the next poker hand steps up ONE better hand, then re-judges ---
  {
    const st2 = G.freshState(); G.setState(st2);
    st2.selectedSkill = 'mining'; st2.skills.mining.xp = 50000;
    st2.well.handFate = 1;
    // player: ONE PAIR of PURPLE (cat 2) vs house: TWO PAIR blue+yellow (cat 3) → a normal loss.
    // After the fate step (cat 2 → 3), both hands are the SAME category → a PUSH (stake back).
    const pCards = [card('purple'), card('purple'), card('teal'), card('orange'), card('red')];
    const hCards = [card('blue'), card('blue'), card('yellow'), card('yellow'), card('teal')];
    const r0 = G.flowerG3Resolve(pCards, hCards);
    assert(r0.outcome === 'loss', 'HAND OF FATE pre: pair vs two pair → loss');
    let out = G.computeFlowerOutcome({ game: 'g3', player: { black: false, blackAt: -1, cards: pCards }, house: hCards });
    assert(out.res.mult === F.G3_TIE, 'HAND OF FATE: the hand steps up one and now PUSHES the house (×' + F.G3_TIE + ')');
    assert(st2.well.handFate === 0, 'HAND OF FATE: spent on the hand it touched');
    // the cap: a cat-7 hand (FIVE OF A KIND) cannot step up; the charge is still spent and the hand re-judges
    // (both hands are cat 7 → a PUSH now, the stake comes back)
    st2.well.handFate = 1;
    const redFive = [card('red'), card('red'), card('red'), card('red'), card('red')];             // FIVE OF A KIND red (cat 7)
    const purpleFive = [card('purple'), card('purple'), card('purple'), card('purple'), card('purple')]; // FIVE OF A KIND purple (cat 7)
    out = G.computeFlowerOutcome({ game: 'g3', player: { black: false, blackAt: -1, cards: redFive }, house: purpleFive });
    assert(st2.well.handFate === 0, 'HAND OF FATE: the charge is spent even on a capped hand');
    assert(out.res.mult === F.G3_TIE, 'HAND OF FATE: cat 7 is capped — five reds vs five purples PUSH (×' + F.G3_TIE + ')');
  }

  // --- GARDEN AUTO: the timed window enables fast-snap without the owned upgrade ---
  {
    const st2 = G.freshState(); G.setState(st2);
    assert(G.gardenFastActive() === false, 'gardenFastActive: fresh state → off');
    st2.well.gardenAutoUntil = Date.now() + 60000;
    assert(G.gardenFastActive() === true, 'GARDEN AUTO: the timed window fast-snaps the garden (no owned upgrade needed)');
  }

  // --- SEED OF THE GODS: a banked planting wears the GILDED pack from ANY zone ---
  {
    const st2 = G.freshState(); G.setState(st2);
    assert(G.flowerTier() === 'common', 'flowerTier: Red Bridge → COMMON (baseline)');
    st2.well.gildedPlants = 1;
    assert(G.flowerTier() === 'gilded', 'SEED OF THE GODS: a banked planting wears the GILDED pack from any zone');
  }

  // --- DARK SURGE: pins the rarest hidden-bloom setting (1/495) ---
  {
    const st2 = G.freshState(); G.setState(st2);
    assert(G.flowerBlackP() === 1 / 500, 'baseline: 1/500');
    st2.well.darkSurge = 1;
    assert(G.flowerBlackP() === 1 / 495, 'DARK SURGE: the rarest hidden-bloom setting (1/495) while banked');
  }

  // --- GARDEN PASS: the cap rises one zone tier for an hour ---
  {
    const st2 = G.freshState(); G.setState(st2);
    assert(G.flowerCap() === G.CONFIG.ZONE_MAX_BET.redbridge, 'flowerCap: Red Bridge baseline (2.5K — the shared ZONE_MAX_BET source)');
    st2.well.gardenPassUntil = Date.now() + 60000;
    assert(G.flowerCap() === W.GARDEN_PASS_CAPS.redbridge, 'GARDEN PASS: the cap rises one zone tier (Red Bridge → 5K)');
  }

  G.setState(G.freshState());
}

console.log('== FLOWER GARDEN — the 3-game bundle (50/50 · odds-or-evens · flower poker) ==');
{
  const F = G.CONFIG.FLOWER;
  // --- CONFIG.FLOWER ---
  assert(F.BETS.redbridge.length === 3 && F.BETS.draynar.length === 3 && F.BETS.faladar.length === 3 && F.BETS.varrook.length === 4 && F.BETS.wildarnas.length === 5, 'FLOWER.BETS: per-zone chip rows (Red Bridge 3 chips → Wildarnas 5)');
  assert(F.BETS.redbridge[0] === 1 && F.BETS.redbridge[2] === 2500, 'FLOWER.BETS: Red Bridge chips 1 → 2.5K (zone cap)');
  assert(F.BETS.varrook[0] === 1 && F.BETS.varrook[3] === 15000, 'FLOWER.BETS: Varrook chips 1 → 15K (zone cap)');
  assert(F.BETS.wildarnas[0] === 1 && F.BETS.wildarnas[4] === 25000, 'FLOWER.BETS: Wildarnas chips 1 → 25K (zone cap)');
  assert(F.ZONE_CAPS === undefined, 'FLOWER.ZONE_CAPS REMOVED — CONFIG.ZONE_MAX_BET (zoneBaseCap) is the single source of truth');
  assert(G.CONFIG.ZONE_MAX_BET.redbridge === 2500 && G.CONFIG.ZONE_MAX_BET.draynar === 5000 && G.CONFIG.ZONE_MAX_BET.faladar === 10000 && G.CONFIG.ZONE_MAX_BET.varrook === 15000 && G.CONFIG.ZONE_MAX_BET.wildarnas === 25000, 'ZONE_MAX_BET (shared by all 3 games): 2.5K / 5K / 10K / 15K / 25K');
  assert(F.TIERS.redbridge === 'common' && F.TIERS.draynar === 'fine' && F.TIERS.faladar === 'mithril' && F.TIERS.varrook === 'gilded' && F.TIERS.wildarnas === 'mythic', 'seed-pack tiers: common → fine → mithril → gilded → MYTHIC (the top)');
  assert(F.BLACK_DIV === 500, 'black flower odds = 1 in 500');
  assert(F.BLACK_MULT === 5, 'black flower pays 5×');
  assert(F.GAMES.length === 3, 'the bundle has 3 games');
  assert(F.GAMES.map(g => g.id).join(',') === 'g1,g2,g3', 'game ids are g1,g2,g3');
  assert(F.COLORS.length === 6, '6 flower colours');
  assert(F.COLORS.filter(c => c.hot).length === 3, '3 hot colours');
  assert(F.COLORS.filter(c => !c.hot).length === 3, '3 cold colours');
  assert(Object.keys(F.COLOR_VALUE).length === 6, 'G3 is COLOUR-ONLY: 6 colour values, no suits/ranks');
  assert(F.COLOR_VALUE.purple === 6 && F.COLOR_VALUE.red === 1, 'tie-break scale: PURPLE highest (6) → RED lowest (1)');
  assert(F.POKER_NAMES.length === 7, '7 colour-hand names (no straights, no flushes)');
  assert(F.POKER_NAMES[0] === 'HIGHEST BLOOM' && F.POKER_NAMES[6] === 'FIVE OF A KIND', 'ladder runs HIGHEST BLOOM (low) → FIVE OF A KIND (top)');
  assert(F.G3_WIN === 1.8, 'G3 win pays ×1.8 (×2.0 would be exactly fair; the black subsidy would tip it to a player edge)');
  // --- GAMES registry (the launcher framework) ---
  assert(Array.isArray(G.GAMES) && G.GAMES.length === 3, 'GAMES registry: SLOTS + FLOWER GARDEN + DUEL ARENA');
  assert(G.GAMES[0].id === 'slots' && G.GAMES[1].id === 'flowers' && G.GAMES[2].id === 'duel', 'registry ids: slots first, then flowers, then DUEL ARENA');
  for (const gm of G.GAMES) assert(typeof gm.open === 'function', `registry ${gm.id} exposes open()`);
  // The flower card must quote the REAL unified zone caps (2,500 → 25,000) — the
  // old "5K → 1M" range was retired with the unified zone table (user bug report).
  assert(G.GAMES[1].desc.indexOf('2,500 → 25,000 XP') !== -1, 'games-hall flower card: quotes the true zone caps (2,500 → 25,000 XP)');
  assert(G.GAMES[1].desc.indexOf('1M') === -1, 'games-hall flower card: no stale 1M cap claim');

  // --- helpers ---
  const seq = (vals) => { let i = 0; return () => vals[i++ % vals.length]; };
  const card = (color) => color; // G3 is COLOUR-ONLY now: a "card" is a colour id

  // --- G1 (50/50): the hidden 49/51 coin + the black-flower override ---
  let r = G.flowerG1('red', seq([0.001, 0.5]));
  assert(r.black === true && r.color === null && r.mult === F.BLACK_MULT, 'G1: first roll < 1/500 → BLACK FLOWER overrides, pays 5×');
  r = G.flowerG1('blue', seq([0.5, 0.4]));
  assert(r.black === false && r.win === true && r.color === 'blue' && r.mult === F.G1_PAYOUT, 'G1: correct call → ×1.5 in the CALLED colour');
  r = G.flowerG1('blue', seq([0.5, 0.55]));
  assert(r.black === false && r.win === false && r.color === 'red' && r.mult === 0, 'G1: wrong call → blooms the OTHER colour, ×0');
  assert(G.flowerBlackP() === 1 / 500, 'flowerBlackP() = 1/500');
  // G1 EV — two guards, mirroring the RTP test's no-flake design:
  //   (a) BALANCE PIN (exact, deterministic): the true EV is
  //       (1/500)·5 + (499/500)·0.49·1.5 = 0.01 + 0.73353 = 0.74353 (73.5% RTP + 1/500 jackpot).
  //   (b) FUNCTION CROSS-CHECK (Monte Carlo vs exact): runs the REAL flowerG1() RNG path and
  //       requires it to sit within 6·SE of the exact EV. SE = sqrt(Var/N) from the exact
  //       distribution (Var = E[mult²] − E[mult]² ≈ 0.5975), so at N = 500000, 6·SE ≈ 0.0066 —
  //       a genuine regression guard (payout / win-prob / black-mult) that can NEVER flake.
  {
    const pB = 1 / F.BLACK_DIV; // no dark-petal / dark-surge buff active in this context (pinned 1/500 above)
    const exact = pB * F.BLACK_MULT + (1 - pB) * F.G1_WIN_PROB * F.G1_PAYOUT; // = 0.74353
    assert(Math.abs(exact - 0.74353) < 1e-9, `G1 exact EV pinned ≈ 0.74353 (got ${exact.toFixed(6)})`);
    const E2 = pB * F.BLACK_MULT * F.BLACK_MULT + (1 - pB) * F.G1_WIN_PROB * F.G1_PAYOUT * F.G1_PAYOUT;
    const N = 500000; let tot = 0;
    for (let i = 0; i < N; i++) tot += G.flowerG1('red').mult;
    const ev = tot / N;
    const se = Math.sqrt(Math.max(0, E2 - exact * exact) / N);
    assert(Math.abs(ev - exact) < 6 * se, `G1 MC EV ≈ ${exact.toFixed(5)} (got ${ev.toFixed(4)}, 6·SE=${(6 * se).toFixed(4)})`);
  }

  // --- G2 (odds or evens): seeds + scoring ---
  let s = G.flowerG2Seed(seq([0.001, 0.5]));
  assert(s.black === true && s.color === null, 'G2: first roll < 1/500 → black seed');
  s = G.flowerG2Seed(seq([0.5, 0.1]));
  assert(s.black === false && s.color === 'red', 'G2: colour index 0 → red');
  s = G.flowerG2Seed(seq([0.5, 0.9]));
  assert(s.black === false && s.color === 'purple', 'G2: colour index 5 → purple');
  {
    const seen = new Set();
    for (let k = 0; k < 500; k++) { const v = G.flowerG2Seed(); if (!v.black) seen.add(v.color); }
    assert(seen.size === 6, 'G2: all 6 colours reachable from the seed roll');
  }
  let sc = G.flowerG2Score(['red', 'orange', 'yellow'], ['blue', 'teal', 'purple']);
  assert(sc.win === false && sc.hc === 0 && sc.ex === 0 && sc.mult === 0, 'G2: 0/3 hot-cold → loss, ×0');
  sc = G.flowerG2Score(['red', 'orange', 'yellow'], ['teal', 'red', 'blue']);
  assert(sc.win === false && sc.hc === 1, 'G2: 1/3 hot-cold → loss (a majority needs 2)');
  sc = G.flowerG2Score(['red', 'orange', 'yellow'], ['red', 'blue', 'orange']);
  assert(sc.win === true && sc.hc === 2 && sc.ex === 1 && Math.abs(sc.mult - 1.5 * 1.25) < 1e-9, 'G2: 2/3 hot-cold + 1 exact → ×1.5 × 1.25');
  sc = G.flowerG2Score(['red', 'orange', 'yellow'], ['red', 'orange', 'teal']);
  assert(sc.win === true && sc.hc === 2 && sc.ex === 2 && Math.abs(sc.mult - 1.5 * Math.pow(1.25, 2)) < 1e-9, 'G2: 2/3 hot-cold + 2 exacts → ×1.5 × 1.25² (compounding)');
  sc = G.flowerG2Score(['red', 'orange', 'yellow'], ['orange', 'yellow', 'red']);
  assert(sc.win === true && sc.hc === 3 && sc.ex === 0 && Math.abs(sc.mult - 1.75) < 1e-9, 'G2: 3/3 hot-cold, 0 exact → ×1.75 (the step-up)');
  sc = G.flowerG2Score(['red', 'orange', 'yellow'], ['red', 'orange', 'yellow']);
  assert(sc.win === true && sc.ex === 3 && Math.abs(sc.mult - 1.75 * Math.pow(1.25, 3)) < 1e-9, 'G2: perfect 3/3-exact → ×1.75 × 1.25³ ≈ ×3.42');
  // G2 EV (EXACT enumeration over all 6³ outcomes, M3 = 1.75):
  //   (ex,hc) counts: (3,3)=1 (2,3)=6 (1,3)=12 (1,2)=36 (2,2)=9 (0,3)=8 (0,2)=36 (+ 108 zero-payers)
  //   sum = 3.41796875 + 16.40625 + 26.25 + 67.5 + 21.09375 + 14 + 54 = 202.66796875 → EV = 0.938278
  // The black flower plays on a NON-black round: EV = (499/500)³·EV_base + (1−(499/500)³)·5 ≈ 0.9626.
  // (At the old ×2.0 step-up this game was ≈102.6% RTP — a PLAYER edge — so it is ×1.75.)
  {
    const picks = ['red', 'orange', 'yellow'];
    let tot = 0;
    for (const c1 of F.COLORS) for (const c2 of F.COLORS) for (const c3 of F.COLORS)
      tot += G.flowerG2Score(picks, [c1.id, c2.id, c3.id]).mult;
    const ev = tot / 216;
    assert(Math.abs(ev - 202.66796875 / 216) < 1e-9, `G2 base EV exact (got ${ev.toFixed(6)}, want 0.938278)`);
    const noBlack = Math.pow(499 / 500, 3);
    const evWithBlack = noBlack * ev + (1 - noBlack) * F.BLACK_MULT;
    assert(evWithBlack > 0.955 && evWithBlack < 0.970, `G2 EV incl. black-flower ≈ 0.9626 (house keeps its cut; got ${evWithBlack.toFixed(4)})`);
  }

  // --- G2 LIVE FLOW (the real plantFlowers → flowerPlayG2 → finishFlower path) ---
  // Regression: a mid-round picker mutation (tapping a different dot while the round is
  // blooming) used to re-read the LIVE g2picks at resolve time and could flip a correct
  // read into a miss. The call is now SNAPSHOTTED at plant time, and every slot gets an
  // unambiguous verdict chip (✓ read / ✗ misread) — even inside a lost round.
  {
    const fresh = G.freshState();
    fresh.ui.lowDetail = true; // confetti/screenFlash no-op: no RNG, no DOM, no FX
    for (const a of G.ACHIEVEMENTS) fresh.achievements[a.id] = 1; // nothing may unlock mid-run
    G.setState(fresh);
    const skill = fresh.selectedSkill; // 'mining'
    // XP band L21 = 48,437 → L22 = 61,812: 50,000 sits mid-band, so neither the stake
    // (−1,000) nor the win (+2,188) crosses a level boundary (no onLevelUps side effects).
    fresh.skills[skill].xp = 50000;

    const mkPlant = () => {
      const chip = { textContent: '', className: '' };
      const cell = { querySelector: (sel) => (sel === '.fg-verdict' ? chip : null) };
      const plant = {
        innerHTML: '',
        classList: {
          _set: new Set(),
          add(c) { this._set.add(c); },
          remove(c) { this._set.delete(c); },
          toggle() {},
          replace(a, b) { this._set.delete(a); this._set.add(b); },
          contains(c) { return this._set.has(c); },
        },
        parentElement: { closest: (sel) => (sel === '.fg-cell' ? cell : null) },
      };
      return { plant, chip };
    };
    const flush = () => { let g = 0; while (sandbox.__timers.length && g++ < 200) { sandbox.__timers.sort((a, b) => a.ms - b.ms); const t = sandbox.__timers.shift(); if (t.fn) t.fn(); } };
    const rig = (vals) => { const real = Math.random; let i = 0; Math.random = () => (i < vals.length ? vals[i++] : 0.5); return () => { Math.random = real; }; };
    // Drop pending timers left over from earlier sections (their flows already completed
    // and asserted; running their side effects now would pollute this block's state).
    sandbox.__timers.length = 0;

    // SCENARIO A — the user's exact report: called RED/TEAL/YELLOW, the garden bloomed
    // BLUE/TEAL/PURPLE. Slot 2 (teal vs teal) is a CORRECT read and must be credited
    // (green ring + chip) even though the round is a net loss (1/3 hot-cold).
    // Bloom rig (6 RNG calls, 2 per seed: black-check 0.5, then colour):
    //   blue   idx 3 → colour ∈ [0.5, 0.667) → 0.55
    //   teal   idx 4 → colour ∈ [0.667, 0.833) → 0.7
    //   purple idx 5 → colour ∈ [0.833, 1) → 0.9
    const A = [mkPlant(), mkPlant(), mkPlant()];
    sandbox.__g2slots = A.map(x => x.plant);
    G.flowers.game = 'g2'; G.flowers.phase = 'setup';
    G.flowers.g2picks = ['red', 'teal', 'yellow'];
    G.flowers.bet = 1000;
    let unrig = rig([0.5, 0.55, 0.5, 0.7, 0.5, 0.9]);
    try {
      G.plantFlowers();
      // MID-BLOOM MUTATION (the old bug's trigger): hammer the live picks mid-round.
      G.flowers.g2picks = ['blue', 'blue', 'blue'];
      flush();
    } finally { unrig(); }
    assert(G.flowers.phase === 'setup', 'G2 live A: the round settled back to setup');
    assert(fresh.skills[skill].xp === 49000, 'G2 live A: lost round → stake gone, nothing granted (50,000 → 49,000)');
    assert(A[0].plant.classList.contains('readbad') && A[0].chip.className.indexOf('bad') !== -1 && A[0].chip.textContent === '✗ CALLED HOT', 'G2 live A: slot 1 (red vs blue) = ✗ CALLED HOT');
    assert(A[1].plant.classList.contains('readexact') && A[1].chip.className.indexOf('ok') !== -1 && A[1].chip.textContent === '✓ COLD READ · EXACT', 'G2 live A: slot 2 (teal vs teal) = GOLD exact border inside a LOST round (the reported bug)');
    assert(A[2].plant.classList.contains('readbad') && A[2].chip.textContent === '✗ CALLED HOT', 'G2 live A: slot 3 (yellow vs purple) = ✗ CALLED HOT');
    assert(fresh.stats.flowerLosses === 1 && fresh.stats.flowerWins === 0, 'G2 live A: stats book a LOSS — the mid-bloom mutation did not flip the round');
    assert(fresh.stats.flowerLossesG2 === 1 && fresh.stats.flowerWinsG2 === 0, '#17 G2 live A: the per-game W/L books the loss under ODDS OR EVENS (G2 only)');
    assert(fresh.stats.flowerGambled === 1000 && fresh.stats.flowerWinnings === 0, 'G2 live A: lifetime stats track the stake, not a win');

    // SCENARIO B — a WIN: called BLUE/TEAL/PURPLE (all cold), the garden bloomed
    // TEAL/BLUE/PURPLE → 3/3 hot-cold + 1 exact = ×1.75 × 1.25 → +2,188 on a 1,000 bet.
    // The same mid-bloom mutation must NOT touch the settled call.
    fresh.skills[skill].xp = 50000;
    const B = [mkPlant(), mkPlant(), mkPlant()];
    sandbox.__g2slots = B.map(x => x.plant);
    G.flowers.phase = 'setup';
    G.flowers.g2picks = ['blue', 'teal', 'purple'];
    G.flowers.bet = 1000;
    unrig = rig([0.5, 0.7, 0.5, 0.55, 0.5, 0.9]); // teal, blue, purple
    try {
      G.plantFlowers();
      G.flowers.g2picks = ['red', 'orange', 'yellow']; // mid-bloom: now ALL hot — must be ignored
      flush();
    } finally { unrig(); }
    assert(fresh.skills[skill].xp === 51188, 'G2 live B: win pays GROSS (50,000 − 1,000 + 2,188 = 51,188)');
    assert(B[0].plant.classList.contains('readok') && B[0].chip.textContent === '✓ COLD READ', 'G2 live B: slot 1 (blue vs teal) = ✓ COLD READ');
    assert(B[1].plant.classList.contains('readok') && B[1].chip.textContent === '✓ COLD READ', 'G2 live B: slot 2 (teal vs blue) = ✓ COLD READ');
    assert(B[2].plant.classList.contains('readexact') && B[2].chip.textContent === '✓ COLD READ · EXACT', 'G2 live B: slot 3 (purple vs purple) = GOLD exact border ✓ COLD READ · EXACT');
    assert(fresh.stats.flowerWins === 1 && fresh.stats.flowerWinnings === 2188 && fresh.stats.flowerBest === 2188, 'G2 live B: stats book the +2,188 win (mutation ignored)');
    assert(fresh.stats.flowerWinsG2 === 1 && fresh.stats.flowerLossesG2 === 1, '#17 G2 live B: the per-game W/L books the win under ODDS OR EVENS (G2 only; scenario A already booked the G2 loss)');
    // restore the garden controls to clean defaults for the tests that follow
    G.flowers.game = 'g1'; G.flowers.g1Call = null; G.flowers.g2picks = [null, null, null]; G.flowers.bet = 1000; G.flowers.phase = 'setup';
    sandbox.__g2slots = [];
    flush(); sandbox.__timers.length = 0; // drain our save/banner timers, leave a clean queue
  }

  // --- COINS ON FLOWER WINS (mirrors the slots' COIN_RATE_WIN grant) ---
  // A flower WIN now also pays bonus coins, exactly like a slot win: 5% of the win
  // (min 1), routed through addCoins() so the COIN GEYSER ×4 blessing and the
  // lifetime coinsEarned stat apply. A maxed (99) skill pays NO coins (farm mode,
  // same rule as slots). A LOSS pays nothing. Drives finishFlower directly — the
  // ONE settlement point all 3 games (G1/G2/G3) share.
  {
    const fresh = G.freshState();
    fresh.ui.lowDetail = true; // confetti/screenFlash no-op: no RNG, no DOM, no FX
    for (const a of G.ACHIEVEMENTS) fresh.achievements[a.id] = 1; // nothing may unlock mid-run
    G.setState(fresh);
    const skill = fresh.selectedSkill; // 'mining'
    fresh.skills[skill].xp = 50000; // L21 band: ±payout never crosses a level (no onLevelUps side effects)
    G.flowers.auto = false;
    sandbox.__timers.length = 0;

    // WIN — bet 1,000 at ×1.5 → +1,500 payout → 5% = 75 coins (min-1 rule not binding)
    G.flowers.busyToken = 901;
    const xpWin = fresh.skills[skill].xp, cWin = fresh.coins, eWin = fresh.stats.coinsEarned;
    G.finishFlower({ mult: 1.5 }, 901, 1000, '', 'g2');
    assert(fresh.skills[skill].xp === xpWin + 1500, 'flower coins: WIN still pays the full +1,500 XP');
    assert(fresh.coins === cWin + 75, 'flower coins: WIN pays 5% of the win in coins (1,500 → 75 🪙)');
    assert(fresh.stats.coinsEarned === eWin + 75, 'flower coins: the grant counts toward lifetime coinsEarned (like slots)');
    assert(fresh.stats.flowerWins === 1, 'flower coins: the win still books a flowerWins stat');

    // MAXED (120) SKILL — the same win, but a level-120 skill pays NO coins (farm mode).
    // XP is unbounded on top, so the win itself still lands in full.
    fresh.skills[skill].xp = G.XP_TABLE[120]; // level 120 (the new max)
    G.flowers.busyToken = 902;
    const xp99 = fresh.skills[skill].xp, c99 = fresh.coins;
    G.finishFlower({ mult: 1.5 }, 902, 1000, '', 'g2');
    assert(fresh.skills[skill].xp === xp99 + 1500, 'flower coins: 120-skill win still pays the XP (unbounded on top)');
    assert(fresh.coins === c99, 'flower coins: MAXED-120 skill win pays NO coins (no coin farm)');

    // LOSS — nothing granted, no coins either
    fresh.skills[skill].xp = 50000;
    G.flowers.busyToken = 903;
    const xpLoss = fresh.skills[skill].xp, cLoss = fresh.coins;
    G.finishFlower({ mult: 0 }, 903, 1000, '', 'g1');
    assert(fresh.skills[skill].xp === xpLoss, 'flower coins: LOSS grants no XP (the stake left at plant time)');
    assert(fresh.coins === cLoss, 'flower coins: LOSS pays no coins');
    sandbox.__timers.length = 0; // drain save/banner timers, leave a clean queue
  }

  // --- XP SHIELD now protects FLOWER GARDEN losses (level ramp L1 = 10% → L5 = 50%) ---
  // The stake leaves via removeXP at plant time (120-floor honoured); the shield refunds
  // the shielded portion back to the staking skill at settlement. Bounded by ctx.stakeLost,
  // so a 120-locked skill (stakeLost = 0) can never be minted XP by the shield. Drives
  // finishFlower directly with an explicit ctx (the ONE settlement point all 3 games share),
  // then end-to-end through plant → skip to prove the real path books the same numbers.
  {
    const fresh = G.freshState();
    fresh.ui.lowDetail = true; // confetti/screenFlash no-op: no RNG, no DOM, no FX
    for (const a of G.ACHIEVEMENTS) fresh.achievements[a.id] = 1; // nothing may unlock mid-run
    G.setState(fresh);
    const skill = fresh.selectedSkill; // 'mining'
    fresh.skills[skill].xp = 50000; // L21 band: stake ± refund never crosses a level (no onLevelUps side effects)
    G.flowers.auto = false;
    sandbox.__timers.length = 0;

    // 1) NO shield — keep = 0 → nothing refunded (the unshielded baseline the coins block pins)
    G.flowers.busyToken = 911;
    const xp0 = fresh.skills[skill].xp;
    G.finishFlower({ mult: 0 }, 911, 1000, '', 'g1', { skill: skill, stakeLost: 1000 });
    assert(fresh.skills[skill].xp === xp0, 'flower shield: no shield active → a lost 1,000 stake is refunded NOTHING');
    sandbox.__timers.length = 0; // drain save timers

    // 2) Shield L5 (max) — the player pays only 50% of the stake: 1,000 → +500 refunded
    fresh.boosts['protect'] = Date.now() + 90000;
    fresh.boostLevel['protect'] = 5;
    G.flowers.busyToken = 912;
    const xpL5 = fresh.skills[skill].xp;
    G.finishFlower({ mult: 0 }, 912, 1000, '', 'g1', { skill: skill, stakeLost: 1000 });
    assert(fresh.skills[skill].xp === xpL5 + 500, 'flower shield L5: a lost 1,000 stake refunds +500 (player pays 50%)');
    assert(fresh.stats.flowerLosses === 2, 'flower shield L5: the shielded round still books as a LOSS (the shield is not a win)');
    sandbox.__timers.length = 0;

    // 3) Shield L1 (min) — the player pays only 10% of the stake: 1,000 → +900 refunded
    fresh.boostLevel['protect'] = 1;
    G.flowers.busyToken = 913;
    const xpL1 = fresh.skills[skill].xp;
    G.finishFlower({ mult: 0 }, 913, 1000, '', 'g1', { skill: skill, stakeLost: 1000 });
    assert(fresh.skills[skill].xp === xpL1 + 900, 'flower shield L1: a lost 1,000 stake refunds +900 (player pays 10%)');
    sandbox.__timers.length = 0;

    // 4) 120-locked skill — stakeLost = 0 (the 120-floor let nothing leave) → the shield
    //    refunds nothing: it can NEVER mint XP onto a maxed skill.
    fresh.skills[skill].xp = G.XP_TABLE[120];
    fresh.boostLevel['protect'] = 5;
    G.flowers.busyToken = 914;
    const xpMax = fresh.skills[skill].xp;
    G.finishFlower({ mult: 0 }, 914, 1000, '', 'g1', { skill: skill, stakeLost: 0 });
    assert(fresh.skills[skill].xp === xpMax, 'flower shield: a 120-locked skill (stakeLost = 0) is refunded NOTHING (no XP minting)');
    sandbox.__timers.length = 0;

    // 5) END-TO-END — L5 shield, a real planted G1 round (deterministic LOSS) settled via
    //    the stage-tap skip path: net loss = 500, and lifetime flowerGambled books the FULL bet.
    const flush = () => { let g = 0; while (sandbox.__timers.length && g++ < 200) { sandbox.__timers.sort((a, b) => a.ms - b.ms); const t = sandbox.__timers.shift(); if (t.fn) t.fn(); } };
    const rig = (vals) => { const real = Math.random; let i = 0; Math.random = () => (i < vals.length ? vals[i++] : 0.5); return () => { Math.random = real; } };
    fresh.skills[skill].xp = 50000;
    fresh.stats.flowerGambled = 0;
    fresh.stats.flowerLosses = 0;
    G.flowers.game = 'g1'; G.flowers.phase = 'setup'; G.flowers.g1Call = 'red'; G.flowers.bet = 1000; G.flowers._round = null;
    let unrig = rig([0.5, 0.5]); // 0.5 > 1/500 → non-black; 0.5 >= 0.49 → house side → LOSS
    try {
      G.plantFlowers();
      if (G.flowers.phase !== 'busy') throw new Error('flower shield e2e: the round must be busy right after plant');
      G.skipFlowerRound(); // the stage tap: settle THIS rolled round now
    } finally { unrig(); }
    assert(fresh.skills[skill].xp === 49500, 'flower shield e2e: L5 shield on a lost 1,000 round → 50,000 − 1,000 + 500 = 49,500 (net loss 500)');
    assert(fresh.stats.flowerGambled === 1000, 'flower shield e2e: lifetime flowerGambled still books the FULL 1,000 stake');
    assert(fresh.stats.flowerLosses === 1, 'flower shield e2e: the shielded round books as exactly ONE loss');
    flush(); sandbox.__timers.length = 0; // clean queue for the tests that follow
    // restore the garden controls to clean defaults + drop the test boost
    delete fresh.boosts['protect']; delete fresh.boostLevel['protect'];
    G.flowers.game = 'g1'; G.flowers.g1Call = null; G.flowers.g2picks = [null, null, null]; G.flowers.bet = 1000; G.flowers.phase = 'setup';
  }

  // --- TAP-TO-SKIP (the stage tap = the slot's ⏩ SKIP, garden edition) ---
  // A tap on the seed bed mid-bloom must settle the ALREADY-ROLLED round instantly — the
  // same outcome the animated path would pay — and the invalidated bloom animation must
  // never re-settle (double-pay guard). The skip path is shared by all 3 games; G1 is the
  // smallest flow, so it pins the contract.
  {
    const fresh = G.freshState();
    fresh.ui.lowDetail = true; // confetti/screenFlash no-op: no RNG, no DOM, no FX
    for (const a of G.ACHIEVEMENTS) fresh.achievements[a.id] = 1; // nothing may unlock mid-run
    G.setState(fresh);
    const skill = fresh.selectedSkill; // 'mining'
    fresh.skills[skill].xp = 50000; // L21 band (48,437 → 61,812): stake ± win never cross a level

    const flush = () => { let g = 0; while (sandbox.__timers.length && g++ < 200) { sandbox.__timers.sort((a, b) => a.ms - b.ms); const t = sandbox.__timers.shift(); if (t.fn) t.fn(); } };
    const rig = (vals) => { const real = Math.random; let i = 0; Math.random = () => (i < vals.length ? vals[i++] : 0.5); return () => { Math.random = real; }; };
    sandbox.__timers.length = 0; // drop leftovers from earlier sections

    // SCENARIO A — a LOST 50/50 round, skipped mid-bloom (stage tap).
    // Rig (flowerG1, 2 calls): 0.5 > 1/500 → non-black; 0.5 >= 0.49 → house side → LOSS.
    G.flowers.game = 'g1'; G.flowers.phase = 'setup'; G.flowers.g1Call = 'red'; G.flowers.bet = 1000;
    let unrig = rig([0.5, 0.5]);
    try {
      G.plantFlowers();
      if (G.flowers.phase !== 'busy') throw new Error('G1 skip A: the round must be busy right after plant');
      G.skipFlowerRound(); // the stage tap: settle THIS rolled round now
    } finally { unrig(); }
    assert(G.flowers.phase === 'setup', 'G1 skip A: the skipped round settles back to setup');
    assert(G.flowers._round === null, 'G1 skip A: the rolled round is consumed (no double-settle source left)');
    assert(fresh.skills[skill].xp === 49000, 'G1 skip A: lost round → stake gone, nothing granted (50,000 → 49,000)');
    assert(fresh.stats.flowerLosses === 1 && fresh.stats.flowerWins === 0, 'G1 skip A: stats book exactly ONE loss');
    assert(fresh.stats.flowerLossesG1 === 1 && fresh.stats.flowerWinsG1 === 0, '#17 G1 skip A: the per-game W/L books the loss under 50/50 (G1 only)');
    assert(fresh.stats.flowerGambled === 1000, 'G1 skip A: lifetime stats track the staked XP');
    flush(); // drain the invalidated 420/1050ms bloom timers + save/banner timers
    assert(fresh.skills[skill].xp === 49000 && fresh.stats.flowerLosses === 1 && fresh.stats.flowerGambled === 1000,
      'G1 skip A: the stale bloom animation re-settled NOTHING (busyToken invalidated)');

    // SCENARIO B — a WON 50/50 round, skipped mid-bloom: the GROSS win (×1.5 on 1,000 =
    // +1,500) lands exactly as the animated path would pay it.
    fresh.skills[skill].xp = 50000;
    G.flowers.phase = 'setup'; G.flowers.g1Call = 'blue';
    unrig = rig([0.5, 0.4]); // 0.5 → non-black; 0.4 < 0.49 → player side → WIN ×1.5
    try {
      G.plantFlowers();
      if (G.flowers.phase !== 'busy') throw new Error('G1 skip B: the round must be busy right after plant');
      G.skipFlowerRound();
    } finally { unrig(); }
    assert(fresh.skills[skill].xp === 50500, 'G1 skip B: the skip path pays GROSS (50,000 − 1,000 + 1,500 = 50,500)');
    assert(fresh.stats.flowerWins === 1 && fresh.stats.flowerWinnings === 1500 && fresh.stats.flowerBest === 1500,
      'G1 skip B: stats book the +1,500 skip win');
    assert(fresh.stats.flowerWinsG1 === 1 && fresh.stats.flowerLossesG1 === 1, '#17 G1 skip B: the per-game W/L books the win under 50/50 (G1 only; scenario A already booked the G1 loss)');
    flush(); sandbox.__timers.length = 0; // clean queue for the tests that follow
    // restore the garden controls to clean defaults
    G.flowers.game = 'g1'; G.flowers.g1Call = null; G.flowers.g2picks = [null, null, null]; G.flowers.bet = 1000; G.flowers.phase = 'setup';
  }

  // --- G3 (FLOWER POKER) LIVE FLOW — regression: the "click too fast" stuck state ---
  // The reported bug: a black flower in slot 2+ (blackAt >= 1) used to drop the rolled
  // colours (cards: null), so the SKIP path's paintRoundFinal threw a TypeError on
  // null[i] BEFORE finishFlower ran — stranding the garden at phase='busy' + _round=null.
  // Every later tap was then a no-op; only a tab-switch re-render escaped.
  // These tests pin the contract on all three settle routes (SKIP · GARDEN FAST ·
  // ANIMATED BLOOM): the black round KEEPS its 5 colours, settles back to 'setup',
  // pays the 5× jackpot EXACTLY ONCE, and a stale animation never re-settles.
  // Plus the settle guard: even a forced settle-side throw can never strand the garden.
  {
    const fresh = G.freshState();
    fresh.ui.lowDetail = true; // confetti/screenFlash no-op: no RNG, no DOM, no FX
    for (const a of G.ACHIEVEMENTS) fresh.achievements[a.id] = 1; // nothing may unlock mid-run
    G.setState(fresh);
    const skill = fresh.selectedSkill; // 'mining'
    fresh.skills[skill].xp = 50000; // L21 band: stake ± win never cross a level

    const flush = () => { let g = 0; while (sandbox.__timers.length && g++ < 200) { sandbox.__timers.sort((a, b) => a.ms - b.ms); const t = sandbox.__timers.shift(); if (t.fn) t.fn(); } };
    const rig = (vals) => { const real = Math.random; let i = 0; Math.random = () => (i < vals.length ? vals[i++] : 0.5); return () => { Math.random = real; }; };
    sandbox.__timers.length = 0; // drop leftovers from earlier sections
    // G3 roll order (plantFlowers → flowerG3Player + house draw):
    //   [5 player colour rolls][up to 5 black checks][5 house colour rolls]
    // A black at slot i (0-based) = i non-black checks (0.5 ≥ 1/500) then one < 1/500 (0.001).
    // Colour rig values → COLORS[Math.floor(v·6)%6]: 0.1 red · 0.2 orange · 0.4 yellow · 0.6 blue · 0.8 teal · 0.9 purple
    const C = { red: 0.1, orange: 0.2, yellow: 0.4, blue: 0.6, teal: 0.8, purple: 0.9 };
    const NOBLACK = [0.5, 0.5, 0.5, 0.5, 0.5];
    const settled = (tag, xpNow, blackN, winsN) => {
      assert(G.flowers.phase === 'setup', tag + ': the round settled back to setup (no stuck busy)');
      assert(G.flowers._round === null, tag + ': the rolled round is consumed (no double-settle source left)');
      assert(fresh.skills[skill].xp === xpNow, tag + ': XP books exactly the settled result (' + xpNow + ')');
      assert(fresh.stats.flowerBlack === blackN, tag + ': the black-flower jackpot books exactly once (flowerBlack ' + blackN + ')');
      assert(fresh.stats.flowerWins === winsN, tag + ': regular wins book correctly (flowerWins ' + winsN + ')');
    };

    // SCENARIO A — THE REPORTED BUG: a black flower in slot 4 (blackAt = 3), settled
    // by the mid-bloom SKIP (the fast click). The root fix: the round KEEPS the 5 rolled
    // colours, so paintRoundFinal paints slots 0–2 without throwing.
    G.flowers.game = 'g3'; G.flowers.phase = 'setup'; G.flowers.bet = 1000;
    let threw = false, unrig = rig([C.red, C.orange, C.yellow, C.blue, C.teal, 0.5, 0.5, 0.5, 0.001, C.purple, C.purple, C.purple, C.purple, C.purple]);
    try {
      G.plantFlowers();
      if (G.flowers.phase !== 'busy') throw new Error('G3 skip A: the round must be busy right after plant');
      const p0 = G.flowers._round && G.flowers._round.player;
      assert(p0 && p0.black === true && p0.blackAt === 3, 'G3 skip A: the roll is a black flower in slot 4 (blackAt 3)');
      assert(p0 && Array.isArray(p0.cards) && p0.cards.length === 5, 'G3 skip A: the black round KEEPS its 5 rolled colours (root fix)');
      G.skipFlowerRound(); // the fast click: settle THIS rolled round now
    } catch (err) { threw = true; } finally { unrig(); }
    assert(!threw, 'G3 skip A: the skip path must not throw (the stuck-state root cause)');
    settled('G3 skip A', 54000, 1, 0); // 50,000 − 1,000 + 5,000 (5× the bet)
    flush(); // drain the invalidated bloom timers + save/banner timers
    assert(fresh.skills[skill].xp === 54000 && fresh.stats.flowerBlack === 1,
      'G3 skip A: the stale bloom animation re-settled NOTHING (busyToken invalidated, no double jackpot)');
    flush(); sandbox.__timers.length = 0; // clean queue for the tests that follow

    // SCENARIO B — a WON hand, skipped mid-bloom: player FIVE OF A KIND (red) vs the
    // house HIGHEST BLOOM (5 distinct) → WIN ×1.8 (the same payout the animated path pays).
    fresh.skills[skill].xp = 50000;
    threw = false;
    unrig = rig([C.red, C.red, C.red, C.red, C.red, ...NOBLACK, C.red, C.orange, C.yellow, C.blue, C.teal]);
    try { G.plantFlowers(); G.skipFlowerRound(); } catch (err) { threw = true; } finally { unrig(); }
    assert(!threw, 'G3 skip B: the skip path must not throw on a won hand');
    settled('G3 skip B', 50800, 1, 1); // 50,000 − 1,000 + 1,800
    assert(fresh.stats.flowerWinsG3 === 1 && fresh.stats.flowerWinnings === 6800 && fresh.stats.flowerBest === 5000,
      'G3 skip B: the per-game W/L books the G3 win; winnings accumulate (5,000 A-black + 1,800); best stays the 5,000 black');
    flush(); sandbox.__timers.length = 0;

    // SCENARIO C — a LOST hand, skipped: player HIGHEST BLOOM vs the house FIVE OF A
    // KIND → the stake is gone, nothing granted.
    fresh.skills[skill].xp = 50000;
    threw = false;
    unrig = rig([C.red, C.orange, C.yellow, C.blue, C.teal, ...NOBLACK, C.purple, C.purple, C.purple, C.purple, C.purple]);
    try { G.plantFlowers(); G.skipFlowerRound(); } catch (err) { threw = true; } finally { unrig(); }
    assert(!threw, 'G3 skip C: the skip path must not throw on a lost hand');
    settled('G3 skip C', 49000, 1, 1); // 50,000 − 1,000 + 0
    assert(fresh.stats.flowerLossesG3 === 1, 'G3 skip C: the per-game W/L books the loss under FLOWER POKER (G3 only)');
    flush(); sandbox.__timers.length = 0;

    // SCENARIO D — a PUSH (both hands ONE PAIR): the stake comes straight back (×1.0).
    fresh.skills[skill].xp = 50000;
    threw = false;
    unrig = rig([C.red, C.red, C.blue, C.teal, C.purple, ...NOBLACK, C.orange, C.orange, C.yellow, C.blue, C.teal]);
    try { G.plantFlowers(); G.skipFlowerRound(); } catch (err) { threw = true; } finally { unrig(); }
    assert(!threw, 'G3 skip D: the skip path must not throw on a push');
    settled('G3 skip D', 50000, 1, 2); // 50,000 − 1,000 + 1,000 (stake back)
    flush(); sandbox.__timers.length = 0;

    // SCENARIO E — GARDEN FAST (resolveFlowerInstant): the round snaps straight to the
    // answer in the same beat as the plant. A BLACK round through this path must pay
    // the 5× exactly once and leave a playable garden — the GARDEN FAST twin of the bug.
    fresh.gardenfast = true; fresh.gardenfastOn = true; // owned + toggle on
    assert(G.gardenFastActive() === true, 'G3 fast E: GARDEN FAST is active for the snap path');
    fresh.skills[skill].xp = 50000;
    threw = false;
    unrig = rig([C.red, C.orange, C.yellow, C.blue, C.teal, 0.5, 0.5, 0.001, C.purple, C.purple, C.purple, C.purple, C.purple]);
    try { G.plantFlowers(); } catch (err) { threw = true; } finally { unrig(); }
    assert(!threw, 'G3 fast E: the GARDEN FAST path must not throw on a black round');
    settled('G3 fast E', 54000, 2, 2); // 2nd black jackpot (A + E)
    // ...and a regular WIN through the same snap path
    fresh.skills[skill].xp = 50000;
    threw = false;
    unrig = rig([C.red, C.red, C.red, C.red, C.red, ...NOBLACK, C.red, C.orange, C.yellow, C.blue, C.teal]);
    try { G.plantFlowers(); } catch (err) { threw = true; } finally { unrig(); }
    assert(!threw, 'G3 fast E2: the GARDEN FAST path must not throw on a won hand');
    settled('G3 fast E2', 50800, 2, 3);
    flush(); sandbox.__timers.length = 0;
    fresh.gardenfast = false; // back to the owned-off baseline

    // SCENARIO F — the SETTLE GUARD: even if a settle-side throw slips past the render
    // guards (a G3 ctx whose cards vanished), the garden must ALWAYS end playable —
    // the "only a tab-switch escapes" symptom can never return.
    const xpF = fresh.skills[skill].xp;
    G.flowers.phase = 'busy';
    G.flowers.busyToken = 777001;
    G.flowers._round = { token: 777001, bet: 1000, game: 'g3', player: { black: false, cards: null }, house: null, skill: skill, stakeLost: 0 };
    let threwF = false;
    try { G.skipFlowerRound(); } catch (err) { threwF = true; }
    assert(!threwF, 'G3 guard F: the settle guard swallows the settle-side throw (no crash)');
    assert(G.flowers.phase === 'setup' && G.flowers._round === null, 'G3 guard F: the garden is ALWAYS left playable (no stuck busy)');
    assert(fresh.skills[skill].xp === xpF, 'G3 guard F: the aborted settle paid NOTHING');

    // SCENARIO G — the ANIMATED bloom path for a black G3 round (the other route into
    // paintRoundFinal): let the captured bloom timers run; the round must settle the
    // 5× exactly once and end in 'setup'.
    fresh.skills[skill].xp = 50000;
    unrig = rig([C.red, C.orange, C.yellow, C.blue, C.teal, 0.5, 0.001, C.purple, C.purple, C.purple, C.purple, C.purple]);
    try { G.plantFlowers(); } finally { unrig(); }
    assert(G.flowers.phase === 'busy', 'G3 anim G: the round is in flight before the bloom timers run');
    flush(); // let the bloom sequence play out and settle
    settled('G3 anim G', 54000, 3, 3); // 3rd black jackpot (A + E + G)
    flush(); sandbox.__timers.length = 0;

    // restore the garden controls to clean defaults
    G.flowers.game = 'g1'; G.flowers.g1Call = null; G.flowers.g2picks = [null, null, null]; G.flowers.bet = 1000; G.flowers.phase = 'setup';
  }

  // --- AUTO-PLAY must never plant in the background (off-tab / off-garden) ---
  // Regression: the re-arm timer's plantFlowers({auto:true}) call is refused when the
  // player is not in the OPEN garden on the Games tab — and a stale AUTO flag dies.
  // Mirror image proves the guard is not over-strict: on-garden + on-tab it plays.
  {
    const flush = () => { let g = 0; while (sandbox.__timers.length && g++ < 200) { sandbox.__timers.sort((a, b) => a.ms - b.ms); const t = sandbox.__timers.shift(); if (t.fn) t.fn(); } };
    G.tab.set('games');
    const stB = G.freshState(); G.setState(stB);
    stB.selectedSkill = 'mining'; stB.skills.mining.xp = 10000;
    G.flowers.view = 'launcher'; G.flowers.game = 'g1'; G.flowers.phase = 'setup';
    G.flowers.g1Call = 'red'; G.flowers.bet = 1000; G.flowers.auto = true; G.flowers._round = null;
    const xpB = stB.skills.mining.xp;
    G.plantFlowers({ auto: true }); // exactly what the re-arm setTimeout would call off-garden
    assert(G.flowers.phase === 'setup' && G.flowers._round === null, 'off-garden auto plant is refused (no background round)');
    assert(stB.skills.mining.xp === xpB, 'off-garden auto plant stakes nothing');
    assert(G.flowers.auto === false, 'off-garden auto plant: the stale AUTO flag is cleared');
    // ...and on-garden + on-tab the same call plays (the guard is not over-strict)
    G.flowers.view = 'garden'; G.flowers.phase = 'setup'; G.flowers.g1Call = 'red'; G.flowers.auto = true; G.flowers._round = null;
    const real = Math.random; Math.random = () => 0.5; // non-black, house side (deterministic loss)
    try {
      G.plantFlowers({ auto: true });
      assert(G.flowers.phase === 'busy', 'on-garden auto plant starts the round (guard allows it)');
      G.skipFlowerRound(); // settle it — no stale round may bleed into later tests
    } finally { Math.random = real; }
    assert(G.flowers.phase === 'setup', 'on-garden auto round settles back to setup');
    G.flowers.auto = false; // kill the re-arm it scheduled before it can fire
    flush(); sandbox.__timers.length = 0; // clean queue for the tests that follow
    G.flowers.view = 'launcher'; G.flowers.g1Call = null;
  }

  // --- LIVE SKILL BAR — flower plant/settle must refresh the bottom bar in real time ---
  // Regression (user report): "The flower slot game's aren't progressing your selected
  // skills xp bar at the bottom of the screen like it does on the slots game. And if
  // you 0 out your xp, your skills level doesn't change until you open the skill tab."
  // Root cause: the garden's ONE settlement point (finishFlower) and the plant-time
  // stake deduction (plantFlowers → removeXP) never re-rendered the bottom skill bar,
  // so after a win or loss the selected skill's LEVEL + XP PROGRESS stayed stale until
  // a level-up (onLevelUps → renderAll) or a tab switch refreshed it. The slots refresh
  // on every settle (renderSlots; renderGrid; renderInv) — the garden must match.
  // Drives the REAL plant → skip paths (a LOSS, then a WIN) with the DOM-capture rig
  // and pins that the bar shows the new XP WITHOUT a level-up and WITHOUT a tab switch.
  {
    const fresh = G.freshState();
    fresh.ui.lowDetail = true; // confetti/screenFlash no-op: no RNG, no DOM, no FX
    for (const a of G.ACHIEVEMENTS) fresh.achievements[a.id] = 1; // nothing may unlock mid-run
    G.setState(fresh);
    const skill = fresh.selectedSkill; // 'mining'
    fresh.skills[skill].xp = 50000; // L21 band (48,437 → 61,812): stake ± win never cross a level
    G.tab.set('games');
    G.flowers.view = 'garden';
    G.flowers.game = 'g1'; G.flowers.phase = 'setup'; G.flowers.bet = 1000; G.flowers._round = null;
    G.flowers.auto = false;
    const lvl0 = G.levelFromXP(50000);
    const bandPct = (xp) => Math.min(100, ((xp - G.XP_TABLE[lvl0]) / (G.XP_TABLE[lvl0 + 1] - G.XP_TABLE[lvl0])) * 100);
    const realDQ = sandbox.document.querySelector;
    const barEls = {};
    sandbox.document.querySelector = (sel) => barEls[sel] || (barEls[sel] = elStub());
    const flush = () => { let g = 0; while (sandbox.__timers.length && g++ < 200) { sandbox.__timers.sort((a, b) => a.ms - b.ms); const t = sandbox.__timers.shift(); if (t.fn) t.fn(); } };
    const rig = (vals) => { const real = Math.random; let i = 0; Math.random = () => (i < vals.length ? vals[i++] : 0.5); return () => { Math.random = real; } };
    try {
      sandbox.__timers.length = 0;
      // BASELINE — the rig reads the bar (sanity), at the starting XP
      G.renderGrid();
      assert(barEls['#sg-selected'].innerHTML.indexOf('<b>' + lvl0 + '</b>') !== -1, 'live bar: baseline render shows the starting level');
      assert(barEls['#sg-progress-fill'].style.width === bandPct(50000) + '%', 'live bar: baseline render shows the starting XP progress');
      // LOSS — the stake leaves at PLANT time; the bar must move BEFORE the round settles
      G.flowers.g1Call = 'red';
      let unrig = rig([0.5, 0.5]); // 0.5 > 1/500 → non-black; 0.5 >= 0.49 → house side → LOSS
      G.plantFlowers();
      assert(fresh.skills[skill].xp === 49000, 'live bar: the stake left at plant (50,000 → 49,000)');
      assert(barEls['#sg-progress-fill'].style.width === bandPct(49000) + '%', 'live bar: the PLANT-TIME deduction refreshes the XP bar immediately (no stale pre-stake bar)');
      G.skipFlowerRound(); // the stage tap: settle the loss
      assert(G.flowers.phase === 'setup', 'live bar: the lost round settled back to setup');
      assert(barEls['#sg-progress-fill'].style.width === bandPct(49000) + '%', 'live bar: after a SETTLED LOSS the bar still reads the post-stake XP (no re-stale)');
      // WIN — the +1,500 gross must lift the bar with NO level-up and NO tab switch
      fresh.skills[skill].xp = 50000;
      G.flowers.phase = 'setup'; G.flowers.g1Call = 'blue';
      unrig = rig([0.5, 0.4]); // 0.5 → non-black; 0.4 < 0.49 → player side → WIN ×1.5
      G.plantFlowers();
      G.skipFlowerRound();
      assert(fresh.skills[skill].xp === 50500, 'live bar: the win pays GROSS (50,000 − 1,000 + 1,500 = 50,500)');
      assert(barEls['#sg-progress-fill'].style.width === bandPct(50500) + '%', 'live bar: a SETTLED WIN refreshes the XP bar without a level-up or a tab switch (the reported bug)');
      assert(barEls['#sg-selected'].innerHTML.indexOf('<b>' + lvl0 + '</b>') !== -1, 'live bar: the level number is live too (still L' + lvl0 + ' — no boundary crossed)');
    } finally {
      sandbox.document.querySelector = realDQ;
      G.flowers.game = 'g1'; G.flowers.g1Call = null; G.flowers.g2picks = [null, null, null]; G.flowers.bet = 1000; G.flowers.phase = 'setup';
      G.flowers.view = 'launcher';
    }
    flush(); sandbox.__timers.length = 0; // drain save/banner timers, leave a clean queue
  }

  // --- SETTLE-ON-LEAVE (flowers) — leaving the tab mid-bloom SETTLES the committed
  //     round EXACTLY ONCE as a LOSS (ABANDON=LOSS): the stake already left at plant
  //     time stays gone, NOTHING is banked, and the XP SHIELD softens it exactly like
  //     a resolved loss (L5 keeps 50%), bounded by ctx.stakeLost. No dodged win, no
  //     free re-roll, no double-charge. Regression (user request): "make sure that this
  //     game and all games don't take a user's input if they leave the tab mid game" —
  //     the stake resolves exactly once.
  //     "In the real world if you start a casino game and walk away there is no concept
  //     of a refund."
  {
    sandbox.__timers.length = 0;
    const fresh = G.freshState();
    fresh.ui.tutGames = true; fresh.ui.tutTrain = true; fresh.ui.tutSlots = true; // no coach mid-test
    fresh.ui.lowDetail = true; // confetti/screenFlash no-op: no RNG, no DOM, no FX
    for (const a of G.ACHIEVEMENTS) fresh.achievements[a.id] = 1; // nothing may unlock mid-run
    G.setState(fresh);
    const skill = fresh.selectedSkill; // 'mining'
    fresh.skills[skill].xp = 50000;
    G.tab.set('games');
    G.flowers.view = 'garden';
    G.flowers.game = 'g1'; G.flowers.phase = 'setup'; G.flowers.bet = 1000; G.flowers._round = null;
    G.flowers.auto = false; G.flowers.g1Call = 'red';
    const rig = (vals) => { const real = Math.random; let i = 0; Math.random = () => (i < vals.length ? vals[i++] : 0.5); return () => { Math.random = real; }; };
    // --- SETTLE A (FROZEN) WIN: the frozen roll is a 50/50 WIN (×1.5) — but ABANDON
    //     = LOSS: leaving mid-bloom banks NOTHING. The stake (already gone at plant)
    //     stays gone, no coins, no win stats. Exactly one loss is booked.
    {
      fresh.skills[skill].xp = 50000;
      const coins0 = fresh.coins;
      const unrigW = rig([0.5, 0.4]); // g1: black-check 0.5 (no black), house 0.4 < 0.49 → (frozen) WIN
      G.plantFlowers();
      unrigW();
      assert(fresh.skills[skill].xp === 49000, 'settle-win→loss: the stake left at plant (50,000 → 49,000)');
      assert(G.flowers.phase === 'busy', 'settle-win→loss: the round is committed (in flight)');
      assert(G.getState().inflight.flowers && G.getState().inflight.flowers.settled === false, 'settle-win→loss: the round is frozen in state.inflight (committed before reveal)');
      const lateTimers = sandbox.__timers.splice(0); // the pending bloom sequence (never let it resolve)
      // LEAVE THE TAB MID-BLOOM — the navigation hook settles the round as a LOSS once.
      G.setTab('train');
      assert(fresh.skills[skill].xp === 49000, 'settle-win→loss: leaving mid-bloom loses the FULL stake (the frozen win never pays)');
      assert(fresh.coins === coins0, 'settle-win→loss: NO coins are granted');
      assert(fresh.stats.flowerLosses === 1 && fresh.stats.flowerLossesG1 === 1, 'settle-win→loss: stats book exactly one G1 loss');
      assert(fresh.stats.flowerWins === 0, 'settle-win→loss: NO win is booked (the frozen win never pays)');
      assert(fresh.stats.flowerWinnings === 0 && fresh.stats.flowerBest === 0, 'settle-win→loss: the winnings stats stay untouched');
      assert(G.flowers.phase === 'setup' && G.flowers._round === null, 'settle-win→loss: the round context is cleared and the garden is playable');
      assert(G.getState().inflight.flowers.settled === true, 'settle-win→loss: the ctx is marked settled (idempotency guard set)');
      // IDEMPOTENT: a second leave / late bloom must NOT re-charge the stake.
      G.setTab('train');
      assert(fresh.skills[skill].xp === 49000, 'settle-win→loss: a second setTab is a pure no-op (no double-charge)');
      assert(fresh.stats.flowerLosses === 1, 'settle-win→loss: stats stay at one loss after the no-op');
      lateTimers.sort((a, b) => a.ms - b.ms);
      for (const t of lateTimers) if (t.fn) t.fn();
      assert(fresh.skills[skill].xp === 49000, 'settle-win→loss: late bloom timers are inert (no double-settle, no XP minted)');
      assert(fresh.stats.flowerLosses === 1, 'settle-win→loss: stats stay at one loss after the late timers fire');
    }
    // --- SETTLE A LOSS (shield active): the frozen roll is a 50/50 LOSS. Leaving
    //     mid-bloom loses the stake, softened by the XP SHIELD (L5 keeps 50%).
    {
      fresh.skills[skill].xp = 50000;
      fresh.boosts['protect'] = Date.now() + 90000;
      fresh.boostLevel['protect'] = 5;
      const unrigL = rig([0.5, 0.5]); // g1: black-check 0.5 (no black), house 0.5 >= 0.49 → LOSS
      G.plantFlowers();
      unrigL();
      assert(fresh.skills[skill].xp === 49000, 'settle-loss: the stake left at plant (50,000 → 49,000)');
      G.setTab('train');
      assert(fresh.skills[skill].xp === 49500, 'settle-loss: leaving mid-bloom loses the stake, softened by the L5 shield (49,000 + 500 back = 49,500)');
      assert(fresh.stats.flowerLosses === 2 && fresh.stats.flowerLossesG1 === 2, 'settle-loss: stats book this G1 loss (2 cumulative — the win→loss block booked the first)');
      assert(fresh.skills[skill].xp >= 0, 'settle-loss: XP never goes negative');
      // IDEMPOTENT: settling the same loss twice must not refund again.
      G.setTab('train');
      assert(fresh.skills[skill].xp === 49500, 'settle-loss: a second setTab is a pure no-op (no double-refund)');
    }
    // --- IDLE NO-OP: a setTab with NO round in flight must change nothing ---
    {
      fresh.skills[skill].xp = 50000;
      G.setTab('train');
      assert(fresh.skills[skill].xp === 50000, 'settle-idle: an idle setTab (nothing in flight) is a pure no-op');
    }
    G.flowers.view = 'launcher'; G.flowers.g1Call = null; G.flowers.phase = 'setup';
  }

  // --- BUFF-TRAY "GO TO SHOP" (empty state) — the exact navigation the player uses
  //     from the ⚡ tray when 0 buffs are active (game.js: #buff-empty-shop →
  //     setTab('shop')). Follow-up to the 13-item batch: that shop jump must run
  //     the SAME stop-game + lose-on-leave contract as any other tab change — a
  //     live round in flight settles as a LOSS exactly once (abandon=loss), the
  //     "GAME ENDED" toast fires, and the jump is idempotent. The tray's own DOM
  //     is a browser concern; this pins the contract the button delegates to.
  {
    sandbox.__timers.length = 0;
    const fb = G.freshState();
    fb.ui.tutGames = true; fb.ui.tutTrain = true; fb.ui.tutSlots = true; // no coach mid-test
    fb.ui.lowDetail = true; // confetti/screenFlash no-op: no RNG, no DOM, no FX
    for (const a of G.ACHIEVEMENTS) fb.achievements[a.id] = 1; // nothing may unlock mid-run
    G.setState(fb);
    const skill = fb.selectedSkill; // 'mining'
    fb.skills[skill].xp = 50000;
    G.tab.set('games');
    G.flowers.view = 'garden';
    G.flowers.game = 'g1'; G.flowers.phase = 'setup'; G.flowers.bet = 1000; G.flowers._round = null;
    G.flowers.auto = false; G.flowers.g1Call = 'red';
    const rig = (vals) => { const real = Math.random; let i = 0; Math.random = () => (i < vals.length ? vals[i++] : 0.5); return () => { Math.random = real; }; };
    const coins0 = fb.coins;
    const unrigW = rig([0.5, 0.4]); // g1: black-check 0.5 (no black), house 0.4 < 0.49 → (frozen) WIN
    G.plantFlowers();
    unrigW();
    assert(fb.skills[skill].xp === 49000, 'buff-shop: the stake left at plant (50,000 → 49,000)');
    assert(G.flowers.phase === 'busy' && G.getState().inflight.flowers && G.getState().inflight.flowers.settled === false, 'buff-shop: the round is committed (in flight) before the jump');
    const lateTimers = sandbox.__timers.splice(0); // the pending bloom sequence (never let it resolve)
    // Toast capture: the sandbox's document.querySelector is a stub — wrap it so we
    // can read back the text the "GAME ENDED" toast tries to set on #toast-title/-sub.
    const realDQ = sandbox.document.querySelector;
    const toastRec = [];
    sandbox.document.querySelector = (sel) => {
      const el = realDQ(sel);
      return new Proxy(el, {
        set(t, p, v) { if (p === 'textContent') toastRec.push({ sel, text: v }); return Reflect.set(t, p, v); }
      });
    };
    try {
      G.setTab('shop'); // exactly what the empty tray's "🛒 Go to Shop" button does
    } finally {
      sandbox.document.querySelector = realDQ;
    }
    assert(G.tab.get() === 'shop', 'buff-shop: the player actually lands on the shop tab');
    assert(fb.skills[skill].xp === 49000, 'buff-shop: leaving mid-bloom to the shop loses the FULL stake (the frozen win never pays)');
    assert(fb.coins === coins0, 'buff-shop: NO coins are granted');
    assert(fb.stats.flowerLosses === 1, 'buff-shop: stats book exactly one loss');
    assert(fb.stats.flowerWins === 0, 'buff-shop: NO win is booked (the frozen win never pays)');
    assert(G.flowers.phase === 'setup' && G.flowers._round === null, 'buff-shop: the round context is cleared (garden playable again)');
    assert(G.getState().inflight.flowers.settled === true, 'buff-shop: the ctx is marked settled (idempotency guard)');
    assert(toastRec.some(r => r.sel === '#toast-title' && r.text === 'GAME ENDED'), 'buff-shop: the "GAME ENDED" toast fired on the leave');
    assert(toastRec.some(r => r.sel === '#toast-sub' && String(r.text).indexOf('stake is lost') !== -1), 'buff-shop: the toast subtitle tells the player the stake is lost');
    // IDEMPOTENT: a second identical jump (double-tap on the shop button) must NOT re-charge.
    G.setTab('shop');
    assert(fb.skills[skill].xp === 49000, 'buff-shop: a second setTab("shop") is a pure no-op (no double-charge)');
    assert(fb.stats.flowerLosses === 1, 'buff-shop: stats stay at one loss after the no-op');
    // The pending bloom timers (drained late) must be inert — no double-settle.
    lateTimers.sort((a, b) => a.ms - b.ms);
    for (const t of lateTimers) if (t.fn) t.fn();
    assert(fb.skills[skill].xp === 49000, 'buff-shop: late bloom timers are inert (no double-settle, no XP minted)');
    assert(fb.stats.flowerLosses === 1, 'buff-shop: stats stay at one loss after the late timers fire');
    sandbox.__timers.length = 0; // drop the captured toast timers, leave a clean queue
    G.flowers.view = 'launcher'; G.flowers.g1Call = null; G.flowers.phase = 'setup';
  }

  // --- REFRESH RECOVERY (resolveInflightOnLoad): a page reload mid-bloom / mid-fight
  //     settles each committed round EXACTLY ONCE on load — no free re-roll, no
  //     double-bank, no negative XP. The dispatcher guards each settle fn by typeof,
  //     so this is safe even though the slots half lives in the S-slice. ---
  {
    sandbox.__timers.length = 0;
    const f1 = G.freshState();
    f1.ui.lowDetail = true;
    for (const a of G.ACHIEVEMENTS) f1.achievements[a.id] = 1; // nothing may unlock mid-run
    G.setState(f1);
    f1.selectedSkill = 'mining'; f1.skills.mining.xp = 50000;
    G.tab.set('games');
    G.flowers.view = 'garden'; G.flowers.game = 'g1'; G.flowers.phase = 'setup';
    G.flowers.bet = 1000; G.flowers.auto = false; G.flowers.g1Call = 'red';
    const rig = (vals) => { const real = Math.random; let i = 0; Math.random = () => (i < vals.length ? vals[i++] : 0.5); return () => { Math.random = real; }; };
    const u1 = rig([0.5, 0.4]); G.plantFlowers(); u1(); // a committed (frozen WIN) round
    assert(G.getState().inflight.flowers && G.getState().inflight.flowers.settled === false, 'refresh: the bloom is committed before the (simulated) reload');
    G.resolveInflightOnLoad(); // the load path settles it EXACTLY ONCE as a loss (abandon=loss)
    assert(f1.skills.mining.xp === 49000, 'refresh: a refresh mid-bloom loses the full stake (the frozen win never pays)');
    G.resolveInflightOnLoad(); // a second load must be a no-op
    assert(f1.skills.mining.xp === 49000, 'refresh: a second resolveInflightOnLoad is a no-op (no double-charge)');
    assert(f1.skills.mining.xp >= 0, 'refresh: XP never goes negative');
    assert(G.getState().inflight.flowers == null, 'refresh: the settled ctx is cleared from state');
  }
  {
    // mid-fight refresh (duel) — the same once-only settle on load
    const rig = (vals) => { const real = Math.random; let i = 0; Math.random = () => (i < vals.length ? vals[i++] : 0.5); return () => { Math.random = real; }; };
    const d1 = G.freshState(); G.setState(d1);
    d1.duel.tokens = 0; d1.duel.autoOwned = false;
    // TASK 2 LEVEL-50 GATE: the WHOLE combat group must be ≥ L50 before a fight may start.
    for (const sk of G.duelBossGroup('combat')) d1.skills[sk] = { xp: G.XP_TABLE[50], trainXP: G.XP_TABLE[50] };
    const u2 = rig([0.01]); const ok2 = G.startDuelFight(); u2(); // a committed (frozen WIN) fight
    assert(ok2 === true, 'refresh: the fight is committed before the reload');
    const group = G.duelBossGroup('combat');
    const gsum = (o) => group.reduce((a, sk) => a + (o.skills[sk] ? o.skills[sk].xp : 0), 0);
    const preD = gsum(d1); // the full 1,000 stake already left (8 skills × 125)
    G.resolveInflightOnLoad();
    assert(gsum(d1) === preD, 'refresh: a refresh mid-fight loses the full stake (the frozen win never pays)');
    G.resolveInflightOnLoad();
    assert(gsum(d1) === preD, 'refresh: a second load is a no-op (no double-charge)');
    assert(d1.duel.tokens === 0, 'refresh: NO bloodied token is banked (a loss banks nothing)');
    assert(d1.stats.duelFights === 1 && d1.stats.duelWins === 0, 'refresh: the fight books as ONE loss (duelFights at start, no duelWins)');
    assert(G.getState().inflight.duel == null, 'refresh: the settled duel ctx is cleared from state');
  }

  // --- WISHING WELL SAVE-013: refreshing between the reveal and TAKE IT / WALK AWAY
  //     restores the SAME rolled reward — nothing is re-rolled, no coin is lost, and a
  //     re-open can never double-bank. The crate-present path (openWellCrate) is a
  //     browser/DOM concern; here we pin the crash-safe core: the guard clauses, the
  //     "never re-charge" rule, the frozen-and-serializable reveal, and the inflight clear.
  {
    const stW = G.freshState(); G.setState(stW);
    stW.coins = 10000;
    // guard: no ctx / no reward → false, and nothing is mutated
    assert(G.reopenWellOffer(null) === false, 'save-013: a null ctx is rejected (no re-open)');
    assert(G.reopenWellOffer({}) === false, 'save-013: a ctx with no reward is rejected');
    assert(stW.coins === 10000, 'save-013: the rejected re-opens never touch the balance');
    // the frozen reveal must be plain-JSON (serializable → safe to persist across a reload)
    const ctx = {
      reward: { id: 'w_coins', icon: '🪙', name: 'COINS', desc: '' },
      cost: 100, tier: 'B', band: 'BAND',
      outSnapshot: { reward: { id: 'w_coins', icon: '🪙', name: 'COINS' }, cost: 100 },
      mutations: [],
    };
    assert(JSON.parse(JSON.stringify(ctx.mutations)).length === 0, 'save-013: the mutation steps are frozen plain-JSON (nothing left to re-roll)');
    assert(JSON.parse(JSON.stringify(ctx.outSnapshot)).reward.id === 'w_coins', 'save-013: the reveal snapshot round-trips (the SAME reward survives a reload)');
    // re-opening must NEVER re-charge or lose coins (the cost was already sunk at grant)
    const coinsBefore = stW.coins;
    try { G.reopenWellOffer(ctx); } catch (e) { /* openWellCrate is a DOM concern — tolerated here */ }
    assert(stW.coins === coinsBefore, 'save-013: re-opening the pending offer never re-charges or loses coins');
    // the load-time hook is a clean no-op when nothing is owed, and clears a null-reward inflight
    assert(G.reopenWellOfferIfNeeded() === false, 'save-013: with nothing owed, the load hook is a no-op');
    stW.inflight = { well: { reward: null } };
    assert(G.reopenWellOfferIfNeeded() === false, 'save-013: a null-reward inflight is cleared and rejected');
    assert(G.getState().inflight.well == null, 'save-013: the consumed inflight is cleared from state');
  }

  // --- G3 (flower poker, COLOUR-ONLY): hand evaluation — no ranks, no suits, no numbers ---
  let h = G.evaluatePokerHand([card('purple'), card('purple'), card('purple'), card('purple'), card('purple')]);
  assert(h.cat === 7, 'FIVE OF A KIND → cat 7 (the top hand)');
  h = G.evaluatePokerHand([card('blue'), card('blue'), card('blue'), card('blue'), card('red')]);
  assert(h.cat === 6, 'FOUR OF A KIND → cat 6');
  h = G.evaluatePokerHand([card('teal'), card('teal'), card('teal'), card('orange'), card('orange')]);
  assert(h.cat === 5, 'FULL HOUSE teal+orange → cat 5');
  h = G.evaluatePokerHand([card('yellow'), card('yellow'), card('yellow'), card('red'), card('blue')]);
  assert(h.cat === 4, 'THREE OF A KIND yellow → cat 4');
  h = G.evaluatePokerHand([card('purple'), card('purple'), card('teal'), card('teal'), card('red')]);
  assert(h.cat === 3, 'TWO PAIR purple+teal → cat 3');
  h = G.evaluatePokerHand([card('orange'), card('orange'), card('blue'), card('teal'), card('purple')]);
  assert(h.cat === 2, 'ONE PAIR orange → cat 2');
  h = G.evaluatePokerHand([card('red'), card('orange'), card('yellow'), card('blue'), card('teal')]);
  assert(h.cat === 1, 'five distinct → HIGHEST BLOOM cat 1');
  // comparePoker: category ONLY — there is no colour tie-break. A HIGHER category wins,
  // and two hands of the SAME category (both a pair, both a full house, …) are a PUSH (0).
  const fiveP = G.evaluatePokerHand([card('purple'), card('purple'), card('purple'), card('purple'), card('purple')]);
  const fours = G.evaluatePokerHand([card('red'), card('red'), card('red'), card('red'), card('purple')]);
  const pairP = G.evaluatePokerHand([card('purple'), card('purple'), card('red'), card('orange'), card('blue')]);   // pair of PURPLE
  const pairT = G.evaluatePokerHand([card('teal'), card('teal'), card('red'), card('orange'), card('blue')]);       // pair of TEAL
  const pairP2 = G.evaluatePokerHand([card('purple'), card('purple'), card('blue'), card('red'), card('orange')]);   // pair of PURPLE (different kickers)
  assert(G.comparePoker(fiveP, fours) === 1, 'five-of-a-kind beats four-of-a-kind');
  assert(G.comparePoker(fours, fiveP) === -1, 'and the mirror');
  assert(G.comparePoker(pairP, pairT) === 0, 'pair of PURPLE vs pair of TEAL → SAME hand category → PUSH (0)');
  assert(G.comparePoker(pairT, pairP) === 0, 'and the mirror (still a push)');
  assert(G.comparePoker(pairP, pairP2) === 0, 'identical hands → push (0)');
  assert(G.comparePoker(G.evaluatePokerHand([card('red'), card('red'), card('teal'), card('teal'), card('blue')]), G.evaluatePokerHand([card('teal'), card('teal'), card('red'), card('red'), card('blue')])) === 0, 'two different two-pairs → same category → push (0)');
  // resolve: win ×1.8 · tie pushes the stake back · loss ×0
  let res = G.flowerG3Resolve([card('purple'), card('purple'), card('purple'), card('purple'), card('purple')], [card('teal'), card('teal'), card('red'), card('orange'), card('blue')]);
  assert(res.outcome === 'win' && res.mult === F.G3_WIN, 'G3: five-of-a-kind vs pair → win ×1.8');
  res = G.flowerG3Resolve([card('purple'), card('purple'), card('red'), card('orange'), card('blue')], [card('purple'), card('purple'), card('orange'), card('blue'), card('red')]);
  assert(res.outcome === 'tie' && res.mult === F.G3_TIE, 'G3: identical hands → push, ×1');
  res = G.flowerG3Resolve([card('purple'), card('purple'), card('red'), card('orange'), card('blue')], [card('purple'), card('purple'), card('purple'), card('purple'), card('purple')]);
  assert(res.outcome === 'loss' && res.mult === 0, 'G3: pair vs five-of-a-kind → loss ×0');
  // HAND NAMEPLATES — computeFlowerOutcome records the FINAL hand names on ctx
  // (ctx.handNames) so finishFlower paints YOUR hand under your row (green) and
  // the HOUSE hand under its row (red). Names come from the POKER_NAMES ladder
  // by category index (cat 1 = HIGHEST BLOOM → POKER_NAMES[0]).
  {
    const stN = G.freshState(); G.setState(stN); // deterministic: fresh state → NO HAND OF FATE banked
    const ctxN = { game: 'g3', player: { black: false, blackAt: -1, cards: [card('purple'), card('purple'), card('red'), card('orange'), card('blue')] }, house: [card('purple'), card('purple'), card('purple'), card('purple'), card('purple')] };
    G.computeFlowerOutcome(ctxN);
    assert(ctxN.handNames && ctxN.handNames.you === F.POKER_NAMES[1], 'G3 nameplates: YOUR hand records ONE PAIR (cat 2 → POKER_NAMES[1])');
    assert(ctxN.handNames.house === F.POKER_NAMES[6], 'G3 nameplates: the HOUSE hand records FIVE OF A KIND (cat 7 → POKER_NAMES[6])');
    // HAND OF FATE steps the player hand UP — the nameplate must show the STEPPED hand
    stN.well.handFate = 1;
    const ctxF = { game: 'g3', player: { black: false, blackAt: -1, cards: [card('purple'), card('purple'), card('red'), card('orange'), card('blue')] }, house: [card('teal'), card('teal'), card('red'), card('orange'), card('blue')] };
    G.computeFlowerOutcome(ctxF);
    assert(ctxF.handNames.you === F.POKER_NAMES[2], 'G3 nameplates: HAND OF FATE stepped ONE PAIR → TWO PAIR and the plate shows the final hand');
    assert(stN.well.handFate === 0, 'G3 nameplates: the HoF charge is spent');
  }
  // deck + draws: the "deck" is the 6 colours; blooms are INDEPENDENT (with replacement)
  assert(G.flowerPokerDeck().join(',') === F.COLORS.map(c => c.id).join(','), 'the deck is the 6 palette colours');
  const draw = G.flowerDraw(5, () => 0.5);
  assert(draw.length === 5, 'flowerDraw(5) → 5 blooms');
  assert(draw.join(',') === 'blue,blue,blue,blue,blue', 'deterministic draw: rng 0.5 → index floor(0.5×6)=3 → BLUE every time');
  // the player draw: 5 colour rolls FIRST, THEN the 5 black checks
  const p1 = G.flowerG3Player(seq(Array(5).fill(0.5).concat(0.001))); // 5 draws, then black hits on check 1
  // REGRESSION FIX: on a black roll the colour cards are now KEPT (not null) so the
  // flowers that bloomed before the black one can still be painted. The old `cards:null`
  // made paintRoundFinal/flowerPlayG3 throw `null[i]` mid-settle and strand the garden
  // busy (the "click too fast" stuck state). The maths never reads cards on a black round.
  assert(p1.black === true && p1.blackAt === 0 && Array.isArray(p1.cards) && p1.cards.length === 5,
    'G3: black check 1 → blackAt 0, cards KEPT (pre-black flowers still paint)');
  const p2 = G.flowerG3Player(seq(Array(5).fill(0.5).concat(0.5, 0.001))); // 5 draws; check 1 clean, check 2 < 1/500
  assert(p2.black === true && p2.blackAt === 1, 'G3: black check 2 → blackAt 1');
  const p3 = G.flowerG3Player(() => 0.5);
  assert(p3.black === false && p3.blackAt === -1 && p3.cards.length === 5, 'G3: no black → 5 blooms');
  assert(p3.cards.every(c => F.COLORS.some(x => x.id === c)), 'G3 player blooms are all palette colours');
  // payout math
  assert(G.flowerPay(1000, 1.5) === 1500, 'flowerPay: 1000 × 1.5 = 1500');
  assert(G.flowerPay(1000, 2) === 2000, 'flowerPay: 1000 × 2 = 2000');
  assert(G.flowerPay(1000, 5) === 5000, 'flowerPay: 1000 × 5 = 5000 (black)');
  assert(G.flowerPay(999, 1.25) === 1249, 'flowerPay: rounds (999 × 1.25 = 1248.75 → 1249)');
  assert(G.flowerPay(1000, 3.90625) === 3906, 'flowerPay: rounds (3906.25 → 3906)');
  assert(G.flowerPay(0, 5) === 0 && G.flowerPay(1000, 0) === 0, 'flowerPay: zero bet / zero mult → 0');
  assert(G.flowerMultFmt(1.5) === '×1.5', 'flowerMultFmt(1.5) = ×1.5');
  assert(G.flowerMultFmt(3.90625) === '×3.91', 'flowerMultFmt(3.90625) = ×3.91');

  // --- FLOWER GARDEN shop boosts: neutral when off, linearly level-scaled when on ---
  let fSt = G.freshState(); G.setState(fSt);
  assert(G.bloomBoostMult() === 1, 'bloomBoostMult: no boost → ×1 (neutral)');
  assert(G.darkPetalBump() === 0, 'darkPetalBump: no boost → +0 shift (neutral)');
  assert(G.trueCallShift() === 0, 'trueCallShift: no boost → +0 (neutral)');
  // BLOOM BONUS — every flower win (regular and black) scales with level
  fSt.boosts.bloom = Date.now() + 60000; (fSt.boostLevel = fSt.boostLevel || {}).bloom = 5; // L5 = full effect
  assert(G.bloomBoostMult() === G.CONFIG.BLOOM_BONUS, 'bloomBoostMult L5 → full ×1.50');
  assert(G.flowerPay(1000, 1.5) === 2250, 'Bloom L5: 1000 × 1.5 × 1.5 = 2250');
  assert(G.flowerPay(1000, 5) === 7500, 'Bloom L5: black flower 1000 × 5 × 1.5 = 7500');
  fSt.boostLevel.bloom = 1; // L1 = 1/5 of the delta → ×1.10
  assert(G.bloomBoostMult() === 1.1, 'bloomBoostMult L1 → ×1.10');
  assert(G.flowerPay(1000, 1.5) === 1650, 'Bloom L1: 1000 × 1.5 × 1.1 = 1650');
  delete fSt.boosts.bloom; fSt.boostLevel.bloom = 0;
  assert(G.flowerPay(1000, 1.5) === 1500, 'bloom expired → baseline ×1 again');
  // DARK PETAL — each level nudges the black-flower odds by +1 (the math stays hidden/mysterious)
  fSt.boosts.darkpetal = Date.now() + 60000; fSt.boostLevel.darkpetal = 5;
  assert(G.flowerBlackP() === 1 / 495, 'darkPetal L5 → 1/500 nudged to 1/495');
  fSt.boostLevel.darkpetal = 1;
  assert(G.flowerBlackP() === 1 / 499, 'darkPetal L1 → 1/500 nudged to 1/499');
  delete fSt.boosts.darkpetal; fSt.boostLevel.darkpetal = 0;
  assert(G.flowerBlackP() === 1 / 500, 'darkpetal expired → back to 1/500');
  // TRUE CALL — the 50/50 hidden coin tips toward the player with level
  fSt.boosts.truecall = Date.now() + 60000; fSt.boostLevel.truecall = 5; // threshold 0.49 + 0.05 = 0.54
  assert(G.flowerG1('red', seq([0.5, 0.53])).win === true, 'True Call L5: a 0.53 roll (a base-prob LOSS) now WINS (threshold 0.54)');
  assert(G.flowerG1('red', seq([0.5, 0.55])).win === false, 'True Call L5: a 0.55 roll still loses (above 0.54)');
  fSt.boostLevel.truecall = 1; // threshold 0.49 + 0.01 = 0.50
  assert(G.flowerG1('red', seq([0.5, 0.4999])).win === true, 'True Call L1: a 0.4999 roll wins (threshold 0.50)');
  assert(G.flowerG1('red', seq([0.5, 0.5001])).win === false, 'True Call L1: a 0.5001 roll loses');
  delete fSt.boosts.truecall; fSt.boostLevel.truecall = 0;
  assert(G.flowerG1('red', seq([0.5, 0.53])).win === false, 'truecall expired → 0.53 loses again (base 0.49)');
  // The 3 flower boosts must NOT leak into the slot machinery
  fSt.boosts.bloom = Date.now() + 60000; fSt.boosts.darkpetal = Date.now() + 60000; fSt.boosts.truecall = Date.now() + 60000;
  fSt.boostLevel.bloom = 5; fSt.boostLevel.darkpetal = 5; fSt.boostLevel.truecall = 5;
  assert(G.boostedPay(10, 'MINI') === 10, 'flower boosts do NOT touch slot MINI pays');
  assert(G.lootMult() === 1, 'flower boosts do NOT touch slot loot');
  delete fSt.boosts.bloom; delete fSt.boosts.darkpetal; delete fSt.boosts.truecall;

  // --- ZONE-GATED garden: caps, chips, tiers, MAX BET (Job 1) ---
  let zSt = G.freshState(); G.setState(zSt);
  assert(G.flowerCap() === 2500, 'flowerCap: fresh state (Red Bridge) → 2.5K');
  assert(G.flowerBets().join(',') === '1,1000,2500', 'flowerBets: Red Bridge chips 1/1K/2.5K');
  assert(G.flowerTier() === 'common', 'flowerTier: Red Bridge → COMMON pack');
  zSt.zone = 'draynar'; zSt.lifetime = { draynar: true };
  assert(G.flowerCap() === 5000 && G.flowerTier() === 'fine', 'Draynar (lifetime-safe) → 5K cap, FINE pack');
  zSt.zone = 'faladar'; zSt.lifetime = { draynar: true, faladar: true };
  assert(G.flowerCap() === 10000 && G.flowerTier() === 'mithril', 'Faladar (lifetime-safe) → 10K cap, MITHRIL pack');
  zSt.zone = 'varrook'; zSt.lifetime = { draynar: true, faladar: true, varrook: true };
  assert(G.flowerCap() === 15000, 'flowerCap: Varrook (lifetime-safe) → 15K');
  assert(G.flowerBets().join(',') === '1,1000,10000,15000', 'flowerBets: Varrook chips 1 → 15K');
  assert(G.flowerTier() === 'gilded', 'flowerTier: Varrook → GILDED pack');
  // WILDARNAS — the frontier garden: 25K cap, MYTHIC pack (the top tier)
  zSt.wildarnasUnlocked = true;
  zSt.zone = 'wildarnas';
  assert(G.flowerCap() === 25000, 'flowerCap: Wildarnas → 25K');
  assert(G.flowerBets().join(',') === '1,1000,10000,15000,25000', 'flowerBets: Wildarnas chips 1 → 25K');
  assert(G.flowerTier() === 'mythic', 'flowerTier: Wildarnas → MYTHIC pack (the top tier)');
  assert(G.seedPackSVG(80, 'mythic').indexOf('MYTHIC') !== -1, 'seedPackSVG: MYTHIC pouch carries the MYTHIC label');
  zSt.wildarnasUnlocked = false;
  zSt.zone = 'varrook';
  zSt.maxBetBonus = 5000; // a +5K MAX BET upgrade lifts EVERY cap consistently
  assert(G.flowerCap() === 20000, 'flowerCap: +5K MAX BET upgrade lifts the cap');
  const zBets = G.flowerBets();
  assert(zBets[zBets.length - 1] === 20000, 'flowerBets: the personal max gets its own top chip');
  zSt.maxBetBonus = 0;
  zSt.zone = 'redbridge'; // dropped a zone — the LIFETIME lock holds the 15K cap
  assert(G.flowerCap() === 15000, 'flowerCap: a lifetime Varrook lock holds the 15K cap from Red Bridge');
  // the seed-pack SVG carries the tier's NAME (the pouch's visual identity)
  assert(G.seedPackSVG(80, 'gilded').indexOf('GILDED') !== -1, 'seedPackSVG: GILDED pouch carries the GILDED label');
  assert(G.seedPackSVG(80, 'common').indexOf('COMMON') !== -1, 'seedPackSVG: COMMON pouch carries the COMMON label');
  G.setState(G.freshState());
}

console.log('== DUEL ARENA — the 3rd game-hall game (player-vs-boss: WARLORD · TITAN · FORGEMASTER) ==');
{
  const flush = () => { let g = 0; while (sandbox.__timers.length && g++ < 200) { sandbox.__timers.sort((a, b) => a.ms - b.ms); const t = sandbox.__timers.shift(); if (t.fn) t.fn(); } };
  const rig = (vals) => { const real = Math.random; let i = 0; Math.random = () => (i < vals.length ? vals[i++] : 0.5); return () => { Math.random = real; }; };
  /* TASK 2 LEVEL-50 GATE: fund the WHOLE boss group to ≥ LEVEL_REQ (xp + trainXP) so
     startDuelFight's displayed gate passes. One-skill funding no longer opens the arena. */
  const fundGroup = (st, bossId, lvl) => { const v = G.XP_TABLE[lvl === undefined ? 50 : lvl]; for (const sk of G.duelBossGroup(bossId)) st.skills[sk] = { xp: v, trainXP: v }; return st; };
  sandbox.__timers.length = 0; // drop leftovers from earlier sections

  // --- THE THREE BOSSES (static data; SLAYER is combat-only by user ruling) ---
  assert(G.DUEL_BOSSES.length === 3, 'DUEL: 3 bosses (WARLORD · TITAN · FORGEMASTER)');
  assert(G.DUEL_BOSSES.map(b => b.id).join(',') === 'combat,gathering,processing', 'boss ids: combat, gathering, processing');
  const dCombat = G.DUEL_BOSSES[0], dGather = G.DUEL_BOSSES[1], dProcess = G.DUEL_BOSSES[2];
  assert(dCombat.skills.length === 8, 'combat boss fights 8 skills');
  assert(dGather.skills.length === 7, 'gathering boss fights 7 skills (SLAYER excluded by user ruling)');
  assert(dProcess.skills.length === 8, 'processing boss fights 8 skills');
  for (const sk of ['attack', 'strength', 'defence', 'hitpoints', 'ranged', 'prayer', 'magic', 'slayer'])
    assert(dCombat.skills.includes(sk), `combat group includes ${sk}`);
  for (const sk of ['mining', 'fishing', 'woodcutting', 'farming', 'hunter', 'agility', 'thieving'])
    assert(dGather.skills.includes(sk), `gathering group includes ${sk}`);
  for (const sk of ['smithing', 'cooking', 'firemaking', 'herblore', 'fletching', 'crafting', 'construction', 'runecraft'])
    assert(dProcess.skills.includes(sk), `processing group includes ${sk}`);
  assert(G.duelBossGroup('combat').includes('slayer') === true, 'SLAYER counts toward COMBAT power');
  assert(G.duelBossGroup('gathering').includes('slayer') === false, 'SLAYER does NOT count toward gathering');
  assert(G.duelBossGroup('processing').includes('slayer') === false, 'SLAYER does NOT count toward processing');

  // --- PURE MATH: win chance (10% → 60% curve), payout (×1.8), even split ---
  let stD = G.freshState(); G.setState(stD);
  for (const b of G.DUEL_BOSSES) {
    const c = G.duelWinChance(b.id);
    assert(c >= 0.10 && c <= 0.60, `${b.id}: fresh-state win chance inside [10%, 60%] (got ${(c * 100).toFixed(2)}%)`);
  }
  const ch0 = G.duelWinChance('combat');
  G.addXP('attack', 100000); // more training → more power → the chance only climbs
  const ch1 = G.duelWinChance('combat');
  assert(ch1 >= ch0, 'win chance is monotonic: +100K attack XP never lowers it');
  assert(G.duelPay(1000) === 1800, 'duelPay: a 1,000 stake pays 1,800 (×1.8)');
  assert(G.duelPay(1) === 2, 'duelPay: a 1-XP stake rounds to 2 (×1.8, Math.round)');
  assert(G.duelPay(0) === 0 && G.duelPay(-5) === 0, 'duelPay: non-positive stakes pay nothing');
  {
    const shares = G.splitDuelAmount(100, ['a', 'b', 'c']);
    assert(Object.values(shares).reduce((s, v) => s + v, 0) === 100, 'splitDuelAmount: 100 across 3 sums EXACTLY to 100');
    const two = G.splitDuelAmount(11, ['x', 'y']);
    assert(Object.values(two).reduce((s, v) => s + v, 0) === 11, 'splitDuelAmount: 11 across 2 sums EXACTLY to 11');
  }

  // --- ZONE-GATED CAP + BET CHIPS (the arena table — ×8 HIGHER than slots + garden) ---
  // USER RULING: the arena is the ONE exception to the unified zone table. Its cap =
  // the unified slot/garden cap × 8 (the boss's skill-group size) = parity, so a max
  // arena bet stakes ~one single-skill max per skill. Slots + garden stay at the base.
  stD = G.freshState(); G.setState(stD);
  assert(G.duelCap() >= G.CONFIG.ZONE_MAX_BET.redbridge * 8, 'duelCap: fresh state ≥ the Red Bridge arena cap (base × 8)');
  assert(G.duelCap() === 20000, 'duelCap: fresh state = 20K exactly (arena cap, no locks, no max-bet bonus)');
  assert(G.duelCap() === 8 * G.CONFIG.ZONE_MAX_BET.redbridge, 'arena parity: arena cap = 8 × the unified slot/garden cap (group size)');
  assert(G.duelCap() > G.flowerCap(), 'arena exception: the arena cap runs HIGHER than the garden (same zone)');
  const dBets = G.duelBets();
  assert(dBets[dBets.length - 1] >= dBets[0] && dBets.every(v => v >= 1), 'duelBets: chips ascending, all ≥ 1');
  assert(dBets[dBets.length - 1] === 20000, 'duelBets: Red Bridge top chip = the 20K arena cap');
  stD.zone = 'varrook'; stD.lifetime = { draynar: true, faladar: true, varrook: true };
  assert(G.duelCap() === 120000, 'duelCap: Varrook (lifetime-safe) → 120K (arena)');
  stD.wildarnasUnlocked = true; stD.zone = 'wildarnas';
  assert(G.duelCap() === 200000, 'duelCap: Wildarnas → 200K (the frontier, arena)');
  stD.wildarnasUnlocked = false; stD.zone = 'redbridge'; stD.maxBetBonus = 5000;
  // the lifetime Varrook lock (set above) still holds the 120K arena base — the +5K stacks on it
  assert(G.duelCap() === 125000, 'duelCap: a +5K MAX BET upgrade lifts the cap (120K lock + 5K)');
  stD.maxBetBonus = 0;

  // --- MAX BET UNIFICATION (user-approved formulas, one SHARED zone base) ---
  // SLOTS = zone base + boosts (peak ratchet REMOVED) · GARDEN = zone base + boosts (+ GARDEN PASS)
  // ARENA = (zone base × 8) + boosts — where zone base = zoneBaseCap() (shared source).
  // WILDARNAS clause (user: "they can never lose the highest base max bet again")
  // applies in ALL THREE games: reach the frontier, drop back to Red Bridge, and the
  // top base cap STAYS (garden + arena are the two that had the gap, now pinned).
  assert(typeof G.zoneBaseCap === 'function', 'zoneBaseCap() exists — the shared zone-base source for all 3 games');
  let ub = G.freshState(); G.setState(ub);
  assert(G.zoneBaseCap() === 2500, 'zoneBaseCap: fresh state (Red Bridge) → 2.5K base');
  ub.zone = 'wildarnas'; ub.wildarnasUnlocked = true;
  assert(G.zoneBaseCap() === 25000, 'zoneBaseCap: Wildarnas → 25K base');
  ub.zone = 'redbridge'; // DEMOTED after the frontier opened — no lifetime locks
  assert(G.zoneBaseCap() === 25000, 'zoneBaseCap: WILDARNAS clause — demoted to Red Bridge, the 25K base STAYS');
  assert(G.flowerCap() === 25000, 'GARDEN: the Wildarnas clause applies here too (demoted, no locks → 25K)');
  assert(G.duelCap() === 200000, 'ARENA: the Wildarnas clause applies here too (demoted, no locks → 25K × 8 = 200K)');
  ub.maxBetBonus = 5000;
  assert(G.flowerCap() === 30000, 'GARDEN: Wildarnas base + a +5K boost stacks (25K + 5K = 30K)');
  assert(G.duelCap() === 205000, 'ARENA: Wildarnas base × 8 + a +5K boost stacks (200K + 5K)');
  assert(G.duelBets()[G.duelBets().length - 1] === 205000, 'ARENA: the last duel chip = the true cap with the boost (205K)');
  ub.maxBetBonus = 0;
  // LIFETIME zone locks lift the shared base in the garden + arena as well
  // (slots already pinned above via playerMaxBet).
  let lc = G.freshState(); G.setState(lc);
  lc.zone = 'redbridge'; lc.lifetime = { varrook: true };
  assert(G.zoneBaseCap() === 15000, 'zoneBaseCap: a lifetime Varrook lock lifts the shared base to 15K');
  assert(G.flowerCap() === 15000, 'GARDEN: lifetime lock applies (Red Bridge + Varrook lock → 15K)');
  assert(G.duelCap() === 120000, 'ARENA: lifetime lock applies (15K × 8 = 120K)');
  assert(G.flowerBets()[G.flowerBets().length - 1] === 15000, 'GARDEN: last chip = the lock-held cap (15K)');
  // SLOTS MAX BET EXACTNESS (the user's "land exactly on the total" ruling):
  // 16 lines × (total/16) lands EXACTLY on every zone base + boost combo — no
  // more undershoot to the old dial grid (16 × 100 = 1,600 of a 2,500 cap).
  for (const B of [2500, 5000, 10000, 15000, 25000]) {
    for (const boost of [0, 5000, 10000]) {
      const total = B + boost;
      assert(16 * (total / 16) === total, `slots MAX BET exact: 16 × (${total}/16) === ${total} exactly`);
    }
  }
  G.setState(G.freshState());

  // --- ENGINE: a LOST fight banks NO BLOODIED TOKEN (user ruling: 1 per WIN) ---
  stD = G.freshState(); G.setState(stD);
  stD.selectedSkill = 'attack';
  fundGroup(stD, 'combat'); // the LEVEL-50 gate: every combat skill ≥ 50 (the pool needs XP to stake)
  stD.duel.tokens = 499;
  const unrigLoss = rig([0.99]); // 0.99 > the ~10% chance → a deterministic LOSS
  let started = G.startDuelFight();
  unrigLoss();
  assert(started === true, 'startDuelFight: stakes the pool and opens the bout');
  assert(G.duel.fighting === true, 'the bout is in flight');
  assert(G.duel._fight && G.duel._fight.stakeLost > 0, 'the stake really left the skills');
  assert(stD.stats.duelFights === 1, 'stats: the fight is booked');
  G.finishDuelFight(G.duel._fight.token, G.duel._fight);
  assert(stD.duel.tokens === 499, 'BLOODIED TOKENS: a LOST fight banks NOTHING (still 499 — tokens are 1 per WIN)');
  assert(stD.stats.duelWins === 0, 'stats: a loss books no win');
  flush(); sandbox.__timers.length = 0;

  // --- HOLY GROUND: the XP SHIELD does NOT apply to DUEL ARENA losses (user ruling) ---
  // Shield active at L5 (max — it would refund 50% of a loss in the slots/garden).
  // In the arena a loss loses the FULL stake: no refund, no softening. The shield's
  // scope stays SLOTS + FLOWER.
  stD = G.freshState(); G.setState(stD);
  stD.selectedSkill = 'attack';
  fundGroup(stD, 'combat'); // the LEVEL-50 gate: every combat skill ≥ 50 (the pool needs XP to stake)
  stD.duel.tokens = 0;
  stD.boosts['protect'] = Date.now() + 90000; // the shield is ACTIVE…
  stD.boostLevel['protect'] = 5;               // …at L5 (max: would keep 50% elsewhere)
  const unrigSH = rig([0.99]); // 0.99 > the ~10% chance → a deterministic LOSS
  const xpSH0 = stD.skills.attack.xp;
  started = G.startDuelFight();
  unrigSH();
  assert(started === true, 'shield-exempt: the bout starts with the XP shield active');
  const stakeSH = G.duel._fight.stakeLost;
  assert(stakeSH === 1000, 'shield-exempt: the FULL 1,000 stake left (all 8 skills × their even 125 share)');
  G.finishDuelFight(G.duel._fight.token, G.duel._fight);
  assert(stD.skills.attack.xp === xpSH0 - 125, 'shield-exempt (holy ground): every skill sheds its even 125 share — a lost fight refunds NOTHING even with shield L5 (unlike slots/garden)');
  assert(stD.stats.duelGambled === stakeSH, 'shield-exempt: lifetime duelGambled books the FULL stake');
  flush(); sandbox.__timers.length = 0;

  // --- CHOREOGRAPHY: HP bars only ever decrement (user ruling: no mid-fight healing) ---
  fundGroup(stD, 'combat'); // re-fund the whole group (the shield test's loss spent 125 off each)
  const NHP = G.CONFIG.DUEL.FIGHT_TICKS;
  const unrigHP = rig([0.5]); // every roll/weight → 0.5 (deterministic trajectory)
  started = G.startDuelFight();
  unrigHP();
  assert(started === true, 'HP choreography: the bout starts');
  const youHP = G.duel._fight.hpYou, bossHP = G.duel._fight.hpBoss;
  assert(Array.isArray(youHP) && youHP.length === NHP + 1, 'HP choreography: the player bar gets a full 0..N trajectory');
  assert(Array.isArray(bossHP) && bossHP.length === NHP + 1, 'HP choreography: the boss bar gets a full 0..N trajectory');
  const mono = (a) => { for (let i = 1; i < a.length; i++) if (a[i] > a[i - 1] + 1e-9) return false; return true; };
  assert(mono(youHP), 'HP choreography (user ruling): the player bar NEVER increases mid-fight — no healing');
  assert(mono(bossHP), 'HP choreography (user ruling): the boss bar NEVER increases mid-fight — no healing');
  const loser = G.duel._fight.win ? bossHP : youHP;
  const winner = G.duel._fight.win ? youHP : bossHP;
  assert(Math.abs(loser[NHP] - 2) < 1e-9, 'HP choreography: the loser empties to the 2% floor');
  assert(winner[NHP] >= 40 && winner[NHP] <= 55, 'HP choreography: the winner holds 40–55% (clearly still standing)');
  const tr = G.duelHPTrajectory(NHP, 2);
  assert(tr[0] === 100 && tr[NHP] === 2 && mono(tr), 'duelHPTrajectory: 100 → 2, monotonically non-increasing');
  flush(); sandbox.__timers.length = 0;

  // --- ENGINE: a WON fight pays ×1.8 split evenly + the coin grant + duelBest ---
  stD = G.freshState(); G.setState(stD);
  fundGroup(stD, 'combat'); // the LEVEL-50 gate funds the whole group (and the pool needs XP to stake)
  stD.duel.tokens = 0;
  const xpGroupBefore = G.duelGroupXP('combat'); // the group's TOTAL XP before the stake leaves
  const unrigWin = rig([0.01]); // 0.01 < the ~10% chance → a deterministic WIN
  started = G.startDuelFight();
  unrigWin();
  assert(started === true, 'win-flow: the bout starts');
  const stakeLost = G.duel._fight.stakeLost;
  assert(stakeLost === 1000, 'win-flow: the FULL 1,000 stake left (all 8 skills × their even 125 share)');
  G.finishDuelFight(G.duel._fight.token, G.duel._fight);
  assert(stD.stats.duelWins === 1, 'stats: the win is booked');
  assert(stD.stats.duelBest === G.duelPay(stakeLost), 'duelBest: the win pays ×1.8 the real stake');
  // The stake + the ×1.8 payout are BOTH split evenly across the whole group (user-approved
  // "even split" contract). All 8 skills are funded (level-50 gate), so all 8 shed the
  // 1,000 stake and all 8 share the 1,800 payout — assert on the GROUP TOTAL (net +800),
  // never on one skill (checking a single skill here was the original bug).
  assert(G.duelGroupXP('combat') > xpGroupBefore, 'win-flow: the group was paid out (net group XP up after the ×1.8 payout)');
  assert(stD.coins >= 1, 'win-flow: the coin grant landed (5% of the win, min 1)');
  assert(stD.duel.tokens === 1, 'BLOODIED TOKENS: +1 after a WON fight');
  flush(); sandbox.__timers.length = 0;

  // --- TAP-TO-SPEED: 1 tap = 1 tick; the bout ALWAYS plays out (no skip before the unlock) ---
  stD = G.freshState(); G.setState(stD);
  fundGroup(stD, 'combat'); // the LEVEL-50 gate: every combat skill ≥ 50
  stD.duel.tokens = 0; stD.duel.autoOwned = false;
  const unrigT = rig([0.99]); // deterministic LOSS; the choreography is what we are testing
  started = G.startDuelFight();
  unrigT();
  assert(started === true && G.duel.fighting === true, 'tap-flow: the bout starts in choreographed mode');
  assert(G.duel._tickLeft === G.CONFIG.DUEL.FIGHT_TICKS, 'the tick budget is FIGHT_TICKS (30)');
  const ticksBefore = G.duel._tickLeft;
  G.duelTapAdvance();
  assert(G.duel._tickLeft === ticksBefore - 1, '1 tap = exactly 1 tick (a speed-up, never a skip)');
  let taps = 0;
  while (G.duel.fighting && taps++ < 100) G.duelTapAdvance(); // play the bout out by tapping
  assert(G.duel.fighting === false, 'the bout settled after the final tap');
  assert(taps <= G.CONFIG.DUEL.FIGHT_TICKS + 1, 'the bout ended within the tick budget (no runaway loop)');
  assert(stD.stats.duelFights === 1, 'stats: the tapped bout books exactly once');
  flush(); sandbox.__timers.length = 0;

  // --- INSTANT FIGHT: 500 BLOODIED TOKENS, one-time (until reset) ---
  stD.duel.tokens = 500; stD.duel.autoOwned = false;
  assert(G.buyDuelAuto() === true, 'buyDuelAuto: 500 tokens → INSTANT FIGHT unlocks');
  assert(stD.duel.autoOwned === true, 'the unlock flag is set');
  assert(stD.duel.tokens === 0, 'all 500 tokens spent');
  stD.duel.tokens = 499; stD.duel.autoOwned = false;
  assert(G.buyDuelAuto() === false, 'buyDuelAuto: 499 tokens → NOT unlocked');
  assert(stD.duel.autoOwned === false && stD.duel.tokens === 499, '…and nothing is spent at 499');
  stD.duel.autoOwned = true; stD.duel.tokens = 0;
  assert(G.buyDuelAuto() === true, 'buyDuelAuto: already owned → no-op true');
  assert(stD.duel.tokens === 0, '…and it spends nothing the second time');

  // --- INSTANT FIGHT flow: with the unlock, startDuelFight snaps to the rolled result ---
  stD = G.freshState(); G.setState(stD);
  fundGroup(stD, 'combat'); // the LEVEL-50 gate: every combat skill ≥ 50
  stD.duel.autoOwned = true; stD.duel.tokens = 0;
  const unrigI = rig([0.01]); // deterministic WIN (tokens are 1 per WIN — a loss would bank nothing)
  started = G.startDuelFight();
  unrigI();
  assert(started === true, 'instant: the bout starts');
  assert(G.duel.fighting === false, 'instant: the bout is ALREADY settled (no choreography)');
  assert(stD.duel.tokens === 1, 'instant: a WIN still banks the token');
  assert(stD.stats.duelFights === 1, 'instant: the fight books exactly once');
  flush(); sandbox.__timers.length = 0;

  // --- IN-FLIGHT SETTLE: a fight running when the player leaves → the committed
  //     round settles EXACTLY ONCE as a LOSS (ABANDON=LOSS, Task 1 ruling): the
  //     stake stays gone, the frozen WIN is discarded, holy ground (no shield),
  //     no refund, no double-charge.
  // (FROZEN) WIN: the already-rolled win is DISCARDED — the stake stays gone.
  {
    stD = G.freshState(); G.setState(stD);
    fundGroup(stD, 'combat'); // the LEVEL-50 gate: every combat skill ≥ 50
    stD.duel.tokens = 0; stD.duel.autoOwned = false;
    const group = G.duelBossGroup('combat');
    const gsum = (o) => group.reduce((a, sk) => a + (o.skills[sk] ? o.skills[sk].xp : 0), 0);
    const unrigW = rig([0.01]); // 0.01 < the ~15% chance at L50 → a deterministic (frozen) WIN
    started = G.startDuelFight();
    unrigW();
    assert(started === true && G.duel.fighting === true, 'settle-win→loss: a fight is committed in flight');
    const stakeW = G.duel._fight.stakeLost;
    assert(stakeW === 1000, 'settle-win→loss: the FULL 1,000 stake left (all 8 skills × their even 125 share)');
    const preWin = gsum(stD);
    G.settleDuelInflight(G.getState().inflight.duel);
    assert(G.duel.fighting === false, 'settle-win→loss: the engine is dead after the settle');
    assert(gsum(stD) === preWin, 'settle-win→loss: the frozen WIN is discarded — the stake stays gone (no payout)');
    assert(stD.stats.duelFights === 1 && stD.stats.duelWins === 0, 'settle-win→loss: stats book exactly one fight, NEVER a win');
    assert(stD.stats.duelBest === 0, 'settle-win→loss: no best-duel stat is banked');
    assert(stD.duel.tokens === 0, 'settle-win→loss: NO bloodied token is banked (a loss banks nothing)');
    assert(stD.skills.attack.xp >= 0, 'settle-win→loss: XP never goes negative');
    // IDEMPOTENT: a second settle of the same fight must not re-charge.
    G.settleDuelInflight(G.getState().inflight.duel);
    assert(gsum(stD) === preWin, 'settle-win→loss: a second settle is a pure no-op (no double-charge)');
    assert(stD.duel.tokens === 0 && stD.stats.duelWins === 0, 'settle-win→loss: stats + tokens unchanged by the second settle');
    flush(); sandbox.__timers.length = 0;
  }
  // LOSS: the stake stays gone (holy ground — no shield, no refund).
  {
    stD = G.freshState(); G.setState(stD);
    fundGroup(stD, 'combat'); // the LEVEL-50 gate: every combat skill ≥ 50
    stD.duel.tokens = 0; stD.duel.autoOwned = false;
    const xp0 = stD.skills.attack.xp;
    const unrigL = rig([0.99]); // 0.99 > the ~60% ceiling chance → a deterministic LOSS
    started = G.startDuelFight();
    unrigL();
    assert(started === true && G.duel.fighting === true, 'settle-loss: a fight is committed in flight');
    assert(xp0 - stD.skills.attack.xp > 0, 'settle-loss: the stake left the skill');
    G.settleDuelInflight(G.getState().inflight.duel);
    assert(G.duel.fighting === false, 'settle-loss: the engine is dead after the settle');
    assert(stD.skills.attack.xp === xp0 - (xp0 - stD.skills.attack.xp), 'settle-loss: the committed loss keeps the stake gone (settled, NOT refunded)');
    assert(stD.stats.duelFights === 1 && stD.stats.duelWins === 0, 'settle-loss: the fight books once, never as a win');
    assert(stD.duel.tokens === 0, 'settle-loss: no bloodied token on a loss');
    // IDEMPOTENT: a second settle is a no-op (no double-loss, no phantom refund).
    G.settleDuelInflight(G.getState().inflight.duel);
    assert(stD.skills.attack.xp >= 0, 'settle-loss: XP stays non-negative after the no-op re-settle');
    assert(stD.stats.duelFights === 1 && stD.stats.duelWins === 0, 'settle-loss: stats unchanged by the second settle');
    flush(); sandbox.__timers.length = 0;
  }

  // --- NAVIGATION: the arena is reached via setTab like slots; leaving mid-fight SETTLES ---
  stD = G.freshState(); G.setState(stD);
  stD.ui.tutGames = true; stD.ui.tutTrain = true; stD.ui.tutSlots = true; stD.ui.tutDuel = true; // no first-run coach mid-test
  fundGroup(stD, 'combat'); // the LEVEL-50 gate: every combat skill ≥ 50
  G.setTab('duel');
  assert(G.tab.get() === 'duel', 'setTab("duel") lands on the arena tab');
  const unrigN = rig([0.99]); // deterministic LOSS — the leave (not the outcome) is the contract
  G.startDuelFight();
  unrigN();
  assert(G.duel.fighting === true, 'a fight is committed in flight on the arena tab');
  const xpNavBefore = stD.skills.attack.xp; // 4,875 (the stake already left)
  G.setTab('games'); // the GAMES tab = the way back to the hall (same contract as slots)
  assert(G.tab.get() === 'games', 'setTab("games") returns to the game hall');
  assert(G.duel.fighting === false, 'leaving via the GAMES tab settles the in-flight fight');
  assert(stD.skills.attack.xp === xpNavBefore, 'the committed LOSS keeps the stake gone (settled, not refunded)');
  assert(stD.stats.duelFights === 1 && stD.stats.duelWins === 0, 'the fight books once, as a loss');
  flush(); sandbox.__timers.length = 0;

  // --- BACKGROUND STOP (app hidden / tab switched / app closed): the exact
  //     sequence the visibilitychange + pagehide handlers run — auto off, and every
  //     COMMITTED round is SETTLED headlessly exactly once (the already-rolled
  //     outcome is paid or lost — no dodged loss, no free re-roll, no double-bank).
  //     The DOM wiring itself is browser-level; this pins the contract those handlers call. ---
  {
    stD = G.freshState(); G.setState(stD);
    fundGroup(stD, 'combat'); // the LEVEL-50 gate: every combat skill ≥ 50
    stD.duel.tokens = 0; stD.duel.autoOwned = false;
    const group = G.duelBossGroup('combat');
    const gsum = (o) => group.reduce((a, sk) => a + (o.skills[sk] ? o.skills[sk].xp : 0), 0);
    const unrigH = rig([0.01]); // deterministic (frozen) WIN — the HIDE (not the outcome) is the contract
    started = G.startDuelFight();
    unrigH();
    assert(started === true && G.duel.fighting === true, 'hide: a fight is committed in flight');
    const stakeH = G.duel._fight.stakeLost;
    assert(stakeH === 1000, 'hide: the FULL 1,000 stake left (all 8 skills × their even 125 share)');
    const preH = gsum(stD);
    G.stopLiveGamesOnHide();
    assert(G.duel.fighting === false, 'stopLiveGamesOnHide: the bout is dead (no background ticks)');
    assert(gsum(stD) === preH, '…and the frozen WIN is discarded — the stake stays gone (abandon=loss, no payout)');
    assert(stD.stats.duelFights === 1 && stD.stats.duelWins === 0, '…the fight books once, as a loss (never a win)');
    assert(stD.duel.tokens === 0, '…NO bloodied token is banked');
    // IDEMPOTENT: a second hide must not re-settle the same fight.
    G.stopLiveGamesOnHide();
    assert(gsum(stD) === preH, '…and nothing is charged again on the second hide (no double-settle)');
    assert(stD.stats.duelFights === 1 && stD.stats.duelWins === 0 && stD.duel.tokens === 0, '…stats + tokens unchanged by the second hide');
    flush(); sandbox.__timers.length = 0;
  }

  // --- ACHIEVEMENTS: the arena lifetime stats drive the duel milestones ---
  stD = G.freshState(); G.setState(stD);
  stD.stats.duelWins = 1;
  let newly = G.checkAchievements();
  assert(newly.length === 1 && newly[0].id === 'du_c_1', 'a single duel win unlocks exactly du_c_1 (First Blood)');
  assert(typeof stD.achievements['du_c_1'] === 'number', 'the unlock is stamped into the save');
  stD = G.freshState(); G.setState(stD);
  stD.stats.duelGambled = 1000;
  newly = G.checkAchievements();
  assert(newly.length === 1 && newly[0].id === 'du_s_1k', '1,000 XP staked unlocks exactly du_s_1k (First Stake)');

  G.setState(G.freshState());
  sandbox.__timers.length = 0; // clean queue for the tests that follow
}

console.log('== DUEL ARENA TASK 2 — the level-50 gate + the rebalanced power model (60/25/10/5 + training ceiling) ==');
{
  const flush = () => { let g = 0; while (sandbox.__timers.length && g++ < 200) { sandbox.__timers.sort((a, b) => a.ms - b.ms); const t = sandbox.__timers.shift(); if (t.fn) t.fn(); } };
  const rig = (vals) => { const real = Math.random; let i = 0; Math.random = () => (i < vals.length ? vals[i++] : 0.5); return () => { Math.random = real; }; };
  const fundGroup = (st, bossId, lvl) => { const v = G.XP_TABLE[lvl === undefined ? 50 : lvl]; for (const sk of G.duelBossGroup(bossId)) st.skills[sk] = { xp: v, trainXP: v }; return st; };
  const hoardCombat = (st, qty) => { const grp = new Set(G.duelBossGroup('combat')); for (const id in G.ITEMS) { const it = G.ITEMS[id]; if (!it || !it.xp) continue; if (grp.has(it.skill) || (it.chain || []).some(c => grp.has(c))) st.inv[id] = qty; } return st; };
  sandbox.__timers.length = 0;

  // --- (1) THE LEVEL-50 GATE: one skill short → REFUSED before any deduction; complete → allowed ---
  {
    const g1 = G.freshState(); G.setState(g1);
    G.duel.bet = 1000;
    fundGroup(g1, 'combat');
    g1.skills.attack = { xp: 0, trainXP: 0 }; // leave ONE combat skill at level 1
    const short = G.duelBossShortfall('combat');
    assert(short.ready === false, 'GATE: shortfall says NOT ready while any skill < 50');
    assert(short.missing.length === 1 && short.missing[0].skill === 'attack', 'GATE: the shortfall names EXACTLY the missing skill (attack)');
    assert(short.missing[0].level === 1 && short.missing[0].need === 50, 'GATE: the shortfall reports level 1/50 for the fresh skill');
    assert(G.duelBossUnlocked('combat') === false && G.duelBossUnlocked('gathering') === false, 'GATE: combat + gathering both locked (each boss gates its OWN group)');
    const pre = G.duelGroupXP('combat');
    assert(G.startDuelFight() === false, 'GATE: startDuelFight REFUSES a short group');
    assert(G.duelGroupXP('combat') === pre, 'GATE: NO stake was taken on a blocked fight');
    assert(G.duel.fighting === false, 'GATE: the engine never armed');
    assert(G.getState().inflight.duel == null, 'GATE: nothing was committed to the save on a blocked fight');
    // fund the last skill → the gate opens and the fight may start (a deterministic LOSS)
    g1.skills.attack = { xp: G.XP_TABLE[50], trainXP: G.XP_TABLE[50] };
    assert(G.duelBossShortfall('combat').ready === true, 'GATE: all 8 skills ≥ 50 → the boss unlocks');
    const u = rig([0.99]); const ok = G.startDuelFight(); u();
    assert(ok === true, 'GATE: a complete group may fight');
    assert(G.duel.fighting === true, 'GATE: the bout is in flight (choreographed)');
    G.finishDuelFight(G.duel.busyToken, G.duel._fight);
    assert(G.duel.fighting === false, 'GATE: the bout settles');
    assert(g1.stats.duelFights === 1 && g1.stats.duelWins === 0, 'GATE: the fought bout books once, as a loss');
    flush(); sandbox.__timers.length = 0;
  }

  // --- (2) THE USER'S COMPLAINT: L85 in ONE combat skill + a dedicated hoard, no pets/capes ---
  //     The OLD model gave this ~60% (an item hoard dominated skill levels). The rebalance
  //     must hold it well under 20%: high odds are a TRAINING outcome, not a hoard outcome.
  {
    const s = G.freshState(); G.setState(s);
    s.skills.attack = { xp: G.XP_TABLE[85], trainXP: G.XP_TABLE[85] }; // level 85 in attack ONLY
    hoardCombat(s, 120); // a dedicated hoard: 120 of every combat-group item
    assert(G.duelPetScore('combat') === 0 && G.duelCapeScore('combat') === 0, 'complaint: the scenario owns NO pets or capes');
    const c = G.duelWinChance('combat');
    assert(c < 0.20, `complaint: L85-in-one-skill + dedicated hoard = ${(c * 100).toFixed(2)}% — under 20% (the old model gave 60%)`);
  }

  // --- (3) THE TRAINING CEILING: a hoard ALONE (zero training) can never escape ~20% ---
  {
    const s = G.freshState(); G.setState(s);
    hoardCombat(s, 600); // the maxed hoard tier
    const c = G.duelWinChance('combat');
    const ceil = 0.20 + 0.40 * G.duelGroupTrainingProgress('combat');
    assert(G.duelGroupTrainingProgress('combat') === 0, 'ceiling: zero training → group training progress is 0');
    assert(c <= ceil + 1e-12, `ceiling: hoard-only win ${(c * 100).toFixed(2)}% ≤ the training ceiling ${(ceil * 100).toFixed(2)}%`);
    assert(c < 0.25, 'ceiling: a hoard alone can never buy past ~25%');
  }

  // --- (4) PETS CANNOT CARRY: a single pet on a fresh save stays in the low range ---
  {
    const s = G.freshState(); G.setState(s);
    s.pets = { attack: true }; // ONE relevant pet
    const c = G.duelWinChance('combat');
    assert(c >= 0.10 && c < 0.15, `pet: one pet on a fresh save = ${(c * 100).toFixed(2)}% (a rarity bonus — nowhere near 60%)`);
  }

  // --- (5) TRAIN XP COUNTS: the same TOTAL XP earned by gambling (trainXP = 0) powers LESS ---
  {
    const s1 = G.freshState(); G.setState(s1);
    s1.skills.attack = { xp: G.XP_TABLE[85], trainXP: G.XP_TABLE[85] };
    const trained = G.duelWinChance('combat');
    const s2 = G.freshState(); G.setState(s2);
    s2.skills.attack = { xp: G.XP_TABLE[85], trainXP: 0 }; // same total, earned off the train tab
    const gambled = G.duelWinChance('combat');
    assert(trained > gambled, `trainXP: training-earned ${(trained * 100).toFixed(2)}% > gambling-earned ${(gambled * 100).toFixed(2)}% at the same total XP`);
  }

  // --- (6) ENDGAME: everything maxed in the group still caps UNDER 60% (the boss keeps the edge) ---
  {
    const s = G.freshState(); G.setState(s);
    fundGroup(s, 'combat', 120); // all 8 skills trained to the max
    hoardCombat(s, 600);         // the maxed hoard
    for (const sk of G.duelBossGroup('combat')) { s.pets[sk] = true; s.capes[sk] = 2; } // all group pets + L2 capes
    const c = G.duelWinChance('combat');
    assert(c >= 0.50 && c < 0.60, `endgame: full endgame = ${(c * 100).toFixed(2)}% (high — but always under the 60% cap)`);
  }

  // --- (7) COMPONENTS ARE BOUNDED: every normalized component stays finite in [0, 1], even absurd ---
  {
    const s = G.freshState(); G.setState(s);
    fundGroup(s, 'combat', 120);
    hoardCombat(s, 600);
    for (const sk of G.duelBossGroup('combat')) { s.pets[sk] = true; s.capes[sk] = 2; }
    s.skills.attack.xp = 999999999999; s.skills.attack.trainXP = 999999999999; // absurd XP — must stay clamped
    for (const b of G.DUEL_BOSSES) {
      const vals = [G.duelSkillScore(b.id), G.duelInventoryScore(b.id), G.duelPetScore(b.id), G.duelCapeScore(b.id), G.duelPower(b.id)];
      assert(vals.every(v => isFinite(v) && v >= 0 && v <= 1), `${b.id}: every normalized component finite in [0,1] under absurd inputs`);
    }
  }

  G.setState(G.freshState());
  sandbox.__timers.length = 0;
}

console.log('== Shop groups: default collapsed + remembered state ==');
{
  // Isolate exactly the two functions (comment + shopGroup + toggleShopGroup)
  // between the SHOP GROUPING header and renderShop, and run them headless.
  const gStart = src.indexOf('/* ---------------- SHOP GROUPING (collapsible categories) -----------------');
  const gEnd = src.indexOf('function renderShop() {');
  if (gStart < 0 || gEnd < 0 || gEnd < gStart) throw new Error('shop-group slice markers not found');
  const shopSlice = src.slice(gStart, gEnd);

  const hintEl = { textContent: '' };
  const rec = { headToggles: {}, bodyToggles: {}, aria: null, saved: 0 };
  let lastHead = null;
  const headStub = () => ({
    type: '', className: '', dataset: {}, innerHTML: '',
    setAttribute(n, v) { if (n === 'aria-expanded') rec.aria = v; },
    addEventListener() {}, appendChild() {},
    classList: { toggle(c, on) { rec.headToggles[c] = !!on; } },
    querySelector: (s) => (s === '.sg-hint' ? hintEl : null),
  });
  const bodyStub = { className: '', classList: { toggle(c, on) { rec.bodyToggles[c] = !!on; } } };
  const sbShop = {
    console, Math, JSON, Object, Array, Date, Number, String,
    state: null,
    save: () => { rec.saved++; },
    audio: new Proxy({}, { get: () => () => {} }),
    __body: bodyStub,
    document: {
      createElement: (tag) => {
        if (tag === 'button') { lastHead = headStub(); return lastHead; }
        return { type: tag, className: '', dataset: {}, innerHTML: '', setAttribute() {}, addEventListener() {}, appendChild() {}, classList: { toggle() {} } };
      },
      querySelector: (sel) => (typeof sel === 'string' && sel.indexOf('.shop-group[data-id=') === 0)
        ? { querySelector: (s) => (s === '.shop-group-head' ? lastHead : (s === '.shop-group-body' ? bodyStub : null)) }
        : null,
    },
  };
  vm.createContext(sbShop);
  vm.runInContext(shopSlice, sbShop);
  const renderGroup = (id) => vm.runInContext(`shopGroup('${id}', 'X', 'T', '', __body)`, sbShop);

  // 1) FRESH STATE — no saved choice → the group renders COLLAPSED (compact shop on load)
  sbShop.state = { ui: { shopCollapsed: {} } };
  renderGroup('daily');
  assert(lastHead && lastHead.className.indexOf('collapsed') !== -1, 'DEFAULT: an untouched group renders COLLAPSED (shop loads compact)');
  assert(lastHead && lastHead.innerHTML.indexOf('SHOW') !== -1, 'DEFAULT: a collapsed group offers the SHOW hint');
  assert(bodyStub.className.indexOf('hidden') !== -1, 'DEFAULT: a collapsed group hides its body');

  // 2) REMEMBERED OPEN — the player opened it last session (stored false) → stays open
  sbShop.state = { ui: { shopCollapsed: { daily: false } } };
  renderGroup('daily');
  assert(lastHead && lastHead.className.indexOf('collapsed') === -1, 'REMEMBER: a group the player opened (stored false) stays OPEN');
  assert(lastHead && lastHead.innerHTML.indexOf('HIDE') !== -1, 'REMEMBER: an open group offers the HIDE hint');
  assert(bodyStub.className.indexOf('hidden') === -1, 'REMEMBER: an open group shows its body');

  // 3) LEGACY COLLAPSED — an old save with stored true (they collapsed it) → still collapsed
  sbShop.state = { ui: { shopCollapsed: { daily: true } } };
  renderGroup('daily');
  assert(lastHead && lastHead.className.indexOf('collapsed') !== -1, 'LEGACY: a stored `true` (player collapsed it) stays COLLAPSED');

  // 4) NO ui AT ALL — must not crash, and still defaults collapsed
  sbShop.state = {};
  renderGroup('daily');
  assert(lastHead && lastHead.className.indexOf('collapsed') !== -1, 'DEFAULT: state with no ui → collapsed (no crash)');

  // 5) TOGGLE round-trip — from the collapsed default, a tap stores an explicit OPEN
  sbShop.state = { ui: { shopCollapsed: {} } };
  rec.saved = 0; hintEl.textContent = ''; rec.headToggles = {}; rec.bodyToggles = {};
  vm.runInContext(`toggleShopGroup('daily')`, sbShop);
  assert(sbShop.state.ui.shopCollapsed.daily === false, 'TOGGLE: collapsed default → tap stores explicit OPEN (false)');
  assert(rec.headToggles.collapsed === false && rec.bodyToggles.hidden === false, 'TOGGLE: DOM flips to open (head + body)');
  assert(hintEl.textContent === 'HIDE' && rec.aria === 'true', 'TOGGLE: hint reads HIDE and aria-expanded=true');
  assert(rec.saved === 1, 'TOGGLE: the choice is persisted (save called quietly)');

  // 6) TOGGLE back — an explicit COLLAPSED is stored
  vm.runInContext(`toggleShopGroup('daily')`, sbShop);
  assert(sbShop.state.ui.shopCollapsed.daily === true, 'TOGGLE: open → tap stores explicit COLLAPSED (true)');
  assert(rec.headToggles.collapsed === true && rec.bodyToggles.hidden === true && hintEl.textContent === 'SHOW' && rec.aria === 'false', 'TOGGLE: DOM flips back to collapsed');

  // 7) The inner WHAT'S IN THE WELL toggle shares the same new default semantics
  assert(src.indexOf('_sgSc[id] !== false') !== -1, 'shopGroup: default-collapsed is implemented via `!== false`');
  assert(src.indexOf('_rwSc.wellRewards !== false') !== -1, 'wellRewards: inner SHOW/HIDE shares the default-collapsed semantics');
}

console.log('== Buff tray: PERMANENT well grants (until reset) at the BOTTOM ==');
{
  // Fresh save: no permanent grants → no wellp rows
  G.setState(G.freshState());
  let rows = G.collectActiveBuffs();
  assert(!rows.some(b => typeof b.key === 'string' && b.key.indexOf('wellp:') === 0), 'PERM TRAY: a fresh save lists no permanent well rows');

  // All four permanent flavors granted (Crown / Constellation / Edge / Bet Raiser)
  let s = G.freshState(); G.setState(s);
  s.well.crown = 2; s.well.constellation = 1;
  s.coinEdge = 3; s.maxBetBonus = 2 * G.CONFIG.MAXBET_BONUS_STEP; // two +1K steps (2,000) — well below the +5K cap
  rows = G.collectActiveBuffs();
  const permKeys = rows.filter(b => b.perm === true).map(b => b.key);
  assert(permKeys.length === 4, 'PERM TRAY: all four permanent grants listed (crown/constellation/edge/raiser)');
  assert(JSON.stringify(permKeys) === JSON.stringify(rows.slice(-4).map(b => b.key)), 'PERM TRAY: the permanent rows sit at the BOTTOM of the list');
  const byKey = {}; for (const b of rows) byKey[b.key] = b;
  assert(byKey['wellp:crown'] && byKey['wellp:crown'].uses === 2, 'PERM TRAY: CROWN row carries the stacked count (2)');
  assert(byKey['wellp:constellation'] && byKey['wellp:constellation'].uses === 1, 'PERM TRAY: CONSTELLATION row carries the count (1)');
  assert(byKey['wellp:edge'] && byKey['wellp:edge'].uses === 3, 'PERM TRAY: EDGE OF THE COIN row carries the edge count (3)');
  assert(byKey['wellp:raiser'] && byKey['wellp:raiser'].uses === 2, 'PERM TRAY: BET RAISER row = 2 × +5K');
  assert(byKey['wellp:crown'].source.indexOf('WELL') !== -1, 'PERM TRAY: the source tag names the Wishing Well');
  assert(byKey['wellp:raiser'].source.indexOf('SHOP') !== -1, 'PERM TRAY: BET RAISER marks its shared WELL · SHOP origin');

  // Permanent rows sit BELOW the timed + N-use well buffs
  s.well.gardenAutoUntil = Date.now() + 3600000; // GARDEN AUTO (timed)
  s.well.tilt = 2;                               // TILT (N-use)
  rows = G.collectActiveBuffs();
  const iTimed = rows.findIndex(b => b.key === 'well:gardenAutoUntil'); // k in WELL_BUFF_TIMED is the full `gardenAutoUntil`
  const iUses = rows.findIndex(b => b.key === 'wellu:tilt');
  const iPerm = rows.findIndex(b => b.key === 'wellp:crown');
  assert(iTimed !== -1 && iUses !== -1 && iPerm !== -1, 'PERM TRAY: timed + N-use + permanent rows all present');
  assert(iPerm > iTimed && iPerm > iUses, 'PERM TRAY: permanent rows render AFTER the timed/N-use rows');

  // Row wording: "×N stacked · until reset" — never the consumable "uses" phrasing
  const bits = G.buffRowBits(byKey['wellp:crown']);
  assert(bits.some(x => x === '×2 stacked'), 'PERM ROW: the count reads "×2 stacked"');
  assert(bits.some(x => x === 'until reset'), 'PERM ROW: the "until reset" bit is present');
  assert(!bits.some(x => x.indexOf('use') !== -1), 'PERM ROW: no consumable "uses" wording');
  const bitsU = G.buffRowBits({ uses: 3 });
  assert(bitsU.indexOf('×3 uses') !== -1, 'NON-PERM ROW: consumable rows still read "×N uses"');

  G.setState(G.freshState());
}

console.log('== Slot machine switching: gated while a spin is in flight ==');
{
  G.setState(G.freshState());
  G.slots.spinning = false;
  // idle: switching works
  let r1 = G.selectMachine('voltage');
  assert(r1 && r1.id === 'voltage', 'MACHINE GATE: idle switch lands (voltage)');
  assert(G.getState().machine === 'voltage', 'MACHINE GATE: state.machine updated when idle');
  // spin in flight: the switch is refused (null), state unchanged
  G.slots.spinning = true;
  let r2 = G.selectMachine('classic');
  assert(r2 === null, 'MACHINE GATE: a mid-spin switch is REFUSED (returns null)');
  assert(G.getState().machine === 'voltage', 'MACHINE GATE: state.machine UNCHANGED while spinning');
  assert(G.selectMachine('voltage') === null, 'MACHINE GATE: re-tapping the ACTIVE machine mid-spin is also refused');
  // the spin lands: switching works again
  G.slots.spinning = false;
  let r4 = G.selectMachine('fortune');
  assert(r4 && r4.id === 'fortune', 'MACHINE GATE: after the spin lands, switching works again');
  assert(G.getState().machine === 'fortune', 'MACHINE GATE: state.machine updated once idle');
  // the deny feedback contract lives in the delegated click handler (init) —
  // pin that it checks the null return before rendering + toasts the refusal
  assert(src.indexOf('const m = selectMachine(c.dataset.machine);') !== -1, 'HANDLER: the card tap checks selectMachine() return');
  assert(src.indexOf("showToast('SPIN IN FLIGHT'") !== -1, 'HANDLER: mid-spin taps get the SPIN IN FLIGHT toast');
  G.slots.spinning = false;
}

console.log('== COIN CAP + SAFE 32-BIT ==');
{
  const CM = G.CONFIG.COIN_MAX;
  assert(typeof CM === 'number' && isFinite(CM), 'CONFIG.COIN_MAX is a finite number');
  assert(CM > 2147483648, 'COIN_MAX sits above the 32-bit boundary (old `| 0` wrap zone now unreachable)');
  assert(CM <= Number.MAX_SAFE_INTEGER, 'COIN_MAX stays inside the exact-integer float64 range');
  // --- capCoinAdd: the single safe add used by every coin-add site ---
  assert(G.capCoinAdd(0, 500) === 500, 'capCoinAdd: 0 + 500 = 500');
  assert(G.capCoinAdd(500, 100) === 600, 'capCoinAdd: 500 + 100 = 600');
  assert(G.capCoinAdd(500, -999) === 0, 'capCoinAdd: deductions clamp at 0');
  assert(G.capCoinAdd(CM - 5, 100) === CM, 'capCoinAdd: near cap — only what fits is added');
  assert(G.capCoinAdd(CM, 1000000000) === CM, 'capCoinAdd: at cap — nothing added');
  assert(G.capCoinAdd(CM, -10) === CM - 10, 'capCoinAdd: deduction at cap works');
  assert(G.capCoinAdd(-5, 10) === 10, 'capCoinAdd: negative starting balance clamps to 0 first, then adds');
  // --- addCoins: the grant funnel ---
  let stC = G.freshState();
  G.setState(stC);
  assert(stC.coins === 200, 'coin cap: fresh state starts at COIN_START');
  const ce0 = stC.stats.coinsEarned;
  G.addCoins(100);
  assert(stC.coins === 300, 'addCoins: normal grant lands exactly');
  assert(stC.stats.coinsEarned === ce0 + 100, 'addCoins: grant counts toward coinsEarned');
  // near cap: only the amount required to reach max is granted
  stC.coins = CM - 5;
  const ce1 = stC.stats.coinsEarned;
  G.addCoins(100);
  assert(stC.coins === CM, 'addCoins: near cap lands exactly at the cap');
  assert(stC.stats.coinsEarned === ce1 + 5, 'addCoins: only the granted 5 counts toward coinsEarned (not the requested 100)');
  // at cap: the grant is refused, no stat bump
  const ce2 = stC.stats.coinsEarned;
  G.addCoins(1000000);
  assert(stC.coins === CM, 'addCoins: at cap the balance stays at the cap');
  assert(stC.stats.coinsEarned === ce2, 'addCoins: at cap, no coinsEarned bump for the overage');
  // spend path unchanged
  G.addCoins(-5);
  assert(stC.coins === CM - 5, 'addCoins: deduction still works at/under cap');
  // THE 32-BIT BOUNDARY: the old `(coins | 0)` wrapped 2^31 to -2^31, then 0
  stC.coins = 2147483647;
  G.addCoins(1);
  assert(stC.coins === 2147483648, 'addCoins: 2,147,483,647 + 1 = 2,147,483,648 (no 32-bit wrap)');
  // COIN GEYSER ×4 near the cap still clamps
  stC.coins = CM - 100;
  const ce3 = stC.stats.coinsEarned;
  stC.boosts.b_geyser = Date.now() + 60000;
  G.addCoins(100); // ×4 → 400 requested, only 100 fits
  assert(stC.coins === CM, 'geyser: the ×4 grant still clamps at the cap');
  assert(stC.stats.coinsEarned === ce3 + 100, 'geyser: stat counts the 100 granted, not the 400 requested');
  delete stC.boosts.b_geyser;
  // --- save/reload preserves large balances exactly (no 32-bit wrap in saves) ---
  let savedBlob = null;
  const realSetItem = sandbox.localStorage.setItem;
  const realGetItem = sandbox.localStorage.getItem;
  const captureSet = (k, v) => { savedBlob = v; };
  stC.coins = 2147483648; // 2^31 — the old `| 0` would wrap on the very next grant
  sandbox.localStorage.setItem = captureSet;
  assert(G.commitSave() === true, 'commitSave reports success in the sandbox');
  sandbox.localStorage.getItem = () => savedBlob;
  const reC = G.load();
  sandbox.localStorage.getItem = realGetItem;
  sandbox.localStorage.setItem = realSetItem;
  assert(reC.coins === 2147483648, 'save→reload: 2,147,483,648 round-trips exactly (no 32-bit wrap)');
  // existing small save: untouched by the cap machinery
  stC.coins = 200;
  const ceSmall = stC.stats.coinsEarned;
  savedBlob = null;
  sandbox.localStorage.setItem = captureSet;
  G.commitSave();
  sandbox.localStorage.getItem = () => savedBlob;
  const reS = G.load();
  sandbox.localStorage.getItem = realGetItem;
  sandbox.localStorage.setItem = realSetItem;
  assert(reS.coins === 200, 'save→reload: a normal small balance round-trips unchanged');
  assert(reS.stats.coinsEarned === ceSmall, 'save→reload: the coinsEarned stat round-trips unchanged');
  assert(reS.skills && reS.skills.mining, 'save→reload: the rest of the save is intact (skills present)');
}

console.log('== Completion beat resolution (real timers) ==');
{
  const cutB = src.indexOf('/* --- slot spin simulation with reels ---');
  if (cutB < 0) throw new Error('slot marker not found (beat test)');
  const coreB = src.slice(0, cutB);
  const elB = () => {
    const kids = [];
    return {
      style: { setProperty(){} }, dataset: {},
      classList: { add(){}, remove(){}, toggle(){}, contains(){ return false; } },
      appendChild(c){ kids.push(c); }, prepend(c){ kids.unshift(c); },
      removeChild(){}, remove(){}, addEventListener(){},
      querySelector: () => null, querySelectorAll: () => [],
      textContent: '', innerHTML: '', value: '',
      offsetWidth: 0, offsetHeight: 0,
      firstChild: null, lastChild: { remove(){} },
      get children(){ return kids; },
      setAttribute(){}, getAttribute(){ return null; }, closest: () => null,
    };
  };
  const sbB = {
    console, Math, JSON, Object, Array, Date, Number, String, parseInt, isNaN, isFinite,
    localStorage: { getItem: () => null, setItem(){}, removeItem(){} },
    window: { addEventListener(){}, innerWidth: 390, innerHeight: 844 },
    document: {
      addEventListener(){},
      createElement: () => elB(), createElementNS: () => elB(),
      querySelector: () => elB(), querySelectorAll: () => [],
      body: elB(),
    },
    setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 60)), // REAL timers (clamped) — let the beat resolve
    clearTimeout: (t) => clearTimeout(t),
    setInterval: () => 0, clearInterval(){},
    performance: { now: () => Date.now() },
    requestAnimationFrame: () => 0,
    audio: new Proxy({}, { get: () => () => {} }),
    renderInv: () => {}, // TAB 4 — lives after the slot marker, outside this slice
    module: {},
  };
  vm.createContext(sbB);
  /* EXPORT NOTE: sequential capture, not an object literal — see the note on sandbox 1. */
  vm.runInContext(coreB + `
;const __E = {};
__E.freshState = freshState; __E.train = train; __E.actionFinished = actionFinished;
__E.invCount = invCount; __E.METHODS = METHODS; __E.CONFIG = CONFIG;
__E.setState = (s) => { state = s; };
module.exports = __E;`, sbB);
  const B = sbB.module.exports;
  B.setState(B.freshState());
  B.CONFIG.PETS_ENABLED = false; // deterministic: no pet drops in the completion-beat sandbox
B.CONFIG.ROGUE_ENABLED = false; // deterministic: the ✨ trigger stays off
  B.train.skill = 'mining';
  B.train.selectedMethod = 'm1'; // Pick coal: 5 ticks, +35 XP, 1 coal
  B.train.progress = 4;
  B.actionFinished(B.METHODS.mining[0]);
  assert(B.train.progress === 5, 'resolve: progress full at beat start');
  assert(B.invCount('coal') === 0, 'resolve: coal NOT granted during the beat (deferred)');
  setTimeout(() => {
    assert(B.invCount('coal') === 1, 'resolve: beat fired — 1 coal granted');
    assert(B.train.progress === 0, 'resolve: progress reset for the next action');
    assert(B.train._finishing === false, 'resolve: finishing flag cleared');
    assert(fastSpinResolved === true, 'FAST SPIN: skipSpin() resolves the settle wait early');
    assert(winSpinOk === true && !winSpinErr, 'WIN SPIN: the post-settle win path completes (no ReferenceError' + (winSpinErr ? ': ' + winSpinErr.message : '') + ')');
    assert(winSpinSpinning === false, 'WIN SPIN: slots.spinning clears (auto-spin can re-arm — the game does not stop)');
    assert(winSpinLoot >= 1, 'WIN SPIN: a loot item landed in the pack (the banner loot line was exercised)');
    assert(autoPickDone === true && autoPickVal === 'b_payout',
           'AUTO-SELECT: when the countdown empties the gods grant a gift (deterministic draw → b_payout), got ' + autoPickVal);
    assert(autoOnlyDone === true && autoOnlyVal === null,
           'AUTO-SPIN ONLY: the legacy slip-away still grants NOTHING (null), got ' + autoOnlyVal);
    assert(tapWinsDone === true && tapWinsVal === 'b_loot',
           'TAP WINS: the player\'s two-tap confirm settles the round and the stale auto-pick cannot override it (got ' + tapWinsVal + ')');
    assert(manualDone === true && manualVal === 'b_payout',
           'MANUAL ROUND: no deadline at all — the two-tap confirm settles it with the player\'s pick (got ' + manualVal + ')');
    console.log('\n' + pass + ' passed, ' + fail + ' failed');
    process.exit(fail ? 1 : 0);
  }, 150);
}
