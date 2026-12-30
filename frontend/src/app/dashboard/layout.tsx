'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Sidebar } from '@/components/layout/Sidebar';
import { Navbar } from '@/components/layout/Navbar';
import {
  AlertTriangle,
  ArrowLeftRight,
  Info,
  LayoutDashboard,
  Loader2,
  Menu,
  Package,
  ShieldAlert,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, empresa, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/login');
    }
  }, [user, isLoading, router]);

  if (isLoading || !user) {
    return (
      <div className="min-h-[100dvh] bg-[#000000] flex items-center justify-center text-white">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-[#0099FF]" aria-hidden="true" />
          <p className="text-xs text-[#999999] font-mono">Verificando sesión institucional...</p>
        </div>
      </div>
    );
  }

  const avisoMensaje = empresa?.avisoMensaje?.trim();
  const avisoTipo = empresa?.avisoTipo ?? 'INFO';

  const isPath = (href: string) =>
    href === '/dashboard'
      ? pathname === '/dashboard' || pathname === '/dashboard/'
      : pathname.startsWith(href);

  return (
    <div className="flex min-h-[100dvh] lg:h-[100dvh] bg-[#000000] text-white lg:overflow-hidden">
      <a
        href="#main-content"
        className="visually-hidden focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-full focus:bg-white focus:text-black focus:text-xs focus:font-semibold"
      >
        Saltar al contenido principal
      </a>

      <Sidebar mobileOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 lg:overflow-hidden">
        <Navbar onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        {avisoMensaje && (
          <div
            role="status"
            className={cn(
              'px-4 sm:px-6 py-2.5 text-xs flex items-center gap-2.5 border-b border-white/[0.12] shrink-0 bg-[#141414]',
              avisoTipo === 'CRITICAL'
                ? 'text-[#FB7185]'
                : avisoTipo === 'WARNING'
                  ? 'text-[#FBBF24]'
                  : 'text-white',
            )}
          >
            {avisoTipo === 'CRITICAL' ? (
              <ShieldAlert className="w-4 h-4 text-[#FB7185] shrink-0" aria-hidden="true" />
            ) : avisoTipo === 'WARNING' ? (
              <AlertTriangle className="w-4 h-4 text-[#FBBF24] shrink-0" aria-hidden="true" />
            ) : (
              <Info className="w-4 h-4 text-[#0099FF] shrink-0" aria-hidden="true" />
            )}
            <span className="font-medium truncate">{avisoMensaje}</span>
          </div>
        )}

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10 focus:outline-none"
        >
          <div className="max-w-[1200px] mx-auto space-y-6">
            {children}
          </div>
        </main>

        {/* Barra inferior móvil */}
        <nav
          aria-label="Navegación móvil"
          className="lg:hidden fixed bottom-0 inset-x-0 bg-[#000000]/95 backdrop-blur-md border-t border-white/[0.12] z-30 grid grid-cols-4 h-16 px-2 gap-1"
        >
          <Link
            href="/dashboard"
            aria-current={isPath('/dashboard') ? 'page' : undefined}
            className={cn(
              'flex flex-col items-center justify-center gap-1 text-[11px] font-medium rounded-[12px] my-1.5 transition-colors',
              isPath('/dashboard') ? 'bg-[#1F1F1F] text-white' : 'text-[#999999]',
            )}
          >
            <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
            <span>Inicio</span>
          </Link>
          <Link
            href="/dashboard/bienes"
            aria-current={isPath('/dashboard/bienes') ? 'page' : undefined}
            className={cn(
              'flex flex-col items-center justify-center gap-1 text-[11px] font-medium rounded-[12px] my-1.5 transition-colors',
              isPath('/dashboard/bienes') ? 'bg-[#1F1F1F] text-white' : 'text-[#999999]',
            )}
          >
            <Package className="w-4 h-4" aria-hidden="true" />
            <span>Bienes</span>
          </Link>
          <Link
            href="/dashboard/movimientos"
            aria-current={isPath('/dashboard/movimientos') ? 'page' : undefined}
            className={cn(
              'flex flex-col items-center justify-center gap-1 text-[11px] font-medium rounded-[12px] my-1.5 transition-colors',
              isPath('/dashboard/movimientos') ? 'bg-[#1F1F1F] text-white' : 'text-[#999999]',
            )}
          >
            <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
            <span>Actas</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-[#999999] hover:text-white rounded-[12px] my-1.5"
          >
            <Menu className="w-4 h-4" aria-hidden="true" />
            <span>Menú</span>
          </button>
        </nav>
      </div>
    </div>
  );
}
