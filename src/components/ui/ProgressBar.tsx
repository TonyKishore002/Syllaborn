import React from 'react';
import { cn } from '../../lib/utils';
import { motion } from 'framer-motion';

export interface ProgressBarProps {
  value: number; // 0 to 100 or current value
  max?: number;
  label?: React.ReactNode;
  valueDisplay?: React.ReactNode;
  variant?: 'xp' | 'boss_hp' | 'cyan' | 'emerald';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  showShimmer?: boolean;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max = 100,
  label,
  valueDisplay,
  variant = 'xp',
  size = 'md',
  className = '',
  showShimmer = false,
}) => {
  const percentage = Math.min(100, Math.max(0, (value / (max || 1)) * 100));

  const variants = {
    xp: 'bg-gradient-to-r from-[#B45309] via-[#D97706] to-[#F59E0B] shadow-[0_0_12px_rgba(217,119,6,0.35)]',
    boss_hp: 'bg-gradient-to-r from-[#DC2626] to-[#EA580C] shadow-[0_0_12px_rgba(220,38,38,0.35)]',
    cyan: 'bg-gradient-to-r from-[#D97706] to-[#FBBF24] shadow-[0_0_12px_rgba(217,119,6,0.3)]',
    emerald: 'bg-gradient-to-r from-[#D97706] to-[#F5EBE0] shadow-[0_0_12px_rgba(245,235,224,0.3)]',
  };

  const sizes = {
    sm: 'h-2',
    md: 'h-3.5',
    lg: 'h-4.5',
  };

  return (
    <div className={cn('w-full select-none', className)}>
      {(label || valueDisplay) && (
        <div className="flex items-center justify-between text-xs mb-1.5 font-medium font-mono">
          {label && <div className="text-[#F5EBE0] flex items-center gap-1.5 font-semibold">{label}</div>}
          {valueDisplay && <div className="text-[#D97706] font-mono font-bold">{valueDisplay}</div>}
        </div>
      )}

      <div
        className={cn(
          'w-full fx-inner-shadow rounded-full overflow-hidden p-0.5 border border-[#F5EBE0]/10',
          sizes[size]
        )}
      >
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className={cn(
            'h-full rounded-full relative transition-all duration-200 fx-bevel-emboss',
            variants[variant]
          )}
        >
          {showShimmer && percentage > 5 && (
            <div className="absolute inset-0 bg-white/20 animate-pulse-glow" />
          )}
          {percentage > 3 && (
            <span className="absolute right-0.5 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-white shadow-neu-raised-sm border border-white/50" />
          )}
        </motion.div>
      </div>
    </div>
  );
};

