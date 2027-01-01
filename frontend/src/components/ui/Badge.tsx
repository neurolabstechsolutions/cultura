import React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'cultural' | 'neutral' | 'outline';
}

export function Badge({ className, variant = 'default', children, ...props }: BadgeProps) {
  const variants: Record<NonNullable<BadgeProps['variant']>, string> = {
    default: 'bg-[#F1F5F9] text-[#0F172A] border-[#CBD5E1]',
    neutral: 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]',
    outline: 'bg-white text-[#334155] border-[#CBD5E1]',
    success: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
    warning: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
    danger: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]',
    info: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
    cultural: 'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-semibold border tracking-[-0.01em] select-none whitespace-nowrap',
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
