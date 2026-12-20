'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { EstadoBadge } from '@/components/ui/Badge';
import { formatMoney, formatDate } from '@/lib/utils';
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
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Search,
} from 'lucide-react';
import Link from 'next/link';

export default function DashboardPage() {
  const { user, hasRole } = useAuth();
  const [stats, setStats] = useState({
    totalBienes: 0,
    totalValor: 0,
    totalCulturales: 0,
    avaluoCultural: 0,
    prestamosActivos: 0,
    prestamosAlerta: 0,
    bajasPendientes: 0,
  });
  const [recentBienes, setRecentBienes] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadDashboardData() {
      setIsLoading(true);
      try {
        const isCuentadante = user?.rol === 'CUENTADANTE';

        const [invRes, cultRes, semRes, bajasRes, bienesRes] = await Promise.allSettled([
          !isCuentadante ? api.get<any>('/reportes/inventario-general?formato=json') : Promise.resolve(null),
          !isCuentadante ? api.get<any>('/reportes/patrimonio-cultural?formato=json') : Promise.resolve(null),
          !isCuentadante ? api.get<any>('/movimientos/prestamos/semaforo') : Promise.resolve(null),
          !isCuentadante ? api.get<any>('/bajas/pendientes') : Promise.resolve(null),
          isCuentadante ? api.get<any>('/bienes/mis-bienes?limit=7') : api.get<any>('/bienes?limit=7'),
        ]);

        const inv = invRes.status === 'fulfilled' ? invRes.value : null;
        const cult = cultRes.status === 'fulfilled' ? cultRes.value : null;
        const sem = semRes.status === 'fulfilled' ? semRes.value : null;
        const bajas = bajasRes.status === 'fulfilled' ? bajasRes.value : null;
        const bienes = bienesRes.status === 'fulfilled' ? bienesRes.value : null;

        if (isCuentadante) {
          const list = bienes?.data || [];
          const totalVal = list.reduce((acc: number, b: any) => acc + Number(b.valorAdquisicion || 0), 0);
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
      {/* Encabezado Institucional de Control y Custodia */}
      <div className="bg-white border border-slate-200/90 rounded-md p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                PANEL DE CONTROL Y CUSTODIA DE ACTIVOS
              </span>
              <span className="text-slate-300">&bull;</span>
              <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                AUDITORÍA ACTIVA
              </span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight mt-1">
              Panel de Control y Custodia de Activos
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Bienvenido, <strong className="text-slate-700">{user?.nombreCompleto}</strong> &bull; {user?.cargo || 'Funcionario de Control'} ({user?.rol})
            </p>
          </div>

          {hasRole('ALMACENISTA', 'SUPER_ADMIN') && (
            <div className="flex items-center gap-2 shrink-0">
              <Link href="/dashboard/bienes/nuevo">
                <Button size="sm" className="bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs h-9">
                  <Plus className="w-3.5 h-3.5 mr-1.5" />
                  Registrar Activo
                </Button>
              </Link>
              <Link href="/dashboard/movimientos">
                <Button size="sm" variant="outline" className="border-slate-300 text-slate-700 hover:bg-slate-100 text-xs h-9">
                  <ArrowLeftRight className="w-3.5 h-3.5 mr-1.5" />
                  Traslado Masivo
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* FILA 1: LAS 4 MÉTRICAS DE CUSTODIA INSTITUCIONAL */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Métrica 1: Inventario Activo */}
        <div className="bg-white border border-slate-200/90 rounded-md p-4 shadow-xs relative overflow-hidden flex items-center justify-between">
          <div className="border-l-2 border-slate-700 pl-3">
            <p className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
              INVENTARIO ACTIVO
            </p>
            <h3 className="text-xl font-bold font-mono text-slate-900 mt-1">
              {isLoading ? '...' : formatMoney(stats.totalValor)}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">
              {isLoading ? 'Consultando...' : `${stats.totalBienes} bienes inventariados`}
            </p>
          </div>
          <div className="w-10 h-10 rounded-md bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-700 shrink-0">
            <Package className="w-5 h-5" />
          </div>
        </div>

        {/* Métrica 2: Patrimonio Cultural */}
        <div className="bg-white border border-slate-200/90 rounded-md p-4 shadow-xs relative overflow-hidden flex items-center justify-between">
          <div className="border-l-2 border-amber-600 pl-3">
            <p className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
              PATRIMONIO CULTURAL
            </p>
            <h3 className="text-xl font-bold font-mono text-slate-900 mt-1">
              {isLoading ? '...' : `${stats.totalCulturales} Piezas`}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">
              {isLoading ? 'Consultando...' : `Avalúo: ${formatMoney(stats.avaluoCultural)}`}
            </p>
          </div>
          <div className="w-10 h-10 rounded-md bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 shrink-0">
            <Landmark className="w-5 h-5" />
          </div>
        </div>

        {/* Métrica 3: Préstamos a Eventos */}
        <div className="bg-white border border-slate-200/90 rounded-md p-4 shadow-xs relative overflow-hidden flex items-center justify-between">
          <div className="border-l-2 border-slate-600 pl-3">
            <p className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
              PRÉSTAMOS A EVENTOS
            </p>
            <h3 className="text-xl font-bold font-mono text-slate-900 mt-1">
              {isLoading ? '...' : `${stats.prestamosActivos} Activos`}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">
              {stats.prestamosAlerta > 0 ? (
                <span className="text-amber-700 font-semibold">{stats.prestamosAlerta} en alerta de término</span>
              ) : (
                'Todos dentro del plazo'
              )}
            </p>
          </div>
          <div className="w-10 h-10 rounded-md bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-700 shrink-0">
            <ClockAlert className="w-5 h-5" />
          </div>
        </div>

        {/* Métrica 4: Comité de Bajas */}
        <div className="bg-white border border-slate-200/90 rounded-md p-4 shadow-xs relative overflow-hidden flex items-center justify-between">
          <div className="border-l-2 border-slate-500 pl-3">
            <p className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
              COMITÉ DE BAJAS
            </p>
            <h3 className="text-xl font-bold font-mono text-slate-900 mt-1">
              {isLoading ? '...' : `${stats.bajasPendientes} Solicitudes`}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">
              En proceso de dictamen
            </p>
          </div>
          <div className="w-10 h-10 rounded-md bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-700 shrink-0">
            <FileCheck2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* FILA 2: ACCESOS DE NAVEGACIÓN A MÓDULOS CLAVE */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Enlace 1: Catálogo de Inventario */}
        <Link
          href="/dashboard/bienes"
          className="group bg-white border border-slate-200/90 hover:border-slate-400 rounded-md p-4 transition-all shadow-xs flex items-center justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-md bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-700 group-hover:bg-slate-900 group-hover:text-white group-hover:border-slate-900 transition-colors">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 group-hover:text-slate-900">
                Catálogo de Inventario
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Consulta con placas, seriales y filtros
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700 group-hover:translate-x-0.5 transition-all" />
        </Link>

        {/* Enlace 2: Reportes Oficiales Excel */}
        <Link
          href="/dashboard/reportes"
          className="group bg-white border border-slate-200/90 hover:border-slate-400 rounded-md p-4 transition-all shadow-xs flex items-center justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-md bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-700 group-hover:bg-slate-900 group-hover:text-white group-hover:border-slate-900 transition-colors">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 group-hover:text-slate-900">
                Reportes Oficiales Excel
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Descarga directa en formato .xlsx
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700 group-hover:translate-x-0.5 transition-all" />
        </Link>

        {/* Enlace 3: Ingesta Masiva de Datos */}
        <Link
          href="/dashboard/migracion"
          className="group bg-white border border-slate-200/90 hover:border-slate-400 rounded-md p-4 transition-all shadow-xs flex items-center justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-md bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-700 group-hover:bg-slate-900 group-hover:text-white group-hover:border-slate-900 transition-colors">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 group-hover:text-slate-900">
                Ingesta Masiva de Datos
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Carga con validación previa Dry-Run
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700 group-hover:translate-x-0.5 transition-all" />
        </Link>
      </div>

      {/* FILA 3: LIBRO DE ÚLTIMOS ACTIVOS INCORPORADOS */}
      <div className="bg-white border border-slate-200/90 rounded-md shadow-xs overflow-hidden">
        {/* Cabecera del Contenedor */}
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
            className="text-xs font-semibold text-slate-700 hover:text-slate-900 flex items-center gap-1 group"
          >
            <span>Ver Catálogo Completo</span>
            <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {/* Contenido / Tabla */}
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
          <div className="overflow-x-auto">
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
        )}
      </div>
    </div>
  );
}
