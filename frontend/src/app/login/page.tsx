'use client';

import React, { useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { Rol } from '@/types/api';
import { TechnicalFlow } from '@/components/ui/TechnicalFlow';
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
    <div className="min-h-screen w-full flex flex-col bg-[#090909] text-white font-sans">
      <a
        href="#login-form-panel"
        className="visually-hidden focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-full focus:bg-white focus:text-black focus:text-xs focus:font-semibold"
      >
        Ir directamente al formulario de acceso
      </a>

      {/* Top-nav estricto de 56px en #090909 con selector de rol en surface-2 (#1C1C1C) */}
      <header className="h-14 sticky top-0 z-30 bg-[#090909]/95 backdrop-blur-md border-b border-[#1A1A1A]">
        <div className="max-w-[1200px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-full bg-[#141414] flex items-center justify-center text-white shadow-[inset_0_0.5px_0_rgba(255,255,255,0.12)]">
              <Landmark className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-sm font-bold tracking-[-0.035em] text-white">
                SICP
              </span>
              <span className="hidden sm:inline text-xs text-[#999999] font-medium">
                Secretaría de Cultura
              </span>
            </div>
          </div>

          {/* Selector de rol activo: canvas (#090909) -> surface-2 (#1C1C1C) + punto #0099FF */}
          <div
            role="tablist"
            aria-label="Perfil operativo de referencia"
            className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-[#090909]"
          >
            {ROLE_SPECS.map((role) => {
              const isSelected = selectedRole === role.id;
              return (
                <button
                  key={role.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedRole(role.id)}
                  className={cn(
                    'px-3.5 py-1.5 rounded-full text-[12px] font-mono font-medium transition-colors inline-flex items-center gap-2',
                    isSelected
                      ? 'bg-[#1C1C1C] text-white shadow-[inset_0_0.5px_0_rgba(255,255,255,0.12)]'
                      : 'bg-[#090909] text-[#999999] hover:text-white'
                  )}
                >
                  {isSelected && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0099FF]" aria-hidden="true" />
                  )}
                  <span>{role.label}</span>
                </button>
              );
            })}
          </div>

          <nav aria-label="Consultas ciudadanas" className="flex items-center gap-3 sm:gap-4 shrink-0">
            <Link
              href="/consultar"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0099FF] hover:underline underline-offset-4"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Consultar Placa</span>
              <span className="sm:hidden">Placa</span>
            </Link>
            <Link
              href="/validar-paz-y-salvo"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0099FF] hover:underline underline-offset-4"
            >
              <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Validar Paz y Salvo</span>
              <span className="sm:hidden">QR</span>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 lg:py-16 flex flex-col justify-between gap-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Columna Editorial & Spotlight (Artboard izquierdo) */}
          <section className="order-2 lg:order-1 lg:col-span-7 space-y-8">
            <div className="space-y-4">
              <p className="font-mono text-[12px] font-medium text-[#999999] tracking-[0.02em] uppercase">
                República de Colombia &bull; Vigencia Fiscal 2026
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[60px] font-bold text-white leading-[0.95] tracking-[-0.045em] text-balance">
                Patrimonio público bajo control exacto.
              </h1>
              <p className="text-[16px] sm:text-[18px] text-[#999999] leading-[1.4] tracking-[-0.01em] max-w-xl">
                Plataforma multi-tenant para registro tripartito, marcación QR, custodia RBAC y emisión de actas oficiales con integridad SHA-256.
              </p>
            </div>

            {/* Selector de rol visible también en móvil/tablet */}
            <div className="lg:hidden flex flex-wrap gap-1.5">
              {ROLE_SPECS.map((role) => {
                const isSelected = selectedRole === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => setSelectedRole(role.id)}
                    className={cn(
                      'px-3 py-1.5 rounded-full text-[11px] font-mono font-medium transition-colors inline-flex items-center gap-1.5',
                      isSelected
                        ? 'bg-[#1C1C1C] text-white shadow-[inset_0_0.5px_0_rgba(255,255,255,0.12)]'
                        : 'bg-[#141414] text-[#999999]'
                    )}
                  >
                    {isSelected && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0099FF]" aria-hidden="true" />
                    )}
                    <span>{role.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Única tarjeta gradient-spotlight-card del portal (rounded-[30px], #6A4CF5 -> #D44DF0 con scrim accesible >=4.5:1) */}
            <article className="gradient-spotlight-violet relative overflow-hidden p-7 sm:p-8">
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#090909]/85 via-[#090909]/50 to-[#090909]/20 pointer-events-none"
                aria-hidden="true"
              />
              <div className="relative z-10 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1C1C1C] text-white text-[12px] font-mono font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0099FF]" aria-hidden="true" />
                    PERFIL {activeRoleSpec.label}
                  </span>
                  <span className="text-[12px] font-mono text-white/90">
                    Devolutivos &middot; Consumo &middot; Cultural
                  </span>
                </div>

                <div>
                  <h2 className="font-display text-2xl sm:text-[28px] font-bold text-white tracking-[-0.035em] leading-[1.1]">
                    {activeRoleSpec.scope}
                  </h2>
                  <p className="text-[15px] text-white/95 mt-2 leading-[1.45] max-w-xl">
                    {activeRoleSpec.description}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {activeRoleSpec.permissions.map((perm) => (
                    <span
                      key={perm}
                      className="px-3 py-1 rounded-full bg-[#090909]/70 text-white text-[12px] font-mono"
                    >
                      {perm}
                    </span>
                  ))}
                </div>
              </div>
            </article>

            {/* Indicador de flujo técnico real sin emojis */}
            <div className="space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-[0.04em] text-[#999999]">
                Flujo Operativo Institucional
              </p>
              <TechnicalFlow />
            </div>
          </section>

          {/* Columna Derecha: Formulario de Acceso en surface-1 (#141414) */}
          <section
            id="login-form-panel"
            aria-labelledby="login-heading"
            className="order-1 lg:order-2 lg:col-span-5 surface-1 rounded-[20px] p-6 sm:p-8"
          >
            <div className="mb-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.04em] text-[#999999]">
                Portal de Funcionarios Autorizados
              </p>
              <h2
                id="login-heading"
                className="font-display text-2xl sm:text-[28px] font-bold text-white tracking-[-0.035em] mt-1"
              >
                Iniciar sesión
              </h2>
              <p className="text-[14px] text-[#999999] mt-1.5 leading-snug">
                Ingrese sus credenciales institucionales para operar en la consola patrimonial.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 p-4 rounded-[12px] bg-[#1C1C1C] border border-[#FB7185]/40 text-xs text-white flex items-start gap-3"
              >
                <ShieldAlert className="w-4 h-4 text-[#FB7185] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <strong className="block font-semibold text-[#FB7185]">
                    No se pudo iniciar sesión
                  </strong>
                  <span className="text-white/95 mt-0.5 block">{error}</span>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-[13px] font-medium text-white mb-1.5"
                >
                  Usuario o correo institucional
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#999999]">
                    <Mail className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <input
                    id="login-email"
                    type="text"
                    autoComplete="username"
                    placeholder="admin o nombre@cultura.gov.co"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-3 bg-[#090909] text-white text-[14px] rounded-[10px] border border-[#262626] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0099FF] focus-visible:border-[#0099FF] placeholder:text-[#999999] transition-colors"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-[13px] font-medium text-white mb-1.5"
                >
                  Contraseña
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#999999]">
                    <KeyRound className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Ingrese su contraseña"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full pl-10 pr-12 py-3 bg-[#090909] text-white text-[14px] rounded-[10px] border border-[#262626] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0099FF] focus-visible:border-[#0099FF] placeholder:text-[#999999] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-0 px-3.5 flex items-center text-[#999999] hover:text-white rounded-r-[10px]"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setShowTenantField((prev) => !prev)}
                  aria-expanded={showTenantField}
                  className="text-[12px] font-medium text-[#0099FF] hover:underline underline-offset-4 inline-flex items-center gap-1.5"
                >
                  <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {showTenantField
                      ? 'Ocultar NIT de entidad'
                      : 'Ingresar con NIT de entidad (multi-tenant)'}
                  </span>
                </button>

                {showTenantField && (
                  <div className="mt-2.5">
                    <label
                      htmlFor="login-nit"
                      className="block text-[12px] font-medium text-[#999999] mb-1.5"
                    >
                      NIT de la Entidad (Opcional)
                    </label>
                    <input
                      id="login-nit"
                      type="text"
                      placeholder="Ej: 890900123-4"
                      value={nit}
                      onChange={(e) => setNit(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#090909] text-white font-mono text-[13px] rounded-[10px] border border-[#262626] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0099FF] focus-visible:border-[#0099FF] placeholder:text-[#999999]"
                    />
                  </div>
                )}
              </div>

              <div className="pt-2 space-y-2.5">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full min-h-[44px] bg-white hover:bg-white/90 disabled:opacity-50 text-black font-medium text-[14px] py-2.5 px-5 rounded-full motion-safe-transform flex items-center justify-center gap-2"
                >
                  <span>{isLoading ? 'Verificando acceso...' : 'Ingresar al sistema'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/consultar"
                    className="min-h-[40px] bg-[#1C1C1C] hover:bg-[#262626] text-white text-[13px] font-medium py-2 px-4 rounded-full flex items-center justify-center gap-1.5 shadow-[inset_0_0.5px_0_rgba(255,255,255,0.12)] transition-colors"
                  >
                    <Search className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Consultar Placa</span>
                  </Link>
                  <Link
                    href="/validar-paz-y-salvo"
                    className="min-h-[40px] bg-[#1C1C1C] hover:bg-[#262626] text-white text-[13px] font-medium py-2 px-4 rounded-full flex items-center justify-center gap-1.5 shadow-[inset_0_0.5px_0_rgba(255,255,255,0.12)] transition-colors"
                  >
                    <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Validar QR</span>
                  </Link>
                </div>
              </div>
            </form>
          </section>
        </div>

        <footer className="pt-6 border-t border-[#1A1A1A] flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] text-[#999999]">
          <span>Secretaría de Cultura &bull; Área de Almacén e Inventarios Públicos</span>
          <span className="font-mono text-[12px]">
            Trazabilidad Cero Borrado Físico &bull; SHA-256
          </span>
        </footer>
      </main>
    </div>
  );
}
