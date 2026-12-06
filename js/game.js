(function () {
  "use strict";

  // Canvas & panel geometry
  const CANVAS_W = 1100;
  const CANVAS_H = 580;

  const BLUEPRINT_PANEL = { x: 22, y: 22, w: 308, h: 536 };
  const BLUEPRINT_PIVOT = { x: 176, y: 290 };
  const BLUEPRINT_HALF_W = 82;
  const BLUEPRINT_HALF_H = 62;

  const WALL_PANEL = { x: 374, y: 22, w: 704, h: 536 };
  const WALL_PIVOT = { x: 726, y: 290 };

  // Gameplay constants
  const SCALES = [2, 3, 4];
  const STYLUS_RADIUS = 7;
  const WALL_TIP_RADIUS = 10;
  const POINT_HIT_RADIUS = 24;
  const MAX_STYLUS_SPEED = 115; // px/s in blueprint space
  const PROGRESS_STORAGE_KEY = "nautilus-pantograph-cleared-v1";
  const BEST_TIMES_STORAGE_KEY = "nautilus-pantograph-best-times-v1";
  const SOUND_STORAGE_KEY = "nautilus-pantograph-sound-v1";
  const BACKUP_FORMAT = "nautilus-pantograph-progress";
  const BACKUP_VERSION = 1;

  // DOM references
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const hudBar = document.getElementById("game-hud");
  const practiceBar = document.getElementById("practice-bar");
  const practiceDrillTabs = document.getElementById("practice-drill-tabs");
  const btnPracticeReset = document.getElementById("btn-practice-reset");
  const btnPracticeMenu = document.getElementById("btn-practice-menu");
  const controlFooter = document.getElementById("control-footer");
  const hintBanner = document.getElementById("hint-banner");

  const hudLevelName = document.getElementById("hud-level-name");
  const hudProgress = document.getElementById("hud-progress");
  const hudProgressSegments = document.getElementById("hud-progress-segments");
  const hudTimer = document.getElementById("hud-timer");
  const hudScaleValue = document.getElementById("hud-scale-value");
  const hudHazardStatus = document.getElementById("hud-hazard-status");

  const btnScaleDown = document.getElementById("btn-scale-down");
  const btnScaleUp = document.getElementById("btn-scale-up");
  const btnFrictionToggle = document.getElementById("btn-friction-toggle");
  const btnPauseHud = document.getElementById("btn-pause-hud");
  const btnSoundHud = document.getElementById("btn-sound-hud");
  const btnRetryHud = document.getElementById("btn-retry-hud");
  const btnMenuHud = document.getElementById("btn-menu-hud");

  const overlayMenu = document.getElementById("overlay-menu");
  const overlayLevels = document.getElementById("overlay-levels");
  const overlayRecords = document.getElementById("overlay-records");
  const overlayControls = document.getElementById("overlay-controls");
  const overlayPause = document.getElementById("overlay-pause");
  const overlayComplete = document.getElementById("overlay-complete");
  const overlayFail = document.getElementById("overlay-fail");
  const overlayCampaign = document.getElementById("overlay-campaign");

  const levelListEl = document.getElementById("level-list");
  const levelsProgressSummaryEl = document.getElementById("levels-progress-summary");
  const recordsListEl = document.getElementById("records-list");
  const recordsProgressSummaryEl = document.getElementById("records-progress-summary");
  const recordsTotalRowEl = document.getElementById("records-total-row");
  const recordsTotalValueEl = document.getElementById("records-total-value");
  const recordsBackupStatusEl = document.getElementById("records-backup-status");
  const completeChamberEl = document.getElementById("complete-chamber");
  const completeSummaryEl = document.getElementById("complete-summary");
  const completeTimeEl = document.getElementById("complete-time");
  const completeBestBadgeEl = document.getElementById("complete-best-badge");
  const completeBestEl = document.getElementById("complete-best");
  const completeNextEl = document.getElementById("complete-next");
  const campaignSummaryEl = document.getElementById("campaign-summary");
  const campaignTimeEl = document.getElementById("campaign-time");
  const campaignBestBadgeEl = document.getElementById("campaign-best-badge");
  const campaignChambersEl = document.getElementById("campaign-chambers");

  // Buttons inside overlays
  const btnContinue = document.getElementById("btn-continue");
  const btnPlay = document.getElementById("btn-play");
  const btnLevelSelect = document.getElementById("btn-level-select");
  const btnPractice = document.getElementById("btn-practice");
  const btnRecords = document.getElementById("btn-records");
  const btnControls = document.getElementById("btn-controls");
  const btnSoundMenu = document.getElementById("btn-sound-menu");
  const btnLevelsBack = document.getElementById("btn-levels-back");
  const btnRecordsExport = document.getElementById("btn-records-export");
  const btnRecordsImport = document.getElementById("btn-records-import");
  const inputRecordsImport = document.getElementById("input-records-import");
  const btnRecordsBack = document.getElementById("btn-records-back");
  const btnControlsBack = document.getElementById("btn-controls-back");
  const btnPauseResume = document.getElementById("btn-pause-resume");
  const btnPauseRestart = document.getElementById("btn-pause-restart");
  const btnPauseMenu = document.getElementById("btn-pause-menu");
  const btnNextLevel = document.getElementById("btn-next-level");
  const btnCompleteRetry = document.getElementById("btn-complete-retry");
  const btnCompleteMenu = document.getElementById("btn-complete-menu");
  const failKickerEl = document.getElementById("fail-kicker");
  const failSummaryEl = document.getElementById("fail-summary");
  const btnFailRetry = document.getElementById("btn-fail-retry");
  const btnFailMenu = document.getElementById("btn-fail-menu");
  const btnCampaignReplay = document.getElementById("btn-campaign-replay");
  const btnCampaignLevels = document.getElementById("btn-campaign-levels");
  const btnCampaignMenu = document.getElementById("btn-campaign-menu");

  // Ambient rising bubbles on the abyssal wall
  const bubbles = Array.from({ length: 16 }, function (_, i) {
    return {
      x: WALL_PANEL.x + 30 + ((i * 43) % (WALL_PANEL.w - 60)),
      y: WALL_PANEL.y + 30 + ((i * 71) % (WALL_PANEL.h - 60)),
      r: 2 + (i % 4) * 1.4,
      speed: 14 + (i % 5) * 4,
      phase: i * 0.9
    };
  });

  const reducedMotionQuery =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

  function prefersReducedMotion() {
    return !!(reducedMotionQuery && reducedMotionQuery.matches);
  }

  let lastTimestamp = performance.now();
  let hasUserInteracted = false;
  let audioCtx = null;
  let activeAudioNodes = [];

  function loadSoundPreference() {
    try {
      const raw = window.localStorage.getItem(SOUND_STORAGE_KEY);
      if (raw === "off" || raw === "false") return false;
      return true;
    } catch (_) {
      return true;
    }
  }

  function saveSoundPreference() {
    try {
      window.localStorage.setItem(
        SOUND_STORAGE_KEY,
        state.soundEnabled ? "on" : "off"
      );
    } catch (_) {
      // Keep the game playable even when storage is disabled or throws
    }
  }

  function markUserInteraction(e) {
    if (e && e.isTrusted === false) return;
    hasUserInteracted = true;
  }

  function stopActiveCueNodes() {
    for (let i = 0; i < activeAudioNodes.length; i++) {
      const node = activeAudioNodes[i];
      try {
        node.stop(0);
      } catch (_) {}
      try {
        node.disconnect();
      } catch (_) {}
    }
    activeAudioNodes = [];
  }

  function playSoundCue(cueType) {
    if (!state.soundEnabled || !hasUserInteracted) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtx) {
        audioCtx = new AudioCtx();
      }
      if (audioCtx.state === "suspended" && typeof audioCtx.resume === "function") {
        audioCtx.resume().catch(function () {});
      }

      stopActiveCueNodes();

      const specs =
        cueType === "campaign"
          ? {
              wave: "triangle",
              notes: [
                { freq: 523.25, delay: 0, dur: 0.11, gain: 0.09 },
                { freq: 659.25, delay: 0.09, dur: 0.11, gain: 0.09 },
                { freq: 783.99, delay: 0.18, dur: 0.12, gain: 0.09 },
                { freq: 1046.5, delay: 0.28, dur: 0.3, gain: 0.11 }
              ]
            }
          : cueType === "clear"
            ? {
                wave: "triangle",
                notes: [
                  { freq: 523.25, delay: 0, dur: 0.11, gain: 0.09 },
                  { freq: 659.25, delay: 0.09, dur: 0.11, gain: 0.09 },
                  { freq: 783.99, delay: 0.18, dur: 0.22, gain: 0.1 }
                ]
              }
            : {
                wave: "sine",
                notes: [
                  { freq: 587.33, delay: 0, dur: 0.07, gain: 0.08 },
                  { freq: 880, delay: 0.055, dur: 0.11, gain: 0.09 }
                ]
              };

      const now = audioCtx.currentTime;
      for (let i = 0; i < specs.notes.length; i++) {
        const note = specs.notes[i];
        const startAt = now + note.delay;
        const stopAt = startAt + note.dur;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = specs.wave;
        osc.frequency.setValueAtTime(note.freq, startAt);

        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.exponentialRampToValueAtTime(note.gain, startAt + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, stopAt);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(startAt);
        osc.stop(stopAt + 0.01);
        activeAudioNodes.push(osc);
      }
    } catch (_) {
      // Keep gameplay unaffected if Web Audio is unavailable or blocked
    }
  }

  function getLevels() {
    return Array.isArray(window.NAUTILUS_LEVELS) ? window.NAUTILUS_LEVELS : [];
  }

  function getFinalLevelIndex() {
    return Math.max(0, getLevels().length - 1);
  }

  function isFinalLevel(index) {
    const levels = getLevels();
    return levels.length > 0 && index === levels.length - 1;
  }

  function loadSavedProgress() {
    const cleared = new Set();
    try {
      const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
      if (!raw) return cleared;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return cleared;
      const validIds = new Set(
        getLevels().map(function (lvl) {
          return lvl.id;
        })
      );
      for (let i = 0; i < parsed.length; i++) {
        if (typeof parsed[i] === "number" && validIds.has(parsed[i])) {
          cleared.add(parsed[i]);
        }
      }
    } catch (_) {
      return new Set();
    }
    return cleared;
  }

  function saveProgress() {
    try {
      window.localStorage.setItem(
        PROGRESS_STORAGE_KEY,
        JSON.stringify(Array.from(state.completedLevels))
      );
      return true;
    } catch (_) {
      // Keep the game playable even when storage is disabled or throws
      return false;
    }
  }

  function loadBestTimes() {
    const times = {};
    try {
      const raw = window.localStorage.getItem(BEST_TIMES_STORAGE_KEY);
      if (!raw) return times;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return times;
      const validIds = new Set(
        getLevels().map(function (lvl) {
          return String(lvl.id);
        })
      );
      Object.keys(parsed).forEach(function (key) {
        const val = parsed[key];
        if (validIds.has(key) && typeof val === "number" && Number.isFinite(val) && val >= 0) {
          times[Number(key)] = val;
        }
      });
    } catch (_) {
      return {};
    }
    return times;
  }

  function saveBestTimes() {
    try {
      window.localStorage.setItem(
        BEST_TIMES_STORAGE_KEY,
        JSON.stringify(state.bestTimes)
      );
      return true;
    } catch (_) {
      // Keep the game playable even when storage is disabled or throws
      return false;
    }
  }

  function quantizeElapsedTenths(seconds) {
    const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
    return Math.floor(safe * 10 + 1e-6) / 10;
  }

  function recordCompletionTime(levelId, elapsedSeconds) {
    const runTime = quantizeElapsedTenths(elapsedSeconds);
    const prevBest = state.bestTimes[levelId];
    const hasPrev = typeof prevBest === "number" && Number.isFinite(prevBest);
    const isNewBest = !hasPrev || runTime < prevBest;
    if (isNewBest) {
      state.bestTimes[levelId] = runTime;
      saveBestTimes();
    }
    return {
      runTime: runTime,
      bestTime: state.bestTimes[levelId],
      isNewBest: isNewBest
    };
  }

  const PRACTICE_DRILLS = [
    {
      id: "free-room",
      label: "Free Room",
      name: "Free Room",
      startStylus: { x: 0, y: 0 },
      startScale: 2,
      startFriction: "high",
      points: [
        { dx: -115, dy: -65 },
        { dx: 115, dy: -65 },
        { dx: 0, dy: 90 }
      ],
      obstacles: [],
      hazard: null,
      getHint: function (st) {
        if (st.practiceCompleted) {
          return "Practice complete! Press R or Reset Room to try again, or choose a drill above.";
        }
        return "Practice Lab (hazard-free): Steer on the left Blueprint, try Q/E scale and Space Brake/Coast. Hit Point " + (st.completedCount + 1) + ".";
      }
    },
    {
      id: "scale-2x",
      label: "Scale 2×",
      name: "Scale 2× Drill",
      targetScale: 2,
      startStylus: { x: -40, y: 0 },
      startScale: 3,
      startFriction: "high",
      points: [
        { dx: 90, dy: -50, requiredScale: 2 }
      ],
      obstacles: [],
      hazard: null,
      getHint: function (st) {
        if (st.practiceCompleted) {
          return "2× Drill complete! Fine control at 2× keeps tight moves precise. Press R to repeat.";
        }
        if (st.scale !== 2) {
          return "Target Scale: 2× — Press Q or click - to step down to 2×, then steer to Point 1.";
        }
        return "Target Scale: 2× active — guide the wall tip to Point 1.";
      }
    },
    {
      id: "scale-3x",
      label: "Scale 3×",
      name: "Scale 3× Drill",
      targetScale: 3,
      startStylus: { x: 0, y: 0 },
      startScale: 2,
      startFriction: "high",
      points: [
        { dx: 205, dy: -90, requiredScale: 3 }
      ],
      obstacles: [],
      hazard: null,
      getHint: function (st) {
        if (st.practiceCompleted) {
          return "3× Drill complete! Medium 3× projection reaches mid-wall targets. Press R to repeat.";
        }
        if (st.scale < 3) {
          return "Target Scale: 3× — Point 1 is beyond 2× reach. Press E or click + for 3×.";
        }
        if (st.scale > 3) {
          return "Target Scale: 3× — Press Q or click - to set exactly 3×, then hit Point 1.";
        }
        return "Target Scale: 3× active — steer to Point 1.";
      }
    },
    {
      id: "scale-4x",
      label: "Scale 4×",
      name: "Scale 4× Drill",
      targetScale: 4,
      startStylus: { x: 0, y: 0 },
      startScale: 2,
      startFriction: "high",
      points: [
        { dx: 295, dy: 80, requiredScale: 4 }
      ],
      obstacles: [],
      hazard: null,
      getHint: function (st) {
        if (st.practiceCompleted) {
          return "4× Drill complete! Maximum 4× reach extends to outer wall targets. Press R to repeat.";
        }
        if (st.scale < 4) {
          return "Target Scale: 4× — Press E or click + until scale reaches 4×, then steer to Point 1.";
        }
        return "Target Scale: 4× active — guide the wall tip to Point 1.";
      }
    },
    {
      id: "brake-drill",
      label: "Brake Drill",
      name: "Brake Precision Drill",
      targetFriction: "high",
      startStylus: { x: -65, y: 12 },
      startScale: 2,
      startFriction: "zero",
      points: [
        { dx: -50, dy: 24, requiredFriction: "high" },
        { dx: -50, dy: -85, requiredFriction: "high" }
      ],
      obstacles: [
        { x: -200, y: -115, w: 120, h: 90, label: "WALL A" },
        { x: -20, y: -115, w: 120, h: 90, label: "WALL B" },
        { x: -165, y: 60, w: 230, h: 50, label: "LOWER SILL" }
      ],
      hazard: null,
      getHint: function (st) {
        if (st.practiceCompleted) {
          return "Brake Drill complete! High friction stops fast for tight corners. Press R to repeat.";
        }
        if (st.frictionMode !== "high") {
          return "Brake Drill: Press Space or Friction to switch to High Friction (Brake) before the tight turn.";
        }
        if (st.completedCount === 0) {
          return "Brake active — stop cleanly at Point 1 before turning up into the slot.";
        }
        return "Brake active — steer straight up the tight slot to Point 2.";
      }
    },
    {
      id: "coast-drill",
      label: "Coast Drill",
      name: "Coast Glide Drill",
      targetFriction: "zero",
      startStylus: { x: -70, y: 0 },
      startScale: 3,
      startFriction: "high",
      points: [
        { dx: 210, dy: 0, requiredFriction: "zero" }
      ],
      obstacles: [
        { x: -180, y: -95, w: 360, h: 40, label: "NORTH DECK" },
        { x: -180, y: 55, w: 360, h: 40, label: "SOUTH DECK" }
      ],
      hazard: null,
      getHint: function (st) {
        if (st.practiceCompleted) {
          return "Coast Drill complete! Zero friction glides across wide lanes. Press R to repeat.";
        }
        if (st.frictionMode !== "zero") {
          return "Coast Drill: Press Space or Friction for Zero Friction (Coast), then glide across to Point 1.";
        }
        return "Coast active — push right and let momentum carry you across the open lane to Point 1.";
      }
    }
  ];

  // Mutable game state
  const state = {
    screen: "menu", // 'menu' | 'levels' | 'records' | 'controls' | 'playing' | 'paused' | 'complete' | 'fail' | 'campaign'
    mode: "campaign", // 'campaign' | 'practice'
    levelIndex: 0,
    practiceIndex: 0,
    practiceCompleted: false,
    scale: 2,
    frictionMode: "high", // 'high' | 'zero'
    stylus: { x: BLUEPRINT_PIVOT.x, y: BLUEPRINT_PIVOT.y },
    velocity: { x: 0, y: 0 },
    wallTip: { x: WALL_PIVOT.x, y: WALL_PIVOT.y },
    prevWallTip: { x: WALL_PIVOT.x, y: WALL_PIVOT.y },
    completedCount: 0,
    completedLevels: loadSavedProgress(),
    bestTimes: loadBestTimes(),
    soundEnabled: loadSoundPreference(),
    elapsedTime: 0,
    lastTimerText: "",
    hazardTimer: 0,
    hazardSnapshot: null,
    failureInfo: null, // { kicker, hint }
    feedback: null, // { text, tone, timer }
    bumpCooldown: 0,
    orderHintCooldown: 0,
    scalePulse: 0,
    lastHintText: "",
    time: 0,
    keys: new Set(),
    pointer: {
      down: false,
      activeId: null,
      pointerType: null,
      x: BLUEPRINT_PIVOT.x,
      y: BLUEPRINT_PIVOT.y,
      clickTarget: null,
      dragDistance: 0,
      downStart: null
    }
  };

  /**
   * Core pantograph formula:
   * wall tip = wall pivot + (stylus position - blueprint pivot) * scale
   */
  function computeWallTip(stylusPos, scale) {
    return {
      x: WALL_PIVOT.x + (stylusPos.x - BLUEPRINT_PIVOT.x) * scale,
      y: WALL_PIVOT.y + (stylusPos.y - BLUEPRINT_PIVOT.y) * scale
    };
  }

  /**
   * Inverse pantograph mapping used when a bulkhead obstacle blocks the wall tip,
   * keeping the stylus and wall tip mechanically synchronized.
   */
  function wallTipToStylus(wallPos, scale) {
    return {
      x: BLUEPRINT_PIVOT.x + (wallPos.x - WALL_PIVOT.x) / scale,
      y: BLUEPRINT_PIVOT.y + (wallPos.y - WALL_PIVOT.y) / scale
    };
  }

  function clampStylusToBounds(pos) {
    const minX = BLUEPRINT_PIVOT.x - BLUEPRINT_HALF_W;
    const maxX = BLUEPRINT_PIVOT.x + BLUEPRINT_HALF_W;
    const minY = BLUEPRINT_PIVOT.y - BLUEPRINT_HALF_H;
    const maxY = BLUEPRINT_PIVOT.y + BLUEPRINT_HALF_H;
    return {
      x: Math.max(minX, Math.min(maxX, pos.x)),
      y: Math.max(minY, Math.min(maxY, pos.y))
    };
  }

  function getCurrentLevel() {
    if (state.mode === "practice") {
      return PRACTICE_DRILLS[state.practiceIndex] || PRACTICE_DRILLS[0];
    }
    return getLevels()[state.levelIndex];
  }

  function showFeedback(text, tone) {
    state.feedback = {
      text: text,
      tone: tone || "info", // 'info' | 'success' | 'warn' | 'danger'
      timer: 1.5
    };
  }

  function resetFailureFeedback() {
    state.failureInfo = null;
    if (failKickerEl) failKickerEl.textContent = "CRUSHING DEPTH CONTACT";
    if (failSummaryEl) {
      failSummaryEl.textContent =
        "The active pressure band caught the wall tip. Wait out the striped warning or shift to a safe depth.";
    }
  }

  function triggerFailure(reason, details) {
    if (state.screen !== "playing") return;
    const level = getCurrentLevel();
    const nextPointNum = Math.min(level.points.length, state.completedCount + 1);
    let kicker = "ATTEMPT INTERRUPTED";
    let hint = "Resetting the wall tip gives you a fresh timing window.";

    if (reason === "pressure-sweep") {
      const laneName = details && details.laneName ? details.laneName : "PRESSURE SURGE";
      kicker = laneName + " CONTACT";
      if (level && level.safeZone) {
        hint =
          "Caught by " + laneName + " heading to Point " + nextPointNum +
          ". Hold in the Safe Bay until the sweep clears.";
      } else {
        hint =
          "Caught by " + laneName + " heading to Point " + nextPointNum +
          ". Wait clear of the striped zone until the sweep finishes.";
      }
    } else if (reason === "obstacle") {
      kicker = "BULKHEAD COLLISION";
      hint = "Drop to 2× scale or engage Brake for tighter clearance.";
    }

    state.failureInfo = { reason: reason, kicker: kicker, hint: hint };
    if (failKickerEl) failKickerEl.textContent = kicker;
    if (failSummaryEl) failSummaryEl.textContent = hint;
    showFeedback(kicker + "!", "danger");
    setScreen("fail");
    syncHud();
  }

  function clearInputState() {
    state.keys.clear();
    state.pointer.down = false;
    state.pointer.downStart = null;
    state.pointer.dragDistance = 0;
    state.pointer.clickTarget = null;
    try {
      if (state.pointer.activeId !== null && canvas.hasPointerCapture(state.pointer.activeId)) {
        canvas.releasePointerCapture(state.pointer.activeId);
      }
    } catch (_) {
      // Ignore release errors when capture is already lost
    }
    state.pointer.activeId = null;
    state.pointer.pointerType = null;
  }

  function pauseGame() {
    if (state.screen !== "playing") return;
    clearInputState();
    setScreen("paused");
  }

  function resumeGame() {
    if (state.screen !== "paused") return;
    lastTimestamp = performance.now();
    setScreen("playing");
    syncHud();
  }

  function getContinueTargetIndex() {
    const levels = getLevels();
    if (levels.length === 0 || state.completedLevels.size === 0) return -1;
    let hasClearedValid = false;
    let firstUncleared = -1;
    for (let i = 0; i < levels.length; i++) {
      if (state.completedLevels.has(levels[i].id)) {
        hasClearedValid = true;
      } else if (firstUncleared === -1 && isLevelPlayable(levels[i])) {
        firstUncleared = i;
      }
    }
    return hasClearedValid ? firstUncleared : -1;
  }

  function syncMenuActions() {
    if (!btnContinue || !btnPlay) return;
    const targetIdx = getContinueTargetIndex();
    const canContinue = targetIdx !== -1;
    btnContinue.classList.toggle("hidden", !canContinue);
    btnPlay.classList.toggle("primary-btn", !canContinue);
    btnPlay.classList.toggle("secondary-btn", canContinue);
    if (canContinue) {
      const targetLvl = getLevels()[targetIdx];
      btnContinue.title = "Continue at " + targetLvl.id + ". " + targetLvl.name;
      btnContinue.setAttribute("aria-label", "Continue Campaign (" + targetLvl.id + ". " + targetLvl.name + ")");
    } else {
      btnContinue.removeAttribute("title");
      btnContinue.removeAttribute("aria-label");
    }
    if (btnSoundMenu) {
      btnSoundMenu.classList.toggle("is-odd-span", !canContinue);
    }
  }

  function setScreen(nextScreen) {
    const prevScreen = state.screen;
    state.screen = nextScreen;
    overlayMenu.classList.toggle("hidden", nextScreen !== "menu");
    overlayLevels.classList.toggle("hidden", nextScreen !== "levels");
    if (overlayRecords) {
      overlayRecords.classList.toggle("hidden", nextScreen !== "records");
    }
    overlayControls.classList.toggle("hidden", nextScreen !== "controls");
    overlayPause.classList.toggle("hidden", nextScreen !== "paused");
    overlayComplete.classList.toggle("hidden", nextScreen !== "complete");
    overlayFail.classList.toggle("hidden", nextScreen !== "fail");
    overlayCampaign.classList.toggle("hidden", nextScreen !== "campaign");

    const inStage =
      nextScreen === "playing" ||
      nextScreen === "paused" ||
      nextScreen === "complete" ||
      nextScreen === "fail" ||
      nextScreen === "campaign";
    hudBar.classList.toggle("hidden", !inStage);
    if (practiceBar) {
      practiceBar.classList.toggle("hidden", !(inStage && state.mode === "practice"));
    }
    controlFooter.classList.toggle("hidden", !inStage);

    if (nextScreen !== "playing") {
      hintBanner.classList.add("hidden");
      state.lastHintText = "";
      clearInputState();
      if (nextScreen !== "paused") {
        state.feedback = null;
        state.bumpCooldown = 0;
        state.orderHintCooldown = 0;
        if (nextScreen !== "fail") {
          resetFailureFeedback();
        }
      }
    }

    if (nextScreen === "menu") {
      syncMenuActions();
    }

    // Move keyboard focus to primary action or restore trigger when returning
    if (nextScreen === "paused") {
      btnPauseResume.focus();
    } else if (nextScreen === "playing") {
      if (prevScreen === "paused") {
        btnPauseHud.focus();
      } else if (prevScreen !== "playing") {
        canvas.focus({ preventScroll: true });
      }
    } else if (nextScreen === "complete") {
      btnNextLevel.focus();
    } else if (nextScreen === "fail") {
      btnFailRetry.focus();
    } else if (nextScreen === "campaign") {
      btnCampaignMenu.focus();
    } else if (nextScreen === "levels") {
      buildLevelSelectList();
      const firstBtn = levelListEl.querySelector("button:not(:disabled)") || btnLevelsBack;
      if (firstBtn) firstBtn.focus();
    } else if (nextScreen === "records") {
      clearRecordsBackupStatus();
      buildRecordsScreen();
      if (btnRecordsBack) btnRecordsBack.focus();
    } else if (nextScreen === "controls") {
      btnControlsBack.focus();
    } else if (nextScreen === "menu") {
      if (prevScreen === "levels") {
        btnLevelSelect.focus();
      } else if (prevScreen === "records") {
        if (btnRecords) btnRecords.focus();
      } else if (prevScreen === "controls") {
        btnControls.focus();
      } else if (state.mode === "practice" && btnPractice) {
        btnPractice.focus();
      } else if (btnContinue && !btnContinue.classList.contains("hidden")) {
        btnContinue.focus();
      } else {
        btnPlay.focus();
      }
    }
  }

  let isLoadingLevel = false;

  function setupRoomFromDefinition(def) {
    lastTimestamp = performance.now();
    state.scale = def.startScale;
    state.frictionMode = def.startFriction;
    state.completedCount = 0;
    state.practiceCompleted = false;
    state.elapsedTime = 0;
    state.lastTimerText = "";
    state.stylus = clampStylusToBounds({
      x: BLUEPRINT_PIVOT.x + def.startStylus.x,
      y: BLUEPRINT_PIVOT.y + def.startStylus.y
    });
    state.velocity = { x: 0, y: 0 };
    state.wallTip = computeWallTip(state.stylus, state.scale);
    state.prevWallTip = { x: state.wallTip.x, y: state.wallTip.y };

    state.hazardTimer = 0;
    state.hazardSnapshot = evaluateHazard(def, 0);
    resetFailureFeedback();
    state.feedback = null;
    state.bumpCooldown = 0;
    state.orderHintCooldown = 0;
    state.scalePulse = 0;
    state.lastHintText = "";
    clearInputState();

    setScreen("playing");
    syncHud();
  }

  function loadLevel(index) {
    if (isLoadingLevel) return;
    const levels = getLevels();
    if (index < 0 || index >= levels.length) return;
    isLoadingLevel = true;
    try {
      state.mode = "campaign";
      state.levelIndex = index;
      setupRoomFromDefinition(getCurrentLevel());
    } finally {
      isLoadingLevel = false;
    }
  }

  function buildPracticeDrillTabs() {
    if (!practiceDrillTabs) return;
    practiceDrillTabs.innerHTML = "";
    PRACTICE_DRILLS.forEach(function (drill, idx) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "practice-drill-btn" + (idx === state.practiceIndex ? " is-active" : "");
      btn.textContent = drill.label;
      btn.setAttribute("aria-pressed", idx === state.practiceIndex ? "true" : "false");
      btn.addEventListener("click", function () {
        loadPractice(idx);
      });
      practiceDrillTabs.appendChild(btn);
    });
  }

  function loadPractice(drillIndex) {
    if (isLoadingLevel) return;
    const idx = Math.max(0, Math.min(PRACTICE_DRILLS.length - 1, drillIndex || 0));
    isLoadingLevel = true;
    try {
      state.mode = "practice";
      state.practiceIndex = idx;
      buildPracticeDrillTabs();
      setupRoomFromDefinition(getCurrentLevel());
    } finally {
      isLoadingLevel = false;
    }
  }

  function restartCurrentLevel() {
    if (state.mode === "practice") {
      loadPractice(state.practiceIndex);
    } else {
      loadLevel(state.levelIndex);
    }
  }

  function setScale(delta) {
    if (state.screen !== "playing") return;
    const idx = SCALES.indexOf(state.scale);
    const nextIdx = Math.max(0, Math.min(SCALES.length - 1, idx + delta));
    if (nextIdx === idx) {
      showFeedback(
        delta < 0 ? "Minimum scale reached (" + SCALES[0] + "×)" : "Maximum scale reached (" + SCALES[SCALES.length - 1] + "×)",
        "warn"
      );
      return;
    }

    const prevTip = { x: state.wallTip.x, y: state.wallTip.y };
    state.scale = SCALES[nextIdx];
    state.scalePulse = 0.45;
    state.wallTip = computeWallTip(state.stylus, state.scale);

    // Ensure scaling doesn't trap the tip inside a solid bulkhead
    resolveObstacleCollisions(getCurrentLevel());
    checkPointSweeps(prevTip, state.wallTip);
    checkHazardTouch(prevTip, state.wallTip);
    showFeedback("Scale set to " + state.scale + "×", "info");
    syncHud();
  }

  function syncSoundToggleUi() {
    const label = state.soundEnabled ? "Sound: On" : "Sound: Off";
    const pressed = state.soundEnabled ? "true" : "false";
    [btnSoundHud, btnSoundMenu].forEach(function (btn) {
      if (!btn) return;
      btn.textContent = label;
      btn.setAttribute("aria-pressed", pressed);
      btn.classList.toggle("is-muted", !state.soundEnabled);
    });
  }

  function toggleSound() {
    state.soundEnabled = !state.soundEnabled;
    saveSoundPreference();
    syncSoundToggleUi();
    if (state.soundEnabled) {
      playSoundCue("seal");
    } else {
      stopActiveCueNodes();
    }
  }

  function toggleFriction() {
    if (state.screen !== "playing") return;
    state.frictionMode = state.frictionMode === "high" ? "zero" : "high";
    showFeedback(
      state.frictionMode === "high" ? "HIGH Friction (Brake)" : "ZERO Friction (Coast)",
      state.frictionMode === "high" ? "info" : "warn"
    );
    syncHud();
  }

  function formatElapsedTime(seconds) {
    const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
    const totalTenths = Math.floor(safe * 10 + 1e-6);
    const tenths = totalTenths % 10;
    const totalSeconds = Math.floor(totalTenths / 10);
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return mins + ":" + (secs < 10 ? "0" : "") + secs + "." + tenths;
  }

  function syncHudTimer() {
    if (!hudTimer) return;
    const level = getCurrentLevel();
    const text =
      state.mode === "practice"
        ? (level && level.targetScale
            ? "Target " + level.targetScale + "×"
            : level && level.targetFriction
              ? (level.targetFriction === "high" ? "Brake Drill" : "Coast Drill")
              : "Practice")
        : "Time " + formatElapsedTime(state.elapsedTime);
    if (text !== state.lastTimerText) {
      hudTimer.textContent = text;
      state.lastTimerText = text;
    }
  }

  function syncHud() {
    const level = getCurrentLevel();
    hudLevelName.textContent =
      state.mode === "practice" ? "Practice: " + level.name : level.id + ". " + level.name;
    hudProgress.textContent = "Trace " + state.completedCount + " / " + level.points.length;
    if (btnRetryHud) {
      btnRetryHud.textContent = state.mode === "practice" ? "Reset (R)" : "Retry (R)";
    }
    syncHudTimer();

    // Rebuild or update segmented trace indicator using the level's actual point count
    if (hudProgressSegments.children.length !== level.points.length) {
      hudProgressSegments.innerHTML = "";
      for (let i = 0; i < level.points.length; i++) {
        const seg = document.createElement("span");
        seg.className = "trace-segment";
        hudProgressSegments.appendChild(seg);
      }
    }
    for (let i = 0; i < hudProgressSegments.children.length; i++) {
      const seg = hudProgressSegments.children[i];
      seg.classList.toggle("is-done", i < state.completedCount);
      seg.classList.toggle("is-next", i === state.completedCount);
    }

    hudScaleValue.textContent = state.scale + "×";
    const scaleDownDisabled = state.scale <= SCALES[0];
    const scaleUpDisabled = state.scale >= SCALES[SCALES.length - 1];
    if (document.activeElement === btnScaleDown && scaleDownDisabled) {
      btnScaleUp.focus();
    } else if (document.activeElement === btnScaleUp && scaleUpDisabled) {
      btnScaleDown.focus();
    }
    btnScaleDown.disabled = scaleDownDisabled;
    btnScaleUp.disabled = scaleUpDisabled;

    const isHigh = state.frictionMode === "high";
    btnFrictionToggle.textContent = isHigh ? "▪ High Friction · Brake" : "» Zero Friction · Coast";
    btnFrictionToggle.classList.toggle("friction-high", isHigh);
    btnFrictionToggle.classList.toggle("friction-zero", !isHigh);

    hudHazardStatus.classList.remove("hidden", "is-safe", "is-telegraph", "is-active");
    if (state.mode === "practice") {
      hudHazardStatus.textContent = "Hazard-Free";
      hudHazardStatus.classList.add("is-safe");
    } else if (level.hazard && state.hazardSnapshot) {
      if (state.hazardSnapshot.phase === "telegraph") {
        hudHazardStatus.textContent = "▲ Pressure: Warning " + state.hazardSnapshot.remaining.toFixed(1) + "s";
        hudHazardStatus.classList.add("is-telegraph");
      } else if (state.hazardSnapshot.phase === "active") {
        hudHazardStatus.textContent = "✖ Pressure: ACTIVE";
        hudHazardStatus.classList.add("is-active");
      } else {
        hudHazardStatus.textContent = "✓ Pressure: Clear";
        hudHazardStatus.classList.add("is-safe");
      }
    } else {
      hudHazardStatus.textContent = "✓ Pressure: Safe";
      hudHazardStatus.classList.add("is-safe");
    }

    if (state.screen === "playing" && typeof level.getHint === "function") {
      const hintText = level.getHint(state);
      if (hintText) {
        if (hintText !== state.lastHintText) {
          hintBanner.textContent = hintText;
          state.lastHintText = hintText;
        }
        hintBanner.classList.remove("hidden");
      } else {
        state.lastHintText = "";
        hintBanner.classList.add("hidden");
      }
    }
  }

  // Geometry helpers
  function distancePointToSegment(p, a, b) {
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const lenSq = abx * abx + aby * aby;
    if (lenSq === 0) {
      return Math.hypot(p.x - a.x, p.y - a.y);
    }
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / lenSq));
    const projX = a.x + t * abx;
    const projY = a.y + t * aby;
    return Math.hypot(p.x - projX, p.y - projY);
  }

  function resolveObstacleCollisions(level) {
    if (!level.obstacles || level.obstacles.length === 0) return;

    let collided = false;
    for (let i = 0; i < level.obstacles.length; i++) {
      const obs = level.obstacles[i];
      const rx = WALL_PIVOT.x + obs.x;
      const ry = WALL_PIVOT.y + obs.y;
      const rw = obs.w;
      const rh = obs.h;

      const closestX = Math.max(rx, Math.min(state.wallTip.x, rx + rw));
      const closestY = Math.max(ry, Math.min(state.wallTip.y, ry + rh));
      const dx = state.wallTip.x - closestX;
      const dy = state.wallTip.y - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq < WALL_TIP_RADIUS * WALL_TIP_RADIUS) {
        collided = true;
        if (distSq > 0.0001) {
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const ny = dy / dist;
          const push = WALL_TIP_RADIUS - dist;
          state.wallTip.x += nx * push;
          state.wallTip.y += ny * push;

          // Cancel inward velocity component along collision normal
          const vn = state.velocity.x * nx + state.velocity.y * ny;
          if (vn < 0) {
            state.velocity.x -= vn * nx;
            state.velocity.y -= vn * ny;
          }
        } else {
          // Center is inside rectangle: push out via nearest edge
          const leftPen = state.wallTip.x - rx;
          const rightPen = rx + rw - state.wallTip.x;
          const topPen = state.wallTip.y - ry;
          const bottomPen = ry + rh - state.wallTip.y;
          const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
          if (minPen === leftPen) {
            state.wallTip.x = rx - WALL_TIP_RADIUS;
            state.velocity.x = Math.min(0, state.velocity.x);
          } else if (minPen === rightPen) {
            state.wallTip.x = rx + rw + WALL_TIP_RADIUS;
            state.velocity.x = Math.max(0, state.velocity.x);
          } else if (minPen === topPen) {
            state.wallTip.y = ry - WALL_TIP_RADIUS;
            state.velocity.y = Math.min(0, state.velocity.y);
          } else {
            state.wallTip.y = ry + rh + WALL_TIP_RADIUS;
            state.velocity.y = Math.max(0, state.velocity.y);
          }
        }
      }
    }

    if (collided) {
      state.stylus = clampStylusToBounds(wallTipToStylus(state.wallTip, state.scale));
      state.wallTip = computeWallTip(state.stylus, state.scale);
      state.pointer.clickTarget = null;
      if (state.bumpCooldown <= 0) {
        showFeedback("Bulkhead contact — smaller scale gives finer control", "warn");
        state.bumpCooldown = 1.1;
      }
    }
  }

  function checkPointSweeps(prevTip, currTip) {
    if (state.screen !== "playing") return;
    const level = getCurrentLevel();
    let cueToPlay = null;

    while (state.completedCount < level.points.length) {
      const target = level.points[state.completedCount];
      const worldTarget = {
        x: WALL_PIVOT.x + target.dx,
        y: WALL_PIVOT.y + target.dy
      };

      const dist = distancePointToSegment(worldTarget, prevTip, currTip);
      if (dist <= POINT_HIT_RADIUS) {
        if (target.requiredScale && state.scale !== target.requiredScale) {
          if (state.orderHintCooldown <= 0) {
            showFeedback(
              "Set scale to " + target.requiredScale + "× first (Q / E)",
              "warn"
            );
            state.orderHintCooldown = 1.1;
          }
          break;
        }
        if (target.requiredFriction && state.frictionMode !== target.requiredFriction) {
          if (state.orderHintCooldown <= 0) {
            showFeedback(
              target.requiredFriction === "high"
                ? "Switch to Brake (High Friction) first"
                : "Switch to Coast (Zero Friction) first",
              "warn"
            );
            state.orderHintCooldown = 1.1;
          }
          break;
        }
        state.completedCount += 1;
        showFeedback(
          target.requiredScale
            ? target.requiredScale + "× projection locked!"
            : target.requiredFriction
              ? (target.requiredFriction === "high" ? "Brake lock!" : "Coast glide locked!")
              : "Point " + state.completedCount + " locked!",
          "success"
        );
        syncHud();

        if (state.completedCount >= level.points.length) {
          if (state.mode === "practice") {
            state.practiceCompleted = true;
            cueToPlay = "clear";
            showFeedback(
              level.targetScale
                ? level.targetScale + "× drill complete!"
                : level.targetFriction
                  ? (level.targetFriction === "high" ? "Brake drill complete!" : "Coast drill complete!")
                  : "Practice target complete!",
              "success"
            );
            syncHud();
            break;
          }
          state.completedLevels.add(level.id);
          saveProgress();
          const timeResult = recordCompletionTime(level.id, state.elapsedTime);
          const levels = getLevels();
          if (isFinalLevel(state.levelIndex)) {
            cueToPlay = "campaign";
            renderCampaignCompleteDetails(timeResult);
            setScreen("campaign");
          } else {
            cueToPlay = "clear";
            const nextLevel = levels[state.levelIndex + 1];
            completeChamberEl.textContent = level.id + ". " + level.name;
            completeSummaryEl.textContent =
              state.completedCount + " of " + level.points.length + " points traced · Chamber " +
              (state.levelIndex + 1) + " of " + levels.length;
            if (completeTimeEl) {
              completeTimeEl.textContent = "Time: " + formatElapsedTime(timeResult.runTime);
            }
            if (completeBestBadgeEl) {
              completeBestBadgeEl.classList.toggle("hidden", !timeResult.isNewBest);
            }
            if (completeBestEl) {
              completeBestEl.textContent = "Best: " + formatElapsedTime(timeResult.bestTime);
            }
            completeNextEl.textContent =
              "Next Chamber: " + nextLevel.id + ". " + nextLevel.name;
            setScreen("complete");
          }
          break;
        }
        cueToPlay = "seal";
      } else {
        // Explain why touching an out-of-order point does not lock yet
        if (state.orderHintCooldown <= 0) {
          for (let j = state.completedCount + 1; j < level.points.length; j++) {
            const future = level.points[j];
            const futureWorld = { x: WALL_PIVOT.x + future.dx, y: WALL_PIVOT.y + future.dy };
            if (distancePointToSegment(futureWorld, prevTip, currTip) <= POINT_HIT_RADIUS) {
              showFeedback("Trace Point " + (state.completedCount + 1) + " first", "warn");
              state.orderHintCooldown = 1.2;
              break;
            }
          }
        }
        break;
      }
    }

    if (cueToPlay) {
      playSoundCue(cueToPlay);
    }
  }

  /**
   * Computes current sweeping pressure band phase and position when a level has a hazard.
   */
  function evaluateHazard(level, timer) {
    if (!level.hazard) return null;
    const h = level.hazard;
    const cycleDuration = h.telegraphDuration + h.activeDuration + h.cooldownDuration;
    const laneIndex = Math.floor(timer / cycleDuration) % h.lanes.length;
    const localT = timer % cycleDuration;
    const lane = h.lanes[laneIndex];

    if (localT < h.telegraphDuration) {
      return {
        phase: "telegraph",
        lane: lane,
        remaining: h.telegraphDuration - localT,
        progress: localT / h.telegraphDuration,
        bandTop: null,
        bandBottom: null
      };
    }

    if (localT < h.telegraphDuration + h.activeDuration) {
      const p = (localT - h.telegraphDuration) / h.activeDuration;
      const startTop = lane.direction > 0 ? lane.minY : lane.maxY - h.bandHeight;
      const endTop = lane.direction > 0 ? lane.maxY - h.bandHeight : lane.minY;
      const bandTop = startTop + (endTop - startTop) * p;
      return {
        phase: "active",
        lane: lane,
        remaining: h.telegraphDuration + h.activeDuration - localT,
        progress: p,
        bandTop: bandTop,
        bandBottom: bandTop + h.bandHeight
      };
    }

    return {
      phase: "cooldown",
      lane: lane,
      remaining: cycleDuration - localT,
      progress: 0,
      bandTop: null,
      bandBottom: null
    };
  }

  function checkHazardTouch(prevTip, currTip) {
    if (state.screen !== "playing") return;
    const snap = state.hazardSnapshot;
    if (!snap || snap.phase !== "active") return;

    const minRelY = Math.min(prevTip.y, currTip.y) - WALL_PIVOT.y;
    const maxRelY = Math.max(prevTip.y, currTip.y) - WALL_PIVOT.y;

    if (maxRelY + WALL_TIP_RADIUS >= snap.bandTop && minRelY - WALL_TIP_RADIUS <= snap.bandBottom) {
      triggerFailure("pressure-sweep", { laneName: snap.lane ? snap.lane.name : null });
    }
  }

  function getSteeringInput() {
    let ix = 0;
    let iy = 0;

    if (state.keys.has("KeyA") || state.keys.has("ArrowLeft")) ix -= 1;
    if (state.keys.has("KeyD") || state.keys.has("ArrowRight")) ix += 1;
    if (state.keys.has("KeyW") || state.keys.has("ArrowUp")) iy -= 1;
    if (state.keys.has("KeyS") || state.keys.has("ArrowDown")) iy += 1;

    if (ix !== 0 || iy !== 0) {
      const len = Math.hypot(ix, iy);
      state.pointer.clickTarget = null;
      return { x: ix / len, y: iy / len };
    }

    // Mouse / pointer drag or click-to-steer inside blueprint panel
    let target = null;
    if (state.pointer.down) {
      target = { x: state.pointer.x, y: state.pointer.y };
    } else if (state.pointer.clickTarget) {
      target = state.pointer.clickTarget;
    }

    if (target) {
      const dx = target.x - state.stylus.x;
      const dy = target.y - state.stylus.y;
      const dist = Math.hypot(dx, dy);

      if (!state.pointer.down && dist < 7) {
        state.pointer.clickTarget = null;
        return { x: 0, y: 0 };
      }

      if (dist > 2) {
        const gain = Math.min(1, dist / 10);
        return { x: (dx / dist) * gain, y: (dy / dist) * gain };
      }
    }

    return { x: 0, y: 0 };
  }

  function updateStylusPhysics(dt) {
    const input = getSteeringInput();

    if (state.frictionMode === "high") {
      // High friction: strong acceleration toward desired velocity, stops fast on release
      const targetVx = input.x * MAX_STYLUS_SPEED;
      const targetVy = input.y * MAX_STYLUS_SPEED;
      const maxDelta = 1080 * dt;
      const dvx = targetVx - state.velocity.x;
      const dvy = targetVy - state.velocity.y;
      const dLen = Math.hypot(dvx, dvy);
      if (dLen <= maxDelta || dLen === 0) {
        state.velocity.x = targetVx;
        state.velocity.y = targetVy;
      } else {
        state.velocity.x += (dvx / dLen) * maxDelta;
        state.velocity.y += (dvy / dLen) * maxDelta;
      }
    } else {
      // Zero friction: thrust accelerates stylus, and it coasts freely when input stops
      const accel = 520;
      state.velocity.x += input.x * accel * dt;
      state.velocity.y += input.y * accel * dt;
      const speed = Math.hypot(state.velocity.x, state.velocity.y);
      if (speed > MAX_STYLUS_SPEED) {
        state.velocity.x = (state.velocity.x / speed) * MAX_STYLUS_SPEED;
        state.velocity.y = (state.velocity.y / speed) * MAX_STYLUS_SPEED;
      }
    }

    const nextX = state.stylus.x + state.velocity.x * dt;
    const nextY = state.stylus.y + state.velocity.y * dt;

    const minX = BLUEPRINT_PIVOT.x - BLUEPRINT_HALF_W;
    const maxX = BLUEPRINT_PIVOT.x + BLUEPRINT_HALF_W;
    const minY = BLUEPRINT_PIVOT.y - BLUEPRINT_HALF_H;
    const maxY = BLUEPRINT_PIVOT.y + BLUEPRINT_HALF_H;

    if (nextX < minX) {
      state.stylus.x = minX;
      state.velocity.x = 0;
    } else if (nextX > maxX) {
      state.stylus.x = maxX;
      state.velocity.x = 0;
    } else {
      state.stylus.x = nextX;
    }

    if (nextY < minY) {
      state.stylus.y = minY;
      state.velocity.y = 0;
    } else if (nextY > maxY) {
      state.stylus.y = maxY;
      state.velocity.y = 0;
    } else {
      state.stylus.y = nextY;
    }
  }

  function update(dt) {
    if (state.screen === "paused") return;

    state.time += dt;

    // Update ambient trench bubbles (freeze motion when reduced-motion is preferred)
    if (!prefersReducedMotion()) {
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        b.y -= b.speed * dt;
        if (b.y < WALL_PANEL.y + 18) {
          b.y = WALL_PANEL.y + WALL_PANEL.h - 14;
        }
      }
    }

    if (state.feedback) {
      state.feedback.timer -= dt;
      if (state.feedback.timer <= 0) state.feedback = null;
    }
    if (state.bumpCooldown > 0) state.bumpCooldown -= dt;
    if (state.orderHintCooldown > 0) state.orderHintCooldown -= dt;
    if (state.scalePulse > 0) state.scalePulse = Math.max(0, state.scalePulse - dt);

    if (state.screen !== "playing") return;

    state.elapsedTime += dt;
    syncHudTimer();

    const level = getCurrentLevel();
    state.prevWallTip = { x: state.wallTip.x, y: state.wallTip.y };

    updateStylusPhysics(dt);
    state.wallTip = computeWallTip(state.stylus, state.scale);
    resolveObstacleCollisions(level);

    if (level.hazard) {
      state.hazardTimer += dt;
      state.hazardSnapshot = evaluateHazard(level, state.hazardTimer);
      syncHud();
    }

    checkPointSweeps(state.prevWallTip, state.wallTip);
    checkHazardTouch(state.prevWallTip, state.wallTip);
  }

  // --- Rendering ---
  function drawPanelFrame(rect, title, subtitle) {
    ctx.fillStyle = "#0b1929";
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

    ctx.strokeStyle = "#255666";
    ctx.lineWidth = 2;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

    // Corner rivets
    const inset = 9;
    const corners = [
      [rect.x + inset, rect.y + inset],
      [rect.x + rect.w - inset, rect.y + inset],
      [rect.x + inset, rect.y + rect.h - inset],
      [rect.x + rect.w - inset, rect.y + rect.h - inset]
    ];
    ctx.fillStyle = "#31697c";
    for (let i = 0; i < corners.length; i++) {
      ctx.beginPath();
      ctx.arc(corners[i][0], corners[i][1], 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Panel Header
    ctx.fillStyle = "#102438";
    ctx.fillRect(rect.x + 1, rect.y + 1, rect.w - 2, 32);
    ctx.strokeStyle = "#1e4656";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rect.x, rect.y + 33);
    ctx.lineTo(rect.x + rect.w, rect.y + 33);
    ctx.stroke();

    ctx.fillStyle = "#b6ebf5";
    ctx.font = "bold 13px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(title, rect.x + 16, rect.y + 17);

    if (subtitle) {
      ctx.fillStyle = "#7da8b8";
      ctx.font = "12px 'Segoe UI', sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(subtitle, rect.x + rect.w - 16, rect.y + 17);
    }
  }

  function drawPantographArm(pivot, tip, isWall) {
    const dx = tip.x - pivot.x;
    const dy = tip.y - pivot.y;
    const dist = Math.hypot(dx, dy);

    // Subtle displacement vector dashed line so the scaling vector is unmistakable
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = isWall ? "rgba(78, 197, 212, 0.42)" : "rgba(182, 235, 245, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pivot.x, pivot.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    ctx.restore();

    // Articulated diamond scissor linkage between pivot and tip
    const midX = (pivot.x + tip.x) * 0.5;
    const midY = (pivot.y + tip.y) * 0.5;
    const armHalfLen = isWall ? 145 : 46;
    const halfSpan = Math.min(dist * 0.5, armHalfLen - 4);
    const elbowOffset = Math.sqrt(Math.max(12, armHalfLen * armHalfLen - halfSpan * halfSpan));

    let nx = 0;
    let ny = -1;
    if (dist > 0.5) {
      nx = -dy / dist;
      ny = dx / dist;
    }

    const elbowA = { x: midX + nx * elbowOffset, y: midY + ny * elbowOffset };
    const elbowB = { x: midX - nx * elbowOffset, y: midY - ny * elbowOffset };

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Outer rod shadow
    ctx.strokeStyle = "#123242";
    ctx.lineWidth = isWall ? 8 : 5;
    ctx.beginPath();
    ctx.moveTo(pivot.x, pivot.y);
    ctx.lineTo(elbowA.x, elbowA.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.lineTo(elbowB.x, elbowB.y);
    ctx.closePath();
    ctx.stroke();

    // Muted teal pantograph linkage rods
    ctx.strokeStyle = isWall ? "#2f7889" : "#3a899c";
    ctx.lineWidth = isWall ? 4.2 : 2.6;
    ctx.stroke();

    // Elbow joints
    const jointR = isWall ? 4.5 : 3;
    ctx.fillStyle = "#f2a93b";
    [elbowA, elbowB].forEach(function (joint) {
      ctx.beginPath();
      ctx.arc(joint.x, joint.y, jointR, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawPivotPin(pos, radius, label) {
    ctx.fillStyle = "#183949";
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, radius + 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#4ec5d4";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#f2a93b";
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, radius * 0.55, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = "bold 10px 'Segoe UI', sans-serif";
    const labelW = ctx.measureText(label).width + 10;
    const labelY = pos.y - radius - 22;
    ctx.fillStyle = "rgba(8, 20, 34, 0.86)";
    ctx.fillRect(pos.x - labelW * 0.5, labelY, labelW, 15);

    ctx.fillStyle = "#9fd0de";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, pos.x, labelY + 7.5);
  }

  function drawBlueprintSide() {
    drawPanelFrame(BLUEPRINT_PANEL, "BLUEPRINT (STEER)", "INPUT · 1×");

    const sheetX = BLUEPRINT_PIVOT.x - BLUEPRINT_HALF_W;
    const sheetY = BLUEPRINT_PIVOT.y - BLUEPRINT_HALF_H;
    const sheetW = BLUEPRINT_HALF_W * 2;
    const sheetH = BLUEPRINT_HALF_H * 2;

    // Concise callout above the blueprint grid so steering location is unmistakable
    const steerBannerW = 164;
    const steerBannerH = 22;
    const steerBannerX = BLUEPRINT_PIVOT.x - steerBannerW * 0.5;
    const steerBannerY = sheetY - 40;
    ctx.fillStyle = "rgba(16, 44, 66, 0.92)";
    ctx.fillRect(steerBannerX, steerBannerY, steerBannerW, steerBannerH);
    ctx.strokeStyle = "#4ec5d4";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(steerBannerX, steerBannerY, steerBannerW, steerBannerH);
    ctx.fillStyle = "#b6ebf5";
    ctx.font = "bold 11px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("STEER STYLUS HERE", BLUEPRINT_PIVOT.x, steerBannerY + steerBannerH * 0.5);

    // Blueprint grid area
    ctx.fillStyle = "#0e2940";
    ctx.fillRect(sheetX, sheetY, sheetW, sheetH);

    // Grid lines
    ctx.strokeStyle = "rgba(155, 226, 240, 0.16)";
    ctx.lineWidth = 1;
    const step = 20.5;
    for (let x = sheetX; x <= sheetX + sheetW + 0.5; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, sheetY);
      ctx.lineTo(x, sheetY + sheetH);
      ctx.stroke();
    }
    for (let y = sheetY; y <= sheetY + sheetH + 0.5; y += step) {
      ctx.beginPath();
      ctx.moveTo(sheetX, y);
      ctx.lineTo(sheetX + sheetW, y);
      ctx.stroke();
    }

    // Center crosshairs through pivot
    ctx.strokeStyle = "rgba(155, 226, 240, 0.35)";
    ctx.beginPath();
    ctx.moveTo(sheetX, BLUEPRINT_PIVOT.y);
    ctx.lineTo(sheetX + sheetW, BLUEPRINT_PIVOT.y);
    ctx.moveTo(BLUEPRINT_PIVOT.x, sheetY);
    ctx.lineTo(BLUEPRINT_PIVOT.x, sheetY + sheetH);
    ctx.stroke();

    // Blueprint sheet border
    ctx.strokeStyle = "#7fd4e6";
    ctx.lineWidth = 2;
    ctx.strokeRect(sheetX, sheetY, sheetW, sheetH);

    // Click target indicator if active
    if (state.pointer.clickTarget) {
      ctx.strokeStyle = "rgba(255, 209, 102, 0.7)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(state.pointer.clickTarget.x, state.pointer.clickTarget.y, 7, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Blueprint arm & pivot
    drawPantographArm(BLUEPRINT_PIVOT, state.stylus, false);
    drawPivotPin(BLUEPRINT_PIVOT, 6, "BP PIVOT");

    // Controlled Stylus handle (square collar in Brake vs dashed ring in Coast)
    const stylusColor = state.frictionMode === "zero" ? "#ffd166" : "#6ff7ff";
    if (state.frictionMode === "high") {
      ctx.strokeStyle = "#b6ebf5";
      ctx.lineWidth = 1.6;
      ctx.strokeRect(state.stylus.x - 10, state.stylus.y - 10, 20, 20);
    } else {
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(state.stylus.x, state.stylus.y, 11.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = stylusColor;
    ctx.beginPath();
    ctx.arc(state.stylus.x, state.stylus.y, STYLUS_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Concise STYLUS tag with mode glyph placed below (or above near bottom edge)
    const stylusLabel = state.frictionMode === "high" ? "STYLUS · BRK" : "STYLUS · CST";
    ctx.font = "bold 9px 'Segoe UI', sans-serif";
    const tagW = ctx.measureText(stylusLabel).width + 10;
    const tagH = 14;
    const tagX = Math.max(
      BLUEPRINT_PANEL.x + 10,
      Math.min(BLUEPRINT_PANEL.x + BLUEPRINT_PANEL.w - tagW - 10, state.stylus.x - tagW * 0.5)
    );
    const tagY = state.stylus.y > sheetY + sheetH - 22 ? state.stylus.y - 25 : state.stylus.y + 13;
    ctx.fillStyle = "rgba(8, 20, 34, 0.9)";
    ctx.fillRect(tagX, tagY, tagW, tagH);
    ctx.strokeStyle = stylusColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(tagX, tagY, tagW, tagH);
    ctx.fillStyle = "#e6f4f8";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(stylusLabel, tagX + tagW * 0.5, tagY + tagH * 0.5);

    // Mechanical info readout inside blueprint panel bottom
    ctx.fillStyle = "#102438";
    ctx.fillRect(BLUEPRINT_PANEL.x + 16, BLUEPRINT_PANEL.y + BLUEPRINT_PANEL.h - 108, BLUEPRINT_PANEL.w - 32, 92);
    ctx.strokeStyle = "#1e4656";
    ctx.lineWidth = 1;
    ctx.strokeRect(BLUEPRINT_PANEL.x + 16, BLUEPRINT_PANEL.y + BLUEPRINT_PANEL.h - 108, BLUEPRINT_PANEL.w - 32, 92);

    const dx = Math.round(state.stylus.x - BLUEPRINT_PIVOT.x);
    const dy = Math.round(state.stylus.y - BLUEPRINT_PIVOT.y);
    const wx = Math.round(state.wallTip.x - WALL_PIVOT.x);
    const wy = Math.round(state.wallTip.y - WALL_PIVOT.y);

    ctx.fillStyle = "#92b6c4";
    ctx.font = "12px Consolas, monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("STYLUS (IN)  : (" + dx + ", " + dy + ")", BLUEPRINT_PANEL.x + 26, BLUEPRINT_PANEL.y + BLUEPRINT_PANEL.h - 96);
    ctx.fillStyle = "#b6ebf5";
    ctx.fillText("WALL (" + state.scale + "× OUT): (" + wx + ", " + wy + ")", BLUEPRINT_PANEL.x + 26, BLUEPRINT_PANEL.y + BLUEPRINT_PANEL.h - 75);
    ctx.fillStyle = state.frictionMode === "high" ? "#6fd8e6" : "#ffd166";
    ctx.fillText(
      "CHAMBER MODE : " + (state.frictionMode === "high" ? "HIGH (BRAKE)" : "ZERO (COAST)"),
      BLUEPRINT_PANEL.x + 26,
      BLUEPRINT_PANEL.y + BLUEPRINT_PANEL.h - 54
    );
    ctx.fillStyle = "#7da8b8";
    ctx.font = "11px 'Segoe UI', sans-serif";
    ctx.fillText("Steer left pad -> Scaled projection on wall", BLUEPRINT_PANEL.x + 26, BLUEPRINT_PANEL.y + BLUEPRINT_PANEL.h - 33);
  }

  function drawMechanicalCoupling() {
    const x1 = BLUEPRINT_PANEL.x + BLUEPRINT_PANEL.w;
    const x2 = WALL_PANEL.x;
    const midX = (x1 + x2) * 0.5;
    const midY = BLUEPRINT_PIVOT.y;

    // Connecting linkage bars linking the two panels visibly
    ctx.strokeStyle = "#255666";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(BLUEPRINT_PIVOT.x + 6, midY - 10);
    ctx.lineTo(WALL_PIVOT.x - 10, midY - 10);
    ctx.moveTo(BLUEPRINT_PIVOT.x + 6, midY + 10);
    ctx.lineTo(WALL_PIVOT.x - 10, midY + 10);
    ctx.stroke();

    ctx.strokeStyle = "#3c8899";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1, midY - 10);
    ctx.lineTo(x2, midY - 10);
    ctx.moveTo(x1, midY + 10);
    ctx.lineTo(x2, midY + 10);
    ctx.stroke();

    // Scale gear box in the gap
    const boxW = 38;
    const boxH = 48;
    ctx.fillStyle = state.scalePulse > 0 ? "#245c6e" : "#12293d";
    ctx.fillRect(midX - boxW * 0.5, midY - boxH * 0.5, boxW, boxH);
    ctx.strokeStyle = state.scalePulse > 0 ? "#ffd166" : "#4ec5d4";
    ctx.lineWidth = 2;
    ctx.strokeRect(midX - boxW * 0.5, midY - boxH * 0.5, boxW, boxH);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 14px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(state.scale + "×", midX, midY - 6);

    ctx.fillStyle = "#6ff7ff";
    ctx.font = "bold 11px 'Segoe UI', sans-serif";
    ctx.fillText("→", midX, midY + 12);
  }

  function drawLevelProps(level) {
    const snap = state.hazardSnapshot;
    const reducedMotion = prefersReducedMotion();

    // Vent grilles (recessed intake grates; pulse/tint with matching upper/lower hazard lane)
    if (level.ventGrilles) {
      for (let i = 0; i < level.ventGrilles.length; i++) {
        const g = level.ventGrilles[i];
        const gx = WALL_PIVOT.x + g.x;
        const gy = WALL_PIVOT.y + g.y;
        const matchesActiveLane =
          snap &&
          ((g.y < 0 && snap.lane.direction > 0) || (g.y > 0 && snap.lane.direction < 0));
        const isVentTelegraph = matchesActiveLane && snap.phase === "telegraph";
        const isVentActive = matchesActiveLane && snap.phase === "active";

        ctx.fillStyle = isVentActive
          ? "#381417"
          : isVentTelegraph
            ? "#2d200d"
            : "#0a1c2c";
        ctx.fillRect(gx, gy, g.w, g.h);
        ctx.strokeStyle = isVentActive
          ? "#ff7b6b"
          : isVentTelegraph
            ? "#f2a93b"
            : "#2b6475";
        ctx.lineWidth = isVentActive || isVentTelegraph ? 2 : 1.5;
        ctx.strokeRect(gx, gy, g.w, g.h);

        ctx.strokeStyle = isVentActive
          ? "rgba(255, 138, 101, 0.78)"
          : isVentTelegraph
            ? "rgba(242, 169, 59, 0.68)"
            : "rgba(78, 197, 212, 0.35)";
        ctx.lineWidth = 2;
        for (let sy = gy + 8; sy < gy + g.h - 4; sy += 7) {
          ctx.beginPath();
          ctx.moveTo(gx + 6, sy);
          ctx.lineTo(gx + g.w - 6, sy);
          ctx.stroke();
        }

        if (g.label) {
          ctx.fillStyle = isVentActive
            ? "#ffb4ab"
            : isVentTelegraph
              ? "#ffd685"
              : "rgba(155, 226, 240, 0.55)";
          ctx.font = "bold 9px 'Segoe UI', sans-serif";
          ctx.textAlign = "left";
          ctx.textBaseline = "bottom";
          ctx.fillText(g.label, gx + 2, gy - 2);
        }
      }
    }

    // Safe waiting bay between upper and lower pressure lanes
    if (level.safeZone) {
      const sz = level.safeZone;
      const sx = WALL_PIVOT.x + sz.x;
      const sy = WALL_PIVOT.y + sz.y;

      ctx.save();
      ctx.fillStyle = "rgba(94, 234, 212, 0.08)";
      ctx.fillRect(sx, sy, sz.w, sz.h);
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = "rgba(94, 234, 212, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sx, sy, sz.w, sz.h);
      ctx.restore();

      if (sz.label) {
        ctx.fillStyle = "rgba(147, 245, 228, 0.72)";
        ctx.font = "bold 10px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(sz.label, sx + sz.w * 0.5, sy + sz.h * 0.5);
      }
    }

    // Hatch beside the final point: reflects locked -> ready (final point) -> open (chamber cleared)
    if (level.hatch) {
      const h = level.hatch;
      const hx = WALL_PIVOT.x + h.x;
      const hy = WALL_PIVOT.y + h.y;
      const isOpen = state.completedCount >= level.points.length;
      const isReady = !isOpen && state.completedCount === level.points.length - 1;

      if (isOpen) {
        // Unlocked & open hatch passage (retracted leaves + double exit chevrons)
        ctx.fillStyle = "rgba(94, 234, 212, 0.22)";
        ctx.fillRect(hx - 8, hy - 8, h.w + 16, h.h + 16);

        // Open doorway void
        ctx.fillStyle = "#06262a";
        ctx.fillRect(hx, hy, h.w, h.h);

        // Retracted upper and lower door leaves
        const leafH = 10;
        ctx.fillStyle = "#164d4b";
        ctx.fillRect(hx + 2, hy + 2, h.w - 4, leafH);
        ctx.fillRect(hx + 2, hy + h.h - leafH - 2, h.w - 4, leafH);

        // Inner open aperture highlight
        ctx.strokeStyle = "#5eead4";
        ctx.lineWidth = 2.4;
        ctx.strokeRect(hx, hy, h.w, h.h);

        // Double exit chevron arrows (clear open-passage shape)
        ctx.strokeStyle = "#b7fff2";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(hx + 8, hy + h.h * 0.5 - 5);
        ctx.lineTo(hx + 14, hy + h.h * 0.5);
        ctx.lineTo(hx + 8, hy + h.h * 0.5 + 5);
        ctx.moveTo(hx + 16, hy + h.h * 0.5 - 5);
        ctx.lineTo(hx + 22, hy + h.h * 0.5);
        ctx.lineTo(hx + 16, hy + h.h * 0.5 + 5);
        ctx.stroke();

        // Solid open lamp
        ctx.fillStyle = "#5eead4";
        ctx.beginPath();
        ctx.arc(hx + h.w * 0.5, hy + 7, 3.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#b7fff2";
        ctx.font = "bold 9px 'Segoe UI', sans-serif";
        ctx.textAlign = "right";
        ctx.textBaseline = "bottom";
        ctx.fillText("HATCH OPEN", Math.min(hx + h.w, WALL_PANEL.x + WALL_PANEL.w - 6), hy - 3);
      } else {
        // Locked hatch (padlock bar shape when locked; dashed ready halo when 1 point left)
        const glowAlpha = isReady
          ? (reducedMotion ? 0.24 : 0.18 + Math.sin(state.time * 4.5) * 0.08)
          : 0.12;
        ctx.fillStyle = "rgba(242, 169, 59, " + glowAlpha.toFixed(2) + ")";
        ctx.fillRect(hx - 6, hy - 6, h.w + 12, h.h + 12);

        if (isReady) {
          ctx.save();
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = "#ffd166";
          ctx.lineWidth = 1.6;
          ctx.strokeRect(hx - 5, hy - 5, h.w + 10, h.h + 10);
          ctx.restore();
        }

        // Hatch door frame
        ctx.fillStyle = isReady ? "#213647" : "#162d40";
        ctx.fillRect(hx, hy, h.w, h.h);
        ctx.strokeStyle = isReady ? "#ffd166" : "#f2a93b";
        ctx.lineWidth = isReady ? 2.5 : 2;
        ctx.strokeRect(hx, hy, h.w, h.h);

        // Closed door seam + cross-bar lock symbol when locked vs unlock ring when ready
        ctx.strokeStyle = isReady ? "#93f5e4" : "#4ec5d4";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(hx + 4, hy + h.h * 0.5);
        ctx.lineTo(hx + h.w - 4, hy + h.h * 0.5);
        ctx.stroke();

        if (isReady) {
          ctx.beginPath();
          ctx.arc(hx + h.w * 0.5, hy + h.h * 0.5, 6.5, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          // Crossed lock bar across seam
          ctx.strokeStyle = "#f2a93b";
          ctx.lineWidth = 2;
          ctx.strokeRect(hx + h.w * 0.5 - 5, hy + h.h * 0.5 - 5, 10, 10);
          ctx.beginPath();
          ctx.moveTo(hx + h.w * 0.5 - 3, hy + h.h * 0.5 - 3);
          ctx.lineTo(hx + h.w * 0.5 + 3, hy + h.h * 0.5 + 3);
          ctx.moveTo(hx + h.w * 0.5 + 3, hy + h.h * 0.5 - 3);
          ctx.lineTo(hx + h.w * 0.5 - 3, hy + h.h * 0.5 + 3);
          ctx.stroke();
        }

        // Amber indicator lamp at top of hatch
        const lampPulse = reducedMotion ? 0.85 : 0.65 + Math.sin(state.time * 4) * 0.25;
        ctx.fillStyle = "rgba(242, 169, 59, " + lampPulse.toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(hx + h.w * 0.5, hy + 11, 4.5, 0, Math.PI * 2);
        ctx.fill();

        if (h.label) {
          ctx.fillStyle = isReady ? "#fff3c4" : "#ffd685";
          ctx.font = "bold 9px 'Segoe UI', sans-serif";
          ctx.textAlign = "right";
          ctx.textBaseline = "bottom";
          ctx.fillText(
            isReady ? "HATCH READY" : "HATCH LOCKED",
            Math.min(hx + h.w, WALL_PANEL.x + WALL_PANEL.w - 6),
            hy - 3
          );
        }
      }
    }
  }

  function drawPressureBand(level) {
    const snap = state.hazardSnapshot;
    if (!level.hazard || !snap) return;

    const reducedMotion = prefersReducedMotion();
    const wallInnerX = WALL_PANEL.x + 8;
    const wallInnerW = WALL_PANEL.w - 16;

    if (snap.phase === "telegraph") {
      const topY = WALL_PIVOT.y + snap.lane.minY;
      const height = snap.lane.maxY - snap.lane.minY;
      const entryY = snap.lane.direction > 0 ? topY : topY + height;

      ctx.save();
      ctx.beginPath();
      ctx.rect(wallInnerX, topY, wallInnerW, height);
      ctx.clip();

      // Tinted safe preview background
      ctx.fillStyle = "rgba(242, 169, 59, 0.11)";
      ctx.fillRect(wallInnerX, topY, wallInnerW, height);

      // Diagonal amber warning stripes (static when reduced motion is preferred)
      ctx.strokeStyle = "rgba(242, 169, 59, 0.30)";
      ctx.lineWidth = 10;
      const shift = reducedMotion ? 0 : (state.time * 40) % 36;
      for (let x = wallInnerX - height; x < wallInnerX + wallInnerW + height; x += 36) {
        ctx.beginPath();
        ctx.moveTo(x + shift, topY + height);
        ctx.lineTo(x + shift + height * 0.65, topY);
        ctx.stroke();
      }
      ctx.restore();

      // Highlight the entry edge where the sweep will enter + direction markers
      ctx.fillStyle = "rgba(242, 169, 59, 0.72)";
      const entryBarY = snap.lane.direction > 0 ? entryY : entryY - 4;
      ctx.fillRect(wallInnerX, entryBarY, wallInnerW, 4);

      const arrow = snap.lane.direction > 0 ? "▼" : "▲";
      ctx.fillStyle = "#ffd685";
      ctx.font = "bold 11px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = snap.lane.direction > 0 ? "top" : "bottom";
      const markerY = snap.lane.direction > 0 ? entryY + 5 : entryY - 5;
      ctx.fillText(arrow, wallInnerX + 26, markerY);
      ctx.fillText(arrow, wallInnerX + wallInnerW - 26, markerY);

      // Dashed preview frame
      ctx.save();
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = "#f2a93b";
      ctx.lineWidth = 2;
      ctx.strokeRect(wallInnerX, topY, wallInnerW, height);
      ctx.restore();

      // Clear telegraph label with countdown fill bar
      const boxW = 340;
      const boxH = 26;
      const boxX = WALL_PIVOT.x - boxW * 0.5;
      const boxY = topY + 8;
      ctx.fillStyle = "rgba(28, 20, 8, 0.9)";
      ctx.fillRect(boxX, boxY, boxW, boxH);
      ctx.fillStyle = "rgba(242, 169, 59, 0.25)";
      ctx.fillRect(boxX, boxY, boxW * Math.max(0, Math.min(1, snap.progress)), boxH);
      ctx.strokeStyle = "#f2a93b";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(boxX, boxY, boxW, boxH);

      ctx.fillStyle = "#ffd685";
      ctx.font = "bold 12px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        arrow + " SWEEP WARNING: " + snap.lane.name + " IN " + snap.remaining.toFixed(1) + "s " + arrow,
        WALL_PIVOT.x,
        boxY + boxH * 0.5
      );
    } else if (snap.phase === "active") {
      const laneTop = WALL_PIVOT.y + snap.lane.minY;
      const laneH = snap.lane.maxY - snap.lane.minY;
      const bandTop = WALL_PIVOT.y + snap.bandTop;
      const bandH = level.hazard.bandHeight;
      const leadingY = snap.lane.direction > 0 ? bandTop + bandH : bandTop;
      const trailingY = snap.lane.direction > 0 ? bandTop : bandTop + bandH;

      // Lane boundary frame + subtle swept wake so active sweep travel is clear
      ctx.save();
      ctx.fillStyle = "rgba(232, 88, 72, 0.08)";
      if (snap.lane.direction > 0) {
        ctx.fillRect(wallInnerX, laneTop, wallInnerW, Math.max(0, bandTop - laneTop));
      } else {
        ctx.fillRect(wallInnerX, bandTop + bandH, wallInnerW, Math.max(0, laneTop + laneH - (bandTop + bandH)));
      }
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = "rgba(232, 88, 72, 0.52)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(wallInnerX, laneTop, wallInnerW, laneH);
      ctx.restore();

      // Active crushing depth gradient (kept semi-transparent so trace points remain crisp)
      const grad = ctx.createLinearGradient(0, bandTop, 0, bandTop + bandH);
      grad.addColorStop(0, "rgba(232, 88, 72, 0.30)");
      grad.addColorStop(0.25, "rgba(232, 88, 72, 0.72)");
      grad.addColorStop(0.5, "rgba(255, 138, 76, 0.78)");
      grad.addColorStop(0.75, "rgba(232, 88, 72, 0.72)");
      grad.addColorStop(1, "rgba(232, 88, 72, 0.30)");

      ctx.fillStyle = grad;
      ctx.fillRect(wallInnerX, bandTop, wallInnerW, bandH);

      // Crosshatch hazard texture inside active band (distinct from diagonal telegraph stripes)
      ctx.save();
      ctx.beginPath();
      ctx.rect(wallInnerX, bandTop, wallInnerW, bandH);
      ctx.clip();
      ctx.strokeStyle = "rgba(255, 224, 214, 0.22)";
      ctx.lineWidth = 2;
      for (let x = wallInnerX - bandH; x < wallInnerX + wallInnerW + bandH; x += 28) {
        ctx.beginPath();
        ctx.moveTo(x, bandTop);
        ctx.lineTo(x + bandH, bandTop + bandH);
        ctx.moveTo(x + bandH, bandTop);
        ctx.lineTo(x, bandTop + bandH);
        ctx.stroke();
      }
      ctx.restore();

      // Trailing edge + bright leading sweep edge
      ctx.strokeStyle = "rgba(255, 157, 143, 0.65)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(wallInnerX, trailingY);
      ctx.lineTo(wallInnerX + wallInnerW, trailingY);
      ctx.stroke();

      ctx.strokeStyle = "#ffe0d6";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(wallInnerX, leadingY);
      ctx.lineTo(wallInnerX + wallInnerW, leadingY);
      ctx.stroke();

      // Directional chevrons along the sweep band
      const dirArrow = snap.lane.direction > 0 ? "▼" : "▲";
      ctx.fillStyle = "rgba(255, 240, 235, 0.85)";
      ctx.font = "bold 11px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const chevronY = bandTop + bandH * 0.5;
      ctx.fillText(dirArrow, wallInnerX + 26, chevronY);
      ctx.fillText(dirArrow, wallInnerX + wallInnerW - 26, chevronY);

      // Compact active badge tucked to the left side of the band so center points stay unobstructed
      const badgeW = 200;
      const badgeH = 22;
      const badgeX = wallInnerX + 44;
      const badgeY = chevronY - badgeH * 0.5;
      ctx.fillStyle = "rgba(56, 12, 12, 0.88)";
      ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
      ctx.strokeStyle = "#ff9d8f";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(badgeX, badgeY, badgeW, badgeH);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 11px 'Segoe UI', sans-serif";
      ctx.fillText("CRUSHING DEPTH · ACTIVE", badgeX + badgeW * 0.5, chevronY + 0.5);
    }
  }

  function drawWallSide() {
    const level = getCurrentLevel();
    drawPanelFrame(WALL_PANEL, "ABYSSAL WALL (RESULT)", "PROJECTION " + state.scale + "×");

    // Clip interior of wall panel for clean plating, bubbles, and hazards
    ctx.save();
    ctx.beginPath();
    ctx.rect(WALL_PANEL.x + 2, WALL_PANEL.y + 34, WALL_PANEL.w - 4, WALL_PANEL.h - 36);
    ctx.clip();

    // Subtle navy hull plate grid
    ctx.strokeStyle = "rgba(37, 86, 102, 0.25)";
    ctx.lineWidth = 1;
    for (let x = WALL_PANEL.x + 70; x < WALL_PANEL.x + WALL_PANEL.w; x += 88) {
      ctx.beginPath();
      ctx.moveTo(x, WALL_PANEL.y + 34);
      ctx.lineTo(x, WALL_PANEL.y + WALL_PANEL.h);
      ctx.stroke();
    }
    for (let y = WALL_PANEL.y + 90; y < WALL_PANEL.y + WALL_PANEL.h; y += 90) {
      ctx.beginPath();
      ctx.moveTo(WALL_PANEL.x, y);
      ctx.lineTo(WALL_PANEL.x + WALL_PANEL.w, y);
      ctx.stroke();
    }

    // Trench vents at bottom of wall
    for (let vx = WALL_PANEL.x + 110; vx < WALL_PANEL.x + WALL_PANEL.w - 60; vx += 210) {
      ctx.fillStyle = "#143044";
      ctx.fillRect(vx - 26, WALL_PANEL.y + WALL_PANEL.h - 14, 52, 14);
      ctx.fillStyle = "rgba(78, 197, 212, 0.22)";
      ctx.fillRect(vx - 16, WALL_PANEL.y + WALL_PANEL.h - 16, 32, 4);
    }

    // Slow rising bubbles (static when reduced motion is preferred)
    const reducedMotion = prefersReducedMotion();
    for (let i = 0; i < bubbles.length; i++) {
      const b = bubbles[i];
      const wobbleX = reducedMotion ? b.x : b.x + Math.sin(state.time * 1.1 + b.phase) * 4;
      ctx.strokeStyle = "rgba(155, 226, 240, 0.28)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(wobbleX, b.y, b.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Current scale reach boundary on the wall
    const reachW = BLUEPRINT_HALF_W * 2 * state.scale;
    const reachH = BLUEPRINT_HALF_H * 2 * state.scale;
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = "rgba(127, 212, 230, 0.28)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(
      WALL_PIVOT.x - reachW * 0.5,
      WALL_PIVOT.y - reachH * 0.5,
      reachW,
      reachH
    );
    ctx.restore();

    ctx.fillStyle = "rgba(127, 212, 230, 0.52)";
    ctx.font = "11px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "bottom";
    ctx.fillText(
      state.scale + "× SCALED REACH",
      WALL_PIVOT.x - reachW * 0.5 + 6,
      WALL_PIVOT.y - reachH * 0.5 - 3
    );

    // Optional Vent Lock chamber details (vent grilles, safe bay, amber-lit hatch)
    drawLevelProps(level);

    // Draw pressure band hazard behind points/arm so trace points stay easy to read
    drawPressureBand(level);

    // Bulkhead obstacles / tight passages
    if (level.obstacles) {
      for (let i = 0; i < level.obstacles.length; i++) {
        const obs = level.obstacles[i];
        const rx = WALL_PIVOT.x + obs.x;
        const ry = WALL_PIVOT.y + obs.y;

        ctx.fillStyle = "#163347";
        ctx.fillRect(rx, ry, obs.w, obs.h);
        ctx.strokeStyle = "#3a7b8c";
        ctx.lineWidth = 2;
        ctx.strokeRect(rx, ry, obs.w, obs.h);

        // Caution edge trim
        ctx.fillStyle = "rgba(242, 169, 59, 0.45)";
        ctx.fillRect(rx + 2, ry + 2, obs.w - 4, 4);
        ctx.fillRect(rx + 2, ry + obs.h - 6, obs.w - 4, 4);

        if (obs.label && obs.w >= 58) {
          ctx.fillStyle = "#8cb8c7";
          ctx.font = "bold 10px 'Segoe UI', sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(obs.label, rx + obs.w * 0.5, ry + obs.h * 0.5);
        }
      }
    }

    // Faint guide lines between tracing points + glowing completed segments
    const worldPts = level.points.map(function (pt) {
      return { x: WALL_PIVOT.x + pt.dx, y: WALL_PIVOT.y + pt.dy };
    });

    if (worldPts.length > 1) {
      ctx.save();
      ctx.setLineDash([7, 6]);
      ctx.strokeStyle = "rgba(182, 235, 245, 0.34)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(worldPts[0].x, worldPts[0].y);
      for (let i = 1; i < worldPts.length; i++) {
        ctx.lineTo(worldPts[i].x, worldPts[i].y);
      }
      ctx.stroke();
      ctx.restore();

      // Completed trace segments
      if (state.completedCount > 1) {
        ctx.strokeStyle = "#5eead4";
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(worldPts[0].x, worldPts[0].y);
        for (let i = 1; i < state.completedCount; i++) {
          ctx.lineTo(worldPts[i].x, worldPts[i].y);
        }
        ctx.stroke();
      }
    }

    // Draw numbered tracing points with distinct shapes/labels per state
    for (let i = 0; i < worldPts.length; i++) {
      const pt = worldPts[i];
      const isDone = i < state.completedCount;
      const isNext = i === state.completedCount;

      if (isDone) {
        // Sealed point: solid hexagon + checkmark badge + teal palette
        const r = 13.5;
        ctx.beginPath();
        for (let s = 0; s < 6; s++) {
          const angle = (Math.PI / 3) * s - Math.PI / 6;
          const vx = pt.x + Math.cos(angle) * r;
          const vy = pt.y + Math.sin(angle) * r;
          if (s === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.fillStyle = "#165952";
        ctx.fill();
        ctx.strokeStyle = "#5eead4";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = "#c9fff5";
        ctx.font = "bold 12px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(i + 1), pt.x, pt.y + 0.5);

        // Small corner checkmark badge for sealed state
        const cx = pt.x + 11;
        const cy = pt.y - 11;
        ctx.fillStyle = "#5eead4";
        ctx.beginPath();
        ctx.arc(cx, cy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#072624";
        ctx.lineWidth = 1.8;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(cx - 2.6, cy + 0.2);
        ctx.lineTo(cx - 0.6, cy + 2.3);
        ctx.lineTo(cx + 2.8, cy - 2.1);
        ctx.stroke();
      } else if (isNext) {
        // Next required point: pulsing outer ring (static when reduced motion is preferred), reticle ticks, double outline, and NEXT badge
        const pulse = reducedMotion ? 22 : 21 + Math.sin(state.time * 5) * 3.5;
        ctx.strokeStyle = "rgba(255, 209, 102, 0.52)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pulse, 0, Math.PI * 2);
        ctx.stroke();

        // Cardinal crosshair ticks around next point
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 2.2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y - 24);
        ctx.lineTo(pt.x, pt.y - 17);
        ctx.moveTo(pt.x, pt.y + 17);
        ctx.lineTo(pt.x, pt.y + 24);
        ctx.moveTo(pt.x - 24, pt.y);
        ctx.lineTo(pt.x - 17, pt.y);
        ctx.moveTo(pt.x + 17, pt.y);
        ctx.lineTo(pt.x + 24, pt.y);
        ctx.stroke();

        ctx.fillStyle = "#6b4a10";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 15, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.strokeStyle = "#fff6cf";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 11.5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 13px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(i + 1), pt.x, pt.y + 0.5);

        // Concise NEXT pill label positioned cleanly inside the wall panel
        const rawPt = level.points[i];
        const nextText =
          rawPt && rawPt.requiredScale
            ? "TARGET · " + rawPt.requiredScale + "×"
            : rawPt && rawPt.requiredFriction
              ? "TARGET · " + (rawPt.requiredFriction === "high" ? "BRAKE" : "COAST")
              : "NEXT";
        ctx.font = "bold 9px 'Segoe UI', sans-serif";
        const badgeW = Math.max(38, ctx.measureText(nextText).width + 12);
        const badgeH = 15;
        const badgeY = pt.y - WALL_PANEL.y < 86 ? pt.y + 26 : pt.y - 34;
        ctx.fillStyle = "rgba(31, 22, 6, 0.94)";
        ctx.fillRect(pt.x - badgeW * 0.5, badgeY - badgeH * 0.5, badgeW, badgeH);
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 1.2;
        ctx.strokeRect(pt.x - badgeW * 0.5, badgeY - badgeH * 0.5, badgeW, badgeH);

        ctx.fillStyle = "#ffd166";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(nextText, pt.x, badgeY + 0.5);
      } else {
        // Upcoming point: smaller dashed circle
        ctx.save();
        ctx.fillStyle = "#0e2236";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 12, 0, Math.PI * 2);
        ctx.fill();

        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = "#679eb0";
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = "#9bc6d4";
        ctx.font = "bold 12px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(i + 1), pt.x, pt.y + 0.5);
      }
    }

    // Pantograph wall arm, pivot, and large wall tip
    drawPantographArm(WALL_PIVOT, state.wallTip, true);
    drawPivotPin(WALL_PIVOT, 8, "WALL PIVOT");

      // Projected Wall Tip (square grip collar in Brake vs dashed glide ring in Coast)
    const tipColor = state.frictionMode === "zero" ? "#ffd166" : "#6ff7ff";
    ctx.fillStyle = state.frictionMode === "zero" ? "rgba(255, 209, 102, 0.2)" : "rgba(111, 247, 255, 0.2)";
    ctx.beginPath();
    ctx.arc(state.wallTip.x, state.wallTip.y, WALL_TIP_RADIUS + 8, 0, Math.PI * 2);
    ctx.fill();

    if (state.frictionMode === "high") {
      ctx.strokeStyle = "#b6ebf5";
      ctx.lineWidth = 1.8;
      ctx.strokeRect(
        state.wallTip.x - (WALL_TIP_RADIUS + 5),
        state.wallTip.y - (WALL_TIP_RADIUS + 5),
        (WALL_TIP_RADIUS + 5) * 2,
        (WALL_TIP_RADIUS + 5) * 2
      );
    } else {
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = tipColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(state.wallTip.x, state.wallTip.y, WALL_TIP_RADIUS + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = "#0b2436";
    ctx.beginPath();
    ctx.arc(state.wallTip.x, state.wallTip.y, WALL_TIP_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = tipColor;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(state.wallTip.x, state.wallTip.y, 4, 0, Math.PI * 2);
    ctx.fill();

    // Concise projection label clamped inside wall panel interior
    const tipLabel = "WALL TIP · " + state.scale + "× · " + (state.frictionMode === "high" ? "BRK" : "CST");
    ctx.font = "bold 9px 'Segoe UI', sans-serif";
    const tipTagW = ctx.measureText(tipLabel).width + 10;
    const tipTagH = 14;
    const tipTagX = Math.max(
      WALL_PANEL.x + 8,
      Math.min(WALL_PANEL.x + WALL_PANEL.w - tipTagW - 8, state.wallTip.x - tipTagW * 0.5)
    );
    const tipTagY = state.wallTip.y > WALL_PANEL.y + WALL_PANEL.h - 34 ? state.wallTip.y - 30 : state.wallTip.y + 18;
    ctx.fillStyle = "rgba(8, 20, 34, 0.9)";
    ctx.fillRect(tipTagX, tipTagY, tipTagW, tipTagH);
    ctx.strokeStyle = tipColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(tipTagX, tipTagY, tipTagW, tipTagH);
    ctx.fillStyle = "#e6f4f8";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(tipLabel, tipTagX + tipTagW * 0.5, tipTagY + tipTagH * 0.5);

    // Brief feedback toast inside top-right of wall panel
    if (state.feedback) {
      const f = state.feedback;
      const borderColor =
        f.tone === "success"
          ? "#5eead4"
          : f.tone === "warn"
            ? "#f2a93b"
            : f.tone === "danger"
              ? "#e85848"
              : "#4ec5d4";

      ctx.font = "bold 13px 'Segoe UI', sans-serif";
      const textW = ctx.measureText(f.text).width;
      const boxW = textW + 24;
      const boxX = WALL_PANEL.x + WALL_PANEL.w - boxW - 14;
      const boxY = WALL_PANEL.y + 44;

      ctx.fillStyle = "rgba(8, 20, 34, 0.92)";
      ctx.fillRect(boxX, boxY, boxW, 28);
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(boxX, boxY, boxW, 28);

      ctx.fillStyle = "#eef9fc";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(f.text, boxX + boxW * 0.5, boxY + 14);
    }

    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = "#07111c";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    drawBlueprintSide();
    drawWallSide();
    drawMechanicalCoupling();
  }

  // --- Input Handling ---
  function canvasPointFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    const w = rect.width || 1;
    const h = rect.height || 1;
    return {
      x: (e.clientX - rect.left) * (CANVAS_W / w),
      y: (e.clientY - rect.top) * (CANVAS_H / h)
    };
  }

  function isInsideBlueprintPanel(pt, edgePad) {
    const pad = edgePad || 0;
    return (
      pt.x >= BLUEPRINT_PANEL.x - pad &&
      pt.x <= Math.min(WALL_PANEL.x - 4, BLUEPRINT_PANEL.x + BLUEPRINT_PANEL.w + pad) &&
      pt.y >= BLUEPRINT_PANEL.y + 34 - pad &&
      pt.y <= BLUEPRINT_PANEL.y + BLUEPRINT_PANEL.h + pad
    );
  }

  function isInsideWallPanel(pt) {
    return (
      pt.x >= WALL_PANEL.x &&
      pt.x <= WALL_PANEL.x + WALL_PANEL.w &&
      pt.y >= WALL_PANEL.y &&
      pt.y <= WALL_PANEL.y + WALL_PANEL.h
    );
  }

  canvas.addEventListener("pointerdown", function (e) {
    if (state.screen !== "playing") return;
    if (state.pointer.down && state.pointer.activeId !== e.pointerId) return;
    const pt = canvasPointFromEvent(e);
    const touchPad = e.pointerType === "touch" ? 12 : 0;
    if (!isInsideBlueprintPanel(pt, touchPad)) {
      if (isInsideWallPanel(pt)) {
        showFeedback("Steer from the left Blueprint panel", "warn");
      }
      return;
    }

    const clamped = clampStylusToBounds(pt);
    state.pointer.down = true;
    state.pointer.activeId = e.pointerId;
    state.pointer.pointerType = e.pointerType || "mouse";
    state.pointer.x = clamped.x;
    state.pointer.y = clamped.y;
    state.pointer.downStart = { x: clamped.x, y: clamped.y };
    state.pointer.dragDistance = 0;
    state.pointer.clickTarget = null;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (_) {
      // Synthetic or detached events may not support capture
    }
  });

  canvas.addEventListener("pointermove", function (e) {
    if (!state.pointer.down || e.pointerId !== state.pointer.activeId) return;
    const pt = clampStylusToBounds(canvasPointFromEvent(e));
    if (state.pointer.downStart) {
      state.pointer.dragDistance = Math.hypot(
        pt.x - state.pointer.downStart.x,
        pt.y - state.pointer.downStart.y
      );
    }
    state.pointer.x = pt.x;
    state.pointer.y = pt.y;
  });

  function finishPointer(e) {
    if (!state.pointer.down || e.pointerId !== state.pointer.activeId) return;
    state.pointer.down = false;
    const tapMax = state.pointer.pointerType === "touch" ? 16 : 6;
    if (e.type === "pointerup" && state.pointer.dragDistance < tapMax) {
      state.pointer.clickTarget = { x: state.pointer.x, y: state.pointer.y };
    }
    try {
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    } catch (_) {
      // Ignore capture errors when pointer is already released
    }
    state.pointer.activeId = null;
    state.pointer.pointerType = null;
  }

  canvas.addEventListener("pointerup", finishPointer);
  canvas.addEventListener("pointercancel", finishPointer);
  canvas.addEventListener("lostpointercapture", finishPointer);

  // Prevent browser touch scrolling and synthetic post-drag ghost clicks on overlays
  canvas.addEventListener(
    "touchstart",
    function (e) {
      if (state.screen === "playing" && e.cancelable) {
        e.preventDefault();
      }
    },
    { passive: false }
  );
  canvas.addEventListener(
    "touchmove",
    function (e) {
      if (state.screen === "playing" && e.cancelable) {
        e.preventDefault();
      }
    },
    { passive: false }
  );

  function getModalFocusables(screen) {
    if (screen === "menu") {
      return [btnContinue, btnPlay, btnLevelSelect, btnPractice, btnRecords, btnControls, btnSoundMenu].filter(function (btn) {
        return btn && !btn.classList.contains("hidden");
      });
    }
    if (screen === "levels") {
      const cards = Array.from(levelListEl.querySelectorAll("button:not(:disabled)"));
      return cards.concat([btnLevelsBack]);
    }
    if (screen === "records") {
      const replayBtns = recordsListEl
        ? Array.from(recordsListEl.querySelectorAll(".record-replay-btn:not(:disabled)"))
        : [];
      return replayBtns.concat([btnRecordsExport, btnRecordsImport, btnRecordsBack]).filter(Boolean);
    }
    if (screen === "controls") return [btnControlsBack];
    if (screen === "playing") {
      const base = [btnScaleDown, btnScaleUp, btnFrictionToggle, btnSoundHud, btnPauseHud, btnRetryHud, btnMenuHud];
      if (state.mode === "practice" && practiceBar) {
        const pBtns = Array.from(practiceBar.querySelectorAll("button"));
        return base.concat(pBtns).filter(function (btn) {
          return btn && !btn.disabled;
        });
      }
      return base.filter(function (btn) {
        return !btn.disabled;
      });
    }
    if (screen === "paused") return [btnPauseResume, btnPauseRestart, btnPauseMenu];
    if (screen === "complete") return [btnNextLevel, btnCompleteRetry, btnCompleteMenu];
    if (screen === "fail") return [btnFailRetry, btnFailMenu];
    if (screen === "campaign") return [btnCampaignMenu, btnCampaignReplay, btnCampaignLevels];
    return null;
  }

  window.addEventListener("keydown", function (e) {
    // Prevent held Enter/Space from auto-repeating overlay/menu button clicks
    if (e.repeat && (e.code === "Enter" || e.code === "Space")) {
      e.preventDefault();
      return;
    }

    // Only let Esc toggle pause during gameplay or while pause overlay is open
    if (e.code === "Escape" && !e.repeat) {
      if (state.screen === "playing") {
        e.preventDefault();
        pauseGame();
        return;
      }
      if (state.screen === "paused") {
        e.preventDefault();
        resumeGame();
        return;
      }
    }

    // Keep Tab focus trapped inside active modal overlays (paused, complete, fail, campaign)
    const modalFocusables = getModalFocusables(state.screen);
    if (modalFocusables && e.code === "Tab") {
      e.preventDefault();
      const idx = modalFocusables.indexOf(document.activeElement);
      const nextIdx = e.shiftKey
        ? (idx <= 0 ? modalFocusables.length - 1 : idx - 1)
        : (idx === -1 || idx === modalFocusables.length - 1 ? 0 : idx + 1);
      modalFocusables[nextIdx].focus();
      return;
    }

    // Allow R to retry during play, complete, or fail overlays
    if (e.code === "KeyR" && !e.repeat) {
      if (state.screen === "playing" || state.screen === "complete" || state.screen === "fail") {
        e.preventDefault();
        restartCurrentLevel();
        return;
      }
    }

    if (state.screen !== "playing") return;

    if (
      e.code === "ArrowUp" ||
      e.code === "ArrowDown" ||
      e.code === "ArrowLeft" ||
      e.code === "ArrowRight" ||
      e.code === "Space"
    ) {
      e.preventDefault();
    }

    state.keys.add(e.code);

    if (!e.repeat) {
      if (e.code === "KeyQ") setScale(-1);
      else if (e.code === "KeyE") setScale(1);
      else if (e.code === "Space") toggleFriction();
    }
  });

  window.addEventListener("keyup", function (e) {
    state.keys.delete(e.code);
  });

  window.addEventListener("blur", function () {
    clearInputState();
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      if (state.screen === "playing") {
        pauseGame();
      } else {
        clearInputState();
      }
    }
  });

  // --- Menu & HUD Button Wiring ---
  function renderCampaignCompleteDetails(finalTimeResult) {
    const levels = getLevels();
    let clearedCount = 0;
    levels.forEach(function (lvl) {
      if (state.completedLevels.has(lvl.id)) clearedCount += 1;
    });
    if (campaignSummaryEl) {
      campaignSummaryEl.textContent = clearedCount + " of " + levels.length + " chambers cleared";
    }
    if (campaignTimeEl) {
      campaignTimeEl.textContent = finalTimeResult
        ? "Time: " + formatElapsedTime(finalTimeResult.runTime) + " (Best: " + formatElapsedTime(finalTimeResult.bestTime) + ")"
        : "";
    }
    if (campaignBestBadgeEl) {
      campaignBestBadgeEl.classList.toggle("hidden", !(finalTimeResult && finalTimeResult.isNewBest));
    }
    if (campaignChambersEl) {
      campaignChambersEl.innerHTML = "";
      levels.forEach(function (lvl) {
        const isCleared = state.completedLevels.has(lvl.id);
        const li = document.createElement("li");
        li.className = "campaign-chamber-item" + (isCleared ? " is-cleared" : "");
        li.textContent = (isCleared ? "✓ " : "") + lvl.id + ". " + lvl.name;
        campaignChambersEl.appendChild(li);
      });
    }
  }

  function createLevelPreviewSvg(lvl) {
    const svgNs = "http://www.w3.org/2000/svg";
    const vw = 220;
    const vh = 96;

    function mapX(dx) {
      return ((dx + 345) / 690) * (vw - 12) + 6;
    }
    function mapY(dy) {
      return ((dy + 225) / 450) * (vh - 10) + 5;
    }

    const svg = document.createElementNS(svgNs, "svg");
    svg.setAttribute("class", "level-preview-svg");
    svg.setAttribute("viewBox", "0 0 " + vw + " " + vh);
    svg.setAttribute("aria-hidden", "true");

    // Background & subtle blueprint grid
    const bg = document.createElementNS(svgNs, "rect");
    bg.setAttribute("x", "0.5");
    bg.setAttribute("y", "0.5");
    bg.setAttribute("width", String(vw - 1));
    bg.setAttribute("height", String(vh - 1));
    bg.setAttribute("rx", "3");
    bg.setAttribute("fill", "#081726");
    bg.setAttribute("stroke", "#255666");
    svg.appendChild(bg);

    let gridD = "";
    for (let gx = 22; gx < vw; gx += 22) {
      gridD += "M" + gx + " 1V" + (vh - 1) + " ";
    }
    for (let gy = 24; gy < vh; gy += 24) {
      gridD += "M1 " + gy + "H" + (vw - 1) + " ";
    }
    const grid = document.createElementNS(svgNs, "path");
    grid.setAttribute("d", gridD.trim());
    grid.setAttribute("stroke", "#9be2f0");
    grid.setAttribute("stroke-opacity", "0.1");
    grid.setAttribute("stroke-width", "1");
    svg.appendChild(grid);

    // Optional pressure sweep preview bands from level hazard config
    if (lvl.hazard && lvl.hazard.lanes) {
      lvl.hazard.lanes.forEach(function (lane) {
        const y1 = mapY(lane.minY);
        const y2 = mapY(lane.maxY);
        const band = document.createElementNS(svgNs, "rect");
        band.setAttribute("x", "2");
        band.setAttribute("y", y1.toFixed(1));
        band.setAttribute("width", String(vw - 4));
        band.setAttribute("height", Math.max(2, y2 - y1).toFixed(1));
        band.setAttribute("fill", "#f2a93b");
        band.setAttribute("fill-opacity", "0.09");
        band.setAttribute("stroke", "#f2a93b");
        band.setAttribute("stroke-opacity", "0.3");
        band.setAttribute("stroke-width", "0.8");
        band.setAttribute("stroke-dasharray", "3 3");
        svg.appendChild(band);
      });
    }

    // Bulkhead obstacles from level data
    if (lvl.obstacles) {
      lvl.obstacles.forEach(function (obs) {
        const x1 = mapX(obs.x);
        const y1 = mapY(obs.y);
        const x2 = mapX(obs.x + obs.w);
        const y2 = mapY(obs.y + obs.h);
        const rect = document.createElementNS(svgNs, "rect");
        rect.setAttribute("x", x1.toFixed(1));
        rect.setAttribute("y", y1.toFixed(1));
        rect.setAttribute("width", Math.max(2, x2 - x1).toFixed(1));
        rect.setAttribute("height", Math.max(2, y2 - y1).toFixed(1));
        rect.setAttribute("fill", "#16384d");
        rect.setAttribute("stroke", "#3a7b8c");
        rect.setAttribute("stroke-width", "1");
        svg.appendChild(rect);
      });
    }

    // Amber-lit hatch indicator if present (Level 4)
    if (lvl.hatch) {
      const hx = mapX(lvl.hatch.x);
      const hy = mapY(lvl.hatch.y);
      const hw = mapX(lvl.hatch.x + lvl.hatch.w) - hx;
      const hh = mapY(lvl.hatch.y + lvl.hatch.h) - hy;
      const hatch = document.createElementNS(svgNs, "rect");
      hatch.setAttribute("x", hx.toFixed(1));
      hatch.setAttribute("y", hy.toFixed(1));
      hatch.setAttribute("width", Math.max(3, hw).toFixed(1));
      hatch.setAttribute("height", Math.max(4, hh).toFixed(1));
      hatch.setAttribute("fill", "#3b2c12");
      hatch.setAttribute("stroke", "#f2a93b");
      hatch.setAttribute("stroke-width", "1.1");
      svg.appendChild(hatch);
    }

    // Initial wall tip position -> Point 1 dashed lead-in
    const startWallX = mapX(lvl.startStylus.x * lvl.startScale);
    const startWallY = mapY(lvl.startStylus.y * lvl.startScale);
    if (lvl.points.length > 0) {
      const lead = document.createElementNS(svgNs, "line");
      lead.setAttribute("x1", startWallX.toFixed(1));
      lead.setAttribute("y1", startWallY.toFixed(1));
      lead.setAttribute("x2", mapX(lvl.points[0].dx).toFixed(1));
      lead.setAttribute("y2", mapY(lvl.points[0].dy).toFixed(1));
      lead.setAttribute("stroke", "#6ff7ff");
      lead.setAttribute("stroke-opacity", "0.45");
      lead.setAttribute("stroke-width", "1.2");
      lead.setAttribute("stroke-dasharray", "3 2");
      svg.appendChild(lead);

      const startDot = document.createElementNS(svgNs, "circle");
      startDot.setAttribute("cx", startWallX.toFixed(1));
      startDot.setAttribute("cy", startWallY.toFixed(1));
      startDot.setAttribute("r", "2.4");
      startDot.setAttribute("fill", "#081726");
      startDot.setAttribute("stroke", "#6ff7ff");
      startDot.setAttribute("stroke-width", "1.3");
      svg.appendChild(startDot);
    }

    // Main trace route polyline across lvl.points
    if (lvl.points.length > 1) {
      const poly = document.createElementNS(svgNs, "polyline");
      poly.setAttribute(
        "points",
        lvl.points
          .map(function (pt) {
            return mapX(pt.dx).toFixed(1) + "," + mapY(pt.dy).toFixed(1);
          })
          .join(" ")
      );
      poly.setAttribute("fill", "none");
      poly.setAttribute("stroke", "#7fd4e6");
      poly.setAttribute("stroke-width", "1.8");
      poly.setAttribute("stroke-linecap", "round");
      poly.setAttribute("stroke-linejoin", "round");
      svg.appendChild(poly);
    }

    // Route point nodes
    lvl.points.forEach(function (pt, idx) {
      const isLast = idx === lvl.points.length - 1;
      const node = document.createElementNS(svgNs, "circle");
      node.setAttribute("cx", mapX(pt.dx).toFixed(1));
      node.setAttribute("cy", mapY(pt.dy).toFixed(1));
      node.setAttribute("r", isLast ? "3.2" : "2.4");
      node.setAttribute("fill", isLast ? "#ffd166" : "#b6ebf5");
      svg.appendChild(node);
    });

    return svg;
  }

  function isLevelPlayable(lvl) {
    return !lvl.locked;
  }

  function buildLevelSelectList() {
    levelListEl.innerHTML = "";
    const levels = getLevels();
    let clearedCount = 0;

    levels.forEach(function (lvl, idx) {
      const playable = isLevelPlayable(lvl);
      const completed = state.completedLevels.has(lvl.id);
      if (completed) clearedCount += 1;

      const cardBtn = document.createElement("button");
      cardBtn.type = "button";
      cardBtn.className = "level-card-btn";
      if (completed) cardBtn.classList.add("is-completed");
      if (!playable) {
        cardBtn.classList.add("is-locked");
        cardBtn.disabled = true;
        cardBtn.setAttribute("aria-disabled", "true");
      }

      cardBtn.addEventListener("click", function () {
        if (state.screen !== "levels" || !playable) return;
        loadLevel(idx);
      });

      const header = document.createElement("span");
      header.className = "level-card-header";

      const title = document.createElement("span");
      title.className = "level-card-title";
      title.textContent = lvl.id + ". " + lvl.name;

      const status = document.createElement("span");
      status.className = "level-card-status " + (completed ? "is-completed" : playable ? "is-open" : "is-locked");
      status.textContent = completed ? "✓ Cleared" : playable ? "Open" : "Locked";

      header.appendChild(title);
      header.appendChild(status);

      const preview = createLevelPreviewSvg(lvl);

      const desc = document.createElement("span");
      desc.className = "level-card-desc";
      desc.textContent = lvl.cardDescription || lvl.subtitle;

      const tagsEl = document.createElement("span");
      tagsEl.className = "level-card-tags";
      const tags = Array.isArray(lvl.mechanicTags) && lvl.mechanicTags.length > 0
        ? lvl.mechanicTags
        : [lvl.points.length + " Pts"];
      tags.forEach(function (tag) {
        const chip = document.createElement("span");
        chip.className = "level-card-tag";
        chip.textContent = tag;
        tagsEl.appendChild(chip);
      });

      const footer = document.createElement("span");
      footer.className = "level-card-footer";

      const bestTime = state.bestTimes[lvl.id];
      const hasBest = typeof bestTime === "number" && Number.isFinite(bestTime);
      const bestEl = document.createElement("span");
      bestEl.className = "level-card-best" + (hasBest ? "" : " is-empty");
      bestEl.textContent = hasBest
        ? "Best " + formatElapsedTime(bestTime)
        : "Best —";

      const actionEl = document.createElement("span");
      actionEl.className = "level-card-action";
      actionEl.textContent = completed ? "Replay →" : playable ? "Play →" : "Locked";

      footer.appendChild(bestEl);
      footer.appendChild(actionEl);

      cardBtn.setAttribute(
        "aria-label",
        "Chamber " + lvl.id + ": " + lvl.name + ", " +
        (completed ? "Cleared" : playable ? "Open" : "Locked") + ", " +
        (hasBest ? "Best " + formatElapsedTime(bestTime) : "No best time recorded") + ", " +
        tags.join(", ")
      );

      cardBtn.appendChild(header);
      cardBtn.appendChild(preview);
      cardBtn.appendChild(desc);
      cardBtn.appendChild(tagsEl);
      cardBtn.appendChild(footer);
      levelListEl.appendChild(cardBtn);
    });

    if (levelsProgressSummaryEl) {
      levelsProgressSummaryEl.textContent =
        clearedCount + " of " + levels.length + " chambers cleared";
    }
  }

  function setRecordsBackupStatus(text, tone) {
    if (!recordsBackupStatusEl) return;
    recordsBackupStatusEl.textContent = text;
    recordsBackupStatusEl.classList.remove("hidden", "is-success", "is-info", "is-error");
    if (tone === "success") recordsBackupStatusEl.classList.add("is-success");
    else if (tone === "info") recordsBackupStatusEl.classList.add("is-info");
    else if (tone === "error") recordsBackupStatusEl.classList.add("is-error");
  }

  function clearRecordsBackupStatus() {
    if (!recordsBackupStatusEl) return;
    recordsBackupStatusEl.textContent = "";
    recordsBackupStatusEl.classList.add("hidden");
    recordsBackupStatusEl.classList.remove("is-success", "is-info", "is-error");
  }

  function createProgressBackupObject() {
    const sortedCleared = Array.from(state.completedLevels).sort(function (a, b) {
      return a - b;
    });
    const bestCopy = {};
    getLevels().forEach(function (lvl) {
      const val = state.bestTimes[lvl.id];
      if (typeof val === "number" && Number.isFinite(val) && val >= 0) {
        bestCopy[String(lvl.id)] = val;
      }
    });
    return {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      clearedChambers: sortedCleared,
      bestTimes: bestCopy
    };
  }

  function validateProgressBackup(rawText) {
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch (_) {
      return { ok: false, error: "Import failed: malformed JSON file." };
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ok: false, error: "Import failed: backup root must be a JSON object." };
    }

    if (parsed.format !== BACKUP_FORMAT) {
      return { ok: false, error: "Import failed: unrecognized backup format." };
    }

    if (parsed.version !== BACKUP_VERSION) {
      return { ok: false, error: "Import failed: unsupported backup version." };
    }

    if (!Array.isArray(parsed.clearedChambers)) {
      return { ok: false, error: "Import failed: clearedChambers must be an array." };
    }

    if (!parsed.bestTimes || typeof parsed.bestTimes !== "object" || Array.isArray(parsed.bestTimes)) {
      return { ok: false, error: "Import failed: bestTimes must be an object." };
    }

    const validIds = new Set(
      getLevels().map(function (lvl) {
        return lvl.id;
      })
    );

    const validatedCleared = [];
    for (let i = 0; i < parsed.clearedChambers.length; i++) {
      const id = parsed.clearedChambers[i];
      if (!Number.isInteger(id) || !validIds.has(id)) {
        return { ok: false, error: "Import failed: invalid chamber ID in clearedChambers." };
      }
      validatedCleared.push(id);
    }

    const validatedTimes = {};
    const timeKeys = Object.keys(parsed.bestTimes);
    for (let i = 0; i < timeKeys.length; i++) {
      const key = timeKeys[i];
      const numId = Number(key);
      if (!Number.isInteger(numId) || String(numId) !== key || !validIds.has(numId)) {
        return { ok: false, error: "Import failed: invalid chamber ID in bestTimes." };
      }
      const timeVal = parsed.bestTimes[key];
      if (typeof timeVal !== "number" || !Number.isFinite(timeVal) || timeVal < 0) {
        return { ok: false, error: "Import failed: invalid time value in bestTimes." };
      }
      validatedTimes[numId] = quantizeElapsedTenths(timeVal);
    }

    return {
      ok: true,
      clearedChambers: validatedCleared,
      bestTimes: validatedTimes
    };
  }

  function exportProgressBackup() {
    const payload = createProgressBackupObject();
    const json = JSON.stringify(payload, null, 2);
    try {
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "nautilus-pantograph-progress-v" + BACKUP_VERSION + ".json";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 1000);
      setRecordsBackupStatus(
        "Exported progress (" + payload.clearedChambers.length + " cleared).",
        "success"
      );
    } catch (_) {
      setRecordsBackupStatus("Export failed in this browser environment.", "error");
    }
  }

  function applyImportedProgress(rawText) {
    const result = validateProgressBackup(rawText);
    if (!result.ok) {
      setRecordsBackupStatus(result.error, "error");
      return false;
    }

    let addedClears = 0;
    for (let i = 0; i < result.clearedChambers.length; i++) {
      const id = result.clearedChambers[i];
      if (!state.completedLevels.has(id)) {
        state.completedLevels.add(id);
        addedClears += 1;
      }
    }

    let improvedTimes = 0;
    const importedTimeIds = Object.keys(result.bestTimes);
    for (let i = 0; i < importedTimeIds.length; i++) {
      const id = Number(importedTimeIds[i]);
      const importedTime = result.bestTimes[id];
      const existing = state.bestTimes[id];
      if (typeof existing !== "number" || !Number.isFinite(existing) || importedTime < existing) {
        state.bestTimes[id] = importedTime;
        improvedTimes += 1;
      }
    }

    if (addedClears === 0 && improvedTimes === 0) {
      setRecordsBackupStatus(
        "Backup valid — no new clears or faster best times to import.",
        "info"
      );
      return true;
    }

    const savedClears = addedClears > 0 ? saveProgress() : true;
    const savedTimes = improvedTimes > 0 ? saveBestTimes() : true;
    buildRecordsScreen();
    buildLevelSelectList();
    syncMenuActions();

    if (!savedClears || !savedTimes) {
      setRecordsBackupStatus(
        "Imported in this session (+" + addedClears + " cleared, +" + improvedTimes + " faster best time(s)), but saving to browser storage failed.",
        "error"
      );
      return false;
    }

    setRecordsBackupStatus(
      "Progress imported & saved: +" + addedClears + " cleared, +" + improvedTimes + " faster best time(s).",
      "success"
    );
    return true;
  }

  function buildRecordsScreen() {
    if (!recordsListEl) return;
    recordsListEl.innerHTML = "";
    const levels = getLevels();
    let clearedCount = 0;
    let totalBestSeconds = 0;
    let allHaveTimes = levels.length > 0;

    levels.forEach(function (lvl, idx) {
      const playable = isLevelPlayable(lvl);
      const completed = state.completedLevels.has(lvl.id);
      if (completed) clearedCount += 1;

      const bestTime = state.bestTimes[lvl.id];
      const hasValidTime = typeof bestTime === "number" && Number.isFinite(bestTime) && bestTime >= 0;
      if (hasValidTime) {
        totalBestSeconds += bestTime;
      } else {
        allHaveTimes = false;
      }

      const li = document.createElement("li");
      li.className = "record-row" + (completed ? " is-completed" : "");

      const nameEl = document.createElement("span");
      nameEl.className = "record-name";
      nameEl.textContent = lvl.id + ". " + lvl.name;

      const statusEl = document.createElement("span");
      statusEl.className =
        "record-status " + (completed ? "is-completed" : playable ? "is-open" : "is-locked");
      statusEl.textContent = completed ? "Cleared" : playable ? "Open" : "Locked";

      const bestEl = document.createElement("span");
      bestEl.className = "record-best" + (hasValidTime ? "" : " is-empty");
      bestEl.textContent = hasValidTime ? formatElapsedTime(bestTime) : "—";

      const replayBtn = document.createElement("button");
      replayBtn.type = "button";
      replayBtn.className = "record-replay-btn";
      replayBtn.textContent = completed ? "Replay" : "Play";
      replayBtn.disabled = !playable;
      replayBtn.setAttribute(
        "aria-label",
        (completed ? "Replay Chamber " : "Play Chamber ") + lvl.id + ": " + lvl.name
      );
      replayBtn.addEventListener("click", function () {
        if (state.screen !== "records" || !playable) return;
        loadLevel(idx);
      });

      li.appendChild(nameEl);
      li.appendChild(statusEl);
      li.appendChild(bestEl);
      li.appendChild(replayBtn);
      recordsListEl.appendChild(li);
    });

    if (recordsProgressSummaryEl) {
      recordsProgressSummaryEl.textContent =
        clearedCount + " of " + levels.length + " chambers cleared";
    }

    if (recordsTotalRowEl && recordsTotalValueEl) {
      recordsTotalRowEl.classList.toggle("hidden", !allHaveTimes);
      if (allHaveTimes) {
        recordsTotalValueEl.textContent = formatElapsedTime(totalBestSeconds);
      }
    }
  }

  window.addEventListener("pointerdown", markUserInteraction, true);
  window.addEventListener("keydown", markUserInteraction, true);
  window.addEventListener("click", markUserInteraction, true);

  if (btnContinue) {
    btnContinue.addEventListener("click", function () {
      if (state.screen !== "menu") return;
      const targetIdx = getContinueTargetIndex();
      if (targetIdx !== -1) {
        loadLevel(targetIdx);
      }
    });
  }

  btnPlay.addEventListener("click", function () {
    if (state.screen !== "menu") return;
    loadLevel(0);
  });
  btnLevelSelect.addEventListener("click", function () {
    if (state.screen !== "menu") return;
    setScreen("levels");
  });
  if (btnPractice) {
    btnPractice.addEventListener("click", function () {
      if (state.screen !== "menu") return;
      loadPractice(0);
    });
  }
  if (btnPracticeReset) {
    btnPracticeReset.addEventListener("click", function () {
      if (state.screen !== "playing" || state.mode !== "practice") return;
      restartCurrentLevel();
    });
  }
  if (btnPracticeMenu) {
    btnPracticeMenu.addEventListener("click", function () {
      if (state.screen !== "playing" || state.mode !== "practice") return;
      setScreen("menu");
    });
  }
  if (btnRecords) {
    btnRecords.addEventListener("click", function () {
      if (state.screen !== "menu") return;
      setScreen("records");
    });
  }
  btnControls.addEventListener("click", function () {
    if (state.screen !== "menu") return;
    setScreen("controls");
  });
  btnSoundMenu.addEventListener("click", function () {
    if (state.screen !== "menu") return;
    toggleSound();
  });
  btnLevelsBack.addEventListener("click", function () {
    if (state.screen !== "levels") return;
    setScreen("menu");
  });
  if (btnRecordsExport) {
    btnRecordsExport.addEventListener("click", function () {
      if (state.screen !== "records") return;
      exportProgressBackup();
    });
  }
  if (btnRecordsImport && inputRecordsImport) {
    btnRecordsImport.addEventListener("click", function () {
      if (state.screen !== "records") return;
      inputRecordsImport.value = "";
      inputRecordsImport.click();
    });
    inputRecordsImport.addEventListener("change", function () {
      if (state.screen !== "records") return;
      const file = inputRecordsImport.files && inputRecordsImport.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function () {
        applyImportedProgress(typeof reader.result === "string" ? reader.result : "");
      };
      reader.onerror = function () {
        setRecordsBackupStatus("Import failed: could not read file.", "error");
      };
      reader.readAsText(file);
    });
  }
  if (btnRecordsBack) {
    btnRecordsBack.addEventListener("click", function () {
      if (state.screen !== "records") return;
      setScreen("menu");
    });
  }
  btnControlsBack.addEventListener("click", function () {
    if (state.screen !== "controls") return;
    setScreen("menu");
  });

  btnScaleDown.addEventListener("click", function () {
    setScale(-1);
  });
  btnScaleUp.addEventListener("click", function () {
    setScale(1);
  });
  btnFrictionToggle.addEventListener("click", function () {
    toggleFriction();
  });
  btnSoundHud.addEventListener("click", function () {
    toggleSound();
  });
  btnPauseHud.addEventListener("click", function () {
    if (state.screen === "playing") {
      pauseGame();
    } else if (state.screen === "paused") {
      resumeGame();
    }
  });
  btnRetryHud.addEventListener("click", function () {
    if (state.screen !== "playing") return;
    restartCurrentLevel();
  });
  btnMenuHud.addEventListener("click", function () {
    if (state.screen !== "playing") return;
    setScreen("menu");
  });

  btnPauseResume.addEventListener("click", function () {
    if (state.screen !== "paused") return;
    resumeGame();
  });
  btnPauseRestart.addEventListener("click", function () {
    if (state.screen !== "paused") return;
    restartCurrentLevel();
  });
  btnPauseMenu.addEventListener("click", function () {
    if (state.screen !== "paused") return;
    setScreen("menu");
  });

  btnNextLevel.addEventListener("click", function () {
    if (state.screen !== "complete") return;
    const nextIdx = Math.min(getFinalLevelIndex(), state.levelIndex + 1);
    loadLevel(nextIdx);
  });
  btnCompleteRetry.addEventListener("click", function () {
    if (state.screen !== "complete") return;
    restartCurrentLevel();
  });
  btnCompleteMenu.addEventListener("click", function () {
    if (state.screen !== "complete") return;
    setScreen("menu");
  });

  btnFailRetry.addEventListener("click", function () {
    if (state.screen !== "fail") return;
    restartCurrentLevel();
  });
  btnFailMenu.addEventListener("click", function () {
    if (state.screen !== "fail") return;
    setScreen("menu");
  });

  btnCampaignReplay.addEventListener("click", function () {
    if (state.screen !== "campaign") return;
    loadLevel(0);
  });
  btnCampaignLevels.addEventListener("click", function () {
    if (state.screen !== "campaign") return;
    setScreen("levels");
  });
  btnCampaignMenu.addEventListener("click", function () {
    if (state.screen !== "campaign") return;
    setScreen("menu");
  });

  // Main animation loop
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - lastTimestamp) / 1000));
    lastTimestamp = now;
    if (state.screen !== "paused") {
      update(dt);
    }
    render();
    requestAnimationFrame(frame);
  }

  // Initialize UI and start loop
  syncSoundToggleUi();
  buildLevelSelectList();
  loadLevel(0);
  setScreen("menu");
  requestAnimationFrame(frame);
})();
