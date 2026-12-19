import React, { useEffect, useState } from 'react';
import { Car, Flame, Dices, Sparkles, ArrowRight, X } from 'lucide-react';
import { DiceRollOutcome } from '../../lib/dice-launcher';
import { clampQuestionCount } from '../../lib/game-generator';
import { soundFX } from '../../lib/audio-effects';

interface DiceRollModalProps {
  isOpen: boolean;
  outcome: DiceRollOutcome | null;
  rollNonce: number;
  questionCount?: number;
  onCancel: () => void;
  onComplete: (outcome: DiceRollOutcome) => void;
}

const PIP_SLOTS: Record<number, number[]> = {
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const FACE_TARGET_ROTATION: Record<number, { rx: number; ry: number }> = {
  1: { rx: 0, ry: 0 },
  2: { rx: 0, ry: -90 },
  3: { rx: -90, ry: 0 },
  4: { rx: 90, ry: 0 },
  5: { rx: 0, ry: 90 },
  6: { rx: 0, ry: 180 },
};

const DiceFace: React.FC<{ face: 1 | 2 | 3 | 4 | 5 | 6 }> = ({ face }) => {
  const isCar = face % 2 === 1;
  const activePips = PIP_SLOTS[face];

  return (
    <div className={`dice-face dice-face-${face} ${isCar ? 'dice-face-car' : ''}`}>
      {Array.from({ length: 9 }, (_, slot) =>
        activePips.includes(slot) ? (
          <span
            key={slot}
            className={`dice-pip ${isCar ? 'dice-pip-car' : 'dice-pip-temple'}`}
          />
        ) : (
          <span key={slot} aria-hidden="true" />
        )
      )}
    </div>
  );
};

const DiceRollStage: React.FC<{
  outcome: DiceRollOutcome;
  questionCount: number;
  onCancel: () => void;
  onComplete: (outcome: DiceRollOutcome) => void;
}> = ({ outcome, questionCount, onCancel, onComplete }) => {
  const [cubeTransform, setCubeTransform] = useState(
    'rotateX(-540deg) rotateY(-420deg) scale3d(0.88, 0.88, 0.88)'
  );
  const [isRevealed, setIsRevealed] = useState(false);

  useEffect(() => {
    document.body.dataset.pauseEffects = 'true';
    window.dispatchEvent(new Event('syllaborn:effects-pause'));

    const target = FACE_TARGET_ROTATION[outcome.diceValue] || FACE_TARGET_ROTATION[1];
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setCubeTransform(
          reducedMotion
            ? `rotateX(${target.rx}deg) rotateY(${target.ry}deg) scale3d(1, 1, 1)`
            : `rotateX(${900 + target.rx}deg) rotateY(${900 + target.ry}deg) scale3d(1, 1, 1)`
        );
      });
    });

    const revealDelay = reducedMotion ? 240 : 1880;
    const launchDelay = reducedMotion ? 950 : 2980;

    const revealTimer = window.setTimeout(() => {
      setIsRevealed(true);
      soundFX.playDiceReveal();

      // Warm browser HTTP cache cleanly after dice spin finishes (zero roll stutter)
      const preloadUrls =
        outcome.gameMode === 'temple-run'
          ? ['/games/temple_run/index.html', '/games/temple_run/models/Soldier.glb']
          : [
              '/games/car_game/index.html',
              '/games/car_game/assets/index-DUq7g3bn.js?v=neon_circuit_v18',
              '/games/car_game/assets/routes-C9jeLrlA.js?v=neon_circuit_v18',
              '/games/car_game/js/portal.js?v=neon_circuit_v18',
            ];
      preloadUrls.forEach((url) => {
        fetch(url, { cache: 'force-cache' }).catch(() => {});
      });
    }, revealDelay);

    const launchTimer = window.setTimeout(() => {
      onComplete(outcome);
    }, launchDelay);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
      window.clearTimeout(revealTimer);
      window.clearTimeout(launchTimer);
      window.removeEventListener('keydown', onKeyDown);
      delete document.body.dataset.pauseEffects;
      window.dispatchEvent(new Event('syllaborn:effects-pause'));
    };
  }, [outcome, onCancel, onComplete]);

  const isCarGame = outcome.gameMode === 'car-game';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rolling fate die to select game and quest"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/92"
    >
      <div className="relative w-full max-w-md rounded-3xl bg-[#140D0A] border border-[#FF4655]/40 shadow-2xl p-6 sm:p-8 text-center">
        <button
          type="button"
          onClick={onCancel}
          className="absolute top-4 right-4 p-1.5 rounded-xl text-[#D7C8B8] hover:text-white bg-[#1D130F] border border-[#F5EBE0]/10 cursor-pointer"
          aria-label="Cancel dice roll"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#241713] border border-[#FF4655]/35 text-[#FF4655] font-tech text-[11px] font-bold uppercase tracking-widest mb-5">
          <Dices className="w-3.5 h-3.5" />
          <span>{isRevealed ? `Rolled a ${outcome.diceValue}` : 'Rolling Fate Die...'}</span>
        </div>

        {/* 3D CSS Perspective Die */}
        <div className="flex justify-center py-4 mb-5">
          <div className="dice-scene">
            <div className="dice-cube" style={{ transform: cubeTransform }}>
              <DiceFace face={1} />
              <DiceFace face={2} />
              <DiceFace face={3} />
              <DiceFace face={4} />
              <DiceFace face={5} />
              <DiceFace face={6} />
            </div>
          </div>
        </div>

        <p className="text-[11px] font-mono text-[#A89A8E] mb-4">
          Odd (1, 3, 5) = Car Game • Even (2, 4, 6) = Temple Run • {questionCount} Questions
        </p>

        {isRevealed ? (
          <div className="space-y-4">
            <div
              className={`p-4 rounded-2xl border ${
                isCarGame
                  ? 'bg-cyan-500/10 border-cyan-400/45 text-cyan-200'
                  : 'bg-[#FF4655]/12 border-[#FF4655]/45 text-amber-100'
              }`}
            >
              <div className="flex items-center justify-center gap-2 font-gaming font-black text-lg tracking-wider uppercase">
                {isCarGame ? (
                  <>
                    <Car className="w-5 h-5 text-cyan-400" />
                    <span className="text-cyan-300">Car Game — Neon Circuit</span>
                  </>
                ) : (
                  <>
                    <Flame className="w-5 h-5 text-[#FF4655]" />
                    <span className="text-[#FF8C69]">Temple Run — Lost Ruins</span>
                  </>
                )}
              </div>

              <div className="mt-2 pt-2 border-t border-white/10">
                <div className="text-[10px] font-mono uppercase tracking-widest text-[#A89A8E]">
                  {outcome.quest.courseCode || 'COURSE'} • Selected Quest
                </div>
                <div className="font-fantasy font-bold text-sm text-[#F5EBE0] mt-0.5 truncate">
                  {outcome.quest.title}
                </div>
                <div className="inline-flex items-center gap-1 text-xs font-mono font-bold text-[#D97706] mt-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>+{outcome.quest.xpReward} XP</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onComplete(outcome)}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#FF4655] to-[#D97706] text-white font-tech font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_20px_rgba(255,70,85,0.4)]"
            >
              <span>Entering Game Now</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-[#1D130F] border border-[#F5EBE0]/10">
            <div className="text-xs font-tech text-[#D7C8B8] uppercase tracking-wider">
              Choosing Random Game Mode &amp; Syllabus Quest...
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const DiceRollModal: React.FC<DiceRollModalProps> = ({
  isOpen,
  outcome,
  rollNonce,
  questionCount,
  onCancel,
  onComplete,
}) => {
  if (!isOpen || !outcome) return null;

  return (
    <DiceRollStage
      key={rollNonce}
      outcome={outcome}
      questionCount={clampQuestionCount(questionCount)}
      onCancel={onCancel}
      onComplete={onComplete}
    />
  );
};
