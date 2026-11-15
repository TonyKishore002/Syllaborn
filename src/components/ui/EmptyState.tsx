import React from 'react';
import { Sparkles } from 'lucide-react';
import { Button } from './Button';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  actionVariant?: 'primary' | 'cyan' | 'pink';
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  actionVariant = 'primary',
}) => {
  return (
    <div className="flex flex-col items-center justify-center p-8 md:p-12 text-center rounded-3xl border border-[#F5EBE0]/10 bg-[#2F231D] shadow-neu-raised">
      <div className="w-16 h-16 rounded-2xl bg-[#17100D] border border-[#D97706]/40 shadow-neu-inset flex items-center justify-center text-[#D97706] mb-4">
        {icon || <Sparkles className="w-8 h-8 text-[#D97706]" />}
      </div>
      <h3 className="text-lg md:text-xl font-black font-fantasy text-[#F5EBE0] mb-2">{title}</h3>
      <p className="text-xs sm:text-sm text-[#D7C8B8] max-w-md mb-6 leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <Button variant={actionVariant} onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
};

