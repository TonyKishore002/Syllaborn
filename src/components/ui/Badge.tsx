import React from 'react';
import { cn } from '../../lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'purple' | 'cyan' | 'pink' | 'emerald' | 'amber' | 'rose' | 'slate';
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant = 'purple',
  size = 'sm',
  children,
  ...props
}) => {
  const variants = {
    purple: 'bg-[#2A1D16] text-[#D97706] border border-[#D97706]/30 shadow-neu-raised-sm',
    cyan: 'bg-[#2A1D16] text-[#F5EBE0] border border-[#F5EBE0]/20 shadow-neu-raised-sm',
    pink: 'bg-[#35231A] text-[#EA580C] border border-[#EA580C]/30 shadow-neu-raised-sm',
    emerald: 'bg-[#261E17] text-[#FDE68A] border border-[#FDE68A]/30 shadow-neu-raised-sm',
    amber: 'bg-[#372314] text-[#F59E0B] border border-[#D97706]/40 shadow-neu-raised-sm',
    rose: 'bg-[#3A1816] text-[#EF4444] border border-[#EF4444]/30 shadow-neu-raised-sm',
    slate: 'bg-[#1C1410] text-[#D7C8B8] border border-[#F5EBE0]/10 shadow-neu-raised-sm',
  };

  const sizes = {
    sm: 'text-[11px] px-3 py-0.5 font-bold',
    md: 'text-xs px-3.5 py-1 font-bold',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full tracking-wide uppercase font-mono select-none fx-bevel-emboss',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
};

