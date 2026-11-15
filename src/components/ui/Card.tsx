import React from 'react';
import { cn } from '../../lib/utils';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverEffect?: boolean;
  glow?: 'purple' | 'cyan' | 'none';
  liquidGlass?: boolean;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, hoverEffect = false, glow = 'none', liquidGlass = true, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'rounded-3xl p-5.5 text-[#F5EBE0] transition-all duration-200',
          liquidGlass ? 'fx-liquid-glass-card' : 'fx-neumorphism fx-bevel-emboss fx-texture-overlay border border-[#F5EBE0]/10',
          hoverEffect &&
            'cursor-pointer active:translate-y-0.5 active:fx-inner-shadow-subtle',
          glow === 'purple' && 'border-[#D97706]/50 fx-glow',
          glow === 'cyan' && 'border-[#D97706]/50 fx-glow',
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';

