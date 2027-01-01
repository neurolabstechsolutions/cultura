import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface FlowStep {
  code: string;
  title: string;
  subtitle: string;
  href?: string;
  active?: boolean;
}

const DEFAULT_STEPS: FlowStep[] = [
  {
    code: '01',
    title: 'Radicación e Ingreso',
    subtitle: 'Clasificación devolutivo, consumo o cultural',
  },
  {
    code: '02',
    title: 'Placa QR y Custodia Cuentadante',
    subtitle: 'Consecutivo SEC-CULT y asignación RBAC',
  },
  {
    code: '03',
    title: 'Auditoría y Paz y Salvo',
    subtitle: 'Actas PDF con sello criptográfico SHA-256',
  },
];

interface TechnicalFlowProps {
  steps?: FlowStep[];
  activeIndex?: number;
  className?: string;
}

export function TechnicalFlow({
  steps = DEFAULT_STEPS,
  activeIndex,
  className,
}: TechnicalFlowProps) {
  return (
    <ol
      aria-label="Flujo técnico operativo"
      className={cn(
        'grid grid-cols-1 md:grid-cols-3 border border-[#E2E8F0] rounded-[10px] bg-white divide-y md:divide-y-0 md:divide-x divide-[#E2E8F0] overflow-hidden shadow-saas-sm',
        className
      )}
    >
      {steps.map((step, index) => {
        const isCurrent = step.active || activeIndex === index;
        const inner = (
          <div
            className={cn(
              'h-full px-4 py-3.5 flex items-center justify-between gap-3 transition-colors',
              isCurrent ? 'bg-[#EFF6FF]' : 'hover:bg-[#F8FAFC]'
            )}
          >
            <div className="flex items-start gap-3 min-w-0">
              <span
                className={cn(
                  'font-mono text-[11px] font-semibold px-2 py-0.5 rounded shrink-0 tabular-nums',
                  isCurrent
                    ? 'bg-[#1D4ED8] text-white'
                    : 'bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0]'
                )}
              >
                {step.code}
              </span>
              <div className="min-w-0">
                <span className="flex items-center gap-2 text-[13px] font-semibold text-[#0F172A] tracking-[-0.01em] truncate">
                  {isCurrent && (
                    <span
                      className="inline-block w-1.5 h-1.5 rounded-full bg-[#1D4ED8] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span className="truncate">{step.title}</span>
                </span>
                <span className="block text-[12px] text-[#64748B] mt-0.5 truncate">
                  {step.subtitle}
                </span>
              </div>
            </div>
            {index < steps.length - 1 && (
              <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8] shrink-0 hidden md:block" aria-hidden="true" />
            )}
          </div>
        );

        return (
          <li key={step.code} className="min-w-0">
            {step.href ? (
              <Link href={step.href} className="block h-full">
                {inner}
              </Link>
            ) : (
              inner
            )}
          </li>
        );
      })}
    </ol>
  );
}
