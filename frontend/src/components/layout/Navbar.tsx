'use client';

import React from 'react';
import { ShieldCheck, CheckCircle2, Menu } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';

interface NavbarProps {
  onOpenMobileMenu?: () => void;
}

export function Navbar({ onOpenMobileMenu }: NavbarProps) {
  const { empresa } = useAuth();

  return (
    <header className="relative bg-white border-b border-slate-200/90 shrink-0 z-20">
      <div className="h-[2.5px] w-full flex">
        <div className="h-full w-1/2 bg-[#FCD116]" />
        <div className="h-full w-1/4 bg-[#003893]" />
        <div className="h-full w-1/4 bg-[#CE1126]" />
      </div>

      <div className="h-14 px-3 sm:px-6 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          {onOpenMobileMenu && (
            <button
              type="button"
              onClick={onOpenMobileMenu}
              aria-label="Abrir menú lateral"
              className="p-2 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 lg:hidden shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
          )}
          <div className="flex items-center gap-2 min-w-0">
            <span className="hidden sm:inline font-mono text-[10px] tracking-widest uppercase font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 shrink-0">
              {empresa?.nit ? `NIT ${empresa.nit}` : 'REPÚBLICA DE COLOMBIA'}
            </span>
            <span className="hidden sm:inline text-slate-300 font-light">&bull;</span>
            <span className="text-xs sm:text-[13px] font-bold text-slate-900 tracking-tight truncate">
              {empresa?.razonSocial || 'Secretaría de Cultura'}
            </span>
          </div>
          <span className="hidden xl:inline text-slate-300 font-light">|</span>
          <span className="hidden xl:inline text-[11px] font-medium text-slate-600 tracking-tight truncate">
            Control Patrimonial y Fiscal
          </span>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-50 border border-slate-200/80 text-[11px] text-slate-700">
            <ShieldCheck className="w-3.5 h-3.5 text-slate-600" />
            <span className="font-medium">Vigencia Fiscal 2026</span>
          </div>

          <Link
            href="/validar-paz-y-salvo"
            className="text-[11px] font-medium text-slate-600 hover:text-slate-900 flex items-center gap-1.5 transition-colors p-1.5 sm:p-0 rounded hover:bg-slate-100 sm:hover:bg-transparent"
            title="Validación QR"
          >
            <CheckCircle2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-emerald-600" />
            <span className="hidden sm:inline">Validación QR</span>
          </Link>

          <div className="h-4 w-px bg-slate-200 hidden sm:block" />

          <div className="flex items-center gap-1.5 text-[11px]">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-600 ring-2 ring-emerald-100" />
            <span className="text-slate-700 font-semibold hidden sm:inline">En Línea</span>
          </div>
        </div>
      </div>
    </header>
  );
}
