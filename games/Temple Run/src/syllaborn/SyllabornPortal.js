/**
 * Syllaborn Portal Integration for Temple Run (Lost Kingdom Edition)
 * Enforces verified same-origin syllabus configuration, renders Power Box
 * knowledge checkpoints, re-queues skipped/deferred wrong questions, and emits
 * session-bound GAME_COMPLETE messages only after 100% question mastery.
 */

const POWER_META = {
  magnet: { label: 'COIN MAGNET', icon: '🧲', bonus: '+6s Duration & Token Surge' },
  shield: { label: 'AEGIS SHIELD', icon: '🛡️', bonus: '+1 Ward Charge & Pushback' },
  boost: { label: 'SPEED BOOST', icon: '⚡', bonus: '+6s Blitz Sprint & Pushback' },
  multiplier: { label: '2X MULTIPLIER', icon: '✨', bonus: '+6s Double Score Window' },
  super_jump: { label: 'SUPER JUMP', icon: '🪶', bonus: '+6s Sky-Leap Endurance' },
  resurrection: { label: 'ANKH OF REBIRTH', icon: '☥', bonus: 'Extra Revival Charge & Pushback' },
};

class PortalAudioSynth {
  constructor() {
    this.ctx = null;
  }

  init() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) this.ctx = new Ctx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  playToneSequence(freqs, type = 'triangle', step = 0.06, duration = 0.28, gainPeak = 0.12) {
    this.init();
    if (!this.ctx) return;
    try {
      freqs.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime + idx * step);
        gain.gain.setValueAtTime(gainPeak, this.ctx.currentTime + idx * step);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + idx * step + duration);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(this.ctx.currentTime + idx * step);
        osc.stop(this.ctx.currentTime + idx * step + duration);
      });
    } catch {
      // Ignore audio errors cleanly
    }
  }

  playOpen() {
    this.playToneSequence([392, 493.88, 587.33, 783.99], 'triangle', 0.05, 0.3, 0.11);
  }

  playCorrect() {
    this.playToneSequence([523.25, 659.25, 783.99, 1046.5], 'sine', 0.065, 0.28, 0.14);
  }

  playWrong() {
    this.playToneSequence([210, 175], 'sawtooth', 0.11, 0.22, 0.09);
  }
}

export class SyllabornPortal {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.audio = new PortalAudioSynth();

    this.FIRST_POWERBOX_DIST = 150;
    this.INTERVAL_AFTER_HIT = 420;
    this.INTERVAL_AFTER_SKIP = 175;
    this.MIN_RUN_CHECKPOINTS = 5;
    this.MAX_RUN_CHECKPOINTS = 20;
    this.VICTORY_LAP_MS = 6000;

    this.syllabusData = this.resolveSyllabusData(null);
    this.configRejectedReason = '';

    this.questionQueue = [];
    this.totalCheckpointsPlanned = 0;
    this.masteredIndices = new Set();
    this.claimedBoxesCount = 0;
    this.knowledgeScore = 0;
    this.nextPowerBoxDistance = this.FIRST_POWERBOX_DIST;
    this.isQuizOpen = false;
    this.currentAnsweredCorrect = false;
    this.activePowerType = 'shield';
    this.victoryDispatched = false;
    this.autoResumeTimer = null;
    this.victoryLapTimer = null;
    this._radarCache = {
      visible: null,
      countText: '',
      topicText: '',
      distText: '',
      pctText: '',
    };

    this.injectUI();
    this.bindMessageListener();
    this.notifyParentReady();
    this.startConfigTimeoutCheck();
  }

  isValidQuestion(q) {
    return Boolean(
      q &&
        typeof q.question === 'string' &&
        q.question.trim().length > 0 &&
        Array.isArray(q.options) &&
        q.options.length >= 2 &&
        q.options.every((o) => typeof o === 'string' && o.trim().length > 0) &&
        Number.isInteger(q.correctAnswerIndex) &&
        q.correctAnswerIndex >= 0 &&
        q.correctAnswerIndex < q.options.length
    );
  }

  resolveSyllabusData(rawConfig) {
    const validQuestions =
      rawConfig && Array.isArray(rawConfig.questions)
        ? rawConfig.questions.filter((q) => this.isValidQuestion(q))
        : [];

    if (
      rawConfig &&
      validQuestions.length > 0 &&
      typeof rawConfig.sessionToken === 'string' &&
      rawConfig.sessionToken.trim().length > 0 &&
      typeof rawConfig.questId === 'string' &&
      rawConfig.questId.trim().length > 0
    ) {
      const hasCustomTarget =
        typeof rawConfig.targetQuestionCount === 'number' &&
        Number.isFinite(rawConfig.targetQuestionCount);
      const targetQuestionCount = hasCustomTarget
        ? Math.min(
            this.MAX_RUN_CHECKPOINTS,
            Math.max(this.MIN_RUN_CHECKPOINTS, Math.round(rawConfig.targetQuestionCount))
          )
        : validQuestions.length;

      return {
        isConfigured: true,
        topic:
          typeof rawConfig.topic === 'string' && rawConfig.topic.trim()
            ? rawConfig.topic.trim()
            : 'Syllabus Quest',
        courseCode:
          typeof rawConfig.courseCode === 'string' && rawConfig.courseCode.trim()
            ? rawConfig.courseCode.trim()
            : 'COURSE',
        courseName: typeof rawConfig.courseName === 'string' ? rawConfig.courseName : '',
        questId: rawConfig.questId.trim(),
        sessionToken: rawConfig.sessionToken.trim(),
        questions: validQuestions,
        targetQuestionCount,
      };
    }

    return {
      isConfigured: false,
      topic:
        rawConfig && typeof rawConfig.topic === 'string' && rawConfig.topic.trim()
          ? rawConfig.topic.trim()
          : 'Unconfigured Quest',
      courseCode: rawConfig && typeof rawConfig.courseCode === 'string' ? rawConfig.courseCode : '',
      courseName: rawConfig && typeof rawConfig.courseName === 'string' ? rawConfig.courseName : '',
      questId: rawConfig && typeof rawConfig.questId === 'string' ? rawConfig.questId : '',
      sessionToken: '',
      questions: [],
    };
  }

  notifyParentReady() {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'TEMPLE_RUN_READY' }, window.location.origin);
    }
  }

  bindMessageListener() {
    window.addEventListener('message', (ev) => {
      if (ev.origin !== window.location.origin) return;
      if (window.parent && window.parent !== window && ev.source !== window.parent) return;
      if (!ev.data || ev.data.type !== 'SET_SYLLABORN_CONFIG') return;

      this.syllabusData = this.resolveSyllabusData(ev.data.config);
      this.configRejectedReason = this.syllabusData.isConfigured
        ? ''
        : 'No valid syllabus questions were found for this quest. Add real course questions in Syllaborn before running.';
      this.resetRunState(0);
      this.syncOverlays();
    });
  }

  startConfigTimeoutCheck() {
    window.setTimeout(() => {
      if (!this.syllabusData.isConfigured && !this.configRejectedReason) {
        this.configRejectedReason =
          'No syllabus quest configuration was received. Launch Temple Run from an active Syllaborn course quest or boss battle.';
        this.syncOverlays();
      }
    }, 1800);
  }

  buildCheckpointQueue(count, targetCheckpoints) {
    if (count <= 0) return [];
    const queue = Array.from({ length: count }, (_, idx) => idx);
    const hasExplicitTarget =
      typeof targetCheckpoints === 'number' && Number.isFinite(targetCheckpoints);
    const requested = hasExplicitTarget
      ? Math.min(
          this.MAX_RUN_CHECKPOINTS,
          Math.max(this.MIN_RUN_CHECKPOINTS, Math.round(targetCheckpoints))
        )
      : Math.max(count, this.MIN_RUN_CHECKPOINTS);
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

  resetRunState(currentDistance = 0) {
    if (this.autoResumeTimer) {
      clearTimeout(this.autoResumeTimer);
      this.autoResumeTimer = null;
    }
    if (this.victoryLapTimer) {
      clearTimeout(this.victoryLapTimer);
      this.victoryLapTimer = null;
    }
    this.questionQueue = this.buildCheckpointQueue(
      this.syllabusData.questions.length,
      this.syllabusData.targetQuestionCount
    );
    this.totalCheckpointsPlanned = this.questionQueue.length;
    this.masteredIndices = new Set();
    this.claimedBoxesCount = 0;
    this.knowledgeScore = 0;
    this.nextPowerBoxDistance = currentDistance + this.FIRST_POWERBOX_DIST;
    this.isQuizOpen = false;
    this.currentAnsweredCorrect = false;
    this.victoryDispatched = false;

    const quizEl = document.getElementById('syllabornTrQuizModal');
    if (quizEl) quizEl.style.display = 'none';
    const vicEl = document.getElementById('syllabornTrVictoryModal');
    if (vicEl) vicEl.style.display = 'none';

    this.syncOverlays();
  }

  injectUI() {
    if (document.getElementById('syllabornTrRadar')) return;

    // 1. Mission Brief Card injected into Start Screen
    const startScreen = document.getElementById('screen-main-menu');
    const startBtn = document.getElementById('btn-start-game');
    if (startScreen && startBtn) {
      const card = document.createElement('div');
      card.id = 'syllabornTrStartCard';
      card.style.cssText = `
        max-width: 480px; width: calc(100% - 32px); margin-bottom: 20px;
        background: rgba(11, 15, 25, 0.94);
        border: 1px solid rgba(245, 158, 11, 0.45); border-radius: 22px;
        padding: 20px 22px; text-align: center; color: #f8fafc;
        box-shadow: 0 20px 45px rgba(0, 0, 0, 0.75);
      `;
      card.innerHTML = `
        <div style="font-family: monospace; font-size: 11px; letter-spacing: 1.5px; color: #fbbf24; font-weight: 800; text-transform: uppercase; margin-bottom: 6px;">
          SYLLABORN TEMPLE RUN CHALLENGE
        </div>
        <div id="trStartCourseBadge" style="display: inline-block; padding: 3px 10px; border-radius: 999px; background: rgba(20, 216, 240, 0.14); border: 1px solid rgba(20, 216, 240, 0.4); color: #38bdf8; font-family: monospace; font-size: 11px; font-weight: 700; margin-bottom: 8px;"></div>
        <h2 id="trStartTopic" style="font-size: 20px; font-weight: 800; margin: 0 0 8px; line-height: 1.25;"></h2>
        <p id="trStartDesc" style="font-size: 12px; color: #cbd5e1; margin: 0 0 12px; line-height: 1.5;"></p>
        <div style="font-family: monospace; font-size: 11px; color: #94a3b8; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 10px;">
          ←/→ Lanes • ↑/Space Jump • ↓ Slide • Hit Glowing Power Boxes to answer checkpoints
        </div>
      `;
      startScreen.insertBefore(card, startBtn);
      startScreen.style.flexDirection = 'column';
    }

    // 2. Top-Center Radar HUD during Gameplay
    const radar = document.createElement('div');
    radar.id = 'syllabornTrRadar';
    radar.style.cssText = `
      position: fixed; top: 14px; left: 50%; transform: translateX(-50%);
      z-index: 30; display: none; align-items: center; gap: 12px;
      background: rgba(11, 15, 25, 0.92);
      border: 1px solid rgba(245, 158, 11, 0.45); border-radius: 9999px;
      padding: 6px 16px; font-family: monospace; color: #f8fafc; font-size: 11px;
      box-shadow: 0 8px 28px rgba(0, 0, 0, 0.55); pointer-events: none;
    `;
    radar.innerHTML = `
      <span id="trRadarCount" style="color: #fbbf24; font-weight: 800;">BOX 1 / 1</span>
      <span style="width: 1px; height: 14px; background: rgba(255,255,255,0.18);"></span>
      <span id="trRadarTopic" style="max-width: 170px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #cbd5e1;"></span>
      <span style="width: 64px; height: 5px; background: rgba(255,255,255,0.12); border-radius: 999px; overflow: hidden; display: inline-block;">
        <span id="trRadarBar" style="display: block; height: 100%; width: 10%; background: linear-gradient(90deg, #f59e0b, #14d8f0); transition: width 0.15s ease;"></span>
      </span>
      <span id="trRadarDist" style="color: #38bdf8; font-weight: 700; min-width: 40px; text-align: right;">--m</span>
    `;
    document.body.appendChild(radar);

    // 3. Knowledge Power Box Quiz Modal
    const quizModal = document.createElement('div');
    quizModal.id = 'syllabornTrQuizModal';
    quizModal.className = 'syllaborn-quiz-overlay interactive-panel';
    quizModal.style.cssText = `
      position: fixed; inset: 0; z-index: 60;
      background: rgba(6, 9, 18, 0.92);
      display: none; align-items: center; justify-content: center; padding: 16px;
    `;
    quizModal.innerHTML = `
      <div style="
        max-width: 560px; width: 100%; border-radius: 26px;
        background: #0b101b; border: 2px solid rgba(245, 158, 11, 0.55);
        box-shadow: 0 0 50px rgba(245, 158, 11, 0.25), 0 24px 48px rgba(0,0,0,0.85);
        padding: 24px; color: #f8fafc; pointer-events: auto;
      ">
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px;">
          <div>
            <div id="trQuizTag" style="font-family: monospace; font-size: 11px; font-weight: 800; color: #fbbf24; letter-spacing: 0.8px;">
              POWER BOX UNLOCKED
            </div>
            <div id="trQuizPowerBadge" style="display: inline-block; margin-top: 4px; padding: 3px 10px; border-radius: 8px; background: rgba(20, 216, 240, 0.16); border: 1px solid rgba(20, 216, 240, 0.45); color: #38bdf8; font-family: monospace; font-size: 10px; font-weight: 800;">
              POWER ACTIVE
            </div>
          </div>
          <button type="button" id="trQuizHintBtn" style="
            padding: 6px 12px; border-radius: 10px; font-size: 11px; font-family: monospace;
            background: rgba(168, 85, 247, 0.18); border: 1px solid rgba(168, 85, 247, 0.45);
            color: #e9d5ff; cursor: pointer; font-weight: 700;
          ">💡 Clue</button>
        </div>

        <div id="trQuizHintBox" style="display: none; background: rgba(168, 85, 247, 0.12); border: 1px solid rgba(168, 85, 247, 0.35); border-radius: 12px; padding: 10px 12px; font-size: 12px; color: #e9d5ff; margin-bottom: 12px;"></div>

        <div style="background: rgba(19, 27, 46, 0.9); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 16px; padding: 16px; margin-bottom: 14px;">
          <p id="trQuizQuestion" style="font-size: 15px; font-weight: 700; line-height: 1.5; margin: 0; color: #f8fafc;"></p>
          <div id="trQuizBonusHint" style="margin-top: 8px; font-family: monospace; font-size: 11px; color: #38bdf8;"></div>
        </div>

        <div id="trQuizOptions" style="display: flex; flex-direction: column; gap: 9px; margin-bottom: 14px;"></div>

        <div id="trQuizFeedback" style="display: none; border-radius: 14px; padding: 12px 14px; font-size: 12px; line-height: 1.5; margin-bottom: 14px;"></div>

        <div id="trQuizActionRow" style="display: none; justify-content: flex-end;">
          <button type="button" id="trQuizContinueBtn" style="
            padding: 11px 22px; border-radius: 12px; border: none; cursor: pointer;
            background: linear-gradient(135deg, #f59e0b, #ea580c); color: #fff;
            font-weight: 800; font-size: 12px;
          ">SUPERCHARGE &amp; RUN ⚡</button>
        </div>
      </div>
    `;
    document.body.appendChild(quizModal);

    // 4. Victory Modal (100% Questions Mastered)
    const victoryModal = document.createElement('div');
    victoryModal.id = 'syllabornTrVictoryModal';
    victoryModal.className = 'syllaborn-quiz-overlay interactive-panel';
    victoryModal.style.cssText = `
      position: fixed; inset: 0; z-index: 70;
      background: rgba(6, 9, 18, 0.94);
      display: none; align-items: center; justify-content: center; padding: 16px;
    `;
    victoryModal.innerHTML = `
      <div style="
        max-width: 470px; width: 100%; border-radius: 28px;
        background: #0b101b; border: 2px solid rgba(16, 185, 129, 0.6);
        box-shadow: 0 0 60px rgba(16, 185, 129, 0.3); padding: 28px;
        text-align: center; color: #f8fafc; pointer-events: auto;
      ">
        <div style="font-size: 48px; margin-bottom: 8px;">🏆</div>
        <h2 style="font-size: 24px; font-weight: 900; margin: 0; color: #34d399; letter-spacing: 0.6px;">
          RUINS CONQUERED!
        </h2>
        <p style="font-size: 12px; color: #cbd5e1; margin: 6px 0 18px;">
          Every syllabus Power Box mastered and relic survived!
        </p>

        <div style="background: rgba(15, 23, 42, 0.95); border: 1px solid rgba(255,255,255,0.1); border-radius: 16px; padding: 16px; text-align: left; font-family: monospace; font-size: 12px; line-height: 2; margin-bottom: 20px;">
          <div style="display: flex; justify-content: space-between; gap: 12px;">
            <span style="color: #94a3b8;">Topic:</span>
            <span id="trVicTopic" style="color: #f8fafc; font-weight: 700; text-align: right;"></span>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span style="color: #94a3b8;">Knowledge Score:</span>
            <span id="trVicKnowledge" style="color: #38bdf8; font-weight: 800;">0 pts</span>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span style="color: #94a3b8;">Power Boxes Mastered:</span>
            <span id="trVicBoxes" style="color: #34d399; font-weight: 800;"></span>
          </div>
          <div style="display: flex; justify-content: space-between; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 6px;">
            <span style="color: #fbbf24;">Academic XP:</span>
            <span style="color: #fbbf24; font-weight: 800;">Verified &amp; Claimed on Quest Board ✓</span>
          </div>
        </div>

        <div style="display: flex; gap: 12px;">
          <button type="button" id="trVicAgainBtn" style="
            flex: 1; padding: 13px; border-radius: 12px; cursor: pointer;
            background: #1e293b; border: 1px solid #334155; color: #e2e8f0;
            font-weight: 700; font-size: 12px;
          ">Run Again 🔄</button>
          <button type="button" id="trVicClaimBtn" style="
            flex: 1; padding: 13px; border-radius: 12px; border: none; cursor: pointer;
            background: linear-gradient(135deg, #10b981, #06b6d4); color: #070918;
            font-weight: 900; font-size: 12px;
          ">Claim &amp; Return ✓</button>
        </div>
      </div>
    `;
    document.body.appendChild(victoryModal);

    // 5. Missing Configuration Error Overlay
    const errorOverlay = document.createElement('div');
    errorOverlay.id = 'syllabornTrErrorOverlay';
    errorOverlay.className = 'syllaborn-quiz-overlay interactive-panel';
    errorOverlay.style.cssText = `
      position: fixed; inset: 0; z-index: 80;
      background: rgba(6, 9, 18, 0.96);
      display: none; align-items: center; justify-content: center; padding: 24px;
    `;
    errorOverlay.innerHTML = `
      <div style="
        max-width: 440px; width: 100%; border-radius: 24px;
        background: #0b101b; border: 2px solid rgba(244, 63, 94, 0.55);
        box-shadow: 0 0 45px rgba(244, 63, 94, 0.25); padding: 28px;
        text-align: center; color: #f8fafc; pointer-events: auto;
      ">
        <div style="font-size: 40px; margin-bottom: 10px;">⚠️</div>
        <h2 style="font-size: 19px; font-weight: 900; margin: 0 0 10px; color: #fb7185;">
          Syllabus Questions Required
        </h2>
        <p id="trErrorMsg" style="font-size: 13px; color: #cbd5e1; line-height: 1.5; margin: 0;"></p>
      </div>
    `;
    document.body.appendChild(errorOverlay);

    // Event bindings
    document.getElementById('trQuizHintBtn')?.addEventListener('click', () => {
      const box = document.getElementById('trQuizHintBox');
      if (box) box.style.display = box.style.display === 'none' ? 'block' : 'none';
    });

    document.getElementById('trQuizContinueBtn')?.addEventListener('click', () => {
      this.closeQuiz(this.currentAnsweredCorrect);
    });

    document.getElementById('trVicAgainBtn')?.addEventListener('click', () => {
      victoryModal.style.display = 'none';
      if (this.callbacks.onRestart) this.callbacks.onRestart();
    });

    document.getElementById('trVicClaimBtn')?.addEventListener('click', () => {
      this.postVictoryToParent(true);
    });

    this.syncOverlays();
  }

  syncOverlays() {
    const startBadge = document.getElementById('trStartCourseBadge');
    const startTopic = document.getElementById('trStartTopic');
    const startDesc = document.getElementById('trStartDesc');
    const startBtn = document.getElementById('btn-start-game');
    const errOverlay = document.getElementById('syllabornTrErrorOverlay');
    const errMsg = document.getElementById('trErrorMsg');

    if (startBadge) {
      const uniqueCount = this.syllabusData.questions.length;
      const runTotal = Math.max(
        uniqueCount,
        this.syllabusData.targetQuestionCount || uniqueCount
      );
      startBadge.textContent = this.syllabusData.isConfigured
        ? `${this.syllabusData.courseCode} • ${runTotal} POWER BOXES (${uniqueCount} UNIQUE Qs)`
        : 'AWAITING SYLLABUS CONFIG';
    }
    if (startTopic) startTopic.textContent = this.syllabusData.topic;
    if (startDesc) {
      const uniqueCount = this.syllabusData.questions.length;
      const runTotal = Math.max(
        uniqueCount,
        this.syllabusData.targetQuestionCount || uniqueCount
      );
      startDesc.textContent = this.syllabusData.isConfigured
        ? `Sprint through the ruins, grab Glowing Power Boxes to unleash powers and conquer ${runTotal} checkpoints (${uniqueCount} unique syllabus questions)!`
        : 'Waiting for validated syllabus questions from Syllaborn...';
    }
    if (startBtn) {
      startBtn.disabled = !this.syllabusData.isConfigured;
      startBtn.style.opacity = this.syllabusData.isConfigured ? '1' : '0.45';
      startBtn.style.cursor = this.syllabusData.isConfigured ? 'pointer' : 'not-allowed';
    }

    if (errOverlay) {
      if (!this.syllabusData.isConfigured && this.configRejectedReason) {
        if (errMsg) errMsg.textContent = this.configRejectedReason;
        errOverlay.style.display = 'flex';
      } else {
        errOverlay.style.display = 'none';
      }
    }
  }

  shouldSpawnScheduledPowerBox(currentDistance, hasActiveBox) {
    if (!this.syllabusData.isConfigured) return false;
    if (this.questionQueue.length === 0) return false;
    if (hasActiveBox) return false;
    return currentDistance >= this.nextPowerBoxDistance;
  }

  markPowerBoxSkipped(currentDistance) {
    this.nextPowerBoxDistance = currentDistance + this.INTERVAL_AFTER_SKIP;
  }

  openQuestionForPowerBox(powerType, currentDistance) {
    if (!this.syllabusData.isConfigured || this.isQuizOpen) return false;
    if (this.questionQueue.length === 0) return false;

    const qIdx = this.questionQueue[0];
    const question = this.syllabusData.questions[qIdx];
    if (!question) return false;

    this.isQuizOpen = true;
    this.currentAnsweredCorrect = false;
    this.activePowerType = powerType || 'shield';
    this.nextPowerBoxDistance = currentDistance + this.INTERVAL_AFTER_HIT;

    if (this.callbacks.onPauseForQuiz) {
      this.callbacks.onPauseForQuiz();
    }

    this.audio.playOpen();
    this.renderQuizModal(question, this.activePowerType);
    return true;
  }

  renderQuizModal(question, powerType) {
    const modal = document.getElementById('syllabornTrQuizModal');
    const tagEl = document.getElementById('trQuizTag');
    const powerEl = document.getElementById('trQuizPowerBadge');
    const qEl = document.getElementById('trQuizQuestion');
    const bonusEl = document.getElementById('trQuizBonusHint');
    const hintBox = document.getElementById('trQuizHintBox');
    const optList = document.getElementById('trQuizOptions');
    const feedback = document.getElementById('trQuizFeedback');
    const actionRow = document.getElementById('trQuizActionRow');

    if (!modal || !optList || !qEl) return;

    const qIdx = this.questionQueue.length > 0 ? this.questionQueue[0] : -1;
    const isRecallWave = qIdx >= 0 && this.masteredIndices.has(qIdx);
    const totalCheckpoints = Math.max(this.totalCheckpointsPlanned, this.syllabusData.questions.length);
    const stepNum = Math.min(this.claimedBoxesCount + 1, totalCheckpoints);
    const meta = POWER_META[powerType] || POWER_META.shield;

    if (tagEl) {
      tagEl.textContent = isRecallWave
        ? `RELIC RECALL CHECKPOINT ${stepNum} / ${totalCheckpoints}`
        : `POWER BOX CHALLENGE ${stepNum} / ${totalCheckpoints}`;
    }
    if (powerEl) {
      powerEl.textContent = `${meta.icon} ${meta.label} ARMED`;
    }
    qEl.textContent = question.question;
    if (bonusEl) {
      bonusEl.textContent = `🎯 Correct answer unlocks checkpoint & triggers ${meta.bonus}!`;
    }

    if (hintBox) {
      hintBox.style.display = 'none';
      hintBox.replaceChildren();
      const s = document.createElement('strong');
      s.textContent = '💡 Clue: ';
      hintBox.appendChild(s);
      hintBox.appendChild(
        document.createTextNode(question.hint || 'Analyze the core syllabus concept carefully.')
      );
    }

    if (feedback) {
      feedback.style.display = 'none';
      feedback.replaceChildren();
    }
    if (actionRow) {
      actionRow.style.display = 'none';
    }

    optList.replaceChildren();
    const labels = ['A', 'B', 'C', 'D', 'E', 'F'];

    question.options.forEach((optText, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.style.cssText = `
        display: flex; align-items: flex-start; gap: 10px; width: 100%;
        padding: 11px 14px; border-radius: 12px; text-align: left;
        background: #131b2e; border: 1px solid rgba(255, 255, 255, 0.12);
        color: #f1f5f9; font-size: 13px; font-weight: 600; cursor: pointer;
        transition: border-color 0.15s ease, background 0.15s ease;
      `;

      const letter = document.createElement('span');
      letter.style.cssText = `
        display: inline-flex; align-items: center; justify-content: center;
        width: 24px; height: 24px; border-radius: 7px; flex-shrink: 0;
        background: rgba(245, 158, 11, 0.16); color: #fbbf24;
        font-family: monospace; font-weight: 800; font-size: 11px;
      `;
      letter.textContent = labels[idx] || String(idx + 1);

      const span = document.createElement('span');
      span.style.cssText = 'line-height: 1.4; padding-top: 2px;';
      span.textContent = optText;

      btn.appendChild(letter);
      btn.appendChild(span);

      btn.addEventListener('click', () => {
        this.handleAnswer(idx, question, btn, optList);
      });

      optList.appendChild(btn);
    });

    modal.style.display = 'flex';
  }

  handleAnswer(selectedIndex, question, selectedBtn, optList) {
    const allButtons = optList.querySelectorAll('button');
    allButtons.forEach((b) => {
      b.disabled = true;
    });

    const feedback = document.getElementById('trQuizFeedback');
    const actionRow = document.getElementById('trQuizActionRow');
    const isCorrect = selectedIndex === question.correctAnswerIndex;
    const meta = POWER_META[this.activePowerType] || POWER_META.shield;

    if (isCorrect) {
      this.audio.playCorrect();
      this.currentAnsweredCorrect = true;
      selectedBtn.style.borderColor = '#10b981';
      selectedBtn.style.background = 'rgba(16, 185, 129, 0.22)';

      const qIdx = this.questionQueue.length > 0 ? this.questionQueue[0] : -1;
      const isFirstMastery = qIdx >= 0 && !this.masteredIndices.has(qIdx);
      if (qIdx >= 0) {
        this.masteredIndices.add(qIdx);
      }

      this.knowledgeScore += isFirstMastery ? 100 : 50;
      this.claimedBoxesCount++;

      if (this.callbacks.onPowerSupercharge) {
        this.callbacks.onPowerSupercharge(this.activePowerType);
      }

      if (feedback) {
        feedback.style.display = 'block';
        feedback.style.background = 'rgba(16, 185, 129, 0.14)';
        feedback.style.border = '1px solid rgba(16, 185, 129, 0.45)';
        feedback.style.color = '#34d399';
        feedback.replaceChildren();

        const title = document.createElement('div');
        title.style.cssText = 'font-weight: 800; font-size: 13px; margin-bottom: 4px;';
        title.textContent = `✓ [${meta.label}] SUPERCHARGED! (${meta.bonus})`;

        const exp = document.createElement('div');
        exp.style.cssText = 'font-size: 11px; color: #a7f3d0;';
        exp.textContent = question.explanation || 'Correct answer verified from syllabus.';

        feedback.appendChild(title);
        feedback.appendChild(exp);
      }

      if (actionRow) actionRow.style.display = 'flex';

      this.autoResumeTimer = window.setTimeout(() => {
        if (this.isQuizOpen && this.currentAnsweredCorrect) {
          this.closeQuiz(true);
        }
      }, 1250);
    } else {
      this.audio.playWrong();
      this.currentAnsweredCorrect = false;
      selectedBtn.style.borderColor = '#f43f5e';
      selectedBtn.style.background = 'rgba(244, 63, 94, 0.22)';

      if (feedback) {
        feedback.style.display = 'block';
        feedback.style.background = 'rgba(244, 63, 94, 0.14)';
        feedback.style.border = '1px solid rgba(244, 63, 94, 0.45)';
        feedback.style.color = '#fb7185';
        feedback.replaceChildren();

        const title = document.createElement('div');
        title.style.cssText = 'font-weight: 800; margin-bottom: 4px;';
        title.textContent = '✗ Not quite — master every Power Box to conquer the quest';

        const exp = document.createElement('div');
        exp.style.cssText = 'font-size: 11px; color: #fecdd3; margin-bottom: 8px;';
        exp.textContent =
          question.explanation || 'Review the clue and retry or defer this question to a later Power Box.';

        const btnRow = document.createElement('div');
        btnRow.style.cssText = 'display: flex; gap: 8px;';

        const retryBtn = document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.style.cssText =
          'background: #e11d48; border: none; color: #fff; padding: 7px 14px; border-radius: 8px; font-weight: 700; cursor: pointer; font-size: 11px;';
        retryBtn.textContent = 'Retry Question 🔄';
        retryBtn.addEventListener('click', () => {
          allButtons.forEach((b) => {
            b.disabled = false;
            b.style.borderColor = 'rgba(255, 255, 255, 0.12)';
            b.style.background = '#131b2e';
          });
          feedback.style.display = 'none';
        });

        const deferBtn = document.createElement('button');
        deferBtn.type = 'button';
        deferBtn.style.cssText =
          'background: rgba(255, 255, 255, 0.15); border: 1px solid rgba(255, 255, 255, 0.25); color: #fff; padding: 7px 14px; border-radius: 8px; font-weight: 700; cursor: pointer; font-size: 11px;';
        deferBtn.textContent = 'Defer & Keep Running 🏃';
        deferBtn.addEventListener('click', () => {
          this.closeQuiz(false);
        });

        btnRow.appendChild(retryBtn);
        btnRow.appendChild(deferBtn);
        feedback.appendChild(title);
        feedback.appendChild(exp);
        feedback.appendChild(btnRow);
      }
    }
  }

  closeQuiz(wasMastered) {
    if (!this.isQuizOpen) return;
    if (this.autoResumeTimer) {
      clearTimeout(this.autoResumeTimer);
      this.autoResumeTimer = null;
    }

    const modal = document.getElementById('syllabornTrQuizModal');
    if (modal) modal.style.display = 'none';
    this.isQuizOpen = false;

    if (wasMastered) {
      this.questionQueue.shift();
    } else if (this.questionQueue.length > 0) {
      const missedIdx = this.questionQueue.shift();
      this.questionQueue.push(missedIdx);
      if (this.callbacks.getDistance) {
        this.nextPowerBoxDistance = this.callbacks.getDistance() + this.INTERVAL_AFTER_SKIP;
      }
    }

    if (this.callbacks.onResumeFromQuiz) {
      this.callbacks.onResumeFromQuiz();
    }

    if (
      this.syllabusData.isConfigured &&
      this.questionQueue.length === 0 &&
      this.syllabusData.questions.length > 0 &&
      this.masteredIndices.size === this.syllabusData.questions.length
    ) {
      if (this.victoryLapTimer) clearTimeout(this.victoryLapTimer);
      this.victoryLapTimer = window.setTimeout(() => {
        this.victoryLapTimer = null;
        this.triggerVictory();
      }, this.VICTORY_LAP_MS);
    }
  }

  triggerVictory() {
    if (
      !this.syllabusData.isConfigured ||
      this.questionQueue.length > 0 ||
      this.masteredIndices.size !== this.syllabusData.questions.length
    ) {
      return;
    }

    if (this.callbacks.onVictory) {
      this.callbacks.onVictory();
    }

    const modal = document.getElementById('syllabornTrVictoryModal');
    const topicEl = document.getElementById('trVicTopic');
    const knowledgeEl = document.getElementById('trVicKnowledge');
    const boxesEl = document.getElementById('trVicBoxes');

    const totalCheckpoints = Math.max(this.totalCheckpointsPlanned, this.syllabusData.questions.length);
    if (topicEl) topicEl.textContent = this.syllabusData.topic;
    if (knowledgeEl) knowledgeEl.textContent = `${this.knowledgeScore} pts`;
    if (boxesEl) {
      boxesEl.textContent = `${this.claimedBoxesCount} / ${totalCheckpoints} (${this.syllabusData.questions.length} Unique Qs • 100%)`;
    }
    if (modal) modal.style.display = 'flex';

    this.postVictoryToParent(false);
  }

  postVictoryToParent(requestClose) {
    if (!window.parent || window.parent === window) return;
    const totalUniqueQuestions = this.syllabusData.questions.length;
    if (
      !this.syllabusData.isConfigured ||
      !this.syllabusData.questId ||
      !this.syllabusData.sessionToken ||
      totalUniqueQuestions === 0 ||
      this.masteredIndices.size !== totalUniqueQuestions
    ) {
      return;
    }

    if (!requestClose && this.victoryDispatched) return;
    this.victoryDispatched = true;

    window.parent.postMessage(
      {
        type: 'GAME_COMPLETE',
        gameMode: 'temple-run',
        questId: this.syllabusData.questId,
        sessionToken: this.syllabusData.sessionToken,
        score: Math.min(this.knowledgeScore, totalUniqueQuestions * 1000),
        questionsAnswered: this.masteredIndices.size,
        totalQuestions: totalUniqueQuestions,
        completed: true,
        requestClose: Boolean(requestClose),
      },
      window.location.origin
    );
  }

  updateRadarHUD(isPlaying, currentDistance, activePowerBoxDist) {
    const radar = this._radarEl || (this._radarEl = document.getElementById('syllabornTrRadar'));
    if (!radar) return;

    const shouldShow =
      Boolean(isPlaying) &&
      !this.isQuizOpen &&
      this.syllabusData.isConfigured &&
      this.questionQueue.length > 0;

    if (!shouldShow) {
      if (this._radarCache.visible !== false) {
        radar.style.display = 'none';
        this._radarCache.visible = false;
      }
      return;
    }

    if (this._radarCache.visible !== true) {
      radar.style.display = 'flex';
      this._radarCache.visible = true;
    }

    const total = Math.max(this.totalCheckpointsPlanned, this.syllabusData.questions.length);
    const countEl = this._radarCountEl || (this._radarCountEl = document.getElementById('trRadarCount'));
    const topicEl = this._radarTopicEl || (this._radarTopicEl = document.getElementById('trRadarTopic'));
    const barEl = this._radarBarEl || (this._radarBarEl = document.getElementById('trRadarBar'));
    const distEl = this._radarDistEl || (this._radarDistEl = document.getElementById('trRadarDist'));

    const countText = `BOX ${Math.min(this.claimedBoxesCount + 1, total)} / ${total}`;
    if (countEl && this._radarCache.countText !== countText) {
      countEl.textContent = countText;
      this._radarCache.countText = countText;
    }

    const topicText = `${this.syllabusData.courseCode}: ${this.syllabusData.topic}`;
    if (topicEl && this._radarCache.topicText !== topicText) {
      topicEl.textContent = topicText;
      this._radarCache.topicText = topicText;
    }

    const remaining =
      typeof activePowerBoxDist === 'number' && Number.isFinite(activePowerBoxDist)
        ? Math.max(1, activePowerBoxDist)
        : Math.max(0, this.nextPowerBoxDistance - currentDistance);

    const distText = `${Math.round(remaining)}m`;
    if (distEl && this._radarCache.distText !== distText) {
      distEl.textContent = distText;
      this._radarCache.distText = distText;
    }

    if (barEl) {
      const span = this.claimedBoxesCount === 0 ? this.FIRST_POWERBOX_DIST : this.INTERVAL_AFTER_HIT;
      const pctText = `${Math.round(Math.min(100, Math.max(8, (1 - remaining / Math.max(10, span)) * 100)))}%`;
      if (this._radarCache.pctText !== pctText) {
        barEl.style.width = pctText;
        this._radarCache.pctText = pctText;
      }
    }
  }
}
