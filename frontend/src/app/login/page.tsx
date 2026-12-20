'use client';

import React, { useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/Button';
import {
  ShieldAlert,
  KeyRound,
  Mail,
  Lock,
  QrCode,
  Eye,
  EyeOff,
  UserCheck,
  BookOpen,
  Shield,
  Landmark,
  ArrowRight,
} from 'lucide-react';
import Link from 'next/link';

// Componente Heráldico del Escudo de la República de Colombia
function EscudoColombia({ className = 'w-20 h-20' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 200"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Resplandor y Anillo Dorado Notarial */}
      <circle cx="100" cy="100" r="96" stroke="url(#goldGradient)" strokeWidth="2.5" opacity="0.85" />
      <circle cx="100" cy="100" r="91" stroke="url(#goldGradient)" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />

      {/* Cóndor Andino con Alas Desplegadas */}
      <path
        d="M100 25 C115 15, 140 18, 155 35 C140 38, 125 40, 115 48 C120 44, 135 44, 145 52 C130 55, 118 60, 108 68 C105 60, 103 52, 100 45 C97 52, 95 60, 92 68 C82 60, 70 55, 55 52 C65 44, 80 44, 85 48 C75 40, 60 38, 45 35 C60 18, 85 15, 100 25 Z"
        fill="url(#condorGold)"
      />
      {/* Cabeza del Cóndor */}
      <circle cx="100" cy="30" r="6" fill="#FCD116" />
      <path d="M100 27 L105 29 L100 31 Z" fill="#CE1126" />

      {/* Corona de Laureles en el pico */}
      <path
        d="M86 36 C92 32, 108 32, 114 36"
        stroke="#10B981"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Cinta con Lema Oficial: LIBERTAD Y ORDEN */}
      <path
        d="M50 48 Q100 62 150 48 Q135 58 100 58 Q65 58 50 48 Z"
        fill="#FCD116"
        stroke="#B45309"
        strokeWidth="0.8"
      />
      <text
        x="100"
        y="55"
        textAnchor="middle"
        fontSize="6.5"
        fontWeight="900"
        fontFamily="Georgia, serif"
        fill="#0F172A"
        letterSpacing="1.2"
      >
        LIBERTAD Y ORDEN
      </text>

      {/* Escudo Suizo Central */}
      <g filter="url(#shieldShadow)">
        <path
          d="M60 65 L140 65 Q140 120 100 155 Q60 120 60 65 Z"
          fill="#FFFFFF"
          stroke="url(#goldGradient)"
          strokeWidth="3"
        />
        <clipPath id="shieldClip">
          <path d="M60 65 L140 65 Q140 120 100 155 Q60 120 60 65 Z" />
        </clipPath>

        <g clipPath="url(#shieldClip)">
          {/* Franja Superior: Azul Marino con Granada y Cornucopias */}
          <rect x="55" y="65" width="90" height="30" fill="#003893" />
          <circle cx="100" cy="80" r="5" fill="#FCD116" />
          <path d="M100 73 L102 76 L98 76 Z" fill="#CE1126" />
          <path d="M78 82 Q85 75 92 80" stroke="#FCD116" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M122 82 Q115 75 108 80" stroke="#FCD116" strokeWidth="2.5" strokeLinecap="round" />

          {/* Franja Central: Platino con Gorro Frigio de la Libertad */}
          <rect x="55" y="95" width="90" height="25" fill="#F8FAFC" />
          <line x1="100" y1="96" x2="100" y2="118" stroke="#64748B" strokeWidth="1.5" />
          <path d="M96 102 C96 98, 104 98, 104 102 C104 105, 102 107, 100 107 C98 107, 96 105, 96 102 Z" fill="#CE1126" />

          {/* Franja Inferior: Azul Marino con el Istmo de Panamá y Navíos */}
          <rect x="55" y="120" width="90" height="40" fill="#002868" />
          <path d="M55 133 Q100 125 145 133" stroke="#FCD116" strokeWidth="3" />
          <path d="M78 128 L84 128 L81 123 Z" fill="#FFFFFF" />
          <path d="M116 128 L122 128 L119 123 Z" fill="#FFFFFF" />
        </g>
      </g>

      {/* Banderas Nacionales Laterales Dobladas */}
      <path d="M42 75 L60 85 L58 115 L40 100 Z" fill="#FCD116" opacity="0.9" />
      <path d="M40 100 L58 115 L56 125 L38 110 Z" fill="#003893" opacity="0.9" />
      <path d="M38 110 L56 125 L55 135 L37 120 Z" fill="#CE1126" opacity="0.9" />

      <path d="M158 75 L140 85 L142 115 L160 100 Z" fill="#FCD116" opacity="0.9" />
      <path d="M160 100 L142 115 L144 125 L162 110 Z" fill="#003893" opacity="0.9" />
      <path d="M162 110 L144 125 L145 135 L163 120 Z" fill="#CE1126" opacity="0.9" />

      <defs>
        <linearGradient id="goldGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FCD116" />
          <stop offset="50%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id="condorGold" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="60%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <filter id="shieldShadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="3" stdDeviation="3" floodOpacity="0.4" />
        </filter>
      </defs>
    </svg>
  );
}

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      await login(email, password);
    } catch (err: any) {
      setError(err?.message || 'Credenciales incorrectas o usuario inhabilitado.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickLogin = (quickEmail: string, quickPass: string, profileKey: string) => {
    setEmail(quickEmail);
    setPassword(quickPass);
    setSelectedProfile(profileKey);
    setError(null);
  };

  return (
    <div className="min-h-screen w-full flex flex-col justify-between bg-white text-slate-900 select-none font-sans">
      {/* Cinta Tricolor Republicana (Acento Tricolor de 3.5px en todo el ancho) */}
      <div className="h-[3.5px] w-full flex shrink-0">
        <div className="h-full w-1/2 bg-[#FCD116]" />
        <div className="h-full w-1/4 bg-[#003893]" />
        <div className="h-full w-1/4 bg-[#CE1126]" />
      </div>

      {/* DISEÑO FLUIDO SIN CONTENEDORES RÍGIDOS (Pantalla Completa Dividida - Cero Bordes) */}
      <div className="flex-1 flex flex-col lg:flex-row w-full">
        
        {/* PABELLÓN IZQUIERDO: FONDO NOBLE ESTÁTICO (Cero Cajas, Tipografía Clásica Serif) */}
        <div className="w-full lg:w-1/2 bg-[#0B1528] text-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between relative overflow-hidden">
          {/* Filigrana heráldica de fondo */}
          <div className="absolute -right-20 -bottom-20 w-96 h-96 opacity-[0.04] pointer-events-none">
            <EscudoColombia className="w-full h-full" />
          </div>

          {/* Encabezado Izquierdo */}
          <div className="relative z-10">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-20 h-20 shrink-0 flex items-center justify-center">
                <EscudoColombia className="w-full h-full drop-shadow-2xl" />
              </div>
              <div>
                <span className="font-serif italic text-amber-400 text-sm tracking-wide block">
                  República de Colombia
                </span>
                <h2 className="font-serif text-2xl font-bold text-white tracking-normal mt-0.5">
                  Secretaría de Cultura
                </h2>
                <span className="text-xs text-slate-400 font-light tracking-wider uppercase block mt-1">
                  Gestión y Control de Patrimonio Público
                </span>
              </div>
            </div>

            {/* Título Monumental en Tipografía Serif */}
            <div className="mt-8 max-w-lg">
              <h1 className="font-serif text-3xl sm:text-4xl text-slate-100 font-normal leading-tight tracking-tight">
                Sistema Integrado de Control Patrimonial y Fiscal
              </h1>
              <p className="font-sans text-sm text-slate-300 font-light mt-4 leading-relaxed">
                Plataforma ministerial para la custodia de activos públicos, emisión notarial de actas con firma criptográfica y preservación del acervo cultural de la Nación.
              </p>
            </div>

            {/* Pilares Institucionales (Sin cajas con bordes, presentación limpia) */}
            <div className="mt-10 space-y-5 max-w-md">
              <div className="flex items-start gap-3.5">
                <span className="w-2 h-2 rounded-full bg-amber-400 mt-2 shrink-0" />
                <div>
                  <h4 className="font-serif text-base text-slate-100 font-medium">
                    Seguridad Notarial Criptográfica
                  </h4>
                  <p className="text-xs text-slate-400 font-light leading-relaxed mt-0.5">
                    Movimientos, bajas y expedientes de paz y salvo certificados mediante hash SHA-256 inmutable.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <span className="w-2 h-2 rounded-full bg-[#FCD116] mt-2 shrink-0" />
                <div>
                  <h4 className="font-serif text-base text-slate-100 font-medium">
                    Régimen Especial de Acervo Cultural
                  </h4>
                  <p className="text-xs text-slate-400 font-light leading-relaxed mt-0.5">
                    Ficha cultural para obras de arte y bienes patrimoniales, legalmente exentos de depreciación contable.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 mt-2 shrink-0" />
                <div>
                  <h4 className="font-serif text-base text-slate-100 font-medium">
                    Trazabilidad Total y Auditoría Forense
                  </h4>
                  <p className="text-xs text-slate-400 font-light leading-relaxed mt-0.5">
                    Principio inquebrantable de cero borrado físico con Kardex inalterable de cada activo público.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Pie Izquierdo */}
          <div className="relative z-10 pt-10 flex items-center justify-between text-xs text-slate-400 font-light border-t border-slate-800/60">
            <span className="font-serif italic text-slate-300">
              Vigencia Fiscal 2026 &bull; República de Colombia
            </span>
            <span className="font-mono text-[11px] text-slate-500">
              Cifrado Oficial TLS 1.3
            </span>
          </div>
        </div>

        {/* PABELLÓN DERECHO: CONSOLA DE ACCESO LUMINOSA (Completamente Desprovista de Cajas y Bordes Rígidos) */}
        <div className="w-full lg:w-1/2 bg-[#FAFBFC] p-8 sm:p-12 lg:p-16 flex flex-col justify-between">
          
          {/* Barra Superior con Enlace Notarial */}
          <div className="flex items-center justify-between pb-6">
            <span className="font-serif text-xs italic text-slate-500">
              Portal Oficial de Acceso Funcionario
            </span>
            <Link
              href="/validar-paz-y-salvo/demo"
              className="inline-flex items-center gap-1.5 text-xs text-slate-600 hover:text-slate-900 transition-colors"
            >
              <QrCode className="w-4 h-4 text-amber-700" />
              <span className="font-medium underline underline-offset-4">Verificación Notarial QR</span>
            </Link>
          </div>

          {/* Formulario Principal (Sin contenedor cerrado, fluye naturalmente) */}
          <div className="max-w-md w-full mx-auto my-auto py-6">
            <div className="mb-8">
              <h2 className="font-serif text-3xl font-normal text-slate-900 tracking-tight">
                Acceso a la Custodia Pública
              </h2>
              <p className="text-sm text-slate-500 font-light mt-1.5">
                Ingrese las credenciales asignadas para fiscalizar y administrar los activos de la entidad.
              </p>
            </div>

            {/* Alerta de Error si aplica */}
            {error && (
              <div className="mb-6 p-4 bg-rose-50/80 rounded-xl text-xs text-rose-900 flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-semibold">Credenciales Inválidas</strong>
                  <span className="text-rose-700">{error}</span>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Campo Correo Institucional (Diseño fluido sin bordes duros) */}
              <div>
                <label className="block text-xs font-medium text-slate-700 tracking-wide mb-1.5">
                  Correo Electrónico Institucional
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    placeholder="funcionario@cultura.gov.co"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-3 bg-white text-slate-900 text-sm rounded-xl border border-slate-200/80 shadow-xs focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent placeholder:text-slate-400 transition-all"
                  />
                </div>
              </div>

              {/* Campo Contraseña de Acceso */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-slate-700 tracking-wide">
                    Contraseña de Acceso
                  </label>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <KeyRound className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full pl-10 pr-11 py-3 bg-white text-slate-900 text-sm rounded-xl border border-slate-200/80 shadow-xs focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent placeholder:text-slate-400 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Botón Principal de Acceso Notarial */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-[#0B1528] hover:bg-[#162744] text-white font-medium text-sm py-3.5 px-4 rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 group mt-2"
              >
                <span>{isLoading ? 'Comprobando Credenciales...' : 'Ingresar al Sistema Notarial'}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </form>

            {/* SECCIÓN DE CREDENCIALES RÁPIDAS (Presentación limpia sin cajas con bordes) */}
            <div className="mt-10 pt-8 border-t border-slate-200/60">
              <p className="font-serif italic text-xs text-slate-500 mb-3.5">
                Perfiles oficiales preconfigurados para demostración:
              </p>
              
              <div className="grid grid-cols-2 gap-2.5">
                {/* 1. Almacenista */}
                <button
                  type="button"
                  onClick={() => handleQuickLogin('almacen@cultura.gov.co', 'AlmacenCultura2026!', 'almacen')}
                  className={`p-3 rounded-xl text-left transition-all ${
                    selectedProfile === 'almacen'
                      ? 'bg-blue-50 ring-2 ring-blue-600'
                      : 'bg-white hover:bg-slate-100/70 shadow-2xs'
                  }`}
                >
                  <span className="font-serif text-sm font-semibold text-slate-900 block truncate">
                    Carlos Restrepo
                  </span>
                  <span className="text-[11px] text-blue-700 font-medium block mt-0.5">
                    Almacenista General
                  </span>
                  <span className="text-[10px] text-slate-500 block truncate mt-0.5 font-light">
                    Operación de activos y actas
                  </span>
                </button>

                {/* 2. Cuentadante */}
                <button
                  type="button"
                  onClick={() => handleQuickLogin('docente@cultura.gov.co', 'DocenteCultura2026!', 'docente')}
                  className={`p-3 rounded-xl text-left transition-all ${
                    selectedProfile === 'docente'
                      ? 'bg-emerald-50 ring-2 ring-emerald-600'
                      : 'bg-white hover:bg-slate-100/70 shadow-2xs'
                  }`}
                >
                  <span className="font-serif text-sm font-semibold text-slate-900 block truncate">
                    Mtro. Jorge Gómez
                  </span>
                  <span className="text-[11px] text-emerald-700 font-medium block mt-0.5">
                    Docente Cuentadante
                  </span>
                  <span className="text-[10px] text-slate-500 block truncate mt-0.5 font-light">
                    Custodia y paz y salvo
                  </span>
                </button>

                {/* 3. Auditor */}
                <button
                  type="button"
                  onClick={() => handleQuickLogin('auditor@cultura.gov.co', 'AuditorCultura2026!', 'auditor')}
                  className={`p-3 rounded-xl text-left transition-all ${
                    selectedProfile === 'auditor'
                      ? 'bg-purple-50 ring-2 ring-purple-600'
                      : 'bg-white hover:bg-slate-100/70 shadow-2xs'
                  }`}
                >
                  <span className="font-serif text-sm font-semibold text-slate-900 block truncate">
                    Dra. María López
                  </span>
                  <span className="text-[11px] text-purple-700 font-medium block mt-0.5">
                    Auditora de Control
                  </span>
                  <span className="text-[10px] text-slate-500 block truncate mt-0.5 font-light">
                    Kardex y fiscalización
                  </span>
                </button>

                {/* 4. Super Admin */}
                <button
                  type="button"
                  onClick={() => handleQuickLogin('admin@cultura.gov.co', 'AdminCultura2026!', 'admin')}
                  className={`p-3 rounded-xl text-left transition-all ${
                    selectedProfile === 'admin'
                      ? 'bg-amber-50 ring-2 ring-amber-600'
                      : 'bg-white hover:bg-slate-100/70 shadow-2xs'
                  }`}
                >
                  <span className="font-serif text-sm font-semibold text-slate-900 block truncate">
                    Líder TIC Cultura
                  </span>
                  <span className="text-[11px] text-amber-800 font-medium block mt-0.5">
                    Super Administrador
                  </span>
                  <span className="text-[10px] text-slate-500 block truncate mt-0.5 font-light">
                    Gobernanza y catálogo
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Pie Derecho Notarial */}
          <div className="pt-6 text-center text-xs text-slate-400 font-light border-t border-slate-200/60">
            <p>
              Secretaría de Cultura &bull; República de Colombia &bull; Área de Almacén e Inventarios Públicos &bull; Vigencia Fiscal 2026
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}
