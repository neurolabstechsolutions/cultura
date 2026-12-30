'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Loader2 } from 'lucide-react';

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
    <main className="min-h-screen flex flex-col justify-between bg-[#000000] text-white font-sans">
      <header className="h-14 border-b border-white/[0.12] px-6 flex items-center justify-between">
        <span className="font-display text-sm font-bold tracking-[-0.035em] text-white">
          SICP &bull; SECRETARÍA DE CULTURA
        </span>
        <span className="font-mono text-[11px] text-[#999999]">
          VIGENCIA FISCAL 2026
        </span>
      </header>

      <div className="flex flex-col items-center justify-center gap-4 px-6 text-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#0099FF]" aria-hidden="true" />
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.04em] text-white">
          Inicializando consola patrimonial
        </h1>
        <p className="text-xs font-mono text-[#999999]">
          Verificando sesión institucional y contexto multi-tenant...
        </p>
      </div>

      <footer className="border-t border-white/[0.12] px-6 py-4 flex items-center justify-between text-[11px] font-mono text-[#999999]">
        <span>01 Radicación &rarr; 02 Placa QR &rarr; 03 Paz y Salvo</span>
        <span>SHA-256 VERIFICADO</span>
      </footer>
    </main>
  );
}
