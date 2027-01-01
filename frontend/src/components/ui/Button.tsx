import React from 'react';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'translucent' | 'outline' | 'danger' | 'ghost' | 'cultural';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  icon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', isLoading, icon, children, disabled, ...props }, ref) => {
    const baseStyles =
      'inline-flex items-center justify-center font-semibold rounded-md tracking-[-0.01em] motion-safe-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:opacity-50 disabled:pointer-events-none select-none whitespace-nowrap cursor-pointer';

    const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
      primary:
        'bg-[#1D4ED8] text-white border border-[#1D4ED8] hover:bg-[#1E40AF] hover:border-[#1E40AF] shadow-sm',
      secondary:
        'bg-white text-[#0F172A] border border-[#CBD5E1] hover:bg-[#F8FAFC] hover:border-[#94A3B8] shadow-sm',
      translucent:
        'bg-[#F1F5F9] text-[#0F172A] border border-[#E2E8F0] hover:bg-[#E2E8F0]',
      outline:
        'bg-white text-[#334155] border border-[#CBD5E1] hover:bg-[#F8FAFC] hover:text-[#0F172A]',
      ghost:
        'bg-transparent text-[#475569] border border-transparent hover:bg-[#F1F5F9] hover:text-[#0F172A]',
      cultural:
        'bg-[#6D28D9] text-white border border-[#6D28D9] hover:bg-[#5B21B6] shadow-sm',
      danger:
        'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA] hover:bg-[#FEE2E2]',
    };

    const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
      sm: 'text-[12.5px] px-3 py-1.5 min-h-[32px] gap-1.5',
      md: 'text-[13px] px-3.5 py-2 min-h-[38px] gap-2',
      lg: 'text-[14px] px-5 py-2.5 min-h-[44px] gap-2',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading ? <Loader2 className="w-4 h-4 animate-spin text-current" aria-hidden="true" /> : icon}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
