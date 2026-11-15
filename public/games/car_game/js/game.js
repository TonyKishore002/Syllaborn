import * as THREE from './three.module.js';

// -----------------------------------------------------------------------------
// NEON RUN: Midnight Circuit — Syllaborn Knowledge Portal Edition
// -----------------------------------------------------------------------------

// Academic Syllabus Question Provider
function loadSyllabusQuestions() {
  // 1. Try URL parameters
  try {
    const params = new URLSearchParams(window.location.search);
    const customTopic = params.get('topic');
    if (customTopic) {
      return {
        topic: customTopic,
        courseCode: params.get('course') || 'SYLLABUS',
        questions: [
          {
            id: 'q1',
            question: `What is the primary academic foundation of ${customTopic}?`,
            options: [
              `Core principles and structural algorithms of ${customTopic}`,
              'Arbitrary random execution without verification',
              'Deprecated legacy rules with no current application',
              'Decorative nomenclature without functional impact',
            ],
            correctAnswerIndex: 0,
            explanation: `${customTopic} is a core academic principle extracted from your syllabus.`,
            hint: 'Focus on fundamental principles and formal definitions.',
          },
        ],
      };
    }
  } catch (e) {}

  // 2. Try Syllaborn LocalStorage
  try {
    const raw = localStorage.getItem('syllaborn:data:v1');
    if (raw) {
      const data = JSON.parse(raw);
      // Look for units with topics having gameConfig questions
      if (Array.isArray(data.units)) {
        for (const u of data.units) {
          if (Array.isArray(u.topics)) {
            for (const t of u.topics) {
              if (t.gameConfig && Array.isArray(t.gameConfig.questions) && t.gameConfig.questions.length > 0) {
                const c = data.courses?.find((x) => x.id === t.courseId);
                return {
                  topic: t.title || t.gameConfig.topic,
                  courseCode: c?.courseCode || 'COURSE',
                  courseName: c?.courseName,
                  questId: t.id,
                  questions: t.gameConfig.questions,
                };
              }
            }
          }
        }
      }
    }
  } catch (e) {}

  // 3. Fallback High-Stakes Syllabus Questions
  return {
    topic: 'Data Structures & Algorithms',
    courseCode: 'CS-106B',
    courseName: 'Computer Systems & Algorithms',
    questions: [
      {
        id: 'q1',
        question: 'Which operation on a singly linked list requires O(n) time when only head pointer is available?',
        options: [
          'Inserting a new node at the head',
          'Deleting the last node',
          'Accessing the first node',
          'Checking if list is empty',
        ],
        correctAnswerIndex: 1,
        explanation: 'To delete the tail node, one must traverse all n elements from head to update the second-to-last node.',
        hint: 'Consider how to find the predecessor of the tail node.',
      },
      {
        id: 'q2',
        question: 'What is the average time complexity of searching in a balanced Binary Search Tree (AVL / Red-Black)?',
        options: [
          'O(1)',
          'O(log n)',
          'O(n)',
          'O(n log n)',
        ],
        correctAnswerIndex: 1,
        explanation: 'Balanced BSTs maintain logarithmic height O(log n), ensuring searches take O(log n) time.',
        hint: 'Each comparison eliminates half of the remaining nodes.',
      },
      {
        id: 'q3',
        question: 'In operating systems, which condition is NOT one of Coffman’s 4 conditions required for deadlock?',
        options: [
          'Mutual Exclusion',
          'Hold and Wait',
          'Preemption Allowed',
          'Circular Wait',
        ],
        correctAnswerIndex: 2,
        explanation: 'Deadlock requires NO preemption (resources cannot be forcibly confiscated). Allowing preemption prevents deadlocks.',
        hint: 'Think about whether allowing resource preemption breaks deadlocks.',
      },
    ],
  };
}

// Procedural Web Audio Synthesizer
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.isMuted = false;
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

  toggleMute() {
    this.isMuted = !this.isMuted;
    return this.isMuted;
  }

  playCoin() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(988, this.ctx.currentTime);
      osc.frequency.setValueAtTime(1318, this.ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.25);
    } catch (e) {}
  }

  playNitro() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(620, this.ctx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.5);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.5);
    } catch (e) {}
  }

  playPortal() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      [330, 440, 554, 660].forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, this.ctx.currentTime + i * 0.04);
        gain.gain.setValueAtTime(0.1, this.ctx.currentTime + i * 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + i * 0.04 + 0.35);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(this.ctx.currentTime + i * 0.04);
        osc.stop(this.ctx.currentTime + i * 0.04 + 0.35);
      });
    } catch (e) {}
  }

  playCorrect() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime + idx * 0.06);
        gain.gain.setValueAtTime(0.12, this.ctx.currentTime + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + idx * 0.06 + 0.22);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(this.ctx.currentTime + idx * 0.06);
        osc.stop(this.ctx.currentTime + idx * 0.06 + 0.22);
      });
    } catch (e) {}
  }

  playWrong() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, this.ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(90, this.ctx.currentTime + 0.25);
      gain.gain.setValueAtTime(0.14, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.25);
    } catch (e) {}
  }
}

// -----------------------------------------------------------------------------
// Main Game Engine
// -----------------------------------------------------------------------------
class NeonRunGame {
  constructor() {
    this.syllabus = loadSyllabusQuestions();
    this.sound = new SoundEngine();

    this.carColors = [
      { id: 'cyan', label: 'Ion Cyan', hex: 0x14d8f0, rgb: 'rgb(20, 216, 240)' },
      { id: 'magenta', label: 'Hot Magenta', hex: 0xf0287c, rgb: 'rgb(240, 40, 124)' },
      { id: 'amber', label: 'Solar Amber', hex: 0xffb21e, rgb: 'rgb(255, 178, 30)' },
      { id: 'lime', label: 'Toxic Lime', hex: 0x7dff3a, rgb: 'rgb(125, 255, 58)' },
      { id: 'pearl', label: 'Ghost Pearl', hex: 0xeef2ff, rgb: 'rgb(238, 242, 255)' },
      { id: 'noir', label: 'Carbon Noir', hex: 0x23242c, rgb: 'rgb(35, 36, 44)' },
    ];
    this.activeColor = this.carColors[0];

    // Game state
    this.isPlaying = false;
    this.isPaused = false;
    this.score = 0;
    this.coins = 0;
    this.streak = 0;
    this.bestScore = parseInt(localStorage.getItem('neon_run_best_score') || '40160', 10);
    this.speed = 0;
    this.targetSpeed = 28;
    this.maxSpeed = 42;
    this.nitroSpeed = 62;
    this.nitroFuel = 100;
    this.isNitro = false;
    this.nitroTimer = 0;

    // Car physics
    this.carX = 0;
    this.carZ = 0;
    this.carVx = 0;

    // Portals
    this.portals = [];
    this.currentPortalIndex = 0;
    this.activeQuestion = null;
    this.isGameWon = false;

    // Keys
    this.keys = { left: false, right: false, up: false, down: false, nitro: false };

    this.initDOM();
    this.initThree();
    this.setupEvents();
    this.animate();
  }

  initDOM() {
    // Top Paint label
    this.paintLabel = document.querySelector('.mb-4 .font-display');
    this.bestScoreEl = document.querySelector('.mb-4 .hud-value');
    if (this.bestScoreEl) {
      this.bestScoreEl.textContent = this.bestScore.toLocaleString();
    }

    // Play button
    this.playBtn = document.querySelector('.btn-neon');
    // Sound button
    this.soundBtn = document.querySelector('.btn-icon.glass');
    // Swatches
    this.swatchButtons = Array.from(document.querySelectorAll('.swatch'));

    // Create In-Game HUD overlay
    this.hudOverlay = document.createElement('div');
    this.hudOverlay.id = 'inGameHUD';
    this.hudOverlay.style.cssText = `
      position: absolute; top: 0; left: 0; right: 0;
      padding: 16px 24px; display: none; justify-content: space-between;
      align-items: center; pointer-events: none; z-index: 50; font-family: 'JetBrains Mono', monospace;
    `;
    this.hudOverlay.innerHTML = `
      <div style="display: flex; gap: 12px; align-items: center; pointer-events: auto;">
        <div style="background: rgba(14,19,35,0.85); border: 1px solid rgba(20,216,240,0.3); border-radius: 14px; padding: 6px 14px; color: #fff; font-size: 11px;">
          <span style="color: #14d8f0; font-weight: bold;">CIRCUIT:</span>
          <span style="margin-left: 4px;" id="hudTopic">${this.syllabus.courseCode} • ${this.syllabus.topic}</span>
        </div>
        <div style="background: rgba(14,19,35,0.85); border: 1px solid rgba(168,85,247,0.3); border-radius: 14px; padding: 6px 14px; color: #a855f7; font-size: 11px; font-weight: bold;">
          PORTALS: <span id="hudPortalProgress" style="color: #fff;">1 / ${this.syllabus.questions.length}</span>
        </div>
      </div>

      <div style="display: flex; gap: 12px; align-items: center; pointer-events: auto;">
        <div style="background: rgba(14,19,35,0.85); border: 1px solid rgba(20,216,240,0.3); border-radius: 14px; padding: 6px 14px; color: #14d8f0; font-size: 13px; font-weight: 800;">
          <span id="hudSpeed">0</span> <span style="font-size: 9px; color: #94a3b8;">KM/H</span>
        </div>
        <div style="background: rgba(14,19,35,0.85); border: 1px solid rgba(240,40,124,0.3); border-radius: 14px; padding: 6px 12px; display: flex; align-items: center; gap: 8px;">
          <span style="color: #f0287c; font-size: 11px; font-weight: 800;">NITRO</span>
          <div style="width: 60px; height: 8px; background: #1e1b4b; border-radius: 4px; overflow: hidden;">
            <div id="hudNitroBar" style="width: 100%; height: 100%; background: linear-gradient(90deg, #f0287c, #ffb21e); transition: width 0.1s;"></div>
          </div>
        </div>
        <div style="background: rgba(14,19,35,0.85); border: 1px solid rgba(255,178,30,0.3); border-radius: 14px; padding: 6px 14px; color: #ffb21e; font-size: 12px; font-weight: bold;">
          🪙 <span id="hudCoins">0</span> • <span id="hudScore" style="color: #fff;">0</span> pts
        </div>
      </div>
    `;
    document.body.appendChild(this.hudOverlay);

    // Create Knowledge Portal Dialog
    this.portalModal = document.createElement('div');
    this.portalModal.id = 'knowledgePortalModal';
    this.portalModal.style.cssText = `
      position: absolute; inset: 0; background: rgba(7,9,24,0.85); backdrop-filter: blur(8px);
      display: none; align-items: center; justify-content: center; z-index: 100; padding: 16px;
    `;
    this.portalModal.innerHTML = `
      <div style="max-width: 580px; width: 100%; background: #0c1026; border: 2px solid rgba(20,216,240,0.5); border-radius: 24px; padding: 24px; box-shadow: 0 0 50px rgba(20,216,240,0.25); color: #fff; font-family: system-ui, sans-serif;">
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 12px; margin-bottom: 16px;">
          <div>
            <div style="color: #14d8f0; font-family: 'JetBrains Mono', monospace; font-size: 11px; font-weight: 800; letter-spacing: 1px;" id="portalTag">
              KNOWLEDGE PORTAL GATE #1
            </div>
            <div style="font-size: 13px; color: #94a3b8; margin-top: 2px;">${this.syllabus.courseCode} • ${this.syllabus.topic}</div>
          </div>
          <button type="button" id="btnClue" style="background: rgba(168,85,247,0.2); border: 1px solid rgba(168,85,247,0.4); color: #c084fc; border-radius: 10px; padding: 4px 10px; font-size: 11px; font-weight: bold; cursor: pointer;">
            💡 Clue
          </button>
        </div>

        <div id="clueBox" style="display: none; background: rgba(168,85,247,0.1); border: 1px solid rgba(168,85,247,0.3); border-radius: 12px; padding: 10px; font-size: 12px; color: #e9d5ff; margin-bottom: 12px;"></div>

        <div style="background: #131938; border: 1px solid rgba(20,216,240,0.2); border-radius: 16px; padding: 16px; margin-bottom: 16px;">
          <h3 id="portalQuestion" style="margin: 0; font-size: 15px; font-weight: 700; line-height: 1.4; color: #f8fafc;">
            Question goes here
          </h3>
        </div>

        <div id="portalOptions" style="display: grid; grid-template-columns: 1fr; gap: 10px; margin-bottom: 16px;">
          <!-- Populated by JS -->
        </div>

        <div id="portalFeedback" style="display: none; border-radius: 14px; padding: 12px; font-size: 12px; line-height: 1.4;"></div>
      </div>
    `;
    document.body.appendChild(this.portalModal);

    // Create Circuit Conquered Victory Card
    this.victoryModal = document.createElement('div');
    this.victoryModal.id = 'victoryModal';
    this.victoryModal.style.cssText = `
      position: absolute; inset: 0; background: rgba(7,9,24,0.9); backdrop-filter: blur(10px);
      display: none; align-items: center; justify-content: center; z-index: 110; padding: 16px;
    `;
    this.victoryModal.innerHTML = `
      <div style="max-width: 440px; width: 100%; background: #0c1026; border: 2px solid rgba(16,185,129,0.6); border-radius: 28px; padding: 28px; text-align: center; color: #fff; box-shadow: 0 0 60px rgba(16,185,129,0.3);">
        <div style="font-size: 54px; margin-bottom: 8px;">🏆</div>
        <h2 style="font-family: 'Chakra Petch', sans-serif; font-size: 26px; font-weight: 900; margin: 0; color: #34d399;">CIRCUIT CONQUERED!</h2>
        <p style="font-size: 12px; color: #94a3b8; margin: 4px 0 18px;">All syllabus knowledge portals cleared with distinction!</p>

        <div style="background: #070918; border: 1px solid rgba(255,255,255,0.08); border-radius: 18px; padding: 16px; text-align: left; font-family: 'JetBrains Mono', monospace; font-size: 12px; line-height: 2; margin-bottom: 20px;">
          <div style="display: flex; justify-content: space-between;"><span style="color: #94a3b8;">Final Score:</span><span style="color: #14d8f0; font-weight: bold;" id="vicScore">0 pts</span></div>
          <div style="display: flex; justify-content: space-between;"><span style="color: #94a3b8;">Coins Gathered:</span><span style="color: #fbbf24; font-weight: bold;" id="vicCoins">0</span></div>
          <div style="display: flex; justify-content: space-between;"><span style="color: #94a3b8;">Portal Accuracy:</span><span style="color: #34d399; font-weight: bold;">100% Mastery</span></div>
          <div style="display: flex; justify-content: space-between; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 6px;"><span style="color: #c084fc;">Syllabus Reward:</span><span style="color: #a855f7; font-weight: 800;">+60 XP Added!</span></div>
        </div>

        <div style="display: flex; gap: 10px;">
          <button type="button" id="btnRestart" style="flex: 1; padding: 14px; border-radius: 14px; background: #1e293b; border: 1px solid #334155; color: #fff; font-weight: bold; cursor: pointer;">
            Race Again 🔄
          </button>
          <button type="button" id="btnClaimXp" style="flex: 1; padding: 14px; border-radius: 14px; background: linear-gradient(135deg, #10b981, #06b6d4); border: none; color: #fff; font-weight: 900; cursor: pointer; box-shadow: 0 4px 20px rgba(16,185,129,0.4);">
            Claim XP ✓
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(this.victoryModal);
  }

  initThree() {
    this.canvas = document.querySelector('canvas[data-engine]');
    if (!this.canvas) return;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x070918);
    this.scene.fog = new THREE.Fog(0x070918, 20, 140);

    const width = window.innerWidth;
    const height = window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
    this.camera.position.set(0, 4.2, 8.5);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    // Lights
    const amb = new THREE.AmbientLight(0x2d124d, 1.4);
    this.scene.add(amb);

    const dir = new THREE.DirectionalLight(0xa855f7, 1.8);
    dir.position.set(10, 20, -10);
    this.scene.add(dir);

    // Highway Group
    this.roadGroup = new THREE.Group();
    this.scene.add(this.roadGroup);

    const roadGeo = new THREE.PlaneGeometry(14, 400);
    roadGeo.rotateX(-Math.PI / 2);
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x090b14, roughness: 0.6, metalness: 0.8 });
    const road = new THREE.Mesh(roadGeo, roadMat);
    this.roadGroup.add(road);

    // Guardrails
    const railMat = new THREE.MeshBasicMaterial({ color: 0x8b5cf6 });
    const railGeo = new THREE.BoxGeometry(0.3, 0.4, 400);
    const lRail = new THREE.Mesh(railGeo, railMat);
    lRail.position.set(-6.8, 0.2, 0);
    const rRail = new THREE.Mesh(railGeo, railMat);
    rRail.position.set(6.8, 0.2, 0);
    this.roadGroup.add(lRail);
    this.roadGroup.add(rRail);

    // Dashed Lane Stripes
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4 });
    const stripeGeo = new THREE.PlaneGeometry(0.14, 4);
    stripeGeo.rotateX(-Math.PI / 2);
    [-3.4, 0, 3.4].forEach((lx) => {
      for (let z = -200; z < 200; z += 12) {
        const s = new THREE.Mesh(stripeGeo, stripeMat);
        s.position.set(lx, 0.02, z);
        this.roadGroup.add(s);
      }
    });

    // Cyber Skyline
    this.cityGroup = new THREE.Group();
    this.scene.add(this.cityGroup);
    const bldgColors = [0x1e1b4b, 0x172554, 0x2e1065];
    const bldgGeo = new THREE.BoxGeometry(8, 40, 8);
    for (let i = 0; i < 28; i++) {
      const bMat = new THREE.MeshBasicMaterial({
        color: bldgColors[i % bldgColors.length],
        wireframe: i % 2 === 0,
      });
      const b = new THREE.Mesh(bldgGeo, bMat);
      const side = i % 2 === 0 ? -1 : 1;
      const bX = side * (18 + Math.random() * 25);
      const bZ = -180 + Math.random() * 360;
      const h = 15 + Math.random() * 30;
      b.scale.y = h / 40;
      b.position.set(bX, h / 2, bZ);
      this.cityGroup.add(b);
    }

    // Player Car
    this.carRoot = new THREE.Group();
    this.scene.add(this.carRoot);

    this.carBodyMat = new THREE.MeshStandardMaterial({
      color: this.activeColor.hex,
      metalness: 0.85,
      roughness: 0.18,
    });
    this.carGlowMat = new THREE.MeshBasicMaterial({ color: this.activeColor.hex });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x11131a, metalness: 0.9, roughness: 0.4 });
    const glassMat = new THREE.MeshBasicMaterial({ color: 0x0a1020 });
    this.taillightMat = new THREE.MeshBasicMaterial({ color: 0xff1e44 });
    const headlightMat = new THREE.MeshBasicMaterial({ color: 0xecfeff });

    // Chassis
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.35, 4.0), this.carBodyMat);
    chassis.position.y = 0.35;
    this.carRoot.add(chassis);

    // Cabin
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.45, 1.8), glassMat);
    cabin.position.set(0, 0.7, -0.2);
    this.carRoot.add(cabin);

    // Spoiler
    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 0.4), darkMat);
    spoiler.position.set(0, 0.9, 1.8);
    this.carRoot.add(spoiler);

    // Headlights
    const hlGeo = new THREE.BoxGeometry(0.35, 0.1, 0.1);
    const hlL = new THREE.Mesh(hlGeo, headlightMat);
    hlL.position.set(-0.65, 0.42, -2.02);
    const hlR = new THREE.Mesh(hlGeo, headlightMat);
    hlR.position.set(0.65, 0.42, -2.02);
    this.carRoot.add(hlL);
    this.carRoot.add(hlR);

    // Taillight bar
    const tl = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.08), this.taillightMat);
    tl.position.set(0, 0.48, 2.02);
    this.carRoot.add(tl);

    // Wheels
    this.wheels = [];
    const tireGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.26, 16);
    tireGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.28, 8);
    rimGeo.rotateZ(Math.PI / 2);

    [
      [-0.88, 0.32, -1.25],
      [0.88, 0.32, -1.25],
      [-0.88, 0.32, 1.25],
      [0.88, 0.32, 1.25],
    ].forEach(([x, y, z]) => {
      const wg = new THREE.Group();
      wg.position.set(x, y, z);
      const tire = new THREE.Mesh(tireGeo, darkMat);
      wg.add(tire);
      const rim = new THREE.Mesh(rimGeo, this.carGlowMat);
      wg.add(rim);
      this.carRoot.add(wg);
      this.wheels.push(wg);
    });

    // Underglow Light
    this.underglow = new THREE.PointLight(this.activeColor.hex, 2.5, 4.0);
    this.underglow.position.set(0, 0.1, 0);
    this.carRoot.add(this.underglow);

    // Generate Portals
    const portalSpacing = 160;
    this.portals = [];
    this.syllabus.questions.forEach((q, idx) => {
      const pZ = -(idx + 1) * portalSpacing;
      const pGroup = new THREE.Group();
      pGroup.position.set(0, 0, pZ);

      // Gate pillars
      const pMat = new THREE.MeshStandardMaterial({ color: 0x0e1124, metalness: 0.9, roughness: 0.2 });
      const glowM = new THREE.MeshBasicMaterial({ color: 0xa855f7 });
      const pL = new THREE.Mesh(new THREE.BoxGeometry(1.2, 8.0, 1.4), pMat);
      pL.position.set(-7.0, 4.0, 0);
      const pR = new THREE.Mesh(new THREE.BoxGeometry(1.2, 8.0, 1.4), pMat);
      pR.position.set(7.0, 4.0, 0);
      const pBeam = new THREE.Mesh(new THREE.BoxGeometry(15.2, 1.4, 1.4), pMat);
      pBeam.position.set(0, 8.2, 0);
      pGroup.add(pL);
      pGroup.add(pR);
      pGroup.add(pBeam);

      // Torus ring
      const ring = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.22, 16, 48), glowM);
      ring.position.set(0, 4.0, 0);
      pGroup.add(ring);

      // Curtain
      const curtainMat = new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.35, side: THREE.DoubleSide });
      const curtain = new THREE.Mesh(new THREE.PlaneGeometry(12.8, 7.2), curtainMat);
      curtain.position.set(0, 3.8, 0);
      pGroup.add(curtain);

      this.scene.add(pGroup);
      this.portals.push({
        z: pZ,
        questionIndex: idx,
        isCleared: false,
        ring,
        curtainMat,
        glowM,
      });
    });

    // Traffic Cars
    this.traffic = [];
    const lanes = [-5, -1.8, 1.8, 5];
    for (let i = 0; i < 12; i++) {
      const tg = new THREE.Group();
      const tChassis = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.4, 3.8), new THREE.MeshStandardMaterial({ color: 0x475569 }));
      tChassis.position.y = 0.35;
      tg.add(tChassis);
      const tLane = lanes[i % lanes.length];
      const tZ = -30 - i * 26;
      tg.position.set(tLane, 0, tZ);
      this.scene.add(tg);
      this.traffic.push({ mesh: tg, x: tLane, z: tZ, speed: 14 + Math.random() * 6 });
    }

    // Coins
    this.coinsList = [];
    const coinMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.8 });
    const coinGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.12, 16);
    coinGeo.rotateX(Math.PI / 2);
    for (let c = 0; c < 24; c++) {
      const cm = new THREE.Mesh(coinGeo, coinMat);
      const cLane = lanes[c % lanes.length];
      const cZ = -20 - c * 18;
      cm.position.set(cLane, 0.6, cZ);
      this.scene.add(cm);
      this.coinsList.push({ mesh: cm, x: cLane, z: cZ, collected: false });
    }

    this.clock = new THREE.Clock();
  }

  setupEvents() {
    // Window Resize
    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    });

    // Color Swatches Selection
    this.swatchButtons.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        this.swatchButtons.forEach((b) => {
          b.setAttribute('aria-checked', 'false');
          b.setAttribute('data-selected', 'false');
        });
        btn.setAttribute('aria-checked', 'true');
        btn.setAttribute('data-selected', 'true');

        const col = this.carColors[idx];
        if (col) {
          this.activeColor = col;
          if (this.paintLabel) this.paintLabel.textContent = col.label;
          this.carBodyMat.color.setHex(col.hex);
          this.carGlowMat.color.setHex(col.hex);
          this.underglow.color.setHex(col.hex);
        }
      });
    });

    // Play button
    if (this.playBtn) {
      this.playBtn.addEventListener('click', () => this.startGame());
    }

    // Sound button
    if (this.soundBtn) {
      this.soundBtn.addEventListener('click', () => {
        const muted = this.sound.toggleMute();
        this.soundBtn.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off');
      });
    }

    // Keyboard inputs
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (code === 'KeyA' || code === 'ArrowLeft') this.keys.left = true;
      if (code === 'KeyD' || code === 'ArrowRight') this.keys.right = true;
      if (code === 'KeyW' || code === 'ArrowUp') this.keys.up = true;
      if (code === 'KeyS' || code === 'ArrowDown') this.keys.down = true;
      if (code === 'Space') {
        e.preventDefault();
        this.keys.nitro = true;
      }
      if (code === 'KeyM') {
        this.sound.toggleMute();
      }
      if (code === 'Enter' && !this.isPlaying) {
        this.startGame();
      }
    });

    window.addEventListener('keyup', (e) => {
      const code = e.code;
      if (code === 'KeyA' || code === 'ArrowLeft') this.keys.left = false;
      if (code === 'KeyD' || code === 'ArrowRight') this.keys.right = false;
      if (code === 'KeyW' || code === 'ArrowUp') this.keys.up = false;
      if (code === 'KeyS' || code === 'ArrowDown') this.keys.down = false;
      if (code === 'Space') this.keys.nitro = false;
    });

    // Clue button in portal
    const btnClue = document.getElementById('btnClue');
    if (btnClue) {
      btnClue.addEventListener('click', () => {
        const clueBox = document.getElementById('clueBox');
        if (clueBox) {
          clueBox.style.display = clueBox.style.display === 'none' ? 'block' : 'none';
        }
      });
    }

    // Restart & Claim buttons in victory modal
    const btnRestart = document.getElementById('btnRestart');
    if (btnRestart) {
      btnRestart.addEventListener('click', () => {
        this.victoryModal.style.display = 'none';
        this.resetGame();
        this.startGame();
      });
    }

    const btnClaimXp = document.getElementById('btnClaimXp');
    if (btnClaimXp) {
      btnClaimXp.addEventListener('click', () => {
        this.claimVictoryXP();
      });
    }
  }

  startGame() {
    this.isPlaying = true;
    this.isPaused = false;
    this.hudOverlay.style.display = 'flex';

    // Hide start menu UI elements gracefully
    const menuRoot = document.querySelector('header.animate-rise');
    if (menuRoot) menuRoot.style.display = 'none';
    const menuSections = document.querySelectorAll('main > div:nth-child(2)');
    menuSections.forEach((s) => (s.style.display = 'none'));
  }

  resetGame() {
    this.carX = 0;
    this.carZ = 0;
    this.carVx = 0;
    this.speed = 0;
    this.score = 0;
    this.coins = 0;
    this.streak = 0;
    this.currentPortalIndex = 0;
    this.isGameWon = false;
    this.portals.forEach((p) => {
      p.isCleared = false;
      p.curtainMat.color.setHex(0xa855f7);
      p.glowM.color.setHex(0xa855f7);
    });
  }

  triggerPortalQuestion(portal) {
    this.isPaused = true;
    this.currentPortalIndex = portal.questionIndex;
    const q = this.syllabus.questions[portal.questionIndex];
    this.activeQuestion = q;
    this.sound.playPortal();

    // Populate portal dialog
    const portalTag = document.getElementById('portalTag');
    if (portalTag) {
      portalTag.textContent = `KNOWLEDGE PORTAL GATE #${portal.questionIndex + 1} OF ${this.syllabus.questions.length}`;
    }

    const qEl = document.getElementById('portalQuestion');
    if (qEl) qEl.textContent = q.question;

    const clueBox = document.getElementById('clueBox');
    if (clueBox) {
      clueBox.textContent = `💡 Syllabus Clue: ${q.hint || 'Focus on fundamental course principles.'}`;
      clueBox.style.display = 'none';
    }

    const feedback = document.getElementById('portalFeedback');
    if (feedback) feedback.style.display = 'none';

    const optsContainer = document.getElementById('portalOptions');
    if (optsContainer) {
      optsContainer.innerHTML = '';
      q.options.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.style.cssText = `
          display: flex; align-items: flex-start; gap: 10px; padding: 14px 16px;
          background: #131938; border: 1px solid rgba(255,255,255,0.12); border-radius: 14px;
          color: #e2e8f0; font-size: 13px; text-align: left; cursor: pointer; transition: all 0.2s;
        `;
        btn.innerHTML = `
          <span style="display: inline-flex; width: 22px; height: 22px; align-items: center; justify-content: center; background: #1e293b; border: 1px solid #475569; border-radius: 6px; font-weight: bold; color: #14d8f0; font-size: 11px;">
            ${String.fromCharCode(65 + idx)}
          </span>
          <span style="flex: 1; margin-top: 1px;">${opt}</span>
        `;
        btn.addEventListener('click', () => this.handleAnswer(idx, btn, portal));
        optsContainer.appendChild(btn);
      });
    }

    this.portalModal.style.display = 'flex';
  }

  handleAnswer(idx, clickedBtn, portal) {
    if (!this.activeQuestion) return;
    const isCorrect = idx === this.activeQuestion.correctAnswerIndex;
    const feedback = document.getElementById('portalFeedback');
    const opts = Array.from(document.querySelectorAll('#portalOptions button'));

    if (isCorrect) {
      this.sound.playCorrect();
      clickedBtn.style.background = 'rgba(16,185,129,0.3)';
      clickedBtn.style.borderColor = '#10b981';

      if (feedback) {
        feedback.style.display = 'block';
        feedback.style.background = 'rgba(16,185,129,0.15)';
        feedback.style.border = '1px solid rgba(16,185,129,0.4)';
        feedback.style.color = '#a7f3d0';
        feedback.innerHTML = `<strong>✓ ACCESS GRANTED — Quantum Hyper-Drive Engaged!</strong><br>${this.activeQuestion.explanation}`;
      }

      portal.isCleared = true;
      portal.curtainMat.color.setHex(0x10b981);
      portal.glowM.color.setHex(0x10b981);
      portal.curtainMat.opacity = 0.6;

      this.score += 500;
      this.streak += 1;
      this.nitroFuel = 100;

      // Resume race with blast through portal!
      setTimeout(() => {
        this.portalModal.style.display = 'none';
        this.isPaused = false;
        this.nitroTimer = 3.5;
        this.sound.playNitro();
        this.activeQuestion = null;
      }, 1400);
    } else {
      this.sound.playWrong();
      clickedBtn.style.background = 'rgba(239,68,68,0.3)';
      clickedBtn.style.borderColor = '#ef4444';

      if (feedback) {
        feedback.style.display = 'block';
        feedback.style.background = 'rgba(239,68,68,0.15)';
        feedback.style.border = '1px solid rgba(239,68,68,0.4)';
        feedback.style.color = '#fecaca';
        feedback.innerHTML = `<strong>✗ QUANTUM MISALIGNMENT — Review the concept!</strong><br>${this.activeQuestion.explanation}`;
      }

      portal.curtainMat.color.setHex(0xef4444);
      portal.glowM.color.setHex(0xef4444);
      this.streak = 0;
    }
  }

  showVictory() {
    this.isGameWon = true;
    this.isPaused = true;

    // Update best score
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      localStorage.setItem('neon_run_best_score', String(this.score));
      if (this.bestScoreEl) this.bestScoreEl.textContent = this.bestScore.toLocaleString();
    }

    const vicScore = document.getElementById('vicScore');
    if (vicScore) vicScore.textContent = `${this.score} pts`;
    const vicCoins = document.getElementById('vicCoins');
    if (vicCoins) vicCoins.textContent = String(this.coins);

    this.victoryModal.style.display = 'flex';
  }

  claimVictoryXP() {
    // If embedded inside parent iframe (Syllaborn)
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'NEON_RUN_COMPLETE', score: this.score }, '*');
    }

    // Persist in Syllaborn LocalStorage directly
    try {
      const raw = localStorage.getItem('syllaborn:data:v1');
      if (raw) {
        const doc = JSON.parse(raw);
        if (doc.profile) {
          doc.profile.totalXp = (doc.profile.totalXp || 0) + 60;
          doc.xpTransactions = doc.xpTransactions || [];
          doc.xpTransactions.push({
            id: `tx-neon-${Date.now()}`,
            amount: 60,
            transactionType: 'topic_completed',
            description: `Conquered Neon Run Circuit: ${this.syllabus.topic}`,
            timestamp: new Date().toISOString(),
            idempotencyKey: `neon-run:${Date.now()}`,
          });
          localStorage.setItem('syllaborn:data:v1', JSON.stringify(doc));
        }
      }
    } catch (e) {}

    alert(`🎉 Quest Conquered! +60 XP added to your Syllaborn Quest Book!`);
    this.victoryModal.style.display = 'none';
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    const delta = Math.min(this.clock.getDelta(), 0.1);
    const elapsed = this.clock.getElapsedTime();

    // Rotate portal rings
    this.portals.forEach((p) => {
      p.ring.rotation.z = elapsed * 1.5;
    });

    // Rotate coins
    this.coinsList.forEach((c) => {
      if (!c.collected) {
        c.mesh.rotation.y += delta * 3.0;
        c.mesh.position.y = 0.6 + Math.sin(elapsed * 4.0) * 0.15;
      }
    });

    if (!this.isPlaying || this.isPaused) {
      this.renderer.render(this.scene, this.camera);
      return;
    }

    // Controls & Speed
    let targetV = this.targetSpeed;
    if (this.keys.up) targetV = this.maxSpeed;
    if (this.keys.down) targetV = 10;

    let nitroActive = false;
    if ((this.keys.nitro || this.nitroTimer > 0) && this.nitroFuel > 0) {
      targetV = this.nitroSpeed;
      this.nitroFuel = Math.max(0, this.nitroFuel - delta * 30);
      nitroActive = true;
    } else {
      this.nitroFuel = Math.min(100, this.nitroFuel + delta * 5);
    }
    if (this.nitroTimer > 0) this.nitroTimer -= delta;

    this.speed += (targetV - this.speed) * Math.min(1, delta * 18);
    this.carZ -= this.speed * delta;

    // Steering
    let steer = 0;
    if (this.keys.left) steer -= 1;
    if (this.keys.right) steer += 1;
    this.carVx += (steer * 12 - this.carVx) * Math.min(1, delta * 8);
    this.carX += this.carVx * delta;
    this.carX = Math.max(-5.6, Math.min(5.6, this.carX));

    // Update Car Mesh
    this.carRoot.position.set(this.carX, 0, this.carZ);
    this.carRoot.rotation.z = -this.carVx * 0.035;
    this.carRoot.rotation.y = -this.carVx * 0.015;
    this.wheels.forEach((w) => (w.rotation.x += this.speed * delta * 1.8));
    this.taillightMat.color.setHex(this.keys.down ? 0xff0022 : 0xaa1122);
    this.underglow.intensity = nitroActive ? 5.0 : 2.5;

    // Recycle track & scenery
    this.roadGroup.position.z = Math.floor(this.carZ / 100) * 100;
    this.cityGroup.position.z = Math.floor(this.carZ / 200) * 200;

    // Traffic cars
    this.traffic.forEach((t) => {
      t.z -= t.speed * delta;
      t.mesh.position.z = t.z;
      if (t.z > this.carZ + 20) {
        t.z = this.carZ - (100 + Math.random() * 80);
        t.x = [-5, -1.8, 1.8, 5][Math.floor(Math.random() * 4)];
        t.mesh.position.set(t.x, 0, t.z);
      }

      // Check collision
      const dx = Math.abs(t.x - this.carX);
      const dz = Math.abs(t.z - this.carZ);
      if (dx < 1.4 && dz < 3.0) {
        this.speed = Math.max(10, this.speed * 0.5);
      }
    });

    // Coins
    this.coinsList.forEach((coin) => {
      if (coin.collected) return;
      const dx = Math.abs(coin.x - this.carX);
      const dz = Math.abs(coin.z - this.carZ);
      if (dx < 1.6 && dz < 2.0) {
        coin.collected = true;
        coin.mesh.visible = false;
        this.coins += 1;
        this.score += 100;
        this.sound.playCoin();
      }
      if (coin.z > this.carZ + 15) {
        coin.z = this.carZ - (80 + Math.random() * 60);
        coin.x = [-5, -1.8, 1.8, 5][Math.floor(Math.random() * 4)];
        coin.mesh.position.set(coin.x, 0.6, coin.z);
        coin.collected = false;
        coin.mesh.visible = true;
      }
    });

    // Portal Gates Checkpoint detection
    for (const p of this.portals) {
      if (!p.isCleared && this.carZ <= p.z + 2 && this.carZ >= p.z - 6) {
        this.triggerPortalQuestion(p);
        break;
      }
    }

    // Victory Check: Reached finish after all portals
    const lastP = this.portals[this.portals.length - 1];
    if (lastP && lastP.isCleared && this.carZ <= lastP.z - 40 && !this.isGameWon) {
      this.showVictory();
    }

    // Camera follow
    this.camera.position.x += (this.carX * 0.5 - this.camera.position.x) * 0.12;
    this.camera.position.y = 4.2 + (nitroActive ? -0.3 : 0);
    this.camera.position.z = this.carZ + 8.5;
    this.camera.lookAt(this.carX * 0.3, 1.2, this.carZ - 12);

    // Update HUD
    const speedEl = document.getElementById('hudSpeed');
    if (speedEl) speedEl.textContent = String(Math.round(this.speed * 5.2));
    const nitroBar = document.getElementById('hudNitroBar');
    if (nitroBar) nitroBar.style.width = `${Math.round(this.nitroFuel)}%`;
    const coinsEl = document.getElementById('hudCoins');
    if (coinsEl) coinsEl.textContent = String(this.coins);
    const scoreEl = document.getElementById('hudScore');
    if (scoreEl) scoreEl.textContent = String(this.score);
    const progressEl = document.getElementById('hudPortalProgress');
    if (progressEl) progressEl.textContent = `${this.currentPortalIndex + 1} / ${this.portals.length}`;

    this.renderer.render(this.scene, this.camera);
  }
}

// Auto-boot on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new NeonRunGame());
} else {
  new NeonRunGame();
}
