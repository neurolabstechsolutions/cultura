import React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'cultural' | 'neutral' | 'outline';
}

export function Badge({ className, variant = 'default', children, ...props }: BadgeProps) {
  const variants = {
    default: 'bg-slate-100 text-slate-800 border-slate-200',
    success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    warning: 'bg-amber-50 text-amber-800 border-amber-200',
    danger: 'bg-rose-50 text-rose-800 border-rose-200',
    info: 'bg-cultura-50 text-cultura-800 border-cultura-200',
    cultural: 'bg-patrimonio-50 text-patrimonio-700 border-patrimonio-100',
    neutral: 'bg-slate-50 text-slate-600 border-slate-200',
    outline: 'bg-transparent text-slate-700 border-slate-300',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border tracking-wide select-none',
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
