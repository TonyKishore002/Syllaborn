import React, { useState } from 'react';
import { Minus, Plus, SlidersHorizontal } from 'lucide-react';
import {
  MIN_QUESTIONS_PER_QUEST,
  MAX_QUESTIONS_PER_QUEST,
  clampQuestionCount,
} from '../../lib/game-generator';

export interface QuestionCountPickerProps {
  value: number;
  onChange: (nextCount: number) => void;
  variant?: 'full' | 'compact';
  tone?: 'valorant' | 'warm' | 'cosmic';
  label?: string;
  helperText?: string;
  disabled?: boolean;
  className?: string;
}

const COMPACT_PRESETS = [5, 10, 15, 20] as const;
const FULL_PRESETS = [5, 8, 10, 15, 20] as const;

export const QuestionCountPicker: React.FC<QuestionCountPickerProps> = ({
  value,
  onChange,
  variant = 'full',
  tone = 'warm',
  label,
  helperText,
  disabled = false,
  className = '',
}) => {
  const safeValue = clampQuestionCount(value);
  const [draft, setDraft] = useState<string | null>(null);
  const displayValue = draft !== null ? draft : String(safeValue);

  const commitValue = (raw: string | number) => {
    setDraft(null);
    if (disabled) return;
    const parsed = typeof raw === 'number' ? raw : Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed)) {
      return;
    }
    const clamped = clampQuestionCount(parsed);
    if (clamped !== value) {
      onChange(clamped);
    }
  };

  const accentBg =
    tone === 'valorant'
      ? 'bg-[#FF4655] text-white border-[#FF4655] shadow-[0_0_12px_rgba(255,70,85,0.45)]'
      : tone === 'cosmic'
      ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400/60'
      : 'bg-[#D97706] text-white border-[#D97706] shadow-[0_0_12px_rgba(217,119,6,0.35)]';

  const containerBg =
    tone === 'valorant'
      ? 'bg-black/75 border-red-500/25 text-[#F5EBE0]'
      : tone === 'cosmic'
      ? 'bg-[#121528] border-purple-500/25 text-slate-100'
      : 'bg-[#17100D] border-[#F5EBE0]/12 text-[#F5EBE0]';

  const mutedText =
    tone === 'cosmic' ? 'text-slate-400' : 'text-[#BCAAA4]';

  if (variant === 'compact') {
    return (
      <div
        className={`inline-flex flex-wrap items-center gap-1.5 rounded-xl border px-2.5 py-1.5 ${containerBg} ${className}`}
        title={`Choose number of questions per game (${MIN_QUESTIONS_PER_QUEST} to ${MAX_QUESTIONS_PER_QUEST})`}
      >
        <span className={`inline-flex items-center gap-1 text-[10px] font-tech font-bold uppercase tracking-wider ${mutedText}`}>
          <SlidersHorizontal className="w-3 h-3 text-[#FF4655]" />
          <span>{label || 'Qns'}:</span>
        </span>

        <div className="inline-flex items-center rounded-lg bg-black/45 border border-white/10 overflow-hidden">
          <button
            type="button"
            disabled={disabled || safeValue <= MIN_QUESTIONS_PER_QUEST}
            onClick={() => commitValue(safeValue - 1)}
            aria-label="Decrease question count"
            className="px-1.5 py-1 text-xs text-[#D7C8B8] hover:text-white hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <Minus className="w-3 h-3" />
          </button>

          <input
            type="number"
            min={MIN_QUESTIONS_PER_QUEST}
            max={MAX_QUESTIONS_PER_QUEST}
            disabled={disabled}
            aria-label="Number of questions"
            value={displayValue}
            onFocus={() => setDraft(String(safeValue))}
            onChange={(e) => {
              const next = e.target.value;
              setDraft(next);
              const parsed = Number.parseInt(next, 10);
              if (
                Number.isFinite(parsed) &&
                parsed >= MIN_QUESTIONS_PER_QUEST &&
                parsed <= MAX_QUESTIONS_PER_QUEST
              ) {
                onChange(parsed);
              }
            }}
            onBlur={() => commitValue(displayValue)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                commitValue(displayValue);
              }
            }}
            className="w-9 bg-transparent text-center font-mono text-xs font-bold text-[#F5EBE0] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />

          <button
            type="button"
            disabled={disabled || safeValue >= MAX_QUESTIONS_PER_QUEST}
            onClick={() => commitValue(safeValue + 1)}
            aria-label="Increase question count"
            className="px-1.5 py-1 text-xs text-[#D7C8B8] hover:text-white hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>

        <div className="hidden sm:inline-flex items-center gap-1">
          {COMPACT_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              disabled={disabled}
              onClick={() => commitValue(preset)}
              className={`px-1.5 py-0.5 rounded-md border text-[10px] font-mono font-bold transition-all cursor-pointer disabled:opacity-40 ${
                safeValue === preset
                  ? accentBg
                  : 'bg-white/5 border-white/10 text-[#D7C8B8] hover:text-white hover:border-white/25'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={`p-4 rounded-2xl border space-y-3 ${containerBg} ${className}`}>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <span className="text-xs font-bold text-[#F5EBE0] flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#D97706]" />
            <span>{label || 'Number of Questions per Quest'}</span>
          </span>
          <p className={`text-[11px] mt-0.5 ${mutedText}`}>
            {helperText ||
              `Choose between ${MIN_QUESTIONS_PER_QUEST} (lowest) and ${MAX_QUESTIONS_PER_QUEST} (highest) syllabus questions per quest run.`}
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-xl bg-black/45 border border-white/10 px-2 py-1">
          <button
            type="button"
            disabled={disabled || safeValue <= MIN_QUESTIONS_PER_QUEST}
            onClick={() => commitValue(safeValue - 1)}
            aria-label="Decrease question count"
            className="p-1 rounded-lg text-[#D7C8B8] hover:text-white hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <input
            type="number"
            min={MIN_QUESTIONS_PER_QUEST}
            max={MAX_QUESTIONS_PER_QUEST}
            disabled={disabled}
            aria-label="Number of questions"
            value={displayValue}
            onFocus={() => setDraft(String(safeValue))}
            onChange={(e) => {
              const next = e.target.value;
              setDraft(next);
              const parsed = Number.parseInt(next, 10);
              if (
                Number.isFinite(parsed) &&
                parsed >= MIN_QUESTIONS_PER_QUEST &&
                parsed <= MAX_QUESTIONS_PER_QUEST
              ) {
                onChange(parsed);
              }
            }}
            onBlur={() => commitValue(displayValue)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                commitValue(displayValue);
              }
            }}
            className="w-10 bg-transparent text-center font-mono text-sm font-black text-[#F5EBE0] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <button
            type="button"
            disabled={disabled || safeValue >= MAX_QUESTIONS_PER_QUEST}
            onClick={() => commitValue(safeValue + 1)}
            aria-label="Increase question count"
            className="p-1 rounded-lg text-[#D7C8B8] hover:text-white hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <span className={`text-[10px] font-mono pr-1 ${mutedText}`}>Qns</span>
        </div>
      </div>

      <div className="space-y-1.5">
        <input
          type="range"
          min={MIN_QUESTIONS_PER_QUEST}
          max={MAX_QUESTIONS_PER_QUEST}
          step={1}
          disabled={disabled}
          value={safeValue}
          onChange={(e) => commitValue(Number.parseInt(e.target.value, 10))}
          aria-label="Select question count from 5 to 20"
          className="w-full accent-[#FF4655] cursor-pointer disabled:opacity-40"
        />
        <div className={`flex items-center justify-between text-[10px] font-mono ${mutedText}`}>
          <span>{MIN_QUESTIONS_PER_QUEST} (Lowest)</span>
          <span>10</span>
          <span>15</span>
          <span>{MAX_QUESTIONS_PER_QUEST} (Highest)</span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
        <span className={`text-[10px] font-mono uppercase tracking-wider ${mutedText}`}>
          Quick Pick:
        </span>
        <div className="flex items-center gap-1.5 flex-wrap">
          {FULL_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              disabled={disabled}
              onClick={() => commitValue(preset)}
              className={`px-2.5 py-1 rounded-lg border text-xs font-mono font-bold transition-all cursor-pointer disabled:opacity-40 ${
                safeValue === preset
                  ? accentBg
                  : 'bg-white/5 border-white/10 text-[#D7C8B8] hover:text-white hover:border-white/25'
              }`}
            >
              {preset} Qs
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
