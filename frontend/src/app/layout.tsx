import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/lib/auth-context';

export const metadata: Metadata = {
  title: 'Sistema de Gestión de Inventario y Patrimonio Cultural | Secretaría de Cultura',
  description: 'Sistema oficial de gestión, control fiscal, préstamos y trazabilidad de bienes públicos y patrimonio cultural.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-slate-50 antialiased text-slate-900">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
