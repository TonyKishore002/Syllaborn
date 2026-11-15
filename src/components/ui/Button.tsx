import React from 'react';
import { cn } from '../../lib/utils';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'cyan' | 'pink' | 'emerald' | 'danger' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', isLoading = false, children, disabled, ...props }, ref) => {
    const baseStyles =
      'inline-flex items-center justify-center font-semibold tracking-wide transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] disabled:opacity-50 disabled:pointer-events-none select-none rounded-2xl active:translate-y-0.5 active:fx-inner-shadow-subtle';

    const variants = {
      primary:
        'fx-satin-amber fx-bevel-emboss-btn fx-outer-glow hover:brightness-110 text-[#F5EBE0] font-bold border border-[#F5EBE0]/25 shadow-neu-raised',
      secondary:
        'fx-neumorphism-sm fx-bevel-emboss hover:brightness-110 text-[#F5EBE0] border border-[#F5EBE0]/15 font-semibold',
      cyan:
        'fx-satin-amber fx-bevel-emboss-btn fx-outer-glow hover:brightness-110 text-[#1F1612] font-black border border-[#FDE68A]/40 shadow-neu-raised',
      pink:
        'bg-gradient-to-r from-[#B45309] to-[#92400E] fx-bevel-emboss-btn hover:brightness-110 text-[#F5EBE0] border border-[#F5EBE0]/20 shadow-neu-raised',
      emerald:
        'fx-satin-amber fx-bevel-emboss-btn fx-outer-glow hover:brightness-110 text-[#F5EBE0] border border-[#FDE68A]/30 shadow-neu-raised',
      danger:
        'bg-gradient-to-r from-[#DC2626] to-[#991B1B] fx-bevel-emboss-btn hover:brightness-110 text-[#F5EBE0] border border-rose-400/25 shadow-neu-raised',
      ghost:
        'text-[#D7C8B8] hover:text-[#F5EBE0] hover:bg-[#2F231D] hover:fx-neumorphism-sm active:fx-inner-shadow-subtle border border-transparent',
      outline:
        'bg-[#17100D] border border-[#D97706]/40 text-[#F5EBE0] hover:bg-[#D97706]/15 hover:border-[#D97706]/60 fx-bevel-emboss hover:fx-glow active:fx-inner-shadow-subtle',
    };


    const sizes = {
      sm: 'text-xs px-3 py-1.5 gap-1.5',
      md: 'text-sm px-4 py-2 gap-2',
      lg: 'text-base px-5 py-2.5 gap-2.5 font-semibold',
      icon: 'p-2 w-9 h-9',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';

