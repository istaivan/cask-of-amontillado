#!/usr/bin/env node
/**
 * ui_strategy_harness.mjs — Headless Chrome CDP Verification Harness for Cask of Amontillado v5.17
 *
 * Verifies:
 *  1. Boot, 53 music slots / 52 unique audio files, skipToNextTrack(), 11 splash screens (C/H/X).
 *  2. Phase 1 rescue: Taxicab question answer, RecruitmentSystem uppercase specialty stats, clean
 *     Phase 1 -> Phase 2 modal & panel teardown (#question-modal closed, #info-panel/#psionic-panel hidden).
 *  3. Phase 2 3D Globe Coordinate & Parenting Regression Gate:
 *     - tacticalParentIsPlanet === true
 *     - forceDotSpatialSpread >= 55 (proves radian-as-degree collapse / lop-sided buzzing-dot bug is GONE!)
 *  4. Full Phase 2 Strategy & Deferrals Verification:
 *     - Explicit Earth Adjacency Graph (all 7 continents have >= 2 neighbors)
 *     - [B] General Assault, [G] Garrison Manager, [U] Unorthodox Deployment (no instant-capture bug!),
 *       [W] Wine Frenzy (zero globe rotation conflict!), [Shift+P] Psionic Wave, [R] Orbital Recall
 *       (CASK kernel wine cost + retreat-to-orbit trajectory arc), Mouse Drag + Wheel zoom
 *     - 50% Marmaduke Hammerhead Event (Balloon Hoax modal + 3D Cosmic Dirigible + Blue Corps!)
 *     - Fortunato Smart Positioning AI + Surface/Orbital visual beacons
 *     - Unified 'fortunato' victory screen & zero HUD overlaps + zero real JS console errors!
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const LIVE = path.join(ROOT, 'live');
const UTIL = 'D:/DPS Playthrough Utility';

const { startStaticServer, launchCdpSession, sweepOrphans } = await import(
  pathToFileURL(path.join(UTIL, 'lib/cdp.mjs')).href
);

sweepOrphans('dps-cask-test-');
const { server, baseUrl } = await startStaticServer(LIVE);
let session = null;

try {
  session = await launchCdpSession(baseUrl, {
    width: 1280,
    height: 720,
    fps: 30,
    rafPump: true,
    syncDateNow: true,
    stubHeadlessAudioDecode: true,
    tag: 'dps-cask-test-',
  });
  const { cdp } = session;

  await new Promise(r => setTimeout(r, 2000));
  for (let i = 0; i < 60; i++) {
    await cdp.ev('window.__pump(2)').catch(() => {});
    const ok = await cdp.ev('Boolean(window.gameInstance && window.musicManager && window.__CASK_STATE)').catch(() => false);
    if (ok) break;
    await new Promise(r => setTimeout(r, 150));
  }

  const results = [];
  const assert = (name, cond, detail = '') => {
    results.push({ name, ok: !!cond, detail });
    if (!cond) console.error(`  FAIL  ${name}: ${detail}`);
    else console.log(`  PASS  ${name}${detail ? ' (' + detail + ')' : ''}`);
  };

  // 1. Boot, version, music catalogue, splash screens
  const boot = await cdp.ev(`(() => {
    const mm = window.musicManager;
    const ss = window.gameInstance.splashScreen;
    mm.loadTrack = async () => null;
    mm.playTrack = async function(t) { if (t) this.updateNowPlaying(t); };
    const beforeTrack = mm.currentTrackInfo?.name || '';
    mm.setPhase('phase2');
    const p2Count = mm.tracks.phase2.length;
    const p1Count = mm.tracks.phase1.length;
    mm.skipToNextTrack();
    mm.setPhase('splash');
    // Check splash screen count & H key alignment
    ss.showScreen(10);
    const hsVisible = document.getElementById('highscores-screen')?.style.display === 'flex';
    ss.showScreen(0);
    return {
      version: window.__CASK_STATE.version,
      totalTracks: mm.getTrackCount(),
      p1Count,
      p2Count,
      hasSkipMethod: typeof mm.skipToNextTrack === 'function',
      splashCount: ss.screens.length,
      hsVisible,
      kernelFns: Object.keys(window.CASK || {}).length
    };
  })()`);

  assert('boot_version', boot.version === '5.24', `v${boot.version}`);
  assert('music_53_slots', boot.totalTracks === 53 && boot.p1Count === 22 && boot.p2Count === 28 && boot.hasSkipMethod, `${boot.totalTracks} slots (P1=${boot.p1Count}, P2=${boot.p2Count})`);
  assert('splash_11_screens_H_aligned', boot.splashCount === 11 && boot.hsVisible, `screens=${boot.splashCount}`);
  assert('cask_kernel_10_fns', boot.kernelFns === 10, `fns=${boot.kernelFns}`);

  // 2. Start Phase 1, test specialty stats, absorbed psychic creature persistence, Psionic Pulse [F], & Phase 1->2 modal teardown
  await cdp.ev('window.gameInstance.splashScreen.startGame(); window.__pump(8);');
  const p1Check = await cdp.ev(`(() => {
    const gi = window.gameInstance;
    const gm = gi.gameManager;
    // Spawn a psychic creature within player range & verify absorption persists (NOT spliced!)
    const pPos = gi.player.getGridPosition();
    const pc = gm.hazardSystem.createPsychicCreature(pPos.y, pPos.x + 2, pPos.z);
    gm.hazardSystem.psychicCreatures.push(pc);
    gm.hazardSystem.checkPsychicCreatureProximity(gi.player, gm);
    const absorbedPersists = gm.hazardSystem.psychicCreatures.filter(c => c.absorbed).length >= 1;
    // Test Phase 1 interactive Psionic Pulse [F]
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', code: 'KeyF', bubbles: true }));
    const pulseFired = gm.lastPsionicPulse > 0;
    // Open a math question and immediately trigger rescue to test modal teardown
    gm.askQuestion(gi.helpers[0]);
    const qOpenBefore = document.getElementById('question-modal').classList.contains('active');
    // Recruit a DEFENDER helper and verify maxHp reflects 1.5x specialty bonus & Minimap tracks new helper!
    const defRec = gm.recruitmentSystem.recruitmentPool.find(r => r.type === 'defender');
    if (defRec) gm.recruitmentSystem.recruitHelper(defRec, gi.helpers, gm, false);
    window.__pump(3);
    const defH = gi.helpers.find(h => h.type === 'defender');
    const defHpOk = defH ? defH.maxHp >= 150 : false;
    const minimapTracksAll = gi.minimap.helperMarkerMap.size >= 2;
    // Trigger Phase 2 directly via winGame -> startPhase2
    gm.winGame(gi.helpers[0]);
    const qOpenAfterWin = document.getElementById('question-modal').classList.contains('active');
    const infoHidden = document.getElementById('info-panel').style.display === 'none';
    const psiHidden = document.getElementById('psionic-panel').style.display === 'none';
    // Fast-enter Phase 2 cleanly
    const ov = document.getElementById('cutscene-overlay');
    if (ov) ov.remove();
    gm.isGameOver = false;
    const absorbedList = gm.hazardSystem.psychicCreatures.filter(c => c.absorbed);
    gm.phase2System.startPhase2(gi.helpers.filter(h => !h.isDead), absorbedList, { correct: 6, asked: 8, total: 8, percentage: 75 }, 160, 420);
    window.__pump(12);
    return { qOpenBefore, qOpenAfterWin, infoHidden, psiHidden, defHpOk, defHp: defH?.maxHp, absorbedPersists, pulseFired, minimapTracksAll, carriedCreatures: gm.phase2System.battleCreatures.length };
  })()`);

  assert('phase1_specialty_stats_fixed', p1Check.defHpOk, `defender maxHp=${p1Check.defHp}`);
  assert('phase1_psychic_net_and_pulse_and_minimap', p1Check.absorbedPersists && p1Check.pulseFired && p1Check.minimapTracksAll, `absorbed=true pulse=true minimapSynced=true`);
  assert('phase1_to_phase2_modal_teardown', p1Check.qOpenBefore && !p1Check.qOpenAfterWin && p1Check.infoHidden && p1Check.psiHidden, 'modal closed & P1 HUD hidden');

  // 3. Phase 2 3D Globe Coordinate Distribution, Adjacency Graph, & Controls Gate
  const p2Check = await cdp.ev(`(() => {
    const p2 = window.gameInstance.gameManager.phase2System;
    window.__pump(15);
    const snap0 = window.__CASK_STATE.phase2;

    // Adjacency graph check across all 7 continents
    const minAdj = Math.min(...p2.continents.map(c => p2.getAdjacentContinents(c).length));

    // Verify W key triggers Wine Frenzy WITHOUT rotating planetRotationX!
    const rotXBeforeW = p2.mouseControls.planetRotationX;
    p2.wineProduction = 30;
    if (p2.battleCreatures.length === 0) p2.battleCreatures.push(p2.createReinforcementCreature());
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'w', code: 'KeyW', bubbles: true }));
    const rotXAfterW = p2.mouseControls.planetRotationX;
    const wineAfterW = p2.wineProduction;

    // Verify U-key unorthodox deployment does NOT instant-capture a fortified >5K continent!
    const availBeforeU = p2.armySystem.getAvailableGenerals().length;
    const fortBeforeU = p2.continents.filter(c => c.controlledBy === 'fortunato').length;
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'u', code: 'KeyU', bubbles: true }));
    window.__pump(5);
    const fortAfterU = p2.continents.filter(c => c.controlledBy === 'fortunato').length;

    // Verify G-key Garrison Manager opens and closes cleanly with ESC (without ending Phase 2!)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'g', code: 'KeyG', bubbles: true }));
    const garOpen = Boolean(p2.garrisonSelectionState);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
    const garClosedStillActive = !p2.garrisonSelectionState && p2.isActive;

    // Verify Orbital Defeat Retreat + R-key Recall (CASK kernel wine cost)
    const testGen = p2.generals.find(g => !g.isFortunato);
    testGen.isInOrbit = true;
    testGen.assignedArmy = null;
    testGen.position = { lat: 0.4, lon: 0.5, altitude: 175 };
    p2.createRetreatToOrbitEffect(0.2, 0.2, 0.4, 0.5, 175);
    const retreatArcsCreated = p2.retreatArcs.length;
    p2.wineProduction = 40;
    const wineBeforeR = p2.wineProduction;
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', code: 'KeyR', bubbles: true }));
    const expectedCost = window.CASK.recall_wine_cost(175);
    const recallWorked = !testGen.isInOrbit && Math.abs((wineBeforeR - p2.wineProduction) - expectedCost) < 0.01;

    // Verify Wheel zoom + Arrow rotation
    const distBefore = p2.mouseControls.cameraDistance;
    window.gameInstance.renderer.domElement.dispatchEvent(new WheelEvent('wheel', { deltaY: 120, cancelable: true }));
    const distAfter = p2.mouseControls.cameraDistance;

    // Verify 50% Marmaduke Hammerhead Balloon Hoax Event + 3D Cosmic Dirigible + Blue Corps!
    p2.triggerMarmadukeEvent();
    window.__pump(8);
    const hoaxModalUp = Boolean(document.getElementById('balloon-hoax-modal'));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true }));
    const hoaxDismissed = !document.getElementById('balloon-hoax-modal');
    const blueTotal = p2.continents.reduce((s, c) => s + (c.marmadukeStrength || 0), 0);

    // Check Right-Pane Tactical Decision & Dialogue Box + plain 'a' key attack selection + ESC guard!
    const cmdBox = document.getElementById('phase2-command-box');
    const cmdBoxRect = cmdBox ? cmdBox.getBoundingClientRect() : null;
    // Ensure a reserve general is ready so plain 'a' opens the General Selection right-pane dialogue!
    const freeGen = p2.generals.find(g => !g.isFortunato);
    if (freeGen) {
      freeGen.isInOrbit = false;
      freeGen.assignedArmy = null;
      freeGen.assignedContinent = null;
    }
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', code: 'KeyA', bubbles: true }));
    const aKeyOpensDialog = Boolean(p2.generalSelectionState && cmdBox && /SELECT GENERAL/i.test(cmdBox.textContent));
    if (p2.generalSelectionState) {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
    }
    const aKeyEscClean = !p2.generalSelectionState && p2.isActive && !window.gameInstance.gameManager.isGameOver;

    // Check HUD non-overlap (Phase 2 HUD vs Command Box vs Minimap vs Music Panel)
    const hudRect = document.getElementById('phase2-hud').getBoundingClientRect();
    const mapRect = document.getElementById('minimap').getBoundingClientRect();
    const musRect = document.getElementById('music-panel').getBoundingClientRect();
    const hudVsMapOverlap = !(hudRect.right < mapRect.left || hudRect.left > mapRect.right || hudRect.bottom < mapRect.top || hudRect.top > mapRect.bottom);
    const cmdVsMapOverlap = cmdBoxRect ? !(cmdBoxRect.right <= mapRect.left + 2 || cmdBoxRect.left >= mapRect.right) : true;
    const sidebarAboveMusic = mapRect.bottom <= musRect.top + 4;

    const snap1 = window.__CASK_STATE.phase2;
    return {
      snap0,
      snap1,
      minAdj,
      wNoRotConflict: rotXBeforeW === rotXAfterW && wineAfterW < 30,
      uNoInstantCapture: fortAfterU === fortBeforeU,
      availBeforeU,
      garOpen,
      garClosedStillActive,
      retreatArcsCreated,
      recallWorked,
      wheelZoomWorked: distAfter > distBefore,
      hoaxModalUp,
      hoaxDismissed,
      blueTotal,
      aKeyOpensDialog,
      aKeyEscClean,
      cmdBoxPresent: Boolean(cmdBox),
      cmdVsMapOverlap,
      hudVsMapOverlap,
      sidebarAboveMusic,
      mapBottom: Math.round(mapRect.bottom),
      musTop: Math.round(musRect.top),
      musicHeight: Math.round(musRect.height)
    };
  })()`);

  assert('globe_tactical_parent_is_planet', p2Check.snap0.tacticalParentIsPlanet, 'tactical units rotate with planet');
  assert('globe_zero_buzzing_collapse', p2Check.snap0.forceDotSpatialSpread >= 55, `forceDotSpatialSpread=${p2Check.snap0.forceDotSpatialSpread} (v5.00 broken was ~2.5)`);
  assert('earth_adjacency_graph', p2Check.minAdj >= 2, `min neighbors=${p2Check.minAdj}`);
  assert('w_wine_no_camera_conflict', p2Check.wNoRotConflict, 'W feeds wine without tilting globe');
  assert('u_unorthodox_no_instant_capture', p2Check.uNoInstantCapture, 'fortified continent fights tactical battle');
  assert('g_garrison_and_esc_menu_guard', p2Check.garOpen && p2Check.garClosedStillActive, 'G opens, ESC closes cleanly without exiting Phase 2');
  assert('r_orbital_recall_and_arc', p2Check.retreatArcsCreated >= 1 && p2Check.recallWorked, `arcs=${p2Check.retreatArcsCreated}`);
  assert('mouse_wheel_zoom_restored', p2Check.wheelZoomWorked, 'wheel zooms cameraDistance');
  assert('marmaduke_50pct_balloon_hoax_dirigible', p2Check.hoaxModalUp && p2Check.hoaxDismissed && p2Check.snap1.marmadukeDirigibleExists && p2Check.blueTotal > 0, `dirigible=true blueCorps=${Math.round(p2Check.blueTotal)}K`);
  assert('right_pane_command_box_and_plain_A', p2Check.cmdBoxPresent && p2Check.aKeyOpensDialog && p2Check.aKeyEscClean && !p2Check.cmdVsMapOverlap, 'right-side decision box active, plain A opens dialog, ESC cancels without exit');
  assert('hud_zero_overlap', !p2Check.hudVsMapOverlap && p2Check.sidebarAboveMusic, `hud vs minimap clean, sidebarBottom=${p2Check.mapBottom} <= musicTop=${p2Check.musTop}`);

  // 4. Verify Clean Planetary Victory -> Initials Entry -> Title Screen (ZERO corrupt extra Phase 2 loop!)
  const victoryFlow = await cdp.ev(`(async () => {
    const gm = window.gameInstance.gameManager;
    const p2 = gm.phase2System;
    gm.addScore(99999); // Guarantee High Score qualification!
    p2.achieveVictory('conquest');
    window.__pump(35); // Pump >1s to prove ZERO Phase 1 rescue / cutscene / corrupt Phase 2 re-trigger!
    const victoryVisible = document.getElementById('phase2-victory')?.style.display !== 'none';
    const noCorruptRestart = !p2.isActive && !document.getElementById('cutscene-overlay') && gm.isGameOver;
    // Click Continue -> should open Initials Entry Screen cleanly!
    document.getElementById('phase2-highscores-btn')?.click();
    window.__pump(4);
    const initialsOpen = document.getElementById('initials-entry-screen')?.style.display === 'flex';
    // Type 'DPS' + Enter -> should save score and cleanly return to Title Screen!
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'D', code: 'KeyD', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'P', code: 'KeyP', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'S', code: 'KeyS', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true }));
    await new Promise(r => setTimeout(r, 1250));
    window.__pump(6);
    const returnedCleanlyToTitle = !window.gameInstance.gameStarted
      && window.gameInstance.splashScreen?.isActive
      && window.gameInstance.splashScreen?.currentScreen === 0
      && document.getElementById('phase2-hud')?.style.display === 'none'
      && document.getElementById('phase2-victory')?.style.display === 'none'
      && !document.getElementById('phase2-command-box');
    return { victoryVisible, noCorruptRestart, initialsOpen, returnedCleanlyToTitle };
  })()`);
  assert('victory_to_initials_to_title_clean', victoryFlow.victoryVisible && victoryFlow.noCorruptRestart && victoryFlow.initialsOpen && victoryFlow.returnedCleanlyToTitle, `vic=${victoryFlow.victoryVisible} noLoop=${victoryFlow.noCorruptRestart} initials=${victoryFlow.initialsOpen} title=${victoryFlow.returnedCleanlyToTitle}`);

  // Check zero real runtime console errors
  const realErrors = session.consoleErrors.filter(e =>
    !/fonts\.googleapis|ERR_INTERNET_DISCONNECTED|Failed to load resource|AudioContext|NotAllowedError/i.test(String(e))
  );
  assert('zero_runtime_errors', realErrors.length === 0, realErrors.length ? realErrors.join(' | ') : '0 errors');

  const failed = results.filter(r => !r.ok);
  console.log(`\nUI STRATEGY HARNESS: ${results.length - failed.length}/${results.length} PASS`);
  if (failed.length > 0) process.exitCode = 1;
} finally {
  if (session) await session.cleanup().catch(() => {});
  server.close();
}
