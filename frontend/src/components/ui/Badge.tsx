import React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'cultural' | 'neutral' | 'outline';
}

export function Badge({ className, variant = 'default', children, ...props }: BadgeProps) {
  const variants: Record<NonNullable<BadgeProps['variant']>, string> = {
    default: 'bg-[#1F1F1F] text-white border-white/[0.12]',
    neutral: 'bg-[#141414] text-[#999999] border-white/[0.12]',
    outline: 'bg-[#141414] text-white border-white/[0.12]',
    success: 'bg-[#141414] text-[#4ADE80] border-[#22C55E]/35',
    warning: 'bg-[#141414] text-[#FBBF24] border-[#F59E0B]/35',
    danger: 'bg-[#141414] text-[#FB7185] border-[#FB7185]/35',
    info: 'bg-[#141414] text-[#0099FF] border-[#0099FF]/35',
    cultural: 'bg-[#1F1F1F] text-[#E9D5FF] border-[#D44DF0]/40',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-[6px] text-[11px] font-mono font-medium border tracking-[-0.01em] select-none whitespace-nowrap',
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export function EstadoBadge({ estado }: { estado: string }) {
  let variant: BadgeProps['variant'] = 'default';

  switch (estado) {
    case 'DISPONIBLE':
    case 'EXCELENTE':
    case 'BUENO':
    case 'VERDE':
      variant = 'success';
      break;
    case 'ASIGNADO':
    case 'REGULAR':
    case 'AMARILLO':
    case 'EN_MANTENIMIENTO':
    case 'EN_PROCESO_BAJA':
      variant = 'warning';
      break;
    case 'EN_PRESTAMO':
      variant = 'info';
      break;
    case 'DADO_DE_BAJA':
    case 'MALO':
    case 'INSERVIBLE':
    case 'ROJO':
    case 'PERDIDO_HURTADO':
      variant = 'danger';
      break;
    case 'CULTURAL':
      variant = 'cultural';
      break;
    default:
      variant = 'neutral';
  }

  const label = estado.replace(/_/g, ' ');

  return <Badge variant={variant}>{label}</Badge>;
}
