'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Loader2, Landmark } from 'lucide-react';

export default function HomePage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading) {
      if (user) {
        router.replace('/dashboard');
      } else {
        router.replace('/login');
      }
    }
  }, [user, isLoading, router]);

  return (
    <main className="min-h-screen flex flex-col justify-between bg-[#F8FAFC] text-[#0F172A] font-sans">
      <header className="h-14 bg-white border-b border-[#E2E8F0] px-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-[#0B0D12] text-white flex items-center justify-center">
            <Landmark className="w-3.5 h-3.5" aria-hidden="true" />
          </div>
          <span className="font-display text-sm font-bold tracking-tight text-[#0F172A]">
            SICP &bull; Secretaría de Cultura
          </span>
        </div>
        <span className="font-mono text-[11px] text-[#64748B] bg-[#F1F5F9] px-2.5 py-1 rounded border border-[#E2E8F0]">
          VIGENCIA FISCAL 2027
        </span>
      </header>

      <div className="flex flex-col items-center justify-center gap-3.5 px-6 text-center">
        <div className="w-11 h-11 rounded-xl bg-white border border-[#E2E8F0] shadow-sm flex items-center justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-[#1D4ED8]" aria-hidden="true" />
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
          Inicializando consola patrimonial
        </h1>
        <p className="text-xs font-mono text-[#64748B]">
          Verificando sesión institucional y contexto multi-tenant...
        </p>
      </div>

      <footer className="bg-white border-t border-[#E2E8F0] px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#64748B]">
        <span>01 Radicación &rarr; 02 Placa QR &rarr; 03 Paz y Salvo</span>
        <span>SHA-256 VERIFICADO</span>
      </footer>
    </main>
  );
}
