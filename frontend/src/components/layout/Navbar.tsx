'use client';

import React from 'react';
import { useAuth } from '@/lib/auth-context';
import { ShieldCheck, FileCheck, Landmark, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

export function Navbar() {
  const { user } = useAuth();

  return (
    <header className="relative bg-white border-b border-slate-200/90 shrink-0 z-20">
      {/* Cinta Tricolor Republicana (Acento Institucional de 2.5px) */}
      <div className="h-[2.5px] w-full flex">
        <div className="h-full w-1/2 bg-[#FCD116]" />
        <div className="h-full w-1/4 bg-[#003893]" />
        <div className="h-full w-1/4 bg-[#CE1126]" />
      </div>

      <div className="h-14 px-6 flex items-center justify-between">
        {/* Identidad Institucional Oficial */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] tracking-widest uppercase font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
              REPÚBLICA DE COLOMBIA
            </span>
            <span className="text-slate-300 font-light">&bull;</span>
            <span className="text-xs font-bold text-slate-900 tracking-tight">
              Secretaría de Cultura
            </span>
          </div>
          <span className="hidden md:inline text-slate-300 font-light">|</span>
          <span className="hidden md:inline text-[11px] font-medium text-slate-600 tracking-tight">
            Sistema Integrado de Control Patrimonial y Fiscal (SICP)
          </span>
        </div>

        {/* Indicadores Operativos y Firma Digital */}
        <div className="flex items-center gap-4">
          {/* Sello de Integridad SHA-256 */}
          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-50 border border-slate-200/80 text-[11px] text-slate-700">
            <ShieldCheck className="w-3.5 h-3.5 text-slate-600" />
            <span className="font-medium">Vigencia Fiscal 2026</span>
          </div>

          {/* Enlace rápido a validación notarial */}
          <Link
            href="/validar-paz-y-salvo/demo"
            className="text-[11px] font-medium text-slate-600 hover:text-slate-900 flex items-center gap-1.5 transition-colors"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span className="hidden sm:inline">Validación Notarial QR</span>
          </Link>

          <div className="h-4 w-px bg-slate-200" />

          {/* Estado de Transacciones */}
          <div className="flex items-center gap-2 text-[11px]">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-600 ring-2 ring-emerald-100" />
            <span className="text-slate-700 font-semibold hidden sm:inline">Servidor Operativo</span>
          </div>
        </div>
      </div>
    </header>
  );
}
