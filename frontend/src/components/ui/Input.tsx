import React, { useId } from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, helperText, id, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id || props.name || generatedId;
    const helperId = `${inputId}-helper`;

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="block text-[12.5px] font-semibold text-[#334155] mb-1.5">
            {label} {props.required && <span className="text-[#DC2626]" aria-hidden="true">*</span>}
          </label>
        )}
        <input
          id={inputId}
          ref={ref}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error || helperText ? helperId : undefined}
          className={cn(
            'w-full px-3 py-2 bg-white border border-[#CBD5E1] rounded-md text-[13.5px] text-[#0F172A] placeholder-[#94A3B8]',
            'transition-colors duration-150',
            'hover:border-[#94A3B8] focus-visible:outline-none focus-visible:border-[#1D4ED8] focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/15',
            'disabled:bg-[#F1F5F9] disabled:text-[#64748B] disabled:cursor-not-allowed',
            error && 'border-[#DC2626] bg-[#FFFBFB] focus-visible:border-[#DC2626] focus-visible:ring-[#DC2626]/15',
            className
          )}
          {...props}
        />
        {error ? (
          <p id={helperId} className="text-xs text-[#DC2626] mt-1.5 font-medium" role="alert">
            {error}
          </p>
        ) : helperText ? (
          <p id={helperId} className="text-xs text-[#64748B] mt-1.5">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';
