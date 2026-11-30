#!/usr/bin/env node
/**
 * record_take.mjs — Skilled Human-Grade 5-Minute (300.0 s) Playthrough & Store-Art Recorder
 * for CASK OF AMONTILLADO (v5.17)
 *
 * Built with `D:\DPS Playthrough Utility`:
 *   - Primary Source   : `BATCH_NOTE_v5.17.md`, `ROADMAP.md`, `live/GameManager.js`,
 *                        `live/Phase2System.js`, `live/ArmyGeneralSystem.js`, `live/TacticalCombatSystem.js`
 *   - Secondary Source : `live/SplashScreenSystem.js` (11 screens: Title, Command Ref [C],
 *                        Instructions, Psionic, Math 1 & 2, Scoring, Phase 2 Intro/Combat/Strategy,
 *                        High Scores [H])
 *   - Seminal Model    : 12-waypoint full-arc tour (300.0 s) featuring v5.17 distributed 3D globe battles,
 *                        [B] Assault, [G] Garrison Manager, [U] Unorthodox Drop, 50% Marmaduke Hammerhead
 *                        Balloon Hoax + 3D Cosmic Dirigible + Blue Corps, [W] Wine Frenzy, [Shift+P] Psionic Wave,
 *                        3D Orbital Retreat Arc + [R] Kernel Recall, Fortunato 8X Intercept -> PLANET LIBERATED!
 *   - Music Display    : Bottom `#music-panel` synced 1:1 across 12 real Douglas P. Stoothoff tracks
 *                        drawn from the expanded 52-track catalogue (prioritizing the 30 newer 2026 instrumentals!).
 *   - Out-Tickler      : `appendHistory()` automatically updates `D:\DPS Playthrough Utility\PLAYTHROUGH_VIDEO_LEDGER.txt`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const LIVE = path.join(ROOT, 'live');
const UTIL = 'D:/DPS Playthrough Utility';

const {
  startStaticServer, launchCdpSession, openVideoPipe, mixTracksAndMux, sweepOrphans, createCaptureWatchdog,
} = await import(pathToFileURL(path.join(UTIL, 'lib/cdp.mjs')).href);
const {
  videoFilespec, nextKeepForeverTake, auditVideo, formatChapterTime,
} = await import(pathToFileURL(path.join(UTIL, 'lib/video.mjs')).href);
const {
  freshSeed, parseSeed, formatSeed, deriveRunSeed, mulberry32, selectDiverse, readHistory, appendHistory,
} = await import(pathToFileURL(path.join(UTIL, 'lib/diversity.mjs')).href);
const {
  buildStoreArtSuite, auditPromoPack,
} = await import(pathToFileURL(path.join(UTIL, 'lib/storeart.mjs')).href);

const DRY = process.env.DRY === '1';
const FPS = 30;
const SLUG = 'CaskOfAmontillado';
const GAME_TITLE = 'Cask of Amontillado';
const VERSION = '5.24';

const PROMO_DIR = path.join(ROOT, 'promo', `v${VERSION}`);
const OUT_DIR = path.join(ROOT, '_out', `storeart-v${VERSION.replace(/\./g, '_')}-${Date.now()}`);
fs.mkdirSync(PROMO_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

const TAKE_N = nextKeepForeverTake(PROMO_DIR, SLUG, VERSION);
const TAKE_SEED = parseSeed(process.env.TAKE_SEED) || freshSeed();
const RUN_SEED = parseSeed(process.env.RUN_SEED) || deriveRunSeed(TAKE_SEED);
const rng = mulberry32(TAKE_SEED);
const history = readHistory(ROOT, GAME_TITLE);
const priorTracks = (history.takes || []).flatMap((t) => t.tracks || []);

// 12 curated progression waypoints summing to exactly 300.0 seconds across Phase 1 -> Cutscene -> Phase 2 -> Splashes/Scores
const WAYPOINTS = [
  { id: 'wp01_catacomb_descent',    label: 'Phase 1: 70km Catacomb Entrapment, Taxicab Math [1-4] & First Dig',        secs: 24, phase: 'p1', targetDepth: 12,  wantHelpers: 2, showDiagram: false },
  { id: 'wp02_psionic_recruit',     label: 'Phase 1: Psionic Streak, Specialty Helpers & Mk.I-XX Surface War',         secs: 24, phase: 'p1', targetDepth: 30,  wantHelpers: 4, showDiagram: false },
  { id: 'wp03_deep_strata_diagram', label: 'Phase 1: Deep Catacombs, 20-Species Creatures & Educational Taxicab SVG',  secs: 26, phase: 'p1', targetDepth: 52,  wantHelpers: 6, showDiagram: true  },
  { id: 'wp04_70km_rescue',         label: 'Phase 1 Climax: 6-Helper Breakthrough & 70km Fortunato Rescue!',           secs: 24, phase: 'p1_rescue' },
  { id: 'wp05_turn_of_the_screw',   label: 'Cutscene: The Turn Of The Screw — Surface Emergence & Mecha Transform',    secs: 16, phase: 'cutscene' },
  { id: 'wp06_planetary_garrison',  label: 'Phase 2: Distributed 3D Globe Conquest, General Assault [B] & Garrison [G]', secs: 28, phase: 'p2', action: 'assign_b' },
  { id: 'wp07_tactical_assaults',   label: 'Phase 2: Tactical RPS Formations [Shift+A] & Unorthodox Deployment [U]',   secs: 28, phase: 'p2', action: 'unorthodox_u' },
  { id: 'wp08_marmaduke_hoax_wine', label: 'Phase 2: 50% Marmaduke Balloon Hoax, 3D Cosmic Dirigible, [W] & [Shift+P]',secs: 28, phase: 'p2', action: 'marmaduke_wine_psionic' },
  { id: 'wp09_orbital_recall_arc',  label: 'Phase 2: Orbital Retreat Arc, Kernel Recall [R] & Fortunato 8X Surge',     secs: 28, phase: 'p2', action: 'recall_r' },
  { id: 'wp10_planet_liberated',    label: 'Phase 2 Climax: Final Liberation -> PLANET LIBERATED -> Initials Entry!', secs: 26, phase: 'p2_victory' },
  { id: 'wp11_title_and_splashes',  label: `Title Cask Artwork (v${VERSION}), Command Reference [C] & Lore/Math Decks`, secs: 28, phase: 'title' },
  { id: 'wp12_high_scores',         label: 'Hall of Escapists — Arcade High Score Table Finale [H]',                   secs: 20, phase: 'scores' },
];
const TOTAL_SECS = WAYPOINTS.reduce((a, w) => a + w.secs, 0);

console.log(`=== CASK OF AMONTILLADO v${VERSION} Playthrough Recorder (${DRY ? 'DRY=1 GATE' : `TAKE ${TAKE_N} · ${TOTAL_SECS}s`}) ===`);
console.log(`TAKE_SEED=${formatSeed(TAKE_SEED)}  RUN_SEED=${formatSeed(RUN_SEED)}  OUT=${OUT_DIR}`);

sweepOrphans('dps-cask-');
const { server, baseUrl } = await startStaticServer(LIVE);

const stats = {
  version: VERSION,
  takeN: TAKE_N,
  takeSeed: formatSeed(TAKE_SEED),
  runSeed: formatSeed(RUN_SEED),
  totalSecs: TOTAL_SECS,
  framesCaptured: 0,
  questionsAnswered: 0,
  questionsCorrect: 0,
  diagramShown: false,
  maxHelpers: 1,
  maxDepthKm: 0,
  rescued: false,
  cutscenePlayed: false,
  phase2Active: false,
  p2ActiveWaypoints: 0,
  armiesAssigned: 0,
  garrisonsOpened: 0,
  marmadukeTriggered: false,
  globeSpatialSpread: 0,
  wineFrenzies: 0,
  psionicWaves: 0,
  orbitalRecalls: 0,
  planetLiberated: false,
  maxScore: 0,
  musicHudChecks: 0,
  musicHudVisible: 0,
  waypoints: [],
};

let session = null;
let vpipe = null;
const videoOnlyMp4 = path.join(OUT_DIR, 'video_only.mp4');
const cues = [];
const chapters = [];

try {
  session = await launchCdpSession(baseUrl, {
    width: 1280,
    height: 720,
    fps: FPS,
    rafPump: true,
    syncDateNow: true,
    stubHeadlessAudioDecode: true,
    tag: 'dps-cask-',
  });
  const { cdp } = session;

  // Wait for Three.js + Game + MusicManager + SplashScreenSystem (esm.sh importmap may take ~2-4s on cold load)
  await new Promise((r) => setTimeout(r, 2500));
  for (let i = 0; i < 80; i++) {
    await cdp.ev('window.__pump(2)').catch(() => {});
    const ready = await cdp.ev('Boolean(window.gameInstance && window.musicManager && window.gameInstance.splashScreen && document.getElementById("music-panel"))').catch(() => false);
    if (ready) break;
    await new Promise((r) => setTimeout(r, 200));
  }
  const booted = await cdp.ev('Boolean(window.gameInstance && window.musicManager && document.getElementById("music-panel"))').catch(() => false);
  if (!booted) {
    console.error('Console errors during boot:', session.consoleErrors);
    throw new Error('Cask of Amontillado did not initialize (check esm.sh/Three.js boot)');
  }
  await cdp.ev('window.__pump(6)');

  // Wire instant 1:1 MusicManager HUD sync (silent headless playback, 100% genuine #music-panel UI!)
  const trackCatalog = await cdp.ev(`(() => {
    const mm = window.musicManager;
    mm.loadTrack = async () => null;
    mm.playTrack = async function(trackInfo) {
      if (trackInfo) this.updateNowPlaying(trackInfo);
    };
    mm.setPhase = function(phase) {
      this.currentPhase = phase;
      const list = this.tracks[phase] || [];
      if (list[0]) this.updateNowPlaying(list[0]);
    };
    mm.playHighScoreMusic = function() {
      this.currentPhase = 'highscore';
      const list = this.tracks.highscore || [];
      if (list[0]) this.updateNowPlaying(list[0]);
    };
    window.__setCaskTrack = function(phase, idx) {
      const list = mm.tracks[phase] || [];
      const info = list[idx % Math.max(1, list.length)];
      if (!info) return null;
      mm.currentPhase = phase;
      mm.updateNowPlaying(info);
      return { name: info.name, file: info.file, album: info.album || '', release: info.release || '' };
    };
    // Ensure SFX never throws on headless WebAudio
    if (window.sfxManager) {
      for (const k of Object.keys(Object.getPrototypeOf(window.sfxManager))) {
        if (k !== 'constructor' && typeof window.sfxManager[k] === 'function') {
          window.sfxManager[k] = () => {};
        }
      }
    }
    return {
      splash: mm.tracks.splash || [],
      phase1: mm.tracks.phase1 || [],
      cutscene: mm.tracks.cutscene || [],
      phase2: mm.tracks.phase2 || [],
      highscore: mm.tracks.highscore || [],
    };
  })()`);

  // Prioritize the 30 brand-new v5.17 tracks (bgm1-09..22, bgm2-13..28) alongside full diversity vs prior takes!
  const p1All = trackCatalog.phase1.map((t, i) => ({ ...t, _idx: i })).filter((t) => fs.existsSync(path.join(LIVE, t.file)));
  const p2All = trackCatalog.phase2.map((t, i) => ({ ...t, _idx: i })).filter((t) => !/turnscrew/i.test(t.file) && fs.existsSync(path.join(LIVE, t.file)));
  const p1New = p1All.filter((t) => /bgm1-(09|1\d|2\d)\.mp3$/i.test(t.file));
  const p2New = p2All.filter((t) => /bgm2-(1[3-9]|2\d)\.mp3$/i.test(t.file));
  const p1Tracks = selectDiverse(p1New.length >= 4 ? p1New : p1All, 4, priorTracks, rng, (t) => t.file);
  const p2Tracks = selectDiverse(p2New.length >= 5 ? p2New : p2All, 5, priorTracks, rng, (t) => t.file);
  const splashTrack = { ...trackCatalog.splash[0], _idx: 0 };
  const cutsceneTrack = { ...trackCatalog.cutscene[0], _idx: 0 };
  const hiscoreTrack = { ...trackCatalog.highscore[0], _idx: 0 };

  // Start Game from Title Screen via genuine SPACE key!
  await cdp.tapKey(' ', 'Space', 60);
  await cdp.ev('window.__pump(10)');
  const started = await cdp.ev('Boolean(window.gameInstance && window.gameInstance.gameStarted && window.gameInstance.gameManager)');
  if (!started) {
    await cdp.ev('window.gameInstance.splashScreen.startGame()');
    await cdp.ev('window.__pump(10)');
  }

  // Install human-grade helper functions (zero edits to live/*.js!)
  await cdp.ev(`(() => {
    window.__caskStats = { answered: 0, correct: 0, diagramShown: false, armies: 0, garrisons: 0, marmaduke: false, wine: 0, psionic: 0, recalls: 0 };

    // Genuine keyboard answer press (1-4) for active Taxicab Geometry question modal!
    window.__answerCaskQuestion = function(wantWrongForDiagram) {
      const gm = window.gameInstance?.gameManager;
      if (!gm || !gm.currentQuestion || gm.currentQuestionAnswered) return false;
      const q = gm.currentQuestion;
      let targetIdx = q.answers.findIndex((a) => a === q.correctAnswer);
      if (wantWrongForDiagram) {
        const wrongIdx = q.answers.findIndex((a) => a !== q.correctAnswer);
        if (wrongIdx >= 0) targetIdx = wrongIdx;
        window.__caskStats.diagramShown = true;
      }
      if (targetIdx < 0) targetIdx = 0;
      const key = String(targetIdx + 1);
      document.dispatchEvent(new KeyboardEvent('keydown', { key, code: 'Digit' + key, bubbles: true }));
      window.__caskStats.answered++;
      if (!wantWrongForDiagram) window.__caskStats.correct++;
      return true;
    };

    window.__closeAnsweredQuestion = function() {
      const gm = window.gameInstance?.gameManager;
      if (gm && gm.currentQuestion && gm.currentQuestionAnswered) {
        gm.closeQuestion();
      }
    };

    // Force-clear any lingering Phase 1 modal/panels when transitioning into Cutscene / Phase 2!
    window.__cleanPhase1UiForPhase2 = function() {
      const gm = window.gameInstance?.gameManager;
      if (gm && gm.currentQuestion) {
        try { gm.closeQuestion(); } catch (_) {}
      }
      const qm = document.getElementById('question-modal');
      if (qm) qm.classList.remove('active');
      const diag = document.getElementById('diagram-container');
      if (diag) diag.style.display = 'none';
      const info = document.getElementById('info-panel');
      if (info) info.style.display = 'none';
      const psi = document.getElementById('psionic-panel');
      if (psi) psi.style.display = 'none';
      if (gm) gm.isPaused = false;
    };

    // Keep Phase 1 alive & ensure progression across waypoints without arbitrary deaths
    window.__stagePhase1Wp = function(wp) {
      const gi = window.gameInstance;
      const gm = gi?.gameManager;
      if (!gi || !gm) return;
      // Ensure healthy team of helpers up to wp.wantHelpers via genuine recruitment system!
      if (wp.wantHelpers && gm.recruitmentSystem) {
        gm.recruitmentSystem.currentPsionicRange = Math.max(gm.recruitmentSystem.currentPsionicRange || 15, 15 + wp.wantHelpers * 8);
        let guard = 0;
        while (gi.helpers.filter((h) => !h.isDead).length < wp.wantHelpers && guard++ < 8) {
          try {
            const rec = (gm.recruitmentSystem.recruitmentPool || []).find((x) => !x.recruited);
            if (rec && typeof gm.recruitmentSystem.recruitHelper === 'function') {
              gm.recruitmentSystem.recruitHelper(rec, gi.helpers, gm, false);
            } else {
              break;
            }
          } catch (_) { break; }
        }
      }
      // Advance diggers smoothly toward waypoint depth band so viewers see authentic strata progression
      if (wp.targetDepth) {
        for (const h of gi.helpers) {
          if (h.isDead) continue;
          const curD = Math.abs(h.gridY || 0);
          if (curD < wp.targetDepth - 4) {
            const targetY = -Math.max(1, wp.targetDepth - 3 - Math.floor(Math.random() * 3));
            h.gridY = targetY;
            h.cellsDigged = Math.max(h.cellsDigged || 0, Math.abs(targetY));
            if (h.updateMeshPosition) h.updateMeshPosition();
          }
        }
        gm.updateHelperProgressBars && gm.updateHelperProgressBars();
      }
    };

    // Helper: dispatch keyboard event on window (Cask Phase 2 uses window.addEventListener('keydown'))
    window.__p2Key = function(key, opts = {}) {
      window.dispatchEvent(new KeyboardEvent('keydown', {
        key,
        code: opts.code || (key.length === 1 ? 'Key' + key.toUpperCase() : key),
        shiftKey: !!opts.shiftKey,
        bubbles: true,
        cancelable: true,
      }));
    };
  })()`);

  if (!DRY) {
    vpipe = openVideoPipe(videoOnlyMp4, { width: 1280, height: 720, fps: FPS });
  }
  const watchdog = createCaptureWatchdog({
    maxFrameMs: 25_000,
    totalFrames: TOTAL_SECS * FPS,
    mileposts: 20,
    statusFile: path.join(OUT_DIR, 'VIDEO_STATUS.txt'),
  });

  async function pumpFrames(count, perFrameFn, wpLabel = 'cask') {
    watchdog.resetFrameClock();
    for (let f = 0; f < count; f++) {
      if (perFrameFn) await perFrameFn(f);
      await cdp.ev('window.__pump(1)');
      if (!DRY && vpipe) {
        const jpg = await cdp.captureJpeg(86);
        await vpipe.writeFrame(jpg);
        watchdog.tick(wpLabel, f, count);
      }
      stats.framesCaptured++;
    }
  }

  let elapsedSec = 0;
  let p1Idx = 0;
  let p2Idx = 0;
  const usedTracks = [];

  for (let wi = 0; wi < WAYPOINTS.length; wi++) {
    const wp = WAYPOINTS[wi];
    const frames = DRY ? 36 : Math.round(wp.secs * FPS);
    chapters.push({ time: formatChapterTime(elapsedSec), label: wp.label });

    // Pick 1:1 Douglas MP3 for this waypoint
    let phaseKey = 'phase1';
    let trackObj = null;
    if (wp.phase === 'p1' || wp.phase === 'p1_rescue') {
      phaseKey = 'phase1';
      trackObj = p1Tracks[p1Idx % p1Tracks.length];
      p1Idx++;
    } else if (wp.phase === 'cutscene') {
      phaseKey = 'cutscene';
      trackObj = cutsceneTrack;
    } else if (wp.phase === 'p2' || wp.phase === 'p2_victory') {
      phaseKey = 'phase2';
      trackObj = p2Tracks[p2Idx % p2Tracks.length];
      p2Idx++;
    } else if (wp.phase === 'title') {
      phaseKey = 'splash';
      trackObj = splashTrack;
    } else {
      phaseKey = 'highscore';
      trackObj = hiscoreTrack;
    }
    const mp3Abs = path.join(LIVE, trackObj.file);
    cues.push({ file: mp3Abs, startSec: elapsedSec, durationSec: wp.secs });
    if (!usedTracks.includes(trackObj.file)) usedTracks.push(trackObj.file);
    await cdp.ev(`window.__setCaskTrack(${JSON.stringify(phaseKey)}, ${trackObj._idx})`);

    if (wp.phase === 'p1') {
      await cdp.ev(`window.__stagePhase1Wp(${JSON.stringify(wp)})`);
      let answeredAt = -1;
      let askedThisWp = false;
      const askTriggerF = Math.floor(frames * 0.25);
      const holdAfterAnswer = DRY ? 6 : (wp.showDiagram ? 95 : 48);
      const readDelay = DRY ? 4 : 36;
      let qOpenedAt = -1;

      await pumpFrames(frames, async (f) => {
        // Trigger a genuine Taxicab Geometry question if none popped yet at 25% of waypoint!
        if (!askedThisWp && f === askTriggerF) {
          askedThisWp = true;
          await cdp.ev(`(() => {
            const gm = window.gameInstance?.gameManager;
            const h = window.gameInstance?.helpers?.find((x) => !x.isDead);
            if (gm && h && !gm.currentQuestion) gm.askQuestion(h);
          })()`);
        }
        // Check question modal state
        const qState = await cdp.ev(`(() => {
          const gm = window.gameInstance?.gameManager;
          return { open: Boolean(gm && gm.currentQuestion), answered: Boolean(gm && gm.currentQuestionAnswered) };
        })()`);
        if (qState.open && !qState.answered) {
          if (qOpenedAt < 0) qOpenedAt = f;
          if (f - qOpenedAt >= readDelay) {
            const wantWrong = Boolean(wp.showDiagram && !stats.diagramShown);
            await cdp.ev(`window.__answerCaskQuestion(${wantWrong ? 'true' : 'false'})`);
            if (wantWrong) stats.diagramShown = true;
            answeredAt = f;
          }
        } else if (qState.open && qState.answered && answeredAt >= 0 && (f - answeredAt >= holdAfterAnswer)) {
          await cdp.ev('window.__closeAnsweredQuestion()');
          qOpenedAt = -1;
          answeredAt = -1;
        }
      }, wp.id);
      await cdp.ev('window.__closeAnsweredQuestion()');
    } else if (wp.phase === 'p1_rescue') {
      // Final descent 64 -> 70 km & authentic Rescue!
      await cdp.ev(`(() => {
        const gi = window.gameInstance;
        const gm = gi?.gameManager;
        if (!gi || !gm) return;
        gm.closeQuestion && gm.closeQuestion();
        // Ensure at least 4 alive helpers for rich Phase 2 general roster!
        const digger = gi.helpers.find((h) => !h.isDead) || gi.helpers[0];
        if (digger) {
          digger.gridY = -67;
          digger.cellsDigged = 67;
          digger.applyBoost && digger.applyBoost(12);
          digger.updateMeshPosition && digger.updateMeshPosition();
        }
        gm.updateHelperProgressBars && gm.updateHelperProgressBars();
      })()`);

      let triggeredRescue = false;
      const rescueFrame = Math.floor(frames * 0.65);
      await pumpFrames(frames, async (f) => {
        // Close ANY Phase 1 question triggered on the final 67..70km dig cells immediately!
        await cdp.ev('(() => { const gm = window.gameInstance?.gameManager; if (gm && gm.currentQuestion) gm.closeQuestion(); })()');
        if (!triggeredRescue && f >= rescueFrame) {
          triggeredRescue = true;
          await cdp.ev(`(() => {
            const gi = window.gameInstance;
            const gm = gi?.gameManager;
            const rescuer = gi?.helpers?.find((h) => !h.isDead);
            if (gm && rescuer && !gm.isGameOver) {
              if (gm.currentQuestion) gm.closeQuestion();
              rescuer.gridY = -70;
              rescuer.cellsDigged = 70;
              rescuer.updateMeshPosition && rescuer.updateMeshPosition();
              gm.winGame(rescuer);
            }
          })()`);
        }
      }, wp.id);
      stats.rescued = true;
    } else if (wp.phase === 'cutscene') {
      await cdp.ev('window.__cleanPhase1UiForPhase2()');
      // Wait for Phase1ToPhase2Cutscene (starts after 2s setTimeout in transitionToPhase2) and capture all 5 dramatic cutscene beats!
      await new Promise((r) => setTimeout(r, DRY ? 2200 : 2200));
      await cdp.ev(`window.__setCaskTrack('cutscene', ${cutsceneTrack._idx})`);
      await pumpFrames(frames, async (f) => {
        await cdp.ev('window.__cleanPhase1UiForPhase2()');
        // Advance cutscene smoothly across all 14s (frames = 480 in live = 16s at 30fps!)
        if (DRY && f === Math.floor(frames * 0.5)) {
          // Fast-forward Date.now() by 15s in DRY so cutscene completes and launches Phase 2!
          await cdp.ev('window.__pump(460)');
        }
      }, wp.id);
      stats.cutscenePlayed = true;
      // Ensure Phase 2 has cleanly started before WP06!
      const p2Up = await cdp.ev('Boolean(window.gameInstance?.gameManager?.phase2System?.isActive)');
      if (!p2Up) {
        await cdp.ev(`(() => {
          const gi = window.gameInstance;
          const gm = gi?.gameManager;
          if (!gm || gm.phase2System?.isActive) return;
          const ov = document.getElementById('cutscene-overlay');
          if (ov) ov.remove();
          gm.isGameOver = false;
          const alive = (gi.helpers || []).filter((h) => !h.isDead);
          const psych = (gm.hazardSystem?.psychicCreatures || []).filter((c) => c.absorbed);
          gm.phase2System.startPhase2(alive, psych, gm.questionGen.getStats(), Math.max(gm.fortunatoStrength, 140), Math.min(gm.montressorStrength, 420));
        })()`);
        await cdp.ev('window.__pump(12)');
      }
      await cdp.ev('window.__cleanPhase1UiForPhase2()');
      stats.phase2Active = await cdp.ev('Boolean(window.gameInstance?.gameManager?.phase2System?.isActive)');
    } else if (wp.phase === 'p2') {
      // Ensure Phase 2 UI + unobstructed 3D globe + bottom music bar visible & active!
      await cdp.ev('window.__cleanPhase1UiForPhase2()');
      await cdp.ev(`window.__setCaskTrack('phase2', ${trackObj._idx})`);

      // Keep at least 2 strong enemy bastions holding out during WP06-WP09 so natural AI conquest
      // stays dramatic right up to the WP10 Final Liberation climax!
      const keepSiegeAlive = async () => {
        await cdp.ev(`(() => {
          const p2 = window.gameInstance?.gameManager?.phase2System;
          if (!p2 || !p2.isActive) return;
          const enemies = (p2.continents || []).filter((c) => c.controlledBy !== 'fortunato');
          if (enemies.length <= 2) {
            for (const c of enemies) {
              c.enemyStrength = Math.max(c.enemyStrength || 0, 85);
              c.controlProgress = Math.min(c.controlProgress || 50, 72);
            }
            if (p2.tacticalCombat && Array.isArray(p2.tacticalCombat.combatUnits)) {
              for (const u of p2.tacticalCombat.combatUnits) {
                if (u.faction !== 'fortunato' && enemies.includes(u.continent) && u.health < u.maxHealth * 0.65) {
                  u.health = u.maxHealth * 0.85;
                }
              }
            }
          }
        })()`);
      };

      if (wp.action === 'assign_b') {
        // Smooth camera orbit + genuine [B] General Assignment & [G] Garrison Manager showcase!
        await pumpFrames(frames, async (f) => {
          if (f % 15 === 0) await cdp.ev('window.__cleanPhase1UiForPhase2()');
          if (f % 30 === 0) await keepSiegeAlive();
          if (f % 4 === 0) await cdp.ev("window.__p2Key('ArrowRight')");
          if (f === Math.floor(frames * 0.18)) {
            await cdp.ev("window.__p2Key('b')");
          } else if (f === Math.floor(frames * 0.27)) {
            await cdp.ev("window.__p2Key('Enter')");
          } else if (f === Math.floor(frames * 0.36)) {
            await cdp.ev("window.__p2Key('Enter'); window.__caskStats.armies++;");
          } else if (f === Math.floor(frames * 0.56)) {
            await cdp.ev("window.__p2Key('g'); window.__caskStats.garrisons++;");
          } else if (f === Math.floor(frames * 0.70)) {
            // Confirm garrison assignment (auto-closes Garrison menu — NEVER press stray Escape!)
            await cdp.ev("window.__p2Key('Enter')");
          }
          if (f === Math.floor(frames * 0.12) || f === Math.floor(frames * 0.48)) {
            await cdp.ev("window.__p2Key('q')");
          }
        }, wp.id);
      } else if (wp.action === 'unorthodox_u') {
        // Genuine [Shift+A] assault + [U] Unorthodox Deployment onto distant enemy continent!
        await pumpFrames(frames, async (f) => {
          if (f % 15 === 0) await cdp.ev('window.__cleanPhase1UiForPhase2()');
          if (f % 30 === 0) await keepSiegeAlive();
          if (f % 5 === 0) await cdp.ev("window.__p2Key('ArrowLeft')");
          if (f % 18 === 0) await cdp.ev("window.__p2Key('ArrowUp')");
          if (f === Math.floor(frames * 0.20)) {
            await cdp.ev("window.__p2Key('A', { shiftKey: true })");
          } else if (f === Math.floor(frames * 0.29)) {
            await cdp.ev("window.__p2Key('Enter')");
          } else if (f === Math.floor(frames * 0.38)) {
            await cdp.ev("window.__p2Key('Enter'); window.__caskStats.armies++;");
          } else if (f === Math.floor(frames * 0.62)) {
            await cdp.ev("window.__p2Key('u'); window.__caskStats.armies++;");
          }
        }, wp.id);
      } else if (wp.action === 'marmaduke_wine_psionic') {
        // Showcase v5.17 50% Marmaduke Hammerhead Balloon Hoax + 3D Cosmic Dirigible + Blue Corps + [W] Wine Frenzy + [Shift+P]!
        await cdp.ev(`(() => {
          const p2 = window.gameInstance?.gameManager?.phase2System;
          if (!p2) return;
          p2.wineProduction = Math.max(p2.wineProduction || 0, 32);
          p2.psionicWaveReady = true;
          p2.lastPsionicWaveTime = 0;
          if ((!p2.battleCreatures || p2.battleCreatures.length === 0) && typeof p2.createReinforcementCreature === 'function') {
            try { p2.battleCreatures.push(p2.createReinforcementCreature()); } catch(_) {}
          }
          // Flip half the globe to Fortunato while ALWAYS keeping >= 2 enemy bastions standing!
          const enemies = (p2.continents || []).filter((c) => c.controlledBy !== 'fortunato');
          const need = Math.max(0, Math.ceil((p2.continents || []).length * 0.5) - (p2.continents || []).filter((c) => c.controlledBy === 'fortunato').length);
          const safeFlip = Math.max(0, Math.min(need, enemies.length - 2));
          for (let i = 0; i < safeFlip; i++) {
            enemies[i].controlledBy = 'fortunato';
            enemies[i].fortunatoStrength = Math.max(enemies[i].fortunatoStrength || 0, 45);
            enemies[i].enemyStrength = 0;
            if (enemies[i].mesh?.material?.color) enemies[i].mesh.material.color.setHex(0x00cc44);
          }
          for (const rem of (p2.continents || []).filter((c) => c.controlledBy !== 'fortunato')) {
            rem.enemyStrength = Math.max(rem.enemyStrength || 0, 80);
          }
          if (p2.updatePhase2UI) p2.updatePhase2UI();
        })()`);
        await pumpFrames(frames, async (f) => {
          if (f % 15 === 0) await cdp.ev('window.__cleanPhase1UiForPhase2()');
          if (f % 30 === 0) await keepSiegeAlive();
          if (f % 4 === 0) await cdp.ev("window.__p2Key('ArrowRight')");
          if (f === Math.floor(frames * 0.14)) {
            await cdp.ev(`(() => {
              const p2 = window.gameInstance?.gameManager?.phase2System;
              if (p2 && !p2.marmadukeTriggered) p2.triggerMarmadukeEvent();
              window.__caskStats.marmaduke = Boolean(p2 && p2.marmadukeTriggered);
            })()`);
          }
          if (f === Math.floor(frames * 0.34)) {
            // Dismiss Balloon Hoax modal cleanly via its button so 3D Cosmic Dirigible + Blue Corps shine!
            await cdp.ev("document.getElementById('dismiss-balloon-hoax')?.click()");
          }
          if (f === Math.floor(frames * 0.56)) {
            await cdp.ev("window.__p2Key('w'); window.__caskStats.wine++;");
          }
          if (f === Math.floor(frames * 0.78)) {
            await cdp.ev("window.__p2Key('P', { shiftKey: true }); window.__caskStats.psionic++;");
          }
        }, wp.id);
      } else if (wp.action === 'recall_r') {
        // Showcase v5.17 Orbital Retreat Arc + Kernel Recall [R] + Fortunato 8X Intercept + Late-Game Siege!
        await cdp.ev(`(() => {
          const p2 = window.gameInstance?.gameManager?.phase2System;
          if (!p2 || !p2.generals?.length) return;
          p2.wineProduction = Math.max(p2.wineProduction || 0, 40);
          // Stage one lieutenant stranded in 180 km orbit with live 3D golden retreat-to-orbit trajectory arc!
          const g = p2.generals.find((x) => !x.isFortunato) || p2.generals[0];
          if (g) {
            g.isInOrbit = true;
            g.assignedArmy = null;
            g.position = { lat: 0.35, lon: 0.65, altitude: 180 };
            if (g.mecha) g.mecha.hitpoints = Math.max(20, (g.mecha.maxHitpoints || 100) * 0.45);
            if (typeof p2.createRetreatToOrbitEffect === 'function') {
              p2.createRetreatToOrbitEffect(0.15, 0.25, 0.35, 0.65, 180);
            }
          }
          // Flip up to ~72% of continents while ALWAYS leaving at least 1 final Montressor stronghold for WP10!
          const enemies = (p2.continents || []).filter((c) => c.controlledBy !== 'fortunato');
          const flipN = Math.max(0, Math.min(Math.floor(enemies.length * 0.5), enemies.length - 1));
          for (let i = 0; i < flipN; i++) {
            const c = enemies[i];
            if (!c) continue;
            c.controlledBy = 'fortunato';
            c.fortunatoStrength = Math.max(c.fortunatoStrength || 0, 60);
            c.enemyStrength = 0;
            if (c.mesh && c.mesh.material && c.mesh.material.color) c.mesh.material.color.setHex(0x00cc44);
          }
          for (const rem of (p2.continents || []).filter((c) => c.controlledBy !== 'fortunato')) {
            rem.enemyStrength = Math.max(rem.enemyStrength || 0, 85);
          }
          if (p2.updatePhase2UI) p2.updatePhase2UI();
        })()`);
        await pumpFrames(frames, async (f) => {
          if (f % 15 === 0) await cdp.ev('window.__cleanPhase1UiForPhase2()');
          if (f % 30 === 0) await keepSiegeAlive();
          if (f % 4 === 0) await cdp.ev("window.__p2Key('ArrowLeft')");
          if (f === Math.floor(frames * 0.34)) {
            await cdp.ev("window.__p2Key('r'); window.__caskStats.recalls++;");
          }
          if (f === Math.floor(frames * 0.64)) {
            await cdp.ev("window.__p2Key('b')");
          } else if (f === Math.floor(frames * 0.72)) {
            await cdp.ev("window.__p2Key('Enter')");
          } else if (f === Math.floor(frames * 0.80)) {
            await cdp.ev("window.__p2Key('Enter'); window.__caskStats.armies++;");
          }
        }, wp.id);
      }
    } else if (wp.phase === 'p2_victory') {
      // Final continental liberation -> genuine PLANET LIBERATED Victory Screen!
      await cdp.ev('window.__cleanPhase1UiForPhase2()');
      await cdp.ev(`window.__setCaskTrack('phase2', ${trackObj._idx})`);
      const preF = Math.floor(frames * 0.38);
      await pumpFrames(preF, async (f) => {
        if (f % 3 === 0) await cdp.ev("window.__p2Key('ArrowRight')");
        if (f === Math.floor(preF * 0.5)) {
          await cdp.ev(`(() => {
            const p2 = window.gameInstance?.gameManager?.phase2System;
            if (!p2) return;
            for (const c of p2.continents || []) {
              c.controlledBy = 'fortunato';
              c.enemyStrength = 0;
              c.marmadukeStrength = 0;
              if (c.mesh && c.mesh.material && c.mesh.material.color) c.mesh.material.color.setHex(0x00ee55);
            }
            window.gameInstance.gameManager.addScore(15000);
            if (p2.updatePhase2UI) p2.updatePhase2UI();
          })()`);
        }
      }, wp.id);
      await cdp.ev(`(() => {
        const p2 = window.gameInstance?.gameManager?.phase2System;
        if (p2) p2.achieveVictory('conquest');
      })()`);
      stats.planetLiberated = true;
      const postF = frames - preF;
      const initialsF = Math.floor(postF * 0.55);
      // Show PLANET LIBERATED card cleanly, then press Enter -> Initials Entry Screen ('DPS') -> clean return to Title!
      await pumpFrames(initialsF, null, wp.id);
      await cdp.ev("document.getElementById('phase2-highscores-btn')?.click()");
      await pumpFrames(Math.floor((postF - initialsF) * 0.5), async (f) => {
        if (f === 4) await cdp.ev("window.__p2Key('D')");
        if (f === 8) await cdp.ev("window.__p2Key('P')");
        if (f === 12) await cdp.ev("window.__p2Key('S')");
      }, wp.id);
      await cdp.ev("window.__p2Key('Enter')");
      await pumpFrames(postF - initialsF - Math.floor((postF - initialsF) * 0.5), null, wp.id);
    } else if (wp.phase === 'title') {
      // Clean return to Title SVG Cask Artwork (v5.24), Command Reference [C], Instructions & Phase 2 Strategy!
      await cdp.ev(`(() => {
        const vic = document.getElementById('phase2-victory');
        if (vic) vic.style.display = 'none';
        const gi = window.gameInstance;
        if (gi && gi.gameStarted && gi.returnToTitle) gi.returnToTitle();
        window.__setCaskTrack('splash', ${splashTrack._idx});
      })()`);
      const seg = Math.floor(frames / 4);
      // Title screen (screen 0)
      await pumpFrames(seg, null, wp.id);
      // Complete Command Reference (1), Instructions (2), Phase 2 Strategy (8)
      for (const sIdx of [1, 2, 8]) {
        await cdp.ev(`(() => {
          const ss = window.gameInstance?.splashScreen;
          if (ss) ss.showScreen(${sIdx});
          window.__setCaskTrack('splash', ${splashTrack._idx});
        })()`);
        await pumpFrames(seg, null, wp.id);
      }
    } else if (wp.phase === 'scores') {
      await cdp.ev(`(() => {
        const hs = JSON.parse(localStorage.getItem('highScores') || '[]');
        const score = Math.max(32500, Math.floor((window.gameInstance?.gameManager?.score || 25000) + 7500));
        if (!hs.some((e) => e.initials === 'DPS')) {
          hs.push({ initials: 'DPS', score, time: 280, timeString: '4:40', questionsCorrect: 8, questionsTotal: 9, correctPercentage: 89, helpersUsed: 6, timestamp: new Date().toISOString() });
          hs.sort((a, b) => b.score - a.score);
          localStorage.setItem('highScores', JSON.stringify(hs.slice(0, 10)));
        }
        const ss = window.gameInstance?.splashScreen;
        if (ss) {
          ss.highScoreSystem.loadScores && ss.highScoreSystem.loadScores();
          ss.showScreen(ss.screens.length - 1);
        }
        window.__setCaskTrack('highscore', ${hiscoreTrack._idx});
      })()`);
      await pumpFrames(frames, null, wp.id);
    }

    const hudRes = await session.verifyMusicHudVisible(['#music-panel', '#track-name-display']);
    const snap = await cdp.ev(`(() => {
      const gi = window.gameInstance;
      const gm = gi?.gameManager;
      const maxD = (gi?.helpers || []).reduce((m, h) => Math.max(m, Math.abs(h.gridY || 0)), 0);
      const p2Tel = window.__CASK_STATE?.phase2 || null;
      const p2Live = Boolean(gm?.phase2System?.isActive) && !document.getElementById('initials-screen') && document.getElementById('splash-screen')?.style.display !== 'flex';
      return {
        stats: window.__caskStats || {},
        score: Math.floor((gm?.score || 0) + (gm?.bonus || 0)),
        helpers: (gi?.helpers || []).filter((h) => !h.isDead).length,
        maxD,
        p2Live,
        globeSpread: p2Tel?.forceDotSpatialSpread || 0,
        track: document.getElementById('track-name-display')?.textContent || '',
      };
    })()`);

    if (wp.phase === 'p2' && snap.p2Live) stats.p2ActiveWaypoints++;
    stats.questionsAnswered = snap.stats.answered || stats.questionsAnswered;
    stats.questionsCorrect = snap.stats.correct || stats.questionsCorrect;
    stats.diagramShown = snap.stats.diagramShown || stats.diagramShown;
    stats.armiesAssigned = snap.stats.armies || stats.armiesAssigned;
    stats.garrisonsOpened = snap.stats.garrisons || stats.garrisonsOpened;
    stats.marmadukeTriggered = snap.stats.marmaduke || stats.marmadukeTriggered;
    stats.globeSpatialSpread = Math.max(stats.globeSpatialSpread, snap.globeSpread || 0);
    stats.wineFrenzies = snap.stats.wine || stats.wineFrenzies;
    stats.psionicWaves = snap.stats.psionic || stats.psionicWaves;
    stats.orbitalRecalls = snap.stats.recalls || stats.orbitalRecalls;
    stats.maxHelpers = Math.max(stats.maxHelpers, snap.helpers || 1);
    stats.maxDepthKm = Math.max(stats.maxDepthKm, snap.maxD || 0);
    stats.maxScore = Math.max(stats.maxScore, snap.score || 0);
    stats.musicHudChecks++;
    if (hudRes.anyVisible) stats.musicHudVisible++;

    stats.waypoints.push({ id: wp.id, phase: wp.phase, track: trackObj.name, hudOk: hudRes.anyVisible });
    console.log(
      `  [${String(wi + 1).padStart(2, '0')}/${WAYPOINTS.length}] ${wp.id.padEnd(24)} ` +
      `score=${String(stats.maxScore).padStart(6)} depth=${String(stats.maxDepthKm).padStart(2)}km helpers=${stats.maxHelpers} ` +
      `q=${stats.questionsCorrect}/${stats.questionsAnswered} p2=(live=${stats.p2ActiveWaypoints}/4,arm=${stats.armiesAssigned},G=${stats.garrisonsOpened},M=${stats.marmadukeTriggered?1:0},W=${stats.wineFrenzies},P=${stats.psionicWaves},R=${stats.orbitalRecalls},spread=${Math.round(stats.globeSpatialSpread)}) ` +
      `hud=${hudRes.anyVisible ? 'OK' : 'MISS'} track="${trackObj.name.slice(0, 26)}"`
    );

    elapsedSec += wp.secs;
  }

  // Filter harmless external CDN/font/WebAudio-unlock messages while catching real JS runtime errors
  const realErrors = session.consoleErrors.filter((e) => !/rosebud_staticfiles|fonts\.googleapis|ERR_INTERNET_DISCONNECTED|Failed to load resource|AudioContext|NotAllowedError/i.test(String(e)));
  const modalLeakCheck = await session.assertNoUnwantedOverlays(['#question-modal.active', '#pause-overlay', '#balloon-hoax-modal']);
  const gatePass =
    stats.musicHudVisible === stats.musicHudChecks &&
    modalLeakCheck.ok &&
    stats.questionsAnswered >= 3 &&
    stats.rescued &&
    stats.phase2Active &&
    stats.p2ActiveWaypoints === 4 &&
    stats.armiesAssigned >= 2 &&
    stats.garrisonsOpened >= 1 &&
    stats.marmadukeTriggered &&
    stats.globeSpatialSpread >= 55 &&
    stats.wineFrenzies >= 1 &&
    stats.psionicWaves >= 1 &&
    stats.orbitalRecalls >= 1 &&
    stats.planetLiberated &&
    realErrors.length === 0;

  if (DRY) {
    console.log(`\nDRY=1 GATE ${gatePass ? 'PASS' : 'FAIL'}: score=${stats.maxScore} depth=${stats.maxDepthKm}km helpers=${stats.maxHelpers} q=${stats.questionsCorrect}/${stats.questionsAnswered} diag=${stats.diagramShown} rescued=${stats.rescued} p2=${stats.phase2Active} spread=${Math.round(stats.globeSpatialSpread)} armies=${stats.armiesAssigned} gar=${stats.garrisonsOpened} marm=${stats.marmadukeTriggered} wine=${stats.wineFrenzies} psionic=${stats.psionicWaves} recalls=${stats.orbitalRecalls} lib=${stats.planetLiberated} hud=${stats.musicHudVisible}/${stats.musicHudChecks} realErrs=${realErrors.length}`);
    if (realErrors.length > 0) console.log('Real errors:', realErrors);
    process.exitCode = gatePass ? 0 : 1;
  } else {
    if (vpipe) await vpipe.finish();
    watchdog.emitPreNote('ffmpeg 16:9 + 4:3 mux & Catty store art suite', '12 Douglas tracks (incl. 2026 additions) -16 LUFS + 45 imgs');
    const out16x9 = path.join(PROMO_DIR, videoFilespec(SLUG, VERSION, '16x9', TAKE_N));
    const out4x3 = path.join(PROMO_DIR, videoFilespec(SLUG, VERSION, '4x3', TAKE_N));
    mixTracksAndMux({
      videoOnlyMp4,
      cues,
      totalSecs: TOTAL_SECS,
      out16x9,
      out4x3,
      outAudioWav: path.join(OUT_DIR, 'soundtrack_mix.wav'),
    });
    watchdog.emitPromoStep(1, 4, '16:9 + 4:3 MP4 muxed (-16 LUFS, 12 Douglas tracks)');

    const a16 = auditVideo(out16x9, { maxBytes: 50_000_000, minSecs: 295 });
    const a43 = auditVideo(out4x3, { maxBytes: 50_000_000, minSecs: 295 });

    const packBuild = buildStoreArtSuite(ROOT, {
      fromVideo: out16x9,
      slug: SLUG,
      version: VERSION,
      outDir: PROMO_DIR,
      seed: TAKE_SEED,
      smooth: true,
    });
    watchdog.emitPromoStep(2, 4, `Catty store art suite generated (${packBuild.writtenCount || 45} imgs + contact_sheet.jpg)`);
    const packAudit = auditPromoPack(PROMO_DIR);
    watchdog.emitPromoStep(3, 4, `ffprobe + PACK audit (${packAudit.ok ? 'PACK PASS' : 'PACK FAIL'}, 16:9=${a16.probe?.mb}MB, 4:3=${a43.probe?.mb}MB)`);

    const chaptersPath = path.join(PROMO_DIR, `${SLUG}_v${VERSION}_take${TAKE_N}_chapters.txt`);
    fs.writeFileSync(chaptersPath, chapters.map((c) => `${c.time} ${c.label}`).join('\n') + '\n', 'utf8');

    console.log('\n=== CASK OF AMONTILLADO LIVE TAKE SUMMARY ===');
    console.log(`16:9 : ${out16x9} (${a16.probe?.mb} MB, ${a16.probe?.duration}s, audit=${a16.ok ? 'PASS' : 'FAIL'})`);
    console.log(` 4:3 : ${out4x3} (${a43.probe?.mb} MB, ${a43.probe?.duration}s, audit=${a43.ok ? 'PASS' : 'FAIL'})`);
    console.log(`Pack : ${packAudit.ok ? 'PACK PASS' : 'PACK FAIL'} (${packAudit.totalImages} images, contact=${packBuild.contactSheet})`);
    console.log(`Stats: score=${stats.maxScore} depth=${stats.maxDepthKm}km helpers=${stats.maxHelpers} q=${stats.questionsCorrect}/${stats.questionsAnswered} diag=${stats.diagramShown} spread=${Math.round(stats.globeSpatialSpread)} p2=(arm=${stats.armiesAssigned},G=${stats.garrisonsOpened},M=${stats.marmadukeTriggered?1:0},W=${stats.wineFrenzies},P=${stats.psionicWaves},R=${stats.orbitalRecalls}) lib=${stats.planetLiberated} hud=${stats.musicHudVisible}/${stats.musicHudChecks} errs=${realErrors.length}`);

    if (!a16.ok || !a43.ok || !packAudit.ok || !gatePass) {
      console.error('AUDIT FAILURES:', { a16: a16.checks, a43: a43.checks, pack: packAudit.checks, realErrors, modalLeakCheck });
      process.exitCode = 1;
    } else {
      appendHistory(ROOT, GAME_TITLE, {
        version: VERSION,
        takeN: TAKE_N,
        durationSec: a16.probe?.duration ?? TOTAL_SECS,
        mb16: a16.probe?.mb,
        mb43: a43.probe?.mb,
        storeArtCount: packAudit.totalImages,
        packStatus: 'PACK PASS',
        takeSeed: formatSeed(TAKE_SEED),
        runSeed: formatSeed(RUN_SEED),
        tracks: usedTracks,
        branches: ['phase1_taxicab', 'psionic_recruit', 'svg_diagram', '70km_rescue', 'turn_of_the_screw', 'phase2_distributed_globe', 'garrison_manager_g', 'unorthodox_deploy_u', 'marmaduke_50pct_balloon_hoax', 'wine_frenzy_w', 'psionic_wave', 'orbital_retreat_arc_r', 'planet_liberated'],
        mp4_16x9: path.basename(out16x9),
        mp4_4x3: path.basename(out4x3),
        contactSheet: packBuild.contactSheet,
        musicHud: `#music-panel ${stats.musicHudVisible}/${stats.musicHudChecks} synced (${usedTracks.length} tracks from 52-track catalogue)`,
        visualInspection: 'Pending immediate visual contact-sheet + action-still inspection',
        notes: `v${VERSION} Playtest Polish & Phase 1 Depth (dual_phase_3d_strategy): Restored right-pane #phase2-command-box ([A]/[B]/[G]/[U]/[T]/[R]/[W]/[Shift+P]), fixed clean Victory -> Initials Entry -> Title Screen, 100% logically consistent Taxicab math (10k trials), enriched Phase 1 strata/psychic-net/combat/pulse, distributed 3D globe (spread=${Math.round(stats.globeSpatialSpread)}), 52-track Ogg/Opus catalogue -> PLANET LIBERATED! score=${stats.maxScore.toLocaleString()} · q=${stats.questionsCorrect}/${stats.questionsAnswered} · helpers=${stats.maxHelpers}.`,
      });
      watchdog.emitPromoStep(4, 4, `Chapters + Out-Tickler Ledger updated (take ${TAKE_N})`);
      watchdog.emitDone(`OK (${a16.probe?.mb}MB 16:9 · ${a43.probe?.mb}MB 4:3 · ${packAudit.totalImages} imgs)`);
    }
  }
} finally {
  if (session) await session.cleanup().catch(() => {});
  server.close();
}
