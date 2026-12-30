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
          <label htmlFor={inputId} className="block text-[13px] font-medium text-white mb-1.5 tracking-[-0.01em]">
            {label} {props.required && <span className="text-[#FB7185]" aria-hidden="true">*</span>}
          </label>
        )}
        <input
          id={inputId}
          ref={ref}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error || helperText ? helperId : undefined}
          className={cn(
            'w-full px-3.5 py-2.5 bg-[#000000] border border-white/[0.12] rounded-[10px] text-[14px] text-white placeholder-[#999999]',
            'transition-colors duration-150',
            'focus-visible:outline-none focus-visible:border-[#0099FF] focus-visible:ring-1 focus-visible:ring-[#0099FF]',
            'disabled:bg-[#000000] disabled:text-[#999999] disabled:opacity-60',
            error && 'border-[#FB7185] focus-visible:border-[#FB7185] focus-visible:ring-[#FB7185]',
            className
          )}
          {...props}
        />
        {error ? (
          <p id={helperId} className="text-xs text-[#FB7185] mt-1.5" role="alert">
            {error}
          </p>
        ) : helperText ? (
          <p id={helperId} className="text-xs text-[#999999] mt-1.5">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';
