'use client';

import React, { useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { Rol } from '@/types/api';
import {
  ShieldAlert,
  KeyRound,
  Mail,
  QrCode,
  Eye,
  EyeOff,
  ArrowRight,
  Landmark,
  Search,
  Building2,
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

interface RoleSpec {
  id: Rol;
  label: string;
  scope: string;
  description: string;
  permissions: string[];
}

const ROLE_SPECS: RoleSpec[] = [
  {
    id: 'SUPER_ADMIN',
    label: 'SUPER_ADMIN',
    scope: 'Gobernanza Multi-Tenant y Catálogos',
    description:
      'Administración de sedes territoriales, usuarios RBAC, categorías contables y trazabilidad global sin borrado físico.',
    permissions: ['Sedes & RBAC', 'Auditoría Global', 'Paz y Salvo'],
  },
  {
    id: 'ALMACENISTA',
    label: 'ALMACENISTA',
    scope: 'Operación Integral de Inventario',
    description:
      'Incorporación de bienes, generación de placas SEC-CULT y QR térmico, traslados, préstamos con semáforo 24h y bajas.',
    permissions: ['Altas y Placas', 'Actas SHA-256', 'Migración CSV/XLSX'],
  },
  {
    id: 'AUDITOR',
    label: 'AUDITOR',
    scope: 'Fiscalización y Control Interno',
    description:
      'Inspección irrestricta de kardex por activo, balances de depreciación lineal, censo cultural y logs inmutables.',
    permissions: ['Solo Lectura', 'Snapshot Diff', 'Balances Excel'],
  },
  {
    id: 'CUENTADANTE',
    label: 'CUENTADANTE',
    scope: 'Custodia Asignada de Activos',
    description:
      'Consulta de inventario bajo responsabilidad personal, trazabilidad de traslados y estado de Paz y Salvo fiscal.',
    permissions: ['Mis Bienes', 'Actas de Cargo', 'Paz y Salvo'],
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const [selectedRole, setSelectedRole] = useState<Rol>('ALMACENISTA');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nit, setNit] = useState('');
  const [showTenantField, setShowTenantField] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const activeRoleSpec = ROLE_SPECS.find((r) => r.id === selectedRole) ?? ROLE_SPECS[1];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      await login(email, password, nit || undefined);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Verifique su usuario o correo y contraseña.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-[#0B0D12] font-sans">
      <a
        href="#login-form-panel"
        className="visually-hidden focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-md focus:bg-[#1D4ED8] focus:text-white focus:text-xs focus:font-semibold"
      >
        Ir directamente al formulario de acceso
      </a>

      {/* Panel Izquierdo Oscuro Institucional */}
      <aside
        aria-label="Contexto institucional SICP Cultura"
        className="lg:col-span-7 relative flex flex-col justify-between p-6 sm:p-10 lg:p-12 bg-[#0B0D12] text-white border-b lg:border-b-0 lg:border-r border-[#222736] overflow-hidden"
      >
        <div
          className="absolute inset-0 pointer-events-none opacity-40"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-white text-[#0B0D12] flex items-center justify-center shrink-0">
              <Landmark className="w-4.5 h-4.5" aria-hidden="true" />
            </div>
            <div>
              <span className="block font-display text-sm font-bold tracking-tight text-white">
                SICP &bull; Secretaría de Cultura
              </span>
              <span className="block font-mono text-[10.5px] text-[#94A3B8] uppercase tracking-[0.06em]">
                República de Colombia &bull; Control Patrimonial
              </span>
            </div>
          </div>

          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#12151E] border border-[#222736] text-[11px] font-mono text-[#34D399]">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            SHA-256 Inmutable
          </span>
        </div>

        <div className="relative z-10 my-8 lg:my-0 space-y-6 max-w-2xl">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#93C5FD] px-2.5 py-1 rounded border border-[#1D4ED8]/40 bg-[#1D4ED8]/15">
              PLATAFORMA DE GESTIÓN PÚBLICA Y PATRIMONIO
            </span>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold text-white tracking-[-0.03em] leading-[1.08]">
              Control patrimonial, placas QR y custodia sin borrado físico.
            </h1>
            <p className="text-[14.5px] text-[#94A3B8] leading-relaxed max-w-xl">
              Administra inventarios devolutivos, consumibles y patrimonio artístico de la Secretaría con actas
              firmadas, semáforo de préstamos y certificados de Paz y Salvo verificables en tiempo real.
            </p>
          </div>

          {/* Selector de Referencia de Rol RBAC */}
          <div className="rounded-xl bg-[#12151E] border border-[#222736] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#64748B]">
                Consulta rápida de alcance por rol RBAC
              </span>
              <div role="tablist" aria-label="Perfil operativo de referencia" className="flex flex-wrap gap-1">
                {ROLE_SPECS.map((role) => {
                  const active = selectedRole === role.id;
                  return (
                    <button
                      key={role.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedRole(role.id)}
                      className={cn(
                        'px-2.5 py-1 rounded text-[11px] font-mono font-semibold transition-colors cursor-pointer',
                        active
                          ? 'bg-[#1D4ED8] text-white'
                          : 'bg-[#1A1F2B] text-[#94A3B8] hover:text-white'
                      )}
                    >
                      {role.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 border-t border-[#222736] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-white">{activeRoleSpec.scope}</p>
                <p className="text-[12px] text-[#94A3B8] mt-0.5 leading-snug">{activeRoleSpec.description}</p>
              </div>
              <div className="flex flex-wrap gap-1.5 shrink-0">
                {activeRoleSpec.permissions.map((perm) => (
                  <span
                    key={perm}
                    className="px-2 py-0.5 rounded bg-[#1A1F2B] border border-[#2E3648] text-[10.5px] font-mono text-[#CBD5E1]"
                  >
                    {perm}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Cadencia Técnica 01 -> 02 -> 03 */}
          <div className="grid grid-cols-1 sm:grid-cols-3 rounded-lg border border-[#222736] bg-[#12151E] divide-y sm:divide-y-0 sm:divide-x divide-[#222736] overflow-hidden">
            <div className="p-3.5">
              <span className="font-mono text-[10.5px] font-semibold text-[#34D399] block mb-1">01 / INGRESO</span>
              <strong className="text-[12.5px] font-semibold text-white block">Radicación &amp; Placa</strong>
              <span className="text-[11.5px] text-[#94A3B8]">Consecutivo SEC-CULT y ficha cultural.</span>
            </div>
            <div className="p-3.5">
              <span className="font-mono text-[10.5px] font-semibold text-[#60A5FA] block mb-1">02 / CUSTODIA</span>
              <strong className="text-[12.5px] font-semibold text-white block">Traslados &amp; Eventos</strong>
              <span className="text-[11.5px] text-[#94A3B8]">Actas de cargo y semáforo 24h.</span>
            </div>
            <div className="p-3.5">
              <span className="font-mono text-[10.5px] font-semibold text-[#A78BFA] block mb-1">03 / CONTROL</span>
              <strong className="text-[12.5px] font-semibold text-white block">Auditoría &amp; QR</strong>
              <span className="text-[11.5px] text-[#94A3B8]">Depreciación lineal y Paz y Salvo.</span>
            </div>
          </div>
        </div>

        <footer className="relative z-10 pt-4 border-t border-[#222736] flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#94A3B8]">
          <span>Secretaría de Cultura &bull; Área de Almacén e Inventarios Públicos</span>
          <span className="font-mono">Trazabilidad Cero Borrado Físico</span>
        </footer>
      </aside>

      {/* Panel Derecho Blanco Limpio — Formulario de Acceso */}
      <main
        id="login-form-panel"
        className="lg:col-span-5 bg-white flex flex-col justify-center p-6 sm:p-10 lg:p-12"
      >
        <div className="w-full max-w-[400px] mx-auto space-y-6">
          <div className="pb-5 border-b border-[#E2E8F0]">
            <h2 className="font-display text-2xl font-bold text-[#0F172A] tracking-[-0.025em]">
              Acceso Institucional
            </h2>
            <p className="text-[13.5px] text-[#64748B] mt-1">
              Ingresa con tu correo institucional y contraseña autorizada.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-[12.5px] flex items-start gap-2.5"
            >
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-[12.5px] font-semibold text-[#334155] mb-1.5">
                Correo institucional o usuario
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  id="login-email"
                  name="username"
                  type="text"
                  autoComplete="username"
                  placeholder="usuario@cultura.gov.co"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full pl-9 pr-3.5 py-2.5 bg-white text-[#0F172A] text-[13.5px] rounded-md border border-[#CBD5E1] placeholder:text-[#94A3B8] focus-visible:outline-none focus-visible:border-[#1D4ED8] focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/15"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-[12.5px] font-semibold text-[#334155] mb-1.5">
                Contraseña
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full pl-9 pr-11 py-2.5 bg-white text-[#0F172A] text-[13.5px] rounded-md border border-[#CBD5E1] placeholder:text-[#94A3B8] focus-visible:outline-none focus-visible:border-[#1D4ED8] focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 px-3 flex items-center text-[#64748B] hover:text-[#0F172A]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                </button>
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setShowTenantField((prev) => !prev)}
                aria-expanded={showTenantField}
                className="text-[12px] font-semibold text-[#1D4ED8] hover:underline underline-offset-4 inline-flex items-center gap-1.5"
              >
                <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {showTenantField
                    ? 'Ocultar NIT de municipio / entidad'
                    : 'Ingresar con NIT de municipio (multi-tenant)'}
                </span>
              </button>

              {showTenantField && (
                <div className="mt-2.5">
                  <label htmlFor="login-nit" className="block text-[12px] font-semibold text-[#475569] mb-1">
                    NIT de la Entidad (Opcional)
                  </label>
                  <input
                    id="login-nit"
                    type="text"
                    placeholder="Ej: 890900123-4"
                    value={nit}
                    onChange={(e) => setNit(e.target.value)}
                    className="w-full px-3 py-2 bg-white text-[#0F172A] font-mono text-[13px] rounded-md border border-[#CBD5E1] focus-visible:outline-none focus-visible:border-[#1D4ED8] focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/15"
                  />
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full min-h-[42px] bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-55 text-white font-semibold text-[13.5px] py-2.5 px-5 rounded-md shadow-sm motion-safe-transform flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{isLoading ? 'Verificando acceso...' : 'Ingresar a Consola SICP'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>

          <div className="pt-5 border-t border-[#E2E8F0] space-y-2.5">
            <span className="block font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#64748B]">
              Ventanillas Públicas de Verificación Ciudadana
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/consultar"
                className="min-h-[38px] bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#CBD5E1] text-[#0F172A] text-[12.5px] font-semibold py-2 px-3 rounded-md flex items-center justify-center gap-1.5 transition-colors"
              >
                <Search className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
                <span>Consultar Placa</span>
              </Link>
              <Link
                href="/validar-paz-y-salvo"
                className="min-h-[38px] bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#CBD5E1] text-[#0F172A] text-[12.5px] font-semibold py-2 px-3 rounded-md flex items-center justify-center gap-1.5 transition-colors"
              >
                <QrCode className="w-3.5 h-3.5 text-[#059669]" aria-hidden="true" />
                <span>Validar QR</span>
              </Link>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between text-[11px] font-mono text-[#64748B]">
            <span>cultura.neurolabsolutions.org</span>
            <span>Neon PostgreSQL · TLS</span>
          </div>
        </div>
      </main>
    </div>
  );
}
