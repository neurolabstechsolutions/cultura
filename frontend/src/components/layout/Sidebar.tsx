'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Package,
  ArrowLeftRight,
  ClockAlert,
  FileX,
  FileCheck2,
  FileSpreadsheet,
  UploadCloud,
  ShieldCheck,
  Building2,
  LogOut,
  Landmark,
  X,
} from 'lucide-react';
import { Rol } from '@/types/api';

interface NavItem {
  title: string;
  href: string;
  icon: React.ElementType;
  roles: Rol[];
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    label: 'CUSTODIA Y CONTROL OPERATIVO',
    items: [
      {
        title: 'Panel Principal',
        href: '/dashboard',
        icon: LayoutDashboard,
        roles: ['SUPER_ADMIN', 'ALMACENISTA', 'CUENTADANTE', 'AUDITOR'],
      },
      {
        title: 'Inventario de Bienes',
        href: '/dashboard/bienes',
        icon: Package,
        roles: ['SUPER_ADMIN', 'ALMACENISTA', 'CUENTADANTE', 'AUDITOR'],
      },
      {
        title: 'Traslados Masivos',
        href: '/dashboard/movimientos',
        icon: ArrowLeftRight,
        roles: ['SUPER_ADMIN', 'ALMACENISTA', 'CUENTADANTE'],
      },
      {
        title: 'Préstamos y Semáforo',
        href: '/dashboard/prestamos',
        icon: ClockAlert,
        roles: ['SUPER_ADMIN', 'ALMACENISTA', 'CUENTADANTE', 'AUDITOR'],
      },
    ],
  },
  {
    label: 'FISCALIZACIÓN Y CERTIFICADOS',
    items: [
      {
        title: 'Bajas Justificadas',
        href: '/dashboard/bajas',
        icon: FileX,
        roles: ['SUPER_ADMIN', 'ALMACENISTA', 'AUDITOR'],
      },
      {
        title: 'Paz y Salvo Fiscal',
        href: '/dashboard/paz-y-salvo',
        icon: FileCheck2,
        roles: ['SUPER_ADMIN', 'ALMACENISTA', 'CUENTADANTE'],
      },
      {
        title: 'Balances e Informes',
        href: '/dashboard/reportes',
        icon: FileSpreadsheet,
        roles: ['SUPER_ADMIN', 'ALMACENISTA', 'AUDITOR', 'CUENTADANTE'],
      },
      {
        title: 'Auditoría e Historial',
        href: '/dashboard/auditoria',
        icon: ShieldCheck,
        roles: ['SUPER_ADMIN', 'AUDITOR'],
      },
    ],
  },
  {
    label: 'GOBERNANZA Y CONFIGURACIÓN',
    items: [
      {
        title: 'Migración por Lotes',
        href: '/dashboard/migracion',
        icon: UploadCloud,
        roles: ['SUPER_ADMIN', 'ALMACENISTA'],
      },
      {
        title: 'Sedes y Cuentadantes',
        href: '/dashboard/administracion',
        icon: Building2,
        roles: ['SUPER_ADMIN'],
      },
    ],
  },
];

interface SidebarProps {
  mobileOpen?: boolean;
  onClose?: () => void;
}

export function Sidebar({ mobileOpen = false, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { user, empresa, logout, hasRole } = useAuth();

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px] z-40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'fixed lg:static inset-y-0 left-0 w-72 lg:w-64 bg-[#0A0F1D] border-r border-slate-800/90 flex flex-col h-[100dvh] select-none shrink-0 z-50 transition-transform duration-200 lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="p-4 border-b border-slate-800/80 bg-[#070B14] flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded bg-[#131D33] border border-amber-600/40 flex items-center justify-center text-amber-400 shrink-0 shadow-inner">
              <Landmark className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="block text-[11px] font-bold text-white tracking-wider uppercase truncate">
                {empresa?.razonSocial || 'Secretaría de Cultura'}
              </span>
              <span className="block text-[10px] font-mono text-amber-400/90 tracking-tight truncate">
                {empresa?.nit ? `NIT ${empresa.nit}` : 'Control Fiscal y Activos'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar menú"
            className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 lg:hidden"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-5 overflow-y-auto">
          {navGroups.map((group) => {
            const visibleItems = group.items.filter((item) => hasRole(...item.roles));
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.label} className="space-y-1">
                <span className="px-3 block text-[9.5px] font-mono font-bold tracking-widest text-slate-400 uppercase">
                  {group.label}
                </span>
                <div className="space-y-0.5 pt-1">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      item.href === '/dashboard'
                        ? pathname === '/dashboard' || pathname === '/dashboard/'
                        : pathname.startsWith(item.href);

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={onClose}
                        className={cn(
                          'flex items-center gap-2.5 px-3 py-2.5 lg:py-2 rounded text-xs font-medium transition-all relative',
                          isActive
                            ? 'bg-[#141E33] text-white font-semibold border-l-2 border-amber-500 shadow-sm'
                            : 'text-slate-300 hover:bg-slate-800/50 hover:text-white'
                        )}
                      >
                        <Icon
                          className={cn(
                            'w-3.5 h-3.5 shrink-0',
                            isActive ? 'text-amber-400' : 'text-slate-400'
                          )}
                        />
                        <span className="truncate">{item.title}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800/80 bg-[#070B14]">
          <div className="flex items-center justify-between p-2 rounded bg-[#0F172A] border border-slate-800">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 shrink-0 text-xs font-bold">
                {user?.nombreCompleto?.substring(0, 2).toUpperCase() || 'U'}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-white truncate">
                  {user?.nombreCompleto || 'Usuario'}
                </p>
                <p className="text-[9.5px] text-amber-400 font-mono tracking-tight uppercase">
                  {user?.rol || 'CUENTADANTE'}
                </p>
              </div>
            </div>
            <button
              onClick={logout}
              title="Cerrar Sesión Segura"
              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
