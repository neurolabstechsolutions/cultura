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
      'inline-flex items-center justify-center font-medium rounded-full tracking-[-0.01em] motion-safe-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0099FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#000000] disabled:opacity-45 disabled:pointer-events-none select-none whitespace-nowrap';

    // Reglas Framer: CTAs en pill; primario blanco (#FFFFFF/#000000), secundario carbón (#141414/#FFFFFF),
    // translúcido (#1F1F1F/#FFFFFF). Nunca ghost con borde ni botones azules.
    const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
      primary: 'bg-white text-black hover:bg-white/90',
      secondary:
        'bg-[#141414] text-white hover:bg-[#1F1F1F] shadow-[inset_0_0.5px_0_rgba(255,255,255,0.12)]',
      translucent:
        'bg-[#1F1F1F] text-white hover:bg-[#2A2A2A] shadow-[inset_0_0.5px_0_rgba(255,255,255,0.12)]',
      outline:
        'bg-[#141414] text-white hover:bg-[#1F1F1F] shadow-[inset_0_0.5px_0_rgba(255,255,255,0.12)]',
      ghost: 'bg-[#141414] text-[#999999] hover:bg-[#1F1F1F] hover:text-white',
      cultural:
        'bg-[#1F1F1F] text-white hover:bg-[#2A2A2A] shadow-[inset_0_0.5px_0_rgba(212,77,240,0.35)]',
      danger:
        'bg-[#1F1F1F] text-[#FB7185] hover:bg-[#2A2A2A] shadow-[inset_0_0.5px_0_rgba(251,113,133,0.3)]',
    };

    const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
      sm: 'text-[13px] px-3.5 py-2 min-h-[36px] gap-1.5',
      md: 'text-[14px] px-4 py-2.5 min-h-[44px] gap-2',
      lg: 'text-[15px] px-6 py-3 min-h-[48px] gap-2.5',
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
