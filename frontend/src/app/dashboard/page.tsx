'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { Bien } from '@/types/api';
import { Button } from '@/components/ui/Button';
import { EstadoBadge } from '@/components/ui/Badge';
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
    <div className="space-y-5">
      {/* Encabezado Ejecutivo Único */}
      <div className="bg-white rounded-lg border border-slate-200/80 p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                {empresa?.razonSocial || 'Secretaría de Cultura'}
              </span>
              <span className="text-slate-300">&bull;</span>
              <span className="text-[10px] font-mono font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                AUDITORÍA ACTIVA
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight mt-1">
              Panel de Control y Custodia de Activos
            </h1>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              <strong className="text-slate-700">{user?.nombreCompleto}</strong> &bull; {user?.cargo || 'Funcionario de Control'} ({user?.rol})
            </p>
          </div>

          {hasRole('ALMACENISTA', 'SUPER_ADMIN') && (
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0">
              <Link href="/dashboard/bienes/nuevo" className="w-full sm:w-auto">
                <Button size="sm" className="w-full sm:w-auto bg-[#0B1528] hover:bg-[#162744] text-white font-medium text-xs h-9">
                  <Plus className="w-3.5 h-3.5 mr-1.5" />
                  Registrar Activo
                </Button>
              </Link>
              <Link href="/dashboard/movimientos" className="w-full sm:w-auto">
                <Button size="sm" variant="outline" className="w-full sm:w-auto border-slate-300 text-slate-700 hover:bg-slate-100 text-xs h-9">
                  <ArrowLeftRight className="w-3.5 h-3.5 mr-1.5" />
                  Traslado Masivo
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Cinta compacta de accesos operativos sin tarjetas separadas */}
        <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
          <Link
            href="/dashboard/bienes"
            className="inline-flex items-center gap-1.5 font-semibold text-slate-700 hover:text-slate-900 transition-colors"
          >
            <Package className="w-3.5 h-3.5 text-slate-500" />
            <span>Catálogo de Inventario</span>
          </Link>
          <Link
            href="/dashboard/reportes"
            className="inline-flex items-center gap-1.5 font-semibold text-slate-700 hover:text-slate-900 transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
            <span>Reportes Excel</span>
          </Link>
          {hasRole('ALMACENISTA', 'SUPER_ADMIN') && (
            <Link
              href="/dashboard/migracion"
              className="inline-flex items-center gap-1.5 font-semibold text-slate-700 hover:text-slate-900 transition-colors"
            >
              <UploadCloud className="w-3.5 h-3.5 text-slate-500" />
              <span>Carga Masiva</span>
            </Link>
          )}
        </div>
      </div>

      {/* Cinta Unificada de 4 Métricas (Sin tarjetas sueltas) */}
      <div className="bg-white rounded-lg border border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80">
        <div className="p-4 flex items-center justify-between gap-3">
          <div className="border-l-2 border-slate-800 pl-3 min-w-0">
            <p className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
              INVENTARIO ACTIVO
            </p>
            <h3 className="text-lg sm:text-xl font-bold font-mono text-slate-900 mt-1 truncate">
              {isLoading ? '...' : formatMoney(stats.totalValor)}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">
              {isLoading ? 'Consultando...' : `${stats.totalBienes} bienes inventariados`}
            </p>
          </div>
          <Package className="w-5 h-5 text-slate-400 shrink-0" />
        </div>

        <div className="p-4 flex items-center justify-between gap-3">
          <div className="border-l-2 border-amber-600 pl-3 min-w-0">
            <p className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
              PATRIMONIO CULTURAL
            </p>
            <h3 className="text-lg sm:text-xl font-bold font-mono text-slate-900 mt-1 truncate">
              {isLoading ? '...' : `${stats.totalCulturales} Piezas`}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 font-medium truncate">
              {isLoading ? 'Consultando...' : `Avalúo: ${formatMoney(stats.avaluoCultural)}`}
            </p>
          </div>
          <Landmark className="w-5 h-5 text-amber-600 shrink-0" />
        </div>

        <div className="p-4 flex items-center justify-between gap-3">
          <div className="border-l-2 border-slate-500 pl-3 min-w-0">
            <p className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
              PRÉSTAMOS A EVENTOS
            </p>
            <h3 className="text-lg sm:text-xl font-bold font-mono text-slate-900 mt-1 truncate">
              {isLoading ? '...' : `${stats.prestamosActivos} Activos`}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">
              {stats.prestamosAlerta > 0 ? (
                <span className="text-amber-700 font-semibold">{stats.prestamosAlerta} en alerta</span>
              ) : (
                'Todos dentro del plazo'
              )}
            </p>
          </div>
          <ClockAlert className="w-5 h-5 text-slate-400 shrink-0" />
        </div>

        <div className="p-4 flex items-center justify-between gap-3">
          <div className="border-l-2 border-slate-400 pl-3 min-w-0">
            <p className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
              COMITÉ DE BAJAS
            </p>
            <h3 className="text-lg sm:text-xl font-bold font-mono text-slate-900 mt-1 truncate">
              {isLoading ? '...' : `${stats.bajasPendientes} Solicitudes`}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">
              En proceso de dictamen
            </p>
          </div>
          <FileCheck2 className="w-5 h-5 text-slate-400 shrink-0" />
        </div>
      </div>

      {/* Libro de Últimos Activos Incorporados (Adaptado PC + Móvil) */}
      <div className="bg-white border border-slate-200/80 rounded-lg overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Últimos Activos Incorporados
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Bienes dados de alta recientemente en el inventario institucional
            </p>
          </div>
          <Link
            href="/dashboard/bienes"
            className="text-xs font-semibold text-slate-700 hover:text-slate-900 inline-flex items-center gap-1 group self-start sm:self-auto"
          >
            <span>Ver Catálogo Completo</span>
            <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-slate-400 flex flex-col items-center gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-slate-700" />
            <p className="text-xs font-medium">Consultando catálogo de bienes...</p>
          </div>
        ) : recentBienes.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            No hay bienes registrados en el sistema.
          </div>
        ) : (
          <>
            {/* Vista optimizada para teléfonos */}
            <div className="md:hidden divide-y divide-slate-100">
              {recentBienes.map((bien) => (
                <Link
                  key={bien.id}
                  href={`/dashboard/bienes/detalle?id=${bien.id}`}
                  className="block p-4 hover:bg-slate-50 active:bg-slate-100 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="font-mono text-[11px] font-bold text-slate-900">
                        {bien.placaInventario}
                      </span>
                      <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                        {bien.nombre}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {bien.sedeActual?.nombre || 'Bodega Central'} &bull; {bien.categoria?.nombre}
                      </p>
                    </div>
                    <EstadoBadge estado={bien.estadoOperativo} />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-slate-900">
                      {formatMoney(bien.valorAdquisicion)}
                    </span>
                    <span className="text-slate-600 font-semibold">Ver Ficha &rarr;</span>
                  </div>
                </Link>
              ))}
            </div>

            {/* Tabla de escritorio */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-mono text-[10px] uppercase">Placa Institucional</th>
                    <th className="px-4 py-3 font-mono text-[10px] uppercase">Descripción del Activo</th>
                    <th className="px-4 py-3 font-mono text-[10px] uppercase">Sede Asignada</th>
                    <th className="px-4 py-3 font-mono text-[10px] uppercase">Estado</th>
                    <th className="px-4 py-3 text-right font-mono text-[10px] uppercase">Valor Adquisición</th>
                    <th className="px-4 py-3 text-center font-mono text-[10px] uppercase">Expediente</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentBienes.map((bien) => (
                    <tr key={bien.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-slate-900 text-xs">
                        {bien.placaInventario}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900 max-w-[220px] truncate">
                        {bien.nombre}
                        <span className="block text-[10px] text-slate-500 font-normal">
                          {bien.categoria?.nombre} &bull; {bien.categoria?.tipoBien}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {bien.sedeActual?.nombre || 'Bodega Central'}
                      </td>
                      <td className="px-4 py-3">
                        <EstadoBadge estado={bien.estadoOperativo} />
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-900 font-medium">
                        {formatMoney(bien.valorAdquisicion)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Link
                          href={`/dashboard/bienes/detalle?id=${bien.id}`}
                          className="font-semibold text-slate-700 hover:text-slate-900 hover:underline"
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
      </div>
    </div>
  );
}
