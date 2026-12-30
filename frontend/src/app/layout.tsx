import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/lib/auth-context';

export const metadata: Metadata = {
  title: 'SICP | Control Patrimonial e Inventario — Secretaría de Cultura',
  description:
    'Sistema Institucional de Control Patrimonial: gestión, trazabilidad SHA-256 y custodia de bienes públicos y patrimonio cultural.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..700&family=JetBrains+Mono:wght@400;500;600;700&family=Manrope:wght@500;600;700&family=Syne:wght@500;600;700;800&display=swap"
        />
      </head>
      <body className="min-h-screen bg-[#000000] font-sans antialiased text-white selection:bg-[#0099FF]/30 selection:text-white">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
