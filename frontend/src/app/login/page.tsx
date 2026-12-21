'use client';

import React, { useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import {
  ShieldAlert,
  KeyRound,
  Mail,
  QrCode,
  Eye,
  EyeOff,
  ArrowRight,
  Landmark,
  ShieldCheck,
  FileCheck2,
  Search,
} from 'lucide-react';
import Link from 'next/link';

function EscudoInstitucional({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="100" cy="100" r="94" stroke="url(#goldRing)" strokeWidth="2.5" opacity="0.9" />
      <circle cx="100" cy="100" r="88" stroke="url(#goldRing)" strokeWidth="1" strokeDasharray="3 3" opacity="0.55" />
      <path
        d="M60 60 L140 60 Q140 122 100 156 Q60 122 60 60 Z"
        fill="#0F172A"
        stroke="url(#goldRing)"
        strokeWidth="3"
      />
      <rect x="64" y="64" width="72" height="24" fill="#FCD116" opacity="0.92" />
      <rect x="64" y="88" width="72" height="20" fill="#003893" opacity="0.95" />
      <path d="M64 108 L136 108 Q128 134 100 150 Q72 134 64 108 Z" fill="#CE1126" opacity="0.9" />
      <defs>
        <linearGradient id="goldRing" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FCD116" />
          <stop offset="50%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export default function LoginPage() {
  const { login } = useAuth();
  const [nit, setNit] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      await login(email, password, nit);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Verifique su NIT, usuario y contraseña.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col bg-white text-slate-900 font-sans">
      {/* Cinta institucional tricolor superior */}
      <div className="h-1 w-full flex shrink-0">
        <div className="h-full w-1/2 bg-[#FCD116]" />
        <div className="h-full w-1/4 bg-[#003893]" />
        <div className="h-full w-1/4 bg-[#CE1126]" />
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {/* Panel Institucional Izquierdo (segundo en móvil para priorizar acceso inmediato) */}
        <section className="order-2 lg:order-1 lg:col-span-5 bg-[#0B1528] text-white p-6 sm:p-10 lg:p-14 flex flex-col justify-between">
          <div>
            <div className="hidden lg:flex items-center gap-4">
              <EscudoInstitucional className="w-16 h-16 shrink-0" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">
                  República de Colombia
                </p>
                <h2 className="text-xl font-bold text-white tracking-tight mt-0.5">
                  Secretaría de Cultura
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Control Patrimonial e Inventario Público
                </p>
              </div>
            </div>

            <div className="lg:mt-10 max-w-md">
              <h1 className="text-xl sm:text-3xl font-bold text-white leading-tight tracking-tight">
                Gestión integral de bienes públicos y patrimonio cultural
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-2.5 sm:mt-3 leading-relaxed">
                Plataforma oficial para el registro, asignación de custodia, préstamos temporales, bajas y emisión de certificados institucionales.
              </p>
            </div>

            <div className="mt-7 sm:mt-10 space-y-4 sm:space-y-5 max-w-md">
              <div className="flex items-start gap-3">
                <Landmark className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-white">Protección del Patrimonio Cultural</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Registro especializado de obras, piezas históricas y bienes culturales con ficha técnica dedicada.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <FileCheck2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-white">Actas y Certificados Verificables</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Emisión oficial de actas de traslado, préstamos con control de devolución y certificados de Paz y Salvo.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-white">Trazabilidad Institucional Permanente</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Historial completo de custodia por funcionario, sede territorial y vigencia fiscal.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>Secretaría de Cultura &bull; Vigencia 2026</span>
            <span className="font-mono text-[11px] text-slate-400">Acceso Autorizado</span>
          </div>
        </section>

        {/* Panel de Acceso Derecho (primero en móvil) */}
        <section className="order-1 lg:order-2 lg:col-span-7 bg-[#F8FAFC] p-5 sm:p-12 lg:p-16 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 lg:hidden">
              <EscudoInstitucional className="w-9 h-9 shrink-0" />
              <div>
                <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-amber-700">
                  República de Colombia
                </p>
                <p className="text-xs font-bold text-slate-900">Secretaría de Cultura</p>
              </div>
            </div>
            <span className="hidden lg:inline text-xs font-medium text-slate-500">
              Portal de Funcionarios Autorizados
            </span>
            <div className="flex items-center gap-3 sm:gap-4 text-xs font-medium">
              <Link
                href="/consultar"
                className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900 transition-colors"
              >
                <Search className="w-3.5 h-3.5 text-slate-500" />
                <span>Consultar Placa</span>
              </Link>
              <Link
                href="/validar-paz-y-salvo"
                className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900 transition-colors"
              >
                <QrCode className="w-3.5 h-3.5 text-amber-700" />
                <span>Validar Certificado</span>
              </Link>
            </div>
          </div>

          <div className="max-w-md w-full mx-auto my-auto py-8">
            <div className="mb-7">
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                Iniciar sesión
              </h2>
              <p className="text-sm text-slate-500 mt-1.5">
                Ingrese sus credenciales institucionales para acceder a la consola de inventario.
              </p>
            </div>

            {error && (
              <div className="mb-5 p-3.5 bg-rose-50 rounded-lg text-xs text-rose-900 flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-semibold">No se pudo iniciar sesión</strong>
                  <span className="text-rose-700">{error}</span>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  NIT o código de entidad <span className="font-normal text-slate-400">(opcional)</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Landmark className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    autoComplete="organization"
                    placeholder="Ej. 800123456-1"
                    value={nit}
                    onChange={(e) => setNit(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-white text-slate-900 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent placeholder:text-slate-400 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Usuario o correo institucional
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    autoComplete="username"
                    placeholder="admin o nombre@cultura.gov.co"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-3 bg-white text-slate-900 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent placeholder:text-slate-400 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Contraseña
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <KeyRound className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Ingrese su contraseña"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full pl-10 pr-11 py-3 bg-white text-slate-900 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent placeholder:text-slate-400 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Mostrar u ocultar contraseña"
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-[#0B1528] hover:bg-[#162744] disabled:opacity-60 text-white font-semibold text-sm py-3 px-4 rounded-lg shadow-sm transition-all flex items-center justify-center gap-2"
              >
                <span>{isLoading ? 'Verificando acceso...' : 'Ingresar al sistema'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          <footer className="pt-5 text-center text-xs text-slate-400 border-t border-slate-200/70">
            Secretaría de Cultura &bull; Área de Almacén e Inventarios Públicos
          </footer>
        </section>
      </div>
    </div>
  );
}
