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
      <div className="min-h-[100dvh] bg-slate-900 flex items-center justify-center text-white">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
          <p className="text-xs text-slate-300 font-medium">Verificando sesión institucional...</p>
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
    <div className="flex min-h-[100dvh] lg:h-[100dvh] bg-slate-50 lg:overflow-hidden">
      <Sidebar mobileOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 lg:overflow-hidden">
        <Navbar onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        {avisoMensaje && (
          <div
            className={cn(
              'px-4 sm:px-6 py-2 text-xs flex items-center gap-2 border-b shrink-0',
              avisoTipo === 'CRITICAL'
                ? 'bg-rose-50 text-rose-900 border-rose-200'
                : avisoTipo === 'WARNING'
                  ? 'bg-amber-50 text-amber-900 border-amber-200'
                  : 'bg-slate-100 text-slate-800 border-slate-200',
            )}
          >
            {avisoTipo === 'CRITICAL' ? (
              <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
            ) : avisoTipo === 'WARNING' ? (
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-slate-600 shrink-0" />
            )}
            <span className="font-medium truncate">{avisoMensaje}</span>
          </div>
        )}

        <main className="flex-1 overflow-y-auto p-3.5 sm:p-6 lg:p-8 pb-24 lg:pb-8">
          <div className="max-w-7xl mx-auto space-y-5 sm:space-y-6">
            {children}
          </div>
        </main>

        {/* Barra inferior de acceso rápido para teléfonos */}
        <nav
          aria-label="Navegación móvil"
          className="lg:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur border-t border-slate-200 z-30 grid grid-cols-4 h-16 px-1"
        >
          <Link
            href="/dashboard"
            className={cn(
              'flex flex-col items-center justify-center gap-1 text-[11px] font-medium',
              isPath('/dashboard') ? 'text-slate-900 font-semibold' : 'text-slate-500',
            )}
          >
            <LayoutDashboard className={cn('w-4 h-4', isPath('/dashboard') && 'text-amber-600')} />
            <span>Inicio</span>
          </Link>
          <Link
            href="/dashboard/bienes"
            className={cn(
              'flex flex-col items-center justify-center gap-1 text-[11px] font-medium',
              isPath('/dashboard/bienes') ? 'text-slate-900 font-semibold' : 'text-slate-500',
            )}
          >
            <Package className={cn('w-4 h-4', isPath('/dashboard/bienes') && 'text-amber-600')} />
            <span>Bienes</span>
          </Link>
          <Link
            href="/dashboard/movimientos"
            className={cn(
              'flex flex-col items-center justify-center gap-1 text-[11px] font-medium',
              isPath('/dashboard/movimientos') ? 'text-slate-900 font-semibold' : 'text-slate-500',
            )}
          >
            <ArrowLeftRight className={cn('w-4 h-4', isPath('/dashboard/movimientos') && 'text-amber-600')} />
            <span>Traslados</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900"
          >
            <Menu className="w-4 h-4" />
            <span>Menú</span>
          </button>
        </nav>
      </div>
    </div>
  );
}
