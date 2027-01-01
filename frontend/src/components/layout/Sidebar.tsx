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
    label: 'CUSTODIA Y OPERACIÓN',
    items: [
      {
        title: 'Panel Patrimonial',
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
        title: 'Actas y Traslados',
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
    label: 'FISCALIZACIÓN Y ACTAS',
    items: [
      {
        title: 'Comité de Bajas',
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
        title: 'Auditoría Inmutable',
        href: '/dashboard/auditoria',
        icon: ShieldCheck,
        roles: ['SUPER_ADMIN', 'AUDITOR'],
      },
    ],
  },
  {
    label: 'GOBERNANZA RBAC',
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
          className="fixed inset-0 bg-[#0B0D12]/60 backdrop-blur-[2px] z-40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Navegación principal del sistema"
        className={cn(
          'fixed lg:static inset-y-0 left-0 w-72 lg:w-[260px] bg-[#0B0D12] border-r border-[#222736] flex flex-col h-[100dvh] select-none shrink-0 z-50 transition-transform duration-200 lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="h-14 px-4 border-b border-[#222736] flex items-center justify-between gap-2 shrink-0">
          <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0 rounded-md">
            <div className="w-8 h-8 rounded-md bg-white text-[#0B0D12] flex items-center justify-center shrink-0">
              <Landmark className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <span className="block font-display text-[13.5px] font-bold text-white tracking-[-0.02em] truncate">
                SICP CULTURA
              </span>
              <span className="block text-[10.5px] font-mono text-[#94A3B8] tracking-tight truncate">
                {empresa?.nit ? `NIT ${empresa.nit}` : 'CONTROL PATRIMONIAL'}
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar menú lateral"
            className="w-8 h-8 rounded-md bg-[#12151E] border border-[#222736] text-white hover:bg-[#1A1F2B] flex items-center justify-center lg:hidden"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Módulos institucionales" className="flex-1 p-3 space-y-5 overflow-y-auto">
          {navGroups.map((group) => {
            const visibleItems = group.items.filter((item) => hasRole(...item.roles));
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.label} className="space-y-1">
                <span className="px-2.5 block text-[10px] font-mono font-semibold tracking-[0.07em] text-[#64748B] uppercase">
                  {group.label}
                </span>
                <ul className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      item.href === '/dashboard'
                        ? pathname === '/dashboard' || pathname === '/dashboard/'
                        : pathname.startsWith(item.href);

                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={onClose}
                          aria-current={isActive ? 'page' : undefined}
                          className={cn(
                            'flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-md text-[13px] font-medium transition-colors min-h-[36px] border',
                            isActive
                              ? 'bg-[#1A1F2B] text-white border-[#2E3648] font-semibold'
                              : 'text-[#94A3B8] border-transparent hover:bg-[#12151E] hover:text-white'
                          )}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Icon
                              className={cn(
                                'w-4 h-4 shrink-0',
                                isActive ? 'text-[#60A5FA]' : 'text-[#64748B]'
                              )}
                              aria-hidden="true"
                            />
                            <span className="truncate">{item.title}</span>
                          </span>
                          {isActive && (
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-[#3B82F6] shrink-0"
                              aria-hidden="true"
                            />
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#222736]">
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#12151E] border border-[#222736]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-md bg-[#1A1F2B] border border-[#2E3648] flex items-center justify-center text-white shrink-0 text-xs font-mono font-semibold">
                {user?.nombreCompleto?.substring(0, 2).toUpperCase() || 'U'}
              </div>
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-white truncate">
                  {user?.nombreCompleto || 'Usuario'}
                </p>
                <p className="text-[10.5px] text-[#94A3B8] font-mono tracking-tight uppercase truncate">
                  {user?.rol || 'CUENTADANTE'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              aria-label="Cerrar sesión segura"
              title="Cerrar sesión"
              className="w-8 h-8 rounded-md bg-[#1A1F2B] border border-[#2E3648] text-[#94A3B8] hover:text-[#FCA5A5] hover:border-[#EF4444]/40 flex items-center justify-center transition-colors shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
