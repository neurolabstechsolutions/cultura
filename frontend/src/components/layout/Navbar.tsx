'use client';

import React from 'react';
import { Menu, QrCode } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/utils';

interface NavbarProps {
  onOpenMobileMenu?: () => void;
}

export function Navbar({ onOpenMobileMenu }: NavbarProps) {
  const { empresa, user, hasRole } = useAuth();
  const pathname = usePathname();

  const quickTabs = [
    { label: 'Panel', href: '/dashboard', show: true },
    { label: 'Inventario', href: '/dashboard/bienes', show: true },
    { label: 'Actas', href: '/dashboard/movimientos', show: hasRole('SUPER_ADMIN', 'ALMACENISTA', 'CUENTADANTE') },
    { label: 'Auditoría', href: '/dashboard/auditoria', show: hasRole('SUPER_ADMIN', 'AUDITOR') },
    { label: 'Cuentadantes', href: '/dashboard/administracion', show: hasRole('SUPER_ADMIN') },
  ].filter((t) => t.show);

  const isTabActive = (href: string) =>
    href === '/dashboard'
      ? pathname === '/dashboard' || pathname === '/dashboard/'
      : pathname.startsWith(href);

  return (
    <header className="sticky top-0 h-14 bg-[#090909]/95 backdrop-blur-md border-b border-[#1A1A1A] shrink-0 z-20">
      <div className="h-full px-4 sm:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {onOpenMobileMenu && (
            <button
              type="button"
              onClick={onOpenMobileMenu}
              aria-label="Abrir menú lateral"
              className="w-10 h-10 rounded-full bg-[#141414] text-white hover:bg-[#1C1C1C] flex items-center justify-center lg:hidden shrink-0 shadow-[inset_0_0.5px_0_rgba(255,255,255,0.12)]"
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="hidden sm:inline-flex items-center font-mono text-[11px] font-medium text-[#999999] bg-[#141414] px-2.5 py-1 rounded-[6px] border border-[#262626] shrink-0">
              {empresa?.nit ? `NIT ${empresa.nit}` : 'SICP · COLOMBIA'}
            </span>
            <span className="text-[14px] font-semibold text-white tracking-[-0.02em] truncate">
              {empresa?.razonSocial || 'Secretaría de Cultura'}
            </span>
          </div>
        </div>

        {/* Pestañas rápidas en top-nav 56px: activa elevada a surface-2 (#1C1C1C) */}
        <nav aria-label="Navegación rápida superior" className="hidden xl:flex items-center gap-1">
          {quickTabs.map((tab) => {
            const active = isTabActive(tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-colors inline-flex items-center gap-1.5',
                  active
                    ? 'bg-[#1C1C1C] text-white shadow-[inset_0_0.5px_0_rgba(255,255,255,0.12)]'
                    : 'bg-[#090909] text-[#999999] hover:text-white'
                )}
              >
                {active && <span className="w-1.5 h-1.5 rounded-full bg-[#0099FF]" aria-hidden="true" />}
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          {user?.rol && (
            <div
              className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#1C1C1C] text-white text-[12px] font-mono font-medium shadow-[inset_0_0.5px_0_rgba(255,255,255,0.12)]"
              title="Rol RBAC activo en sesión"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#0099FF]" aria-hidden="true" />
              <span>{user.rol}</span>
            </div>
          )}

          <Link
            href="/validar-paz-y-salvo"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0099FF] hover:underline underline-offset-4 min-h-[36px] px-1"
            aria-label="Validación QR de Paz y Salvo"
          >
            <QrCode className="w-4 h-4 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Validación QR</span>
          </Link>

          <div className="hidden sm:flex items-center gap-1.5 text-[12px] font-mono text-[#999999] pl-2 border-l border-[#1A1A1A]">
            <span className="inline-block w-2 h-2 rounded-full bg-[#22C55E]" aria-hidden="true" />
            <span>En línea</span>
          </div>
        </div>
      </div>
    </header>
  );
}
