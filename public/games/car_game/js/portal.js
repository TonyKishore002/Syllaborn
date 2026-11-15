/**
 * Syllaborn Knowledge Portal Integration for NEON RUN: Midnight Circuit
 * Authentic arcade racing with Superbox Powers and Syllabus Knowledge Checkpoints.
 * Hitting a powerbox ALWAYS unlocks and activates awesome powers (Robot, Flight, Hyper, Gun, Shield, Supercar, Jump, Slowmo).
 * Answering syllabus questions supercharges power duration (+5s) and replenishes 100% Nitro!
 */

(function () {
  // Powerbox appearance distance configuration for rapid, frequent encounters
  const SUPERBOX_CONFIG = {
    FIRST_APPEARANCE_DIST: 35, // First powerbox appears within 35m of starting
    INTERVAL_AFTER_HIT: 55,    // Frequent encounters: ~55m between powerboxes after hitting
    INTERVAL_AFTER_SKIP: 35,   // Only 35m distance before next powerbox if skipped
    SPAWN_AHEAD_Z: -55,        // Spawns 55m ahead down the highway for rapid interception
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

  // Helper to ensure an expanded question count (at least 7 questions) for extended game duration and more powerboxes
  function ensureExpandedQuestionCount(questions, topic) {
    const list = Array.isArray(questions) ? [...questions] : [];
    if (list.length >= 7) return list;

    const topicUpper = (topic || 'COMPUTER SCIENCE').toUpperCase();
    const fallbacks = [
      {
        question: `In ${topicUpper}, what is the primary role of data hazard forward/bypassing units in high-speed pipelines?`,
        options: [
          'Routing execution results directly to dependent instructions without stalling in memory writeback',
          'Flushing the entire instruction queue whenever a conditional branch is evaluated',
          'Duplicating CPU core register files for speculative execution',
          'Increasing power dissipation across the ALU datapath',
        ],
        correctAnswerIndex: 0,
        explanation: 'Forwarding / bypassing routes the computation result directly from ALU/MEM stages to dependent ALU inputs, eliminating RAW pipeline stalls.',
        hint: 'Bypassing bypasses the standard register file write-read cycle.',
      },
      {
        question: `Under ${topicUpper} memory hierarchy theory, what primary benefit does set-associative cache design offer over direct-mapped cache?`,
        options: [
          'Drastically mitigates conflict misses when multiple active memory lines map to the identical cache index',
          'Eliminates all compulsory (cold-start) cache misses across all benchmark suites',
          'Reduces tag comparator hardware complexity to zero',
          'Decreases access latency below L1 register transfer times',
        ],
        correctAnswerIndex: 0,
        explanation: 'Set associativity allows multiple cache lines per set, preventing alternating cache lines from repeatedly evicting each other.',
        hint: 'Think about conflict misses vs capacity and compulsory misses.',
      },
      {
        question: `When analyzing ${topicUpper} algorithmic performance, what characterizes an amortized time complexity analysis?`,
        options: [
          'Averaging the time taken per operation over a worst-case sequence of operations',
          'Measuring the absolute maximum runtime of a single isolated execution call',
          'Assuming all inputs follow a uniform random probability distribution',
          'Measuring only memory consumption during recursive stack overflow',
        ],
        correctAnswerIndex: 0,
        explanation: 'Amortized analysis guarantees the average performance of each operation in the worst-case sequence (e.g. dynamic array doubling).',
        hint: 'Consider the classic dynamic array resize or splay tree guarantees.',
      },
      {
        question: `In modern superscalar execution units relevant to ${topicUpper}, what is the primary purpose of the Reorder Buffer (ROB)?`,
        options: [
          'Enabling out-of-order execution while guaranteeing precise in-order retirement and exception handling',
          'Compressing branch target addresses into 16-bit micro-op formats',
          'Synchronizing multi-threaded GPU warp wavefronts across SIMD lanes',
          'Converting CISC instructions into uncompressed microcode ROM routines',
        ],
        correctAnswerIndex: 0,
        explanation: 'The Reorder Buffer allows instructions to execute speculatively out-of-order, committing state changes strictly in program order for precise interrupts.',
        hint: 'In-order retirement preserves architectural correctness.',
      },
      {
        question: `Regarding concurrency primitives in ${topicUpper}, what distinguishing property separates a compare-and-swap (CAS) atomic primitive from a standard mutex?`,
        options: [
          'CAS is a non-blocking lock-free hardware primitive that updates a memory location only if it holds an expected value',
          'CAS puts the calling OS thread to sleep until a kernel signal wakes it',
          'CAS requires two operating system context switches per operation',
          'CAS can only be executed in single-core uniprocessor environments',
        ],
        correctAnswerIndex: 0,
        explanation: 'CAS executes atomically in hardware without operating system kernel descheduling or context switching, underpinning lock-free data structures.',
        hint: 'Lock-free vs blocking thread synchronization.',
      },
      {
        question: `Within ${topicUpper} distributed and networked architectures, what does the CAP theorem state regarding partition tolerance?`,
        options: [
          'A distributed data store can simultaneously guarantee at most two of: Consistency, Availability, and Partition Tolerance',
          'Network partitions can be mathematically eliminated using Byzantine fault consensus',
          'Distributed caching guarantees zero latency across intercontinental WAN links',
          'Data consistency increases linearly with the number of distributed replicas',
        ],
        correctAnswerIndex: 0,
        explanation: 'Eric Brewer CAP theorem proves that in the presence of a network partition, a system must trade off consistency against availability.',
        hint: 'Pick two out of C, A, and P during network splits.',
      },
      {
        question: `In ${topicUpper} compiler optimization theory, what is Static Single Assignment (SSA) form specifically designed to simplify?`,
        options: [
          'Data-flow analysis and dead code elimination by ensuring every variable is defined exactly once',
          'Translating machine binary code into human-readable source comments',
          'Parallelizing serial loop iterations without dependency graph checks',
          'Minimizing dynamic memory allocation on the runtime execution heap',
        ],
        correctAnswerIndex: 0,
        explanation: 'SSA ensures every variable has exactly one definition site, greatly simplifying constant propagation, register allocation, and dead code elimination.',
        hint: 'Every variable version is assigned exactly once (e.g. x1, x2).',
      },
    ];

    while (list.length < 7) {
      const idx = list.length;
      const fb = fallbacks[idx % fallbacks.length];
      list.push({ ...fb });
    }
    return list;
  }

  // 2. Resolve Syllabus Data
  function resolveSyllabusData() {
    const parentConfig = window.__SYLLABORN_CONFIG__;
    if (parentConfig && Array.isArray(parentConfig.questions) && parentConfig.questions.length > 0) {
      return {
        topic: parentConfig.topic || 'SYLLABUS MODULE',
        courseCode: parentConfig.courseCode || 'SYLL-101',
        courseName: parentConfig.courseName || 'Core Curriculum',
        questId: parentConfig.questId || 'quest-default',
        questions: ensureExpandedQuestionCount(parentConfig.questions, parentConfig.topic),
      };
    }

    // Default Academic Fallback Course (7 questions)
    const defaultMipsQuestions = ensureExpandedQuestionCount([
      {
        question: 'In MIPS architecture, which register is hardwired to constant 0 and cannot be modified?',
        options: ['$zero ($0)', '$at ($1)', '$v0 ($2)', '$ra ($31)'],
        correctAnswerIndex: 0,
        explanation: '$zero ($0) always returns constant zero in hardware. Writes to $0 are ignored, allowing easy zero-checks and register clears.',
        hint: 'Look for the register named after the numerical value zero.',
      },
      {
        question: 'Which MIPS pipeline hazard occurs when an instruction depends on the result of a previous instruction that has not yet committed?',
        options: [
          'Data Hazard (Read-After-Write)',
          'Structural Hazard (Resource conflict)',
          'Control Hazard (Branch misprediction)',
          'Instruction Cache Miss',
        ],
        correctAnswerIndex: 0,
        explanation: 'Data hazards occur when data dependencies between instructions stall the pipeline or require hardware forwarding.',
        hint: 'It involves passing data values between ALU stages.',
      },
      {
        question: 'In standard 5-stage RISC pipelines, what is the correct chronological sequence of pipeline stages?',
        options: [
          'IF (Fetch) -> ID (Decode) -> EX (Execute) -> MEM (Memory) -> WB (Writeback)',
          'ID -> IF -> EX -> WB -> MEM',
          'IF -> EX -> ID -> MEM -> WB',
          'EX -> IF -> ID -> WB -> MEM',
        ],
        correctAnswerIndex: 0,
        explanation: 'Classic 5-stage RISC: Instruction Fetch (IF), Instruction Decode (ID), Execute (EX), Memory Access (MEM), and Write Back (WB).',
        hint: 'You must fetch before you can decode.',
      },
    ], 'MIPS Computer Architecture');

    return {
      topic: 'MIPS Computer Architecture',
      courseCode: 'MIPS-301',
      courseName: 'Computer Architecture & Systems',
      questId: 'quest-mips',
      questions: defaultMipsQuestions,
    };
  }

  let syllabusData = resolveSyllabusData();

  // Listen for parent postMessage configuration
  window.addEventListener('message', (ev) => {
    if (ev.data && ev.data.type === 'SET_SYLLABORN_CONFIG') {
      window.__SYLLABORN_CONFIG__ = ev.data.config;
      syllabusData = resolveSyllabusData();
      resetSuperboxState();
    }
  });

  // 3. Superbox & Question State
  let currentQuestionIndex = 0;
  let isPortalModalOpen = false;
  let hasApproachedCurrentBox = false;
  let claimedBoxesCount = 0;
  let knowledgeScore = 0;
  let nextAllowedSuperboxDistance = SUPERBOX_CONFIG.FIRST_APPEARANCE_DIST;
  let activePowerKind = 'robot';
  let activeBoxRef = null;

  function resetSuperboxState() {
    currentQuestionIndex = 0;
    isPortalModalOpen = false;
    hasApproachedCurrentBox = false;
    claimedBoxesCount = 0;
    knowledgeScore = 0;
    const st = window.__NEON_RUN__ ? window.__NEON_RUN__.getState() : null;
    const curDist = st ? (st.distance || 0) : 0;
    nextAllowedSuperboxDistance = curDist + SUPERBOX_CONFIG.FIRST_APPEARANCE_DIST;
  }

  // Expose portal API to window
  window.__SYLLABORN_PORTAL__ = {
    isQuestionRequired: function () {
      return currentQuestionIndex < syllabusData.questions.length;
    },
    // Called whenever the car hits a powerbox
    onSuperboxHit: function (box, power) {
      if (isPortalModalOpen) return;
      const activeQuestion = syllabusData.questions[currentQuestionIndex];
      const powerGranted = power || (window.__NEON_RUN__ && window.__NEON_RUN__.getState()?.power) || 'robot';
      activePowerKind = powerGranted;

      if (activeQuestion && currentQuestionIndex < syllabusData.questions.length) {
        // Allow 450ms so player sees and feels the instant transformation & audio impact
        setTimeout(() => {
          triggerSuperboxQuestion(activeQuestion, box, powerGranted);
        }, 450);
      }
    },
    getCurrentQuestion: function () {
      return syllabusData.questions[currentQuestionIndex] || null;
    },
    getCurrentIndex: function () {
      return currentQuestionIndex;
    },
    getTotalQuestions: function () {
      return syllabusData.questions.length;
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
      background: rgba(11, 15, 25, 0.85); backdrop-filter: blur(12px);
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
      <div id="portalHudTopic" style="color: #94a3b8; max-width: 200px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 11px;">
        ${syllabusData.courseCode}: ${syllabusData.topic}
      </div>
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

    // Question Portal Modal (Glassmorphism overlay)
    const modal = document.createElement('div');
    modal.id = 'syllabornPortalModal';
    modal.style.cssText = `
      position: absolute; inset: 0; z-index: 50;
      background: rgba(7, 9, 24, 0.88); backdrop-filter: blur(14px);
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
            🎯 Answer correctly to SUPERCHARGE your power with +5s Duration & Full Nitro!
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
      background: rgba(7, 9, 24, 0.92); backdrop-filter: blur(16px);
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
            <span style="color: #a855f7; font-weight: 800;">+60 XP Awarded ✓</span>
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

    // Event listener for Clue button
    document.getElementById('pmBtnClue')?.addEventListener('click', () => {
      const clueBox = document.getElementById('pmClueBox');
      if (clueBox) {
        clueBox.style.display = clueBox.style.display === 'none' ? 'block' : 'none';
      }
    });

    // Event listener for Continue button
    document.getElementById('pmBtnContinue')?.addEventListener('click', () => {
      closePortalAndResume();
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
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({
          type: 'GAME_COMPLETE',
          gameMode: 'car-game',
          score: knowledgeScore,
          questId: syllabusData.questId,
        }, '*');
      }
    });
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

    const totalQuestions = syllabusData.questions.length;
    portalTag.textContent = `POWERBOX HIT! CHALLENGE ${currentQuestionIndex + 1} / ${totalQuestions}`;
    if (powerBadge) {
      powerBadge.textContent = `ARMED: ${powerLabel}`;
    }
    qText.textContent = question.question;

    if (clueBox) {
      clueBox.style.display = 'none';
      clueBox.innerHTML = `<strong>💡 Academic Hint:</strong> ${question.hint || 'Carefully analyze the theoretical definitions of this topic.'}`;
    }

    if (feedbackBox) {
      feedbackBox.style.display = 'none';
      feedbackBox.innerHTML = '';
    }

    if (actionRow) {
      actionRow.style.display = 'none';
    }

    // Populate multiple choice options
    optionsList.innerHTML = '';
    const optionLabels = ['A', 'B', 'C', 'D'];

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
      btn.innerHTML = `
        <span style="
          display: inline-flex; align-items: center; justify-content: center;
          width: 24px; height: 24px; border-radius: 8px;
          background: rgba(20, 216, 240, 0.15); color: #14d8f0;
          font-weight: 800; font-size: 11px; flex-shrink: 0;
        ">${optionLabels[optIdx]}</span>
        <span style="line-height: 1.4; padding-top: 2px;">${optText}</span>
      `;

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
      selectedBtn.style.borderColor = '#10b981';
      selectedBtn.style.background = 'rgba(16, 185, 129, 0.22)';

      // SUPERCHARGE THE POWER! Adds +5s duration, 100% nitro, +100 score!
      if (window.__NEON_RUN__) {
        if (typeof window.__NEON_RUN__.boostPower === 'function') {
          window.__NEON_RUN__.boostPower(5);
        } else if (typeof window.__NEON_RUN__.claimSuperbox === 'function') {
          window.__NEON_RUN__.claimSuperbox(activePowerKind);
        }
      }

      if (activeBoxRef) {
        activeBoxRef.active = false;
      }

      knowledgeScore += 100;
      claimedBoxesCount++;

      // Schedule next superbox after interval
      const st = window.__NEON_RUN__ ? window.__NEON_RUN__.getState() : null;
      const curDist = st ? (st.distance || 0) : 0;
      nextAllowedSuperboxDistance = curDist + SUPERBOX_CONFIG.INTERVAL_AFTER_HIT;

      if (feedbackBox) {
        feedbackBox.style.display = 'block';
        feedbackBox.style.background = 'rgba(16, 185, 129, 0.12)';
        feedbackBox.style.border = '1px solid rgba(16, 185, 129, 0.4)';
        feedbackBox.style.color = '#34d399';
        feedbackBox.innerHTML = `
          <div style="font-weight: 800; font-size: 13px; margin-bottom: 4px; display: flex; align-items: center; gap: 6px;">
            <span>⚡</span> [${powerLabel}] SUPERCHARGED! +5s DURATION & 100% NITRO!
          </div>
          <div style="font-size: 11px; color: #a7f3d0; margin-bottom: 4px;">
            ${question.explanation || 'Excellent syllabus mastery! Nitro replenished for maximum acceleration.'}
          </div>
          <div style="font-size: 10px; color: #6ee7b7; font-family: 'JetBrains Mono', monospace;">
            +100 PTS • NITRO 100% FULL • POWER-UP AT MAX SURGE
          </div>
        `;
      }

      if (actionRow) {
        actionRow.style.display = 'flex';
        const continueBtn = document.getElementById('pmBtnContinue');
        if (continueBtn) {
          continueBtn.textContent = `ENGAGE ${powerLabel} & RACE 🚀`;
        }
      }

      // Auto-continue after 1.4 seconds if user doesn't click
      setTimeout(() => {
        if (isPortalModalOpen) {
          closePortalAndResume();
        }
      }, 1400);
    } else {
      audio.playWrong();
      selectedBtn.style.borderColor = '#f43f5e';
      selectedBtn.style.background = 'rgba(244, 63, 94, 0.2)';

      if (feedbackBox) {
        feedbackBox.style.display = 'block';
        feedbackBox.style.background = 'rgba(244, 63, 94, 0.12)';
        feedbackBox.style.border = '1px solid rgba(244, 63, 94, 0.4)';
        feedbackBox.style.color = '#fb7185';
        feedbackBox.innerHTML = `
          <div style="font-weight: 800; margin-bottom: 4px; display: flex; align-items: center; gap: 6px;">
            <span>⚡</span> [${powerLabel}] ARMED • KNOWLEDGE CHECK REQUIRED
          </div>
          <div style="font-size: 11px; color: #fecdd3; margin-bottom: 8px;">
            ${question.explanation || 'Review the clue above! Your superpower is active — answer correctly to supercharge its duration.'}
          </div>
          <div style="display: flex; gap: 8px; align-items: center;">
            <button type="button" id="pmBtnRetry" style="
              background: #e11d48; border: none; color: #fff; padding: 7px 16px;
              border-radius: 8px; font-weight: bold; cursor: pointer; font-size: 11px;
            ">Retry Question 🔄</button>
            <button type="button" id="pmBtnResumeAnyway" style="
              background: rgba(255, 255, 255, 0.15); border: 1px solid rgba(255, 255, 255, 0.2); color: #fff; padding: 7px 16px;
              border-radius: 8px; font-weight: bold; cursor: pointer; font-size: 11px;
            ">Continue with Power 🚀</button>
          </div>
        `;

        document.getElementById('pmBtnRetry')?.addEventListener('click', () => {
          allButtons.forEach((b) => {
            b.disabled = false;
            b.style.borderColor = 'rgba(255, 255, 255, 0.1)';
            b.style.background = '#131B2E';
          });
          feedbackBox.style.display = 'none';
        });

        document.getElementById('pmBtnResumeAnyway')?.addEventListener('click', () => {
          closePortalAndResume();
        });
      }
    }
  }

  // 7. Close Modal and Resume Racing with Active Power-Up
  function closePortalAndResume() {
    const modal = document.getElementById('syllabornPortalModal');
    if (modal) modal.style.display = 'none';
    isPortalModalOpen = false;

    currentQuestionIndex++;
    hasApproachedCurrentBox = false;

    // Resume the game
    if (window.__NEON_RUN__) {
      window.__NEON_RUN__.resume();
    }

    // If all questions are cleared, trigger circuit victory after exciting power-up run
    if (currentQuestionIndex >= syllabusData.questions.length) {
      setTimeout(() => {
        triggerCircuitVictory();
      }, 4500);
    }
  }

  // 8. Circuit Victory
  function triggerCircuitVictory() {
    if (window.__NEON_RUN__) {
      window.__NEON_RUN__.pause();
    }

    const vicModal = document.getElementById('syllabornVictoryModal');
    const topicEl = document.getElementById('vicTopicLabel');
    const scoreEl = document.getElementById('vicKnowledgePts');
    const portalsEl = document.getElementById('vicPortalsCount');

    if (!vicModal) return;

    if (topicEl) topicEl.textContent = syllabusData.topic;
    if (scoreEl) scoreEl.textContent = `${knowledgeScore} pts`;
    if (portalsEl) portalsEl.textContent = `${claimedBoxesCount} / ${syllabusData.questions.length} Powerboxes Claimed (100%)`;

    vicModal.style.display = 'flex';

    if (window.parent && window.parent !== window) {
      window.parent.postMessage({
        type: 'GAME_COMPLETE',
        gameMode: 'car-game',
        score: knowledgeScore,
        questId: syllabusData.questId,
      }, '*');
    }
  }

  // 9. Superbox Monitoring Loop (Ticks with Game Physics)
  function startPortalMonitor() {
    function checkLoop() {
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
      const hudBar = document.getElementById('syllabornPortalHUD');
      const warningBanner = document.getElementById('portalWarningBanner');

      if (hudBar) {
        hudBar.style.display = isPlaying && !isPortalModalOpen ? 'flex' : 'none';
      }

      if (!isPlaying || isPortalModalOpen) return;

      const totalQuestions = syllabusData.questions.length;
      if (currentQuestionIndex >= totalQuestions) {
        if (hudBar) hudBar.style.display = 'none';
        return;
      }

      const activeQuestion = syllabusData.questions[currentQuestionIndex];
      if (!activeQuestion) return;

      const carDist = state.distance || 0;
      const boxes = state.boxes || [];
      let activeBox = boxes.find((b) => b.active);

      const hudLabel = document.getElementById('portalHudLabel');
      const hudTopic = document.getElementById('portalHudTopic');
      const distText = document.getElementById('portalDistText');
      const progressBar = document.getElementById('portalProgressBar');

      // Update radar distance text and progress
      if (carDist < nextAllowedSuperboxDistance) {
        const remainingDist = Math.max(0, nextAllowedSuperboxDistance - carDist);
        if (hudLabel) hudLabel.textContent = `POWERBOX ${currentQuestionIndex + 1} / ${totalQuestions}`;
        if (hudTopic) hudTopic.textContent = `${syllabusData.courseCode}: ${syllabusData.topic}`;
        if (distText) distText.textContent = `${Math.round(remainingDist)}m`;
        if (progressBar) {
          const prevDist = currentQuestionIndex === 0
            ? 0
            : Math.max(0, nextAllowedSuperboxDistance - SUPERBOX_CONFIG.INTERVAL_AFTER_HIT);
          const segTotal = Math.max(25, nextAllowedSuperboxDistance - prevDist);
          const segDone = Math.max(0, carDist - prevDist);
          const pct = Math.min(100, Math.max(5, (segDone / segTotal) * 100));
          progressBar.style.width = `${pct}%`;
        }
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
        if (hudLabel) hudLabel.textContent = `POWERBOX ${currentQuestionIndex + 1} / ${totalQuestions}`;
        if (hudTopic) hudTopic.textContent = `${syllabusData.courseCode}: ${syllabusData.topic}`;
        if (distText) distText.textContent = `Approaching...`;
        if (progressBar) progressBar.style.width = `20%`;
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

      if (hudLabel) hudLabel.textContent = `POWERBOX ${currentQuestionIndex + 1} / ${totalQuestions}`;
      if (hudTopic) hudTopic.textContent = `${syllabusData.courseCode}: ${syllabusData.topic}`;
      if (distText) distText.textContent = `${Math.max(1, Math.round(distAhead))}m`;
      if (progressBar) {
        const span = Math.max(15, Math.abs(SUPERBOX_CONFIG.SPAWN_AHEAD_Z) - 5);
        const pct = Math.min(100, Math.max(10, (1 - (distAhead - 5) / span) * 100));
        progressBar.style.width = `${pct}%`;
      }

      // Approaching warning when within 35m
      if (distAhead <= 35 && activeBox.z < -4 && !hasApproachedCurrentBox) {
        hasApproachedCurrentBox = true;
        audio.playPortalApproach();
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

  // Initialize once DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      createPortalUI();
      startPortalMonitor();
    });
  } else {
    createPortalUI();
    startPortalMonitor();
  }
})();
