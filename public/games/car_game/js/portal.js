/**
 * Syllaborn Knowledge Portal Integration for NEON RUN: Midnight Circuit
 * Authentic arcade racing with Superbox Powers and Syllabus Knowledge Checkpoints.
 * Hitting a powerbox ALWAYS unlocks and activates awesome powers (Robot, Flight, Hyper, Gun, Shield, Supercar, Jump, Slowmo).
 * Answering syllabus questions supercharges power duration (+5s) and replenishes 100% Nitro!
 */

(function () {
  // Extended powerbox pacing & minimum checkpoint wave for longer, deeper circuit sessions
  const SUPERBOX_CONFIG = {
    FIRST_APPEARANCE_DIST: 90,  // Warm-up sprint (~3-4s) before the first Powerbox
    INTERVAL_AFTER_HIT: 220,    // Extended high-speed highway racing between checkpoints
    INTERVAL_AFTER_SKIP: 95,    // Follow-up encounter distance if a checkpoint is missed
    SPAWN_AHEAD_Z: -70,         // Visible ahead down the highway
    MIN_RUN_CHECKPOINTS: 5,     // Minimum selectable checkpoints per race (5 to 20)
    MAX_RUN_CHECKPOINTS: 20,    // Maximum selectable checkpoints per race
    VICTORY_LAP_MS: 7500,       // Enjoy the final supercharged power stretch before Victory modal
  };

  const POWER_LABELS = {
    robot: 'ROBOT TRANSFORM',
    fly: 'FLIGHT MODE',
    hyper: 'HYPER SPEED',
    gun: 'TWIN CANNONS',
    shield: 'FORCEFIELD SHIELD',
    supercar: 'SUPERCAR NITRO',
    jump: 'JUMP HYDRAULICS',
    slowmo: 'SLOW MOTION',
    selfie: 'SELFIE CAM',
  };

  // 1. Audio Synthesizer for Superbox Portal Events
  class PortalAudio {
    constructor() {
      this.ctx = null;
    }
    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }
    playPortalApproach() {
      this.init();
      if (!this.ctx) return;
      try {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(880, this.ctx.currentTime + 0.3);
        gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.3);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.3);
      } catch (e) {}
    }
    playPortalOpen() {
      this.init();
      if (!this.ctx) return;
      try {
        [440, 554.37, 659.25, 880].forEach((freq, idx) => {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, this.ctx.currentTime + idx * 0.05);
          gain.gain.setValueAtTime(0.12, this.ctx.currentTime + idx * 0.05);
          gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + idx * 0.05 + 0.35);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(this.ctx.currentTime + idx * 0.05);
          osc.stop(this.ctx.currentTime + idx * 0.05 + 0.35);
        });
      } catch (e) {}
    }
    playCorrect() {
      this.init();
      if (!this.ctx) return;
      try {
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, this.ctx.currentTime + idx * 0.07);
          gain.gain.setValueAtTime(0.15, this.ctx.currentTime + idx * 0.07);
          gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + idx * 0.07 + 0.28);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(this.ctx.currentTime + idx * 0.07);
          osc.stop(this.ctx.currentTime + idx * 0.07 + 0.28);
        });
      } catch (e) {}
    }
    playWrong() {
      this.init();
      if (!this.ctx) return;
      try {
        [220, 196].forEach((freq, idx) => {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, this.ctx.currentTime + idx * 0.12);
          gain.gain.setValueAtTime(0.1, this.ctx.currentTime + idx * 0.12);
          gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + idx * 0.12 + 0.22);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(this.ctx.currentTime + idx * 0.12);
          osc.stop(this.ctx.currentTime + idx * 0.12 + 0.22);
        });
      } catch (e) {}
    }
  }

  const audio = new PortalAudio();

  function isValidQuestion(q) {
    return Boolean(
      q &&
        typeof q.question === 'string' &&
        q.question.trim().length > 0 &&
        Array.isArray(q.options) &&
        q.options.length >= 2 &&
        q.options.every((opt) => typeof opt === 'string' && opt.trim().length > 0) &&
        Number.isInteger(q.correctAnswerIndex) &&
        q.correctAnswerIndex >= 0 &&
        q.correctAnswerIndex < q.options.length
    );
  }

  // 2. Resolve Syllabus Data (Strict - Zero Hardcoded Fallbacks)
  function resolveSyllabusData() {
    const parentConfig = window.__SYLLABORN_CONFIG__;
    const validQuestions =
      parentConfig && Array.isArray(parentConfig.questions)
        ? parentConfig.questions.filter(isValidQuestion)
        : [];

    if (
      parentConfig &&
      validQuestions.length > 0 &&
      typeof parentConfig.sessionToken === 'string' &&
      parentConfig.sessionToken.trim().length > 0 &&
      typeof parentConfig.questId === 'string' &&
      parentConfig.questId.trim().length > 0
    ) {
      const hasCustomTarget =
        typeof parentConfig.targetQuestionCount === 'number' &&
        Number.isFinite(parentConfig.targetQuestionCount);
      const clampedTarget = hasCustomTarget
        ? Math.min(
            SUPERBOX_CONFIG.MAX_RUN_CHECKPOINTS,
            Math.max(SUPERBOX_CONFIG.MIN_RUN_CHECKPOINTS, Math.round(parentConfig.targetQuestionCount))
          )
        : validQuestions.length;

      return {
        isConfigured: true,
        topic:
          typeof parentConfig.topic === 'string' && parentConfig.topic.trim()
            ? parentConfig.topic.trim()
            : 'Syllabus Module',
        courseCode:
          typeof parentConfig.courseCode === 'string' && parentConfig.courseCode.trim()
            ? parentConfig.courseCode.trim()
            : 'COURSE',
        courseName: typeof parentConfig.courseName === 'string' ? parentConfig.courseName : '',
        questId: parentConfig.questId.trim(),
        sessionToken: parentConfig.sessionToken.trim(),
        questions: validQuestions,
        targetQuestionCount: clampedTarget,
      };
    }

    return {
      isConfigured: false,
      topic:
        parentConfig && typeof parentConfig.topic === 'string' && parentConfig.topic.trim()
          ? parentConfig.topic.trim()
          : 'Unconfigured Quest',
      courseCode:
        parentConfig && typeof parentConfig.courseCode === 'string' ? parentConfig.courseCode : '',
      courseName:
        parentConfig && typeof parentConfig.courseName === 'string' ? parentConfig.courseName : '',
      questId: parentConfig && typeof parentConfig.questId === 'string' ? parentConfig.questId : '',
      sessionToken: '',
      questions: [],
    };
  }

  let syllabusData = resolveSyllabusData();
  let configRejectedReason = '';

  // 3. Superbox & Question State
  let questionQueue = [];
  let totalCheckpointsPlanned = 0;
  let masteredIndices = new Set();
  let isPortalModalOpen = false;
  let currentAnsweredCorrect = false;
  let hasApproachedCurrentBox = false;
  let claimedBoxesCount = 0;
  let knowledgeScore = 0;
  let nextAllowedSuperboxDistance = SUPERBOX_CONFIG.FIRST_APPEARANCE_DIST;
  let lastSeenDistance = 0;
  let activePowerKind = 'robot';
  let activeBoxRef = null;
  let victoryDispatchedForRun = false;
  let victoryLapTimerId = null;
  let autoResumeTimerId = null;

  function updateConfigErrorOverlay() {
    const overlay = document.getElementById('syllabornConfigErrorOverlay');
    const msgEl = document.getElementById('syllabornConfigErrorMsg');
    if (!overlay) return;

    if (syllabusData.isConfigured) {
      overlay.style.display = 'none';
      const vicModal = document.getElementById('syllabornVictoryModal');
      if (vicModal) vicModal.style.display = 'none';
      const portalModal = document.getElementById('syllabornPortalModal');
      if (portalModal) portalModal.style.display = 'none';
      return;
    }

    if (configRejectedReason) {
      if (msgEl) msgEl.textContent = configRejectedReason;
      overlay.style.display = 'flex';
      if (window.__NEON_RUN__) {
        window.__NEON_RUN__.pause();
      }
    }
  }

  function buildCheckpointQueue(count, targetCheckpoints) {
    if (count <= 0) return [];
    const queue = Array.from({ length: count }, (_, idx) => idx);
    const hasExplicitTarget =
      typeof targetCheckpoints === 'number' && Number.isFinite(targetCheckpoints);
    const requested = hasExplicitTarget
      ? Math.min(
          SUPERBOX_CONFIG.MAX_RUN_CHECKPOINTS,
          Math.max(SUPERBOX_CONFIG.MIN_RUN_CHECKPOINTS, Math.round(targetCheckpoints))
        )
      : Math.max(count, SUPERBOX_CONFIG.MIN_RUN_CHECKPOINTS);
    const targetTotal = Math.max(count, requested);

    // If stored quest has fewer unique syllabus questions than requested checkpoints, append shuffled recall passes
    while (queue.length < targetTotal) {
      const round = Array.from({ length: count }, (_, idx) => idx);
      for (let i = round.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = round[i];
        round[i] = round[j];
        round[j] = tmp;
      }
      if (count > 1 && round[0] === queue[queue.length - 1]) {
        const swap = round[0];
        round[0] = round[1];
        round[1] = swap;
      }
      for (let i = 0; i < round.length && queue.length < targetTotal; i++) {
        queue.push(round[i]);
      }
    }

    return queue;
  }

  function resetSuperboxState() {
    if (victoryLapTimerId) {
      clearTimeout(victoryLapTimerId);
      victoryLapTimerId = null;
    }
    if (autoResumeTimerId) {
      clearTimeout(autoResumeTimerId);
      autoResumeTimerId = null;
    }
    questionQueue = buildCheckpointQueue(
      syllabusData.questions.length,
      syllabusData.targetQuestionCount
    );
    totalCheckpointsPlanned = questionQueue.length;
    masteredIndices = new Set();
    isPortalModalOpen = false;
    currentAnsweredCorrect = false;
    hasApproachedCurrentBox = false;
    claimedBoxesCount = 0;
    knowledgeScore = 0;
    victoryDispatchedForRun = false;
    const st = window.__NEON_RUN__ ? window.__NEON_RUN__.getState() : null;
    const curDist = st ? (st.distance || 0) : 0;
    lastSeenDistance = curDist;
    nextAllowedSuperboxDistance = curDist + SUPERBOX_CONFIG.FIRST_APPEARANCE_DIST;
  }

  resetSuperboxState();

  // Listen for validated parent postMessage configuration (same-origin + parent source required)
  window.addEventListener('message', (ev) => {
    if (ev.origin !== window.location.origin) return;
    if (window.parent && window.parent !== window && ev.source !== window.parent) return;
    if (!ev.data || ev.data.type !== 'SET_SYLLABORN_CONFIG') return;

    window.__SYLLABORN_CONFIG__ = ev.data.config;
    syllabusData = resolveSyllabusData();
    configRejectedReason = syllabusData.isConfigured
      ? ''
      : 'No valid syllabus questions were found for this quest. Add course questions in Syllaborn before racing.';
    resetSuperboxState();
    updateConfigErrorOverlay();
  });

  // Expose portal API to window
  window.__SYLLABORN_PORTAL__ = {
    isQuestionRequired: function () {
      return syllabusData.isConfigured && questionQueue.length > 0;
    },
    // Called whenever the car hits a powerbox
    onSuperboxHit: function (box, power) {
      if (!syllabusData.isConfigured || isPortalModalOpen) return;
      const activeIdx = questionQueue.length > 0 ? questionQueue[0] : -1;
      const activeQuestion = activeIdx >= 0 ? syllabusData.questions[activeIdx] : null;
      const powerGranted = power || (window.__NEON_RUN__ && window.__NEON_RUN__.getState()?.power) || 'robot';
      activePowerKind = powerGranted;

      if (activeQuestion) {
        // Allow 450ms so player sees and feels the instant transformation & audio impact
        setTimeout(() => {
          triggerSuperboxQuestion(activeQuestion, box, powerGranted);
        }, 450);
      }
    },
    getCurrentQuestion: function () {
      return questionQueue.length > 0 ? syllabusData.questions[questionQueue[0]] || null : null;
    },
    getCurrentIndex: function () {
      return claimedBoxesCount;
    },
    getTotalQuestions: function () {
      return totalCheckpointsPlanned || syllabusData.questions.length;
    },
    getNextAllowedDistance: function () {
      return nextAllowedSuperboxDistance;
    },
  };

  // 4. Inject Knowledge Portal UI
  function createPortalUI() {
    if (document.getElementById('syllabornPortalHUD')) return;

    // Approaching Warning Banner
    const warningBanner = document.createElement('div');
    warningBanner.id = 'portalWarningBanner';
    warningBanner.style.cssText = `
      position: absolute; top: 72px; left: 50%; transform: translateX(-50%);
      z-index: 45; display: none; padding: 10px 22px;
      background: linear-gradient(135deg, rgba(20, 216, 240, 0.95), rgba(168, 85, 247, 0.95));
      border: 1px solid rgba(255, 255, 255, 0.5); border-radius: 9999px;
      color: #070918; font-family: 'Chakra Petch', system-ui, sans-serif;
      font-weight: 900; font-size: 13px; letter-spacing: 0.5px;
      box-shadow: 0 0 30px rgba(20, 216, 240, 0.7); pointer-events: none;
      animation: bannerPulse 0.8s ease-in-out infinite alternate; text-align: center;
    `;
    warningBanner.innerHTML = `⚡ POWERBOX AHEAD — HIT TO UNLEASH SUPERPOWER & KNOWLEDGE SURGE! ⚡`;
    document.body.appendChild(warningBanner);

    // In-Race Powerbox Radar HUD
    const hudBar = document.createElement('div');
    hudBar.id = 'syllabornPortalHUD';
    hudBar.style.cssText = `
      position: absolute; top: 16px; left: 50%; transform: translateX(-50%);
      z-index: 35; display: none; align-items: center; gap: 14px;
      background: rgba(11, 15, 25, 0.92);
      border: 1px solid rgba(20, 216, 240, 0.35); border-radius: 9999px;
      padding: 6px 18px; font-family: 'JetBrains Mono', monospace;
      color: #e2e8f0; font-size: 12px; box-shadow: 0 8px 32px rgba(0,0,0,0.4);
      pointer-events: none;
    `;
    hudBar.innerHTML = `
      <div style="display: flex; align-items: center; gap: 6px;">
        <span style="width: 8px; height: 8px; border-radius: 50%; background: #14d8f0; box-shadow: 0 0 10px #14d8f0; animation: dotPulse 1.2s infinite;"></span>
        <span id="portalHudLabel" style="font-weight: 800; color: #14d8f0; letter-spacing: 0.5px;">POWERBOX 1 / 7</span>
      </div>
      <div style="width: 1px; height: 16px; background: rgba(255,255,255,0.15);"></div>
      <div id="portalHudTopic" style="color: #94a3b8; max-width: 200px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 11px;"></div>
      <div style="width: 70px; height: 6px; background: rgba(255,255,255,0.1); border-radius: 999px; overflow: hidden;">
        <div id="portalProgressBar" style="width: 0%; height: 100%; background: linear-gradient(90deg, #14d8f0, #a855f7); transition: width 0.15s ease-out;"></div>
      </div>
      <div id="portalDistText" style="color: #cbd5e1; font-weight: bold; min-width: 48px; text-align: right; font-size: 11px;">
        --m
      </div>
    `;
    document.body.appendChild(hudBar);

    // CSS Keyframes
    const styleEl = document.createElement('style');
    styleEl.innerHTML = `
      @keyframes bannerPulse {
        from { transform: translateX(-50%) scale(0.97); opacity: 0.92; }
        to { transform: translateX(-50%) scale(1.03); opacity: 1; }
      }
      @keyframes dotPulse {
        0%, 100% { opacity: 0.3; transform: scale(0.85); }
        50% { opacity: 1; transform: scale(1.25); }
      }
    `;
    document.head.appendChild(styleEl);

    // Question Portal Modal (Solid high-contrast dark backdrop — avoids full-screen GPU blur)
    const modal = document.createElement('div');
    modal.id = 'syllabornPortalModal';
    modal.style.cssText = `
      position: absolute; inset: 0; z-index: 50;
      background: rgba(7, 9, 24, 0.92);
      display: none; align-items: center; justify-content: center; padding: 16px;
      font-family: 'Chakra Petch', system-ui, sans-serif;
    `;
    modal.innerHTML = `
      <div style="
        max-width: 560px; width: 100%; border-radius: 28px;
        background: #0B0F19; border: 2px solid rgba(20, 216, 240, 0.5);
        box-shadow: 0 0 50px rgba(20, 216, 240, 0.3), 0 20px 40px rgba(0,0,0,0.8);
        padding: 26px; color: #f8fafc; position: relative; overflow: hidden;
      ">
        <!-- Top Badge & Power Indicator -->
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px;">
          <div style="display: flex; align-items: center; gap: 10px;">
            <span style="
              display: inline-flex; align-items: center; justify-content: center;
              width: 34px; height: 34px; border-radius: 10px;
              background: linear-gradient(135deg, #14d8f0, #a855f7);
              font-size: 16px; font-weight: 900; color: #070918;
              box-shadow: 0 0 15px rgba(20, 216, 240, 0.6);
            ">⚡</span>
            <div>
              <div id="pmPortalTag" style="font-size: 11px; font-weight: 800; color: #14d8f0; letter-spacing: 1px; text-transform: uppercase;">
                POWERBOX HIT! CHALLENGE 1 / 7
              </div>
              <div id="pmPowerStatusBadge" style="display: inline-block; margin-top: 2px; padding: 2px 8px; border-radius: 6px; background: rgba(236,72,153,0.25); border: 1px solid rgba(236,72,153,0.5); color: #f472b6; font-size: 10px; font-weight: 800; letter-spacing: 0.5px;">
                ACTIVE: ROBOT TRANSFORM
              </div>
            </div>
          </div>
          <button type="button" id="pmBtnClue" style="
            padding: 6px 12px; border-radius: 10px; font-size: 11px;
            background: rgba(168, 85, 247, 0.15); border: 1px solid rgba(168, 85, 247, 0.4);
            color: #d8b4fe; cursor: pointer; font-family: 'JetBrains Mono', monospace; font-weight: 700;
          ">💡 Clue</button>
        </div>

        <!-- Clue / Hint Box (Collapsible) -->
        <div id="pmClueBox" style="display: none; background: rgba(168, 85, 247, 0.1); border: 1px solid rgba(168, 85, 247, 0.3); border-radius: 14px; padding: 12px; font-size: 12px; color: #e9d5ff; margin-bottom: 14px;"></div>

        <!-- Question Body Card -->
        <div style="background: rgba(19, 27, 46, 0.85); border: 1px solid rgba(20, 216, 240, 0.25); border-radius: 18px; padding: 18px; margin-bottom: 16px;">
          <p id="pmQuestionText" style="font-size: 15px; font-weight: 700; line-height: 1.5; color: #f8fafc; margin: 0;">
            Question text loading...
          </p>
          <div style="margin-top: 10px; font-size: 11px; color: #38bdf8; font-family: 'JetBrains Mono', monospace;">
            🎯 Answer correctly to SUPERCHARGE your power with +7s Duration & Full Nitro!
          </div>
        </div>

        <!-- Options List -->
        <div id="pmOptionsList" style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 16px;">
          <!-- Populated by JS -->
        </div>

        <!-- Feedback Box -->
        <div id="pmFeedbackBox" style="display: none; border-radius: 16px; padding: 14px; font-size: 12px; line-height: 1.5; margin-bottom: 16px;"></div>

        <!-- Action / Continue Button -->
        <div id="pmActionRow" style="display: none; justify-content: flex-end;">
          <button type="button" id="pmBtnContinue" style="
            padding: 12px 24px; border-radius: 14px;
            background: linear-gradient(135deg, #14d8f0, #06b6d4);
            border: none; color: #070918; font-weight: 900; font-size: 12px;
            cursor: pointer; box-shadow: 0 4px 18px rgba(20, 216, 240, 0.4);
            letter-spacing: 0.5px;
          ">
            ENGAGE POWER & RACE 🚀
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    // Circuit Conquered Victory Modal
    const victoryModal = document.createElement('div');
    victoryModal.id = 'syllabornVictoryModal';
    victoryModal.style.cssText = `
      position: absolute; inset: 0; z-index: 60;
      background: rgba(7, 9, 24, 0.94);
      display: none; align-items: center; justify-content: center; padding: 16px;
      font-family: 'Chakra Petch', system-ui, sans-serif;
    `;
    victoryModal.innerHTML = `
      <div style="
        max-width: 480px; width: 100%; border-radius: 32px;
        background: #0B0F19; border: 2px solid rgba(16, 185, 129, 0.6);
        box-shadow: 0 0 60px rgba(16, 185, 129, 0.35); padding: 32px;
        text-align: center; color: #f8fafc;
      ">
        <div style="font-size: 54px; margin-bottom: 10px;">🏆</div>
        <h2 style="font-size: 28px; font-weight: 900; margin: 0; color: #34d399; letter-spacing: 1px;">
          CIRCUIT CONQUERED!
        </h2>
        <p style="font-size: 12px; color: #94a3b8; margin: 6px 0 20px;">
          All syllabus superboxes unlocked, powers unleashed and questions mastered!
        </p>

        <div style="
          background: rgba(14, 19, 35, 0.95); border: 1px solid rgba(255,255,255,0.08);
          border-radius: 20px; padding: 18px; text-align: left;
          font-family: 'JetBrains Mono', monospace; font-size: 12px; line-height: 2.2; margin-bottom: 22px;
        ">
          <div style="display: flex; justify-content: space-between;">
            <span style="color: #94a3b8;">Topic:</span>
            <span style="color: #f8fafc; font-weight: 700;" id="vicTopicLabel"></span>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span style="color: #94a3b8;">Knowledge Points:</span>
            <span style="color: #14d8f0; font-weight: bold;" id="vicKnowledgePts">0 pts</span>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span style="color: #94a3b8;">Superboxes Claimed:</span>
            <span style="color: #34d399; font-weight: bold;" id="vicPortalsCount">100%</span>
          </div>
          <div style="display: flex; justify-content: space-between; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 6px;">
            <span style="color: #c084fc;">Academic XP:</span>
            <span style="color: #a855f7; font-weight: 800;">Verified & Claimed on Quest Board ✓</span>
          </div>
        </div>

        <div style="display: flex; gap: 12px;">
          <button type="button" id="vicBtnRaceAgain" style="
            flex: 1; padding: 14px; border-radius: 14px;
            background: #1e293b; border: 1px solid #334155; color: #e2e8f0;
            font-weight: 700; cursor: pointer; font-size: 12px;
          ">
            Race Again 🔄
          </button>
          <button type="button" id="vicBtnReturn" style="
            flex: 1; padding: 14px; border-radius: 14px;
            background: linear-gradient(135deg, #10b981, #06b6d4);
            border: none; color: #070918; font-weight: 900; cursor: pointer;
            box-shadow: 0 4px 20px rgba(16, 185, 129, 0.4); font-size: 12px;
          ">
            Claim & Return ✓
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(victoryModal);

    // Missing / Invalid Syllabus Configuration Overlay
    const errorOverlay = document.createElement('div');
    errorOverlay.id = 'syllabornConfigErrorOverlay';
    errorOverlay.style.cssText = `
      position: absolute; inset: 0; z-index: 70;
      background: rgba(7, 9, 24, 0.96);
      display: none; align-items: center; justify-content: center; padding: 24px;
      font-family: 'Chakra Petch', system-ui, sans-serif;
    `;
    errorOverlay.innerHTML = `
      <div style="
        max-width: 440px; width: 100%; border-radius: 28px;
        background: #0B0F19; border: 2px solid rgba(244, 63, 94, 0.55);
        box-shadow: 0 0 50px rgba(244, 63, 94, 0.25); padding: 28px;
        text-align: center; color: #f8fafc;
      ">
        <div style="font-size: 40px; margin-bottom: 12px;">⚠️</div>
        <h2 style="font-size: 20px; font-weight: 900; margin: 0 0 10px; color: #fb7185;">
          Syllabus Questions Required
        </h2>
        <p id="syllabornConfigErrorMsg" style="font-size: 13px; color: #cbd5e1; line-height: 1.5; margin: 0;">
          No valid syllabus questions were found for this quest.
        </p>
      </div>
    `;
    document.body.appendChild(errorOverlay);

    // Event listener for Clue button
    document.getElementById('pmBtnClue')?.addEventListener('click', () => {
      const clueBox = document.getElementById('pmClueBox');
      if (clueBox) {
        clueBox.style.display = clueBox.style.display === 'none' ? 'block' : 'none';
      }
    });

    // Event listener for Continue button
    document.getElementById('pmBtnContinue')?.addEventListener('click', () => {
      closePortalAndResume(currentAnsweredCorrect);
    });

    // Event listeners for Victory buttons
    document.getElementById('vicBtnRaceAgain')?.addEventListener('click', () => {
      victoryModal.style.display = 'none';
      resetSuperboxState();
      if (window.__NEON_RUN__) {
        window.__NEON_RUN__.start();
      }
    });

    document.getElementById('vicBtnReturn')?.addEventListener('click', () => {
      postVictoryToParent(true);
    });

    updateConfigErrorOverlay();
  }

  // 5. Trigger Superbox Question Modal
  function triggerSuperboxQuestion(question, box, powerName) {
    if (isPortalModalOpen) return;
    isPortalModalOpen = true;
    activeBoxRef = box;
    const resolvedPower = powerName || activePowerKind || 'SUPER POWER';
    const powerLabel = (POWER_LABELS[resolvedPower] || resolvedPower).toUpperCase();

    // Pause game physics while modal is being answered
    if (window.__NEON_RUN__) {
      window.__NEON_RUN__.pause();
    }

    audio.playPortalOpen();

    const warningBanner = document.getElementById('portalWarningBanner');
    if (warningBanner) warningBanner.style.display = 'none';

    const modal = document.getElementById('syllabornPortalModal');
    const portalTag = document.getElementById('pmPortalTag');
    const powerBadge = document.getElementById('pmPowerStatusBadge');
    const qText = document.getElementById('pmQuestionText');
    const clueBox = document.getElementById('pmClueBox');
    const optionsList = document.getElementById('pmOptionsList');
    const feedbackBox = document.getElementById('pmFeedbackBox');
    const actionRow = document.getElementById('pmActionRow');

    if (!modal || !portalTag || !qText || !optionsList) return;

    const activeIdx = questionQueue.length > 0 ? questionQueue[0] : -1;
    const isRecallWave = activeIdx >= 0 && masteredIndices.has(activeIdx);
    const totalCheckpoints = Math.max(totalCheckpointsPlanned, syllabusData.questions.length);
    const stepNumber = Math.min(claimedBoxesCount + 1, totalCheckpoints);
    portalTag.textContent = isRecallWave
      ? `SPEED RECALL! CHECKPOINT ${stepNumber} / ${totalCheckpoints}`
      : `POWERBOX HIT! CHALLENGE ${stepNumber} / ${totalCheckpoints}`;
    if (powerBadge) {
      powerBadge.textContent = `ARMED: ${powerLabel}`;
    }
    qText.textContent = question.question;
    currentAnsweredCorrect = false;

    if (clueBox) {
      clueBox.style.display = 'none';
      clueBox.replaceChildren();
      const hintStrong = document.createElement('strong');
      hintStrong.textContent = '💡 Academic Hint: ';
      clueBox.appendChild(hintStrong);
      clueBox.appendChild(
        document.createTextNode(
          question.hint || 'Analyze the syllabus concept carefully before locking your answer.'
        )
      );
    }

    if (feedbackBox) {
      feedbackBox.style.display = 'none';
      feedbackBox.replaceChildren();
    }

    if (actionRow) {
      actionRow.style.display = 'none';
    }

    // Populate multiple choice options safely (textContent prevents HTML injection)
    optionsList.replaceChildren();
    const optionLabels = ['A', 'B', 'C', 'D', 'E', 'F'];

    question.options.forEach((optText, optIdx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.style.cssText = `
        display: flex; align-items: flex-start; gap: 12px; width: 100%;
        padding: 12px 16px; border-radius: 14px; text-align: left;
        background: #131B2E; border: 1px solid rgba(255, 255, 255, 0.1);
        color: #f1f5f9; font-family: 'Chakra Petch', system-ui, sans-serif;
        font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all 0.2s ease;
      `;

      const badgeSpan = document.createElement('span');
      badgeSpan.style.cssText = `
        display: inline-flex; align-items: center; justify-content: center;
        width: 24px; height: 24px; border-radius: 8px;
        background: rgba(20, 216, 240, 0.15); color: #14d8f0;
        font-weight: 800; font-size: 11px; flex-shrink: 0;
      `;
      badgeSpan.textContent = optionLabels[optIdx] || String(optIdx + 1);

      const textSpan = document.createElement('span');
      textSpan.style.cssText = 'line-height: 1.4; padding-top: 2px;';
      textSpan.textContent = optText;

      btn.appendChild(badgeSpan);
      btn.appendChild(textSpan);

      btn.addEventListener('mouseenter', () => {
        if (!btn.disabled) {
          btn.style.borderColor = '#14d8f0';
          btn.style.background = 'rgba(20, 216, 240, 0.12)';
        }
      });
      btn.addEventListener('mouseleave', () => {
        if (!btn.disabled && btn.dataset.selected !== 'true') {
          btn.style.borderColor = 'rgba(255, 255, 255, 0.1)';
          btn.style.background = '#131B2E';
        }
      });

      btn.addEventListener('click', () => {
        handleOptionSelect(optIdx, question, btn, powerLabel);
      });

      optionsList.appendChild(btn);
    });

    modal.style.display = 'flex';
  }

  // 6. Handle Answer Selection
  function handleOptionSelect(selectedIndex, question, selectedBtn, powerLabel) {
    const isCorrect = selectedIndex === question.correctAnswerIndex;
    const allButtons = document.querySelectorAll('#pmOptionsList button');
    allButtons.forEach((b) => {
      b.disabled = true;
    });

    const feedbackBox = document.getElementById('pmFeedbackBox');
    const actionRow = document.getElementById('pmActionRow');

    if (isCorrect) {
      audio.playCorrect();
      currentAnsweredCorrect = true;
      selectedBtn.style.borderColor = '#10b981';
      selectedBtn.style.background = 'rgba(16, 185, 129, 0.22)';

      // SUPERCHARGE THE POWER! Adds +7s duration, 100% nitro, +100 score (+50 on recall passes)!
      if (window.__NEON_RUN__) {
        if (typeof window.__NEON_RUN__.boostPower === 'function') {
          window.__NEON_RUN__.boostPower(7);
        } else if (typeof window.__NEON_RUN__.claimSuperbox === 'function') {
          window.__NEON_RUN__.claimSuperbox(activePowerKind);
        }
      }

      if (activeBoxRef) {
        activeBoxRef.active = false;
      }

      const activeIdx = questionQueue.length > 0 ? questionQueue[0] : -1;
      const isFirstMastery = activeIdx >= 0 && !masteredIndices.has(activeIdx);
      if (activeIdx >= 0) {
        masteredIndices.add(activeIdx);
      }

      knowledgeScore += isFirstMastery ? 100 : 50;
      claimedBoxesCount++;

      // Schedule next superbox after extended interval
      const st = window.__NEON_RUN__ ? window.__NEON_RUN__.getState() : null;
      const curDist = st ? (st.distance || 0) : 0;
      nextAllowedSuperboxDistance = curDist + SUPERBOX_CONFIG.INTERVAL_AFTER_HIT;

      if (feedbackBox) {
        feedbackBox.style.display = 'block';
        feedbackBox.style.background = 'rgba(16, 185, 129, 0.12)';
        feedbackBox.style.border = '1px solid rgba(16, 185, 129, 0.4)';
        feedbackBox.style.color = '#34d399';
        feedbackBox.replaceChildren();

        const titleDiv = document.createElement('div');
        titleDiv.style.cssText = 'font-weight: 800; font-size: 13px; margin-bottom: 4px; display: flex; align-items: center; gap: 6px;';
        titleDiv.textContent = `⚡ [${powerLabel}] SUPERCHARGED! +7s DURATION & 100% NITRO!`;

        const expDiv = document.createElement('div');
        expDiv.style.cssText = 'font-size: 11px; color: #a7f3d0; margin-bottom: 4px;';
        expDiv.textContent = question.explanation || 'Correct answer verified from your syllabus.';

        const subDiv = document.createElement('div');
        subDiv.style.cssText = "font-size: 10px; color: #6ee7b7; font-family: 'JetBrains Mono', monospace;";
        subDiv.textContent = `${isFirstMastery ? '+100' : '+50'} PTS • NITRO 100% FULL • POWER-UP AT MAX SURGE`;

        feedbackBox.appendChild(titleDiv);
        feedbackBox.appendChild(expDiv);
        feedbackBox.appendChild(subDiv);
      }

      if (actionRow) {
        actionRow.style.display = 'flex';
        const continueBtn = document.getElementById('pmBtnContinue');
        if (continueBtn) {
          continueBtn.textContent = `ENGAGE ${powerLabel} & RACE 🚀`;
        }
      }

      if (autoResumeTimerId) {
        clearTimeout(autoResumeTimerId);
      }
      // Auto-continue after 1.7 seconds if user doesn't click
      autoResumeTimerId = setTimeout(() => {
        autoResumeTimerId = null;
        if (isPortalModalOpen && currentAnsweredCorrect) {
          closePortalAndResume(true);
        }
      }, 1700);
    } else {
      audio.playWrong();
      currentAnsweredCorrect = false;
      selectedBtn.style.borderColor = '#f43f5e';
      selectedBtn.style.background = 'rgba(244, 63, 94, 0.2)';

      if (feedbackBox) {
        feedbackBox.style.display = 'block';
        feedbackBox.style.background = 'rgba(244, 63, 94, 0.12)';
        feedbackBox.style.border = '1px solid rgba(244, 63, 94, 0.4)';
        feedbackBox.style.color = '#fb7185';
        feedbackBox.replaceChildren();

        const titleDiv = document.createElement('div');
        titleDiv.style.cssText = 'font-weight: 800; margin-bottom: 4px; display: flex; align-items: center; gap: 6px;';
        titleDiv.textContent = `⚡ [${powerLabel}] ARMED • CORRECT ANSWER REQUIRED TO CLAIM CHECKPOINT`;

        const expDiv = document.createElement('div');
        expDiv.style.cssText = 'font-size: 11px; color: #fecdd3; margin-bottom: 8px;';
        expDiv.textContent = question.explanation || 'Review the clue and try again — missed questions return on a later powerbox.';

        const btnRow = document.createElement('div');
        btnRow.style.cssText = 'display: flex; gap: 8px; align-items: center;';

        const retryBtn = document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.id = 'pmBtnRetry';
        retryBtn.style.cssText = 'background: #e11d48; border: none; color: #fff; padding: 7px 16px; border-radius: 8px; font-weight: bold; cursor: pointer; font-size: 11px;';
        retryBtn.textContent = 'Retry Question 🔄';

        const resumeBtn = document.createElement('button');
        resumeBtn.type = 'button';
        resumeBtn.id = 'pmBtnResumeAnyway';
        resumeBtn.style.cssText = 'background: rgba(255, 255, 255, 0.15); border: 1px solid rgba(255, 255, 255, 0.2); color: #fff; padding: 7px 16px; border-radius: 8px; font-weight: bold; cursor: pointer; font-size: 11px;';
        resumeBtn.textContent = 'Defer & Drive On 🚀';

        btnRow.appendChild(retryBtn);
        btnRow.appendChild(resumeBtn);

        feedbackBox.appendChild(titleDiv);
        feedbackBox.appendChild(expDiv);
        feedbackBox.appendChild(btnRow);

        retryBtn.addEventListener('click', () => {
          allButtons.forEach((b) => {
            b.disabled = false;
            b.style.borderColor = 'rgba(255, 255, 255, 0.1)';
            b.style.background = '#131B2E';
          });
          feedbackBox.style.display = 'none';
        });

        resumeBtn.addEventListener('click', () => {
          closePortalAndResume(false);
        });
      }
    }
  }

  function postVictoryToParent(requestClose) {
    if (!window.parent || window.parent === window) return;
    const totalUniqueQuestions = syllabusData.questions.length;
    if (
      !syllabusData.isConfigured ||
      !syllabusData.questId ||
      !syllabusData.sessionToken ||
      totalUniqueQuestions === 0 ||
      masteredIndices.size !== totalUniqueQuestions
    ) {
      return;
    }

    if (!requestClose && victoryDispatchedForRun) return;
    victoryDispatchedForRun = true;

    window.parent.postMessage(
      {
        type: 'GAME_COMPLETE',
        gameMode: 'car-game',
        questId: syllabusData.questId,
        sessionToken: syllabusData.sessionToken,
        score: Math.min(knowledgeScore, totalUniqueQuestions * 1000),
        questionsAnswered: masteredIndices.size,
        totalQuestions: totalUniqueQuestions,
        completed: true,
        requestClose: Boolean(requestClose),
      },
      window.location.origin
    );
  }

  // 7. Close Modal and Resume Racing with Active Power-Up
  function closePortalAndResume(wasMastered) {
    if (autoResumeTimerId) {
      clearTimeout(autoResumeTimerId);
      autoResumeTimerId = null;
    }
    const modal = document.getElementById('syllabornPortalModal');
    if (modal) modal.style.display = 'none';
    isPortalModalOpen = false;
    hasApproachedCurrentBox = false;

    if (wasMastered) {
      questionQueue.shift();
    } else if (questionQueue.length > 0) {
      // Re-queue missed question to a later powerbox so every checkpoint must be mastered
      const deferredIndex = questionQueue.shift();
      questionQueue.push(deferredIndex);
      const st = window.__NEON_RUN__ ? window.__NEON_RUN__.getState() : null;
      const curDist = st ? (st.distance || 0) : 0;
      nextAllowedSuperboxDistance = curDist + SUPERBOX_CONFIG.INTERVAL_AFTER_SKIP;
    }

    // Resume the game
    if (window.__NEON_RUN__) {
      window.__NEON_RUN__.resume();
    }

    // Only trigger circuit victory once all checkpoints & unique syllabus questions are mastered
    if (
      syllabusData.isConfigured &&
      questionQueue.length === 0 &&
      syllabusData.questions.length > 0 &&
      masteredIndices.size === syllabusData.questions.length
    ) {
      if (victoryLapTimerId) clearTimeout(victoryLapTimerId);
      victoryLapTimerId = setTimeout(() => {
        victoryLapTimerId = null;
        triggerCircuitVictory();
      }, SUPERBOX_CONFIG.VICTORY_LAP_MS);
    }
  }

  // 8. Circuit Victory
  function triggerCircuitVictory() {
    if (
      !syllabusData.isConfigured ||
      questionQueue.length > 0 ||
      masteredIndices.size !== syllabusData.questions.length
    ) {
      return;
    }

    if (window.__NEON_RUN__) {
      window.__NEON_RUN__.pause();
    }

    const vicModal = document.getElementById('syllabornVictoryModal');
    const topicEl = document.getElementById('vicTopicLabel');
    const scoreEl = document.getElementById('vicKnowledgePts');
    const portalsEl = document.getElementById('vicPortalsCount');

    if (!vicModal) return;

    const totalCheckpoints = Math.max(totalCheckpointsPlanned, syllabusData.questions.length);
    if (topicEl) topicEl.textContent = syllabusData.topic;
    if (scoreEl) scoreEl.textContent = `${knowledgeScore} pts`;
    if (portalsEl) {
      portalsEl.textContent = `${claimedBoxesCount} / ${totalCheckpoints} Checkpoints (${syllabusData.questions.length} Unique Qs • 100%)`;
    }

    vicModal.style.display = 'flex';
    postVictoryToParent(false);
  }

  // 9. Superbox Monitoring Loop (Ticks cleanly without 60Hz redundant DOM mutations)
  function startPortalMonitor() {
    const cache = {
      hudVisible: null,
      label: '',
      topic: '',
      dist: '',
      pct: '',
      lastHudPaint: 0,
    };

    const els = {};
    function getEl(id) {
      return els[id] || (els[id] = document.getElementById(id));
    }

    function paintHUD(label, topic, dist, pctNum, now) {
      if (now - cache.lastHudPaint < 80 && cache.label === label && cache.dist === dist) {
        return;
      }
      cache.lastHudPaint = now;

      const hudLabel = getEl('portalHudLabel');
      const hudTopic = getEl('portalHudTopic');
      const distText = getEl('portalDistText');
      const progressBar = getEl('portalProgressBar');

      if (hudLabel && cache.label !== label) {
        hudLabel.textContent = label;
        cache.label = label;
      }
      if (hudTopic && cache.topic !== topic) {
        hudTopic.textContent = topic;
        cache.topic = topic;
      }
      if (distText && cache.dist !== dist) {
        distText.textContent = dist;
        cache.dist = dist;
      }
      if (progressBar) {
        const pctStr = `${Math.round(pctNum)}%`;
        if (cache.pct !== pctStr) {
          progressBar.style.width = pctStr;
          cache.pct = pctStr;
        }
      }
    }

    function setHudVisible(visible) {
      if (cache.hudVisible === visible) return;
      cache.hudVisible = visible;
      const hudBar = getEl('syllabornPortalHUD');
      if (hudBar) {
        hudBar.style.display = visible ? 'flex' : 'none';
      }
    }

    function checkLoop(now) {
      requestAnimationFrame(checkLoop);

      if (!window.__NEON_RUN__) return;

      let state = null;
      try {
        state = window.__NEON_RUN__.getState();
      } catch (e) {
        return;
      }

      if (!state) return;

      const isPlaying = state.phase === 'playing';
      const totalQuestions = syllabusData.questions.length;
      const canShowHud =
        isPlaying && !isPortalModalOpen && syllabusData.isConfigured && questionQueue.length > 0;

      setHudVisible(canShowHud);

      if (!isPlaying || isPortalModalOpen || !syllabusData.isConfigured || totalQuestions === 0 || questionQueue.length === 0) {
        return;
      }

      const activeQuestion = syllabusData.questions[questionQueue[0]];
      if (!activeQuestion) return;

      const carDist = state.distance || 0;
      if (carDist + 25 < lastSeenDistance) {
        resetSuperboxState();
      }
      lastSeenDistance = carDist;

      const boxes = state.boxes || [];
      let activeBox = boxes.find((b) => b.active);

      const totalCheckpoints = Math.max(totalCheckpointsPlanned, totalQuestions);
      const displayNumber = Math.min(claimedBoxesCount + 1, totalCheckpoints);
      const labelText = `POWERBOX ${displayNumber} / ${totalCheckpoints}`;
      const topicText = `${syllabusData.courseCode}: ${syllabusData.topic}`;

      // Update radar distance text and progress
      if (carDist < nextAllowedSuperboxDistance) {
        const remainingDist = Math.max(0, nextAllowedSuperboxDistance - carDist);
        const prevDist = claimedBoxesCount === 0
          ? 0
          : Math.max(0, nextAllowedSuperboxDistance - SUPERBOX_CONFIG.INTERVAL_AFTER_HIT);
        const segTotal = Math.max(25, nextAllowedSuperboxDistance - prevDist);
        const segDone = Math.max(0, carDist - prevDist);
        const pct = Math.min(100, Math.max(5, (segDone / segTotal) * 100));
        paintHUD(labelText, topicText, `${Math.round(remainingDist)}m`, pct, now);
        return;
      }

      // Time for a superbox to spawn ahead!
      if (!activeBox && state.power === null) {
        if (typeof window.__NEON_RUN__.spawnSuperbox === 'function') {
          window.__NEON_RUN__.spawnSuperbox(SUPERBOX_CONFIG.SPAWN_AHEAD_Z);
        }
        activeBox = boxes.find((b) => b.active);
      }

      if (!activeBox) {
        paintHUD(labelText, topicText, 'Approaching...', 20, now);
        return;
      }

      // Check if box was SKIPPED (car drove past without hitting it)
      if (activeBox.z > 2.2) {
        activeBox.active = false;
        hasApproachedCurrentBox = false;
        nextAllowedSuperboxDistance = carDist + SUPERBOX_CONFIG.INTERVAL_AFTER_SKIP;
        return;
      }

      // Superbox is active ahead on the track
      const distAhead = Math.abs(activeBox.z);
      const span = Math.max(15, Math.abs(SUPERBOX_CONFIG.SPAWN_AHEAD_Z) - 5);
      const pct = Math.min(100, Math.max(10, (1 - (distAhead - 5) / span) * 100));
      paintHUD(labelText, topicText, `${Math.max(1, Math.round(distAhead))}m`, pct, now);

      // Approaching warning when within 35m
      if (distAhead <= 35 && activeBox.z < -4 && !hasApproachedCurrentBox) {
        hasApproachedCurrentBox = true;
        audio.playPortalApproach();
        const warningBanner = getEl('portalWarningBanner');
        if (warningBanner) {
          warningBanner.textContent = `⚡ POWERBOX AHEAD (${Math.round(distAhead)}m) — HIT TO UNLEASH SUPERPOWER! ⚡`;
          warningBanner.style.display = 'block';
          setTimeout(() => {
            if (warningBanner) warningBanner.style.display = 'none';
          }, 2400);
        }
      }
    }

    requestAnimationFrame(checkLoop);
  }

  function initPortal() {
    createPortalUI();
    startPortalMonitor();

    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'CAR_GAME_READY' }, window.location.origin);
    }

    setTimeout(() => {
      if (!syllabusData.isConfigured && !configRejectedReason) {
        configRejectedReason =
          'No valid syllabus questions were received from Syllaborn. Launch this game from a configured course topic or exam boss.';
        updateConfigErrorOverlay();
      }
    }, 1800);
  }

  // Initialize once DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPortal);
  } else {
    initPortal();
  }
})();
