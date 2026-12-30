'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { Bien } from '@/types/api';
import { Button } from '@/components/ui/Button';
import { EstadoBadge } from '@/components/ui/Badge';
import { TechnicalFlow } from '@/components/ui/TechnicalFlow';
import { formatMoney } from '@/lib/utils';
import {
  Package,
  Landmark,
  ClockAlert,
  FileCheck2,
  Plus,
  ArrowLeftRight,
  FileSpreadsheet,
  UploadCloud,
  ChevronRight,
  Loader2,
} from 'lucide-react';
import Link from 'next/link';

interface InventarioReporteRes {
  meta?: {
    totalRegistros?: number;
    resumenFinanciero?: { totalValorNetoLibros?: number };
  };
}

interface PatrimonioReporteRes {
  meta?: {
    totalPiezasPatrimoniales?: number;
    avaluoTotalPatrimonio?: number;
  };
}

interface SemaforoRes {
  resumen?: {
    totalActivos?: number;
    amarillo?: number;
    rojo?: number;
  };
}

interface BajasRes {
  meta?: { total?: number };
}

interface BienesListRes {
  data?: Bien[];
  meta?: { totalRegistros?: number; total?: number };
}

export default function DashboardPage() {
  const { user, empresa, hasRole } = useAuth();
  const [stats, setStats] = useState({
    totalBienes: 0,
    totalValor: 0,
    totalCulturales: 0,
    avaluoCultural: 0,
    prestamosActivos: 0,
    prestamosAlerta: 0,
    bajasPendientes: 0,
  });
  const [recentBienes, setRecentBienes] = useState<Bien[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadDashboardData() {
      setIsLoading(true);
      try {
        const isCuentadante = user?.rol === 'CUENTADANTE';

        const [invRes, cultRes, semRes, bajasRes, bienesRes] = await Promise.allSettled([
          !isCuentadante
            ? api.get<InventarioReporteRes>('/reportes/inventario-general?formato=json')
            : Promise.resolve(null),
          !isCuentadante
            ? api.get<PatrimonioReporteRes>('/reportes/patrimonio-cultural?formato=json')
            : Promise.resolve(null),
          !isCuentadante
            ? api.get<SemaforoRes>('/movimientos/prestamos/semaforo')
            : Promise.resolve(null),
          !isCuentadante
            ? api.get<BajasRes>('/bajas/pendientes')
            : Promise.resolve(null),
          isCuentadante
            ? api.get<BienesListRes>('/bienes/mis-bienes?limit=7')
            : api.get<BienesListRes>('/bienes?limit=7'),
        ]);

        const inv = invRes.status === 'fulfilled' ? invRes.value : null;
        const cult = cultRes.status === 'fulfilled' ? cultRes.value : null;
        const sem = semRes.status === 'fulfilled' ? semRes.value : null;
        const bajas = bajasRes.status === 'fulfilled' ? bajasRes.value : null;
        const bienes = bienesRes.status === 'fulfilled' ? bienesRes.value : null;

        if (isCuentadante) {
          const list = bienes?.data || [];
          const totalVal = list.reduce((acc, b) => acc + Number(b.valorAdquisicion || 0), 0);
          setStats({
            totalBienes: bienes?.meta?.totalRegistros || list.length,
            totalValor: totalVal,
            totalCulturales: 0,
            avaluoCultural: 0,
            prestamosActivos: 0,
            prestamosAlerta: 0,
            bajasPendientes: 0,
          });
        } else {
          setStats({
            totalBienes: inv?.meta?.totalRegistros || bienes?.meta?.totalRegistros || 0,
            totalValor: inv?.meta?.resumenFinanciero?.totalValorNetoLibros || 0,
            totalCulturales: cult?.meta?.totalPiezasPatrimoniales || 0,
            avaluoCultural: cult?.meta?.avaluoTotalPatrimonio || 0,
            prestamosActivos: sem?.resumen?.totalActivos || 0,
            prestamosAlerta: (sem?.resumen?.amarillo || 0) + (sem?.resumen?.rojo || 0),
            bajasPendientes: bajas?.meta?.total || 0,
          });
        }

        setRecentBienes(bienes?.data || []);
      } catch (err) {
        console.error('Error cargando métricas del dashboard:', err);
      } finally {
        setIsLoading(false);
      }
    }

    loadDashboardData();
  }, [user]);

  return (
    <div className="space-y-6">
      {/* Encabezado Editorial sobre Canvas #000000 */}
      <section className="surface-1 rounded-[20px] p-5 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-[11px] uppercase font-medium text-[#999999] tracking-[0.04em]">
                {empresa?.razonSocial || 'Secretaría de Cultura'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#1F1F1F] text-[11px] font-mono text-[#4ADE80]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" aria-hidden="true" />
                AUDITORÍA ACTIVA
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-4xl font-bold text-white tracking-[-0.04em] leading-[1.02]">
              Dashboard Patrimonial y Custodia
            </h1>
            <p className="text-[14px] text-[#999999] truncate">
              <strong className="text-white font-medium">{user?.nombreCompleto}</strong> &bull;{' '}
              {user?.cargo || 'Funcionario de Control'} &bull;{' '}
              <span className="font-mono text-white">{user?.rol}</span>
            </p>
          </div>

          {hasRole('ALMACENISTA', 'SUPER_ADMIN') && (
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link href="/dashboard/bienes/nuevo">
                <Button variant="primary" size="md" icon={<Plus className="w-4 h-4" aria-hidden="true" />}>
                  Registrar Activo
                </Button>
              </Link>
              <Link href="/dashboard/movimientos">
                <Button variant="translucent" size="md" icon={<ArrowLeftRight className="w-4 h-4" aria-hidden="true" />}>
                  Traslado Masivo
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Enlaces técnicos en #0099FF */}
        <div className="mt-5 pt-4 border-t border-white/[0.12] flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px]">
          <Link
            href="/dashboard/bienes"
            className="inline-flex items-center gap-1.5 font-medium text-[#0099FF] hover:underline underline-offset-4"
          >
            <Package className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Catálogo de Inventario</span>
          </Link>
          <Link
            href="/dashboard/reportes"
            className="inline-flex items-center gap-1.5 font-medium text-[#0099FF] hover:underline underline-offset-4"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Balances Excel</span>
          </Link>
          {hasRole('ALMACENISTA', 'SUPER_ADMIN') && (
            <Link
              href="/dashboard/migracion"
              className="inline-flex items-center gap-1.5 font-medium text-[#0099FF] hover:underline underline-offset-4"
            >
              <UploadCloud className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Carga Masiva por Lotes</span>
            </Link>
          )}
        </div>
      </section>

      {/* Indicadores de flujo técnico reales (01 -> 02 -> 03) */}
      <TechnicalFlow
        steps={[
          {
            code: '01',
            title: 'Radicación e Ingreso',
            subtitle: 'Alta normativa devolutivo, consumo o cultural',
            href: hasRole('ALMACENISTA', 'SUPER_ADMIN') ? '/dashboard/bienes/nuevo' : '/dashboard/bienes',
          },
          {
            code: '02',
            title: 'Placa QR y Custodia Cuentadante',
            subtitle: 'Etiquetado SEC-CULT y actas de custodia',
            href: '/dashboard/movimientos',
          },
          {
            code: '03',
            title: 'Auditoría y Paz y Salvo',
            subtitle: 'Verificación inmutable y certificado SHA-256',
            href: '/dashboard/paz-y-salvo',
          },
        ]}
      />

      {/* Grid de 4 Métricas: máximo 2 gradient-spotlight-card (#6A4CF5->#D44DF0 y #FF7A3D->#FF5577) + 2 tarjetas surface */}
      <section aria-label="Resumen patrimonial" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: surface-1 (#141414) */}
        <article className="surface-1 rounded-[20px] p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono font-medium text-[#999999] uppercase tracking-[0.04em]">
              INVENTARIO ACTIVO
            </span>
            <Package className="w-4 h-4 text-[#999999]" aria-hidden="true" />
          </div>
          <div>
            <p className="font-mono text-2xl font-bold text-white tracking-[-0.03em] truncate">
              {isLoading ? '...' : formatMoney(stats.totalValor)}
            </p>
            <p className="text-[13px] text-[#999999] mt-1 font-mono">
              {isLoading ? 'Consultando...' : `${stats.totalBienes} bienes inventariados`}
            </p>
          </div>
        </article>

        {/* Card 2: Spotlight #1 Violeta -> Magenta (rounded-[30px] + scrim WCAG >= 4.5:1) */}
        <article className="gradient-spotlight-violet relative overflow-hidden p-6 flex flex-col justify-between gap-4">
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#000000]/85 via-[#000000]/55 to-[#000000]/20 pointer-events-none"
            aria-hidden="true"
          />
          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono font-medium text-white uppercase tracking-[0.04em]">
              PATRIMONIO CULTURAL
            </span>
            <Landmark className="w-4 h-4 text-white" aria-hidden="true" />
          </div>
          <div className="relative z-10">
            <p className="font-mono text-2xl font-bold text-white tracking-[-0.03em] truncate">
              {isLoading ? '...' : `${stats.totalCulturales} Piezas`}
            </p>
            <p className="text-[13px] text-white/95 mt-1 font-mono truncate">
              {isLoading ? 'Consultando...' : `Avalúo: ${formatMoney(stats.avaluoCultural)}`}
            </p>
          </div>
        </article>

        {/* Card 3: Spotlight #2 Naranja -> Coral (rounded-[30px] + scrim WCAG >= 4.5:1) */}
        <article className="gradient-spotlight-orange relative overflow-hidden p-6 flex flex-col justify-between gap-4">
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#000000]/85 via-[#000000]/55 to-[#000000]/25 pointer-events-none"
            aria-hidden="true"
          />
          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono font-medium text-white uppercase tracking-[0.04em]">
              PRÉSTAMOS A EVENTOS
            </span>
            <ClockAlert className="w-4 h-4 text-white" aria-hidden="true" />
          </div>
          <div className="relative z-10">
            <p className="font-mono text-2xl font-bold text-white tracking-[-0.03em] truncate">
              {isLoading ? '...' : `${stats.prestamosActivos} Activos`}
            </p>
            <p className="text-[13px] text-white/95 mt-1">
              {stats.prestamosAlerta > 0
                ? `${stats.prestamosAlerta} en alerta preventiva`
                : 'Todos dentro del plazo'}
            </p>
          </div>
        </article>

        {/* Card 4: surface-2 (#1F1F1F) */}
        <article className="surface-2 rounded-[20px] p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono font-medium text-[#999999] uppercase tracking-[0.04em]">
              COMITÉ DE BAJAS
            </span>
            <FileCheck2 className="w-4 h-4 text-[#999999]" aria-hidden="true" />
          </div>
          <div>
            <p className="font-mono text-2xl font-bold text-white tracking-[-0.03em] truncate">
              {isLoading ? '...' : `${stats.bajasPendientes} Solicitudes`}
            </p>
            <p className="text-[13px] text-[#999999] mt-1">
              En proceso de dictamen
            </p>
          </div>
        </article>
      </section>

      {/* Tabla de Últimos Activos Incorporados */}
      <section className="surface-1 rounded-[20px] overflow-hidden">
        <div className="px-6 py-5 border-b border-white/[0.12] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-white tracking-[-0.03em]">
              Últimos Activos Incorporados
            </h2>
            <p className="text-[13px] text-[#999999] mt-0.5">
              Bienes incorporados recientemente al inventario institucional
            </p>
          </div>
          <Link
            href="/dashboard/bienes"
            className="text-[13px] font-medium text-[#0099FF] hover:underline underline-offset-4 inline-flex items-center gap-1 self-start sm:self-auto"
          >
            <span>Ver Catálogo Completo</span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-[#999999] flex flex-col items-center gap-2.5">
            <Loader2 className="w-6 h-6 animate-spin text-[#0099FF]" aria-hidden="true" />
            <p className="text-xs font-mono">Consultando catálogo de bienes...</p>
          </div>
        ) : recentBienes.length === 0 ? (
          <div className="p-12 text-center text-[#999999] text-sm">
            No hay bienes registrados en el sistema.
          </div>
        ) : (
          <>
            {/* Vista móvil */}
            <div className="md:hidden divide-y divide-white/[0.12]">
              {recentBienes.map((bien) => (
                <Link
                  key={bien.id}
                  href={`/dashboard/bienes/detalle?id=${bien.id}`}
                  className="block p-4 hover:bg-[#1F1F1F] transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="font-mono text-xs font-semibold text-white">
                        {bien.placaInventario}
                      </span>
                      <p className="text-sm font-medium text-white truncate mt-0.5">
                        {bien.nombre}
                      </p>
                      <p className="text-xs text-[#999999] mt-0.5 truncate">
                        {bien.sedeActual?.nombre || 'Bodega Central'} &bull; {bien.categoria?.nombre}
                      </p>
                    </div>
                    <EstadoBadge estado={bien.estadoOperativo} />
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-white">
                      {formatMoney(bien.valorAdquisicion)}
                    </span>
                    <span className="text-[#0099FF] font-medium">Ver Ficha &rarr;</span>
                  </div>
                </Link>
              ))}
            </div>

            {/* Tabla accesible de escritorio */}
            <div
              tabIndex={0}
              role="region"
              aria-label="Últimos activos incorporados"
              className="hidden md:block overflow-x-auto"
            >
              <table className="w-full text-left text-[13px] border-collapse">
                <caption className="visually-hidden">
                  Últimos activos incorporados al inventario institucional
                </caption>
                <thead className="bg-[#000000]/60 text-[#999999] font-mono text-[11px] uppercase border-b border-white/[0.12]">
                  <tr>
                    <th scope="col" className="px-5 py-3.5 font-medium">Placa Institucional</th>
                    <th scope="col" className="px-5 py-3.5 font-medium">Descripción del Activo</th>
                    <th scope="col" className="px-5 py-3.5 font-medium">Sede Asignada</th>
                    <th scope="col" className="px-5 py-3.5 font-medium">Estado</th>
                    <th scope="col" className="px-5 py-3.5 font-medium text-right">Valor Adquisición</th>
                    <th scope="col" className="px-5 py-3.5 font-medium text-center">Expediente</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.12]">
                  {recentBienes.map((bien) => (
                    <tr key={bien.id} className="hover:bg-[#1F1F1F]/70 transition-colors">
                      <th scope="row" className="px-5 py-3.5 font-mono font-semibold text-white text-xs whitespace-nowrap">
                        {bien.placaInventario}
                      </th>
                      <td className="px-5 py-3.5 font-medium text-white max-w-[240px] truncate">
                        {bien.nombre}
                        <span className="block text-[11px] text-[#999999] font-normal">
                          {bien.categoria?.nombre} &bull; {bien.categoria?.tipoBien}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-[#999999]">
                        {bien.sedeActual?.nombre || 'Bodega Central'}
                      </td>
                      <td className="px-5 py-3.5">
                        <EstadoBadge estado={bien.estadoOperativo} />
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-white font-medium whitespace-nowrap">
                        {formatMoney(bien.valorAdquisicion)}
                      </td>
                      <td className="px-5 py-3.5 text-center whitespace-nowrap">
                        <Link
                          href={`/dashboard/bienes/detalle?id=${bien.id}`}
                          className="font-medium text-[#0099FF] hover:underline underline-offset-4"
                        >
                          Ver Ficha &rarr;
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
