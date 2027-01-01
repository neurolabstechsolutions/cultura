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
    <header className="sticky top-0 h-14 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0] shrink-0 z-20">
      <div className="h-full px-4 sm:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {onOpenMobileMenu && (
            <button
              type="button"
              onClick={onOpenMobileMenu}
              aria-label="Abrir menú lateral"
              className="w-9 h-9 rounded-md bg-white border border-[#CBD5E1] text-[#0F172A] hover:bg-[#F8FAFC] flex items-center justify-center lg:hidden shrink-0"
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="hidden sm:inline-flex items-center font-mono text-[11px] font-semibold text-[#334155] bg-[#F1F5F9] px-2.5 py-1 rounded border border-[#E2E8F0] shrink-0">
              {empresa?.nit ? `NIT ${empresa.nit}` : 'SICP · COLOMBIA'}
            </span>
            <span className="font-display text-[14px] font-bold text-[#0F172A] tracking-[-0.02em] truncate">
              {empresa?.razonSocial || 'Secretaría de Cultura'}
            </span>
          </div>
        </div>

        <nav aria-label="Navegación rápida superior" className="hidden xl:flex items-center gap-1 p-1 rounded-md bg-[#F1F5F9] border border-[#E2E8F0]">
          {quickTabs.map((tab) => {
            const active = isTabActive(tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative px-3 py-1 rounded text-[12.5px] font-semibold transition-colors inline-flex items-center gap-1.5',
                  active
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                )}
              >
                {active && <span className="w-1.5 h-1.5 rounded-full bg-[#1D4ED8]" aria-hidden="true" />}
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          {user?.rol && (
            <div
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-[11px] font-mono font-semibold"
              title="Rol RBAC activo en sesión"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#1D4ED8]" aria-hidden="true" />
              <span>{user.rol}</span>
            </div>
          )}

          <Link
            href="/validar-paz-y-salvo"
            className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#1D4ED8] hover:underline underline-offset-4 min-h-[34px] px-1"
            aria-label="Validación QR de Paz y Salvo"
          >
            <QrCode className="w-4 h-4 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Validación QR</span>
          </Link>

          <div className="hidden sm:flex items-center gap-1.5 text-[11.5px] font-mono font-medium text-[#047857] pl-3 border-l border-[#E2E8F0]">
            <span className="inline-block w-2 h-2 rounded-full bg-[#059669]" aria-hidden="true" />
            <span>En línea</span>
          </div>
        </div>
      </div>
    </header>
  );
}
