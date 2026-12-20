'use client';

import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { formatMoney, formatDate } from '@/lib/utils';
import {
  FileSpreadsheet,
  Download,
  TrendingDown,
  Landmark,
  Clock,
  Search,
  Loader2,
  ShieldCheck,
  Info,
  Calendar,
  Building2,
  Layers,
} from 'lucide-react';
import Link from 'next/link';

type TabReporte = 'inventario' | 'depreciacion' | 'patrimonio' | 'kardex';

export default function ReportesPage() {
  const [activeTab, setActiveTab] = useState<TabReporte>('inventario');
  const [loading, setLoading] = useState<boolean>(false);
  const [downloading, setDownloading] = useState<boolean>(false);

  // Filtros
  const [sedes, setSedes] = useState<any[]>([]);
  const [categorias, setCategorias] = useState<any[]>([]);
  const [selectedSede, setSelectedSede] = useState<string>('');
  const [selectedCategoria, setSelectedCategoria] = useState<string>('');
  const [search, setSearch] = useState<string>('');

  // Datos de los reportes
  const [inventarioData, setInventarioData] = useState<any>(null);
  const [depreciacionData, setDepreciacionData] = useState<any>(null);
  const [patrimonioData, setPatrimonioData] = useState<any>(null);

  // Kardex
  const [kardexPlaca, setKardexPlaca] = useState<string>('');
  const [kardexData, setKardexData] = useState<any>(null);
  const [kardexLoading, setKardexLoading] = useState<boolean>(false);
  const [kardexError, setKardexError] = useState<string | null>(null);

  useEffect(() => {
    cargarFiltros();
  }, []);

  useEffect(() => {
    if (activeTab === 'inventario') cargarInventario();
    else if (activeTab === 'depreciacion') cargarDepreciacion();
    else if (activeTab === 'patrimonio') cargarPatrimonio();
  }, [activeTab, selectedSede, selectedCategoria]);

  const cargarFiltros = async () => {
    try {
      const [resSedes, resCats] = await Promise.all([
        api.get<any[]>('/sedes'),
        api.get<any[]>('/categorias'),
      ]);
      setSedes(resSedes || []);
      setCategorias(resCats || []);
    } catch (err) {
      console.error('Error cargando filtros:', err);
    }
  };

  const cargarInventario = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedSede) params.append('sedeId', selectedSede);
      if (selectedCategoria) params.append('categoriaId', selectedCategoria);
      if (search) params.append('search', search);

      const res = await api.get<any>(`/reportes/inventario-general?${params.toString()}`);
      setInventarioData(res);
    } catch (err) {
      console.error('Error cargando inventario general:', err);
    } finally {
      setLoading(false);
    }
  };

  const cargarDepreciacion = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedSede) params.append('sedeId', selectedSede);
      if (selectedCategoria) params.append('categoriaId', selectedCategoria);

      const res = await api.get<any>(`/reportes/depreciacion?${params.toString()}`);
      setDepreciacionData(res);
    } catch (err) {
      console.error('Error cargando depreciación:', err);
    } finally {
      setLoading(false);
    }
  };

  const cargarPatrimonio = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedSede) params.append('sedeId', selectedSede);
      if (selectedCategoria) params.append('categoriaId', selectedCategoria);

      const res = await api.get<any>(`/reportes/patrimonio-cultural?${params.toString()}`);
      setPatrimonioData(res);
    } catch (err) {
      console.error('Error cargando patrimonio:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDescargarExcel = async () => {
    setDownloading(true);
    try {
      const today = new Date().toISOString().substring(0, 10);
      const params = new URLSearchParams();
      params.append('formato', 'excel');
      if (selectedSede) params.append('sedeId', selectedSede);
      if (selectedCategoria) params.append('categoriaId', selectedCategoria);

      if (activeTab === 'inventario') {
        if (search) params.append('search', search);
        await api.download(
          `/reportes/inventario-general?${params.toString()}`,
          `Inventario_General_Cultura_${today}.xlsx`,
        );
      } else if (activeTab === 'depreciacion') {
        await api.download(
          `/reportes/depreciacion?${params.toString()}`,
          `Depreciacion_Contable_Cultura_${today}.xlsx`,
        );
      } else if (activeTab === 'patrimonio') {
        await api.download(
          `/reportes/patrimonio-cultural?${params.toString()}`,
          `Censo_Patrimonio_Cultural_${today}.xlsx`,
        );
      }
    } catch (err: any) {
      alert(`Error al descargar informe Excel: ${err.message}`);
    } finally {
      setDownloading(false);
    }
  };

  const consultarKardex = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!kardexPlaca.trim()) return;

    setKardexLoading(true);
    setKardexError(null);
    setKardexData(null);

    try {
      const bienRes = await api.get<any>(`/bienes?search=${encodeURIComponent(kardexPlaca.trim())}&limit=1`);
      if (!bienRes?.data || bienRes.data.length === 0) {
        throw new Error(`No se encontró ningún bien con la placa o serial '${kardexPlaca.trim()}'.`);
      }
      const bien = bienRes.data[0];
      const res = await api.get<any>(`/reportes/kardex/${bien.id}`);
      setKardexData(res);
    } catch (err: any) {
      setKardexError(err.message || 'Error al consultar el kardex del bien.');
    } finally {
      setKardexLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Encabezado Oficial Notarial */}
      <div className="bg-white border border-slate-200/90 rounded-md p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                CONTABILIDAD PÚBLICA & CONTROL NOTARIAL
              </span>
              <span className="text-slate-300">&bull;</span>
              <span className="text-[11px] font-mono font-semibold text-slate-700">
                EXPORTADOR EXCEL (.XLSX) CERTIFICADO
              </span>
            </div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight mt-1">
              Informes Fiscales, Balances y Censo Patrimonial
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Consolidados para órganos de control interno, Contraloría y archivo fiscal con cálculo de depreciación lineal.
            </p>
          </div>

          {activeTab !== 'kardex' && (
            <Button
              onClick={handleDescargarExcel}
              disabled={downloading}
              className="bg-emerald-800 hover:bg-emerald-900 text-white font-medium text-xs h-9 shrink-0 shadow-xs"
            >
              {downloading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  Generando Libro Excel...
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5 mr-1.5" />
                  Descargar Informe en Excel (.xlsx)
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      {/* Terminal de Informes: Selector de Libro y Filtros Integrados */}
      <div className="bg-white border border-slate-200/90 rounded-md shadow-xs overflow-hidden">
        {/* Barra Superior: Selector de Informes (Tabs Integrados) */}
        <div className="border-b border-slate-200 bg-slate-50/70 px-5 flex flex-wrap gap-2 pt-2">
          <button
            onClick={() => setActiveTab('inventario')}
            className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
              activeTab === 'inventario'
                ? 'border-slate-900 text-slate-900 bg-white shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            01 &bull; Inventario General Valorizado
          </button>

          <button
            onClick={() => setActiveTab('depreciacion')}
            className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
              activeTab === 'depreciacion'
                ? 'border-slate-900 text-slate-900 bg-white shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <TrendingDown className="h-3.5 w-3.5" />
            02 &bull; Depreciación Contable Mensual
          </button>

          <button
            onClick={() => setActiveTab('patrimonio')}
            className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
              activeTab === 'patrimonio'
                ? 'border-slate-900 text-slate-900 bg-white shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Landmark className="h-3.5 w-3.5" />
            03 &bull; Censo de Patrimonio Cultural
          </button>

          <button
            onClick={() => setActiveTab('kardex')}
            className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
              activeTab === 'kardex'
                ? 'border-slate-900 text-slate-900 bg-white shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            04 &bull; Kardex Notarial por Activo
          </button>
        </div>

        {/* Barra de Filtros Integrada (Sin tarjetas adicionales) */}
        {activeTab !== 'kardex' && (
          <div className="p-4 border-b border-slate-200 bg-slate-50/30 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <span className="font-semibold text-slate-700 block mb-1">Filtrar por Sede Territorial:</span>
              <select
                value={selectedSede}
                onChange={(e) => setSelectedSede(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-xs font-medium focus:outline-none focus:ring-1 focus:ring-slate-900"
              >
                <option value="">Todas las Sedes y Casas de Cultura</option>
                {sedes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre} ({s.codigo})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="font-semibold text-slate-700 block mb-1">Filtrar por Categoría:</span>
              <select
                value={selectedCategoria}
                onChange={(e) => setSelectedCategoria(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-xs font-medium focus:outline-none focus:ring-1 focus:ring-slate-900"
              >
                <option value="">Todas las Categorías Oficiales</option>
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} ({c.tipoBien})
                  </option>
                ))}
              </select>
            </div>

            {activeTab === 'inventario' && (
              <div>
                <span className="font-semibold text-slate-700 block mb-1">Buscar por Placa o Descripción:</span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Ej: SEC-CULT, Computador, Yamaha..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && cargarInventario()}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-xs focus:outline-none focus:ring-1 focus:ring-slate-900"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={cargarInventario}
                    className="shrink-0 h-8 px-2.5 text-xs"
                  >
                    <Search className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ESTADO DE CARGA */}
        {loading && (
          <div className="p-16 text-center text-slate-500 flex flex-col items-center justify-center gap-2">
            <Loader2 className="h-7 w-7 animate-spin text-slate-800" />
            <p className="text-xs font-semibold text-slate-800">
              Consolidando balances y generando registros financieros...
            </p>
          </div>
        )}

        {/* 1. VISTA: INVENTARIO GENERAL VALORIZADO */}
        {activeTab === 'inventario' && !loading && inventarioData && (
          <div>
            {/* Cinta Unificada de Balance Contable */}
            <div className="border-b border-slate-200 bg-slate-100/50 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 grid grid-cols-1 sm:grid-cols-4 p-4 text-xs">
              <div className="px-3 py-1">
                <span className="text-[10px] font-mono uppercase font-bold text-slate-500 block">Total Activos</span>
                <span className="text-lg font-black font-mono text-slate-900">
                  {inventarioData.meta?.totalRegistros ?? 0} unidades
                </span>
              </div>
              <div className="px-3 py-1">
                <span className="text-[10px] font-mono uppercase font-bold text-slate-500 block">Costo Histórico Total</span>
                <span className="text-lg font-black font-mono text-slate-900">
                  {formatMoney(inventarioData.meta?.resumenFinanciero?.totalValorAdquisicion ?? 0)}
                </span>
              </div>
              <div className="px-3 py-1">
                <span className="text-[10px] font-mono uppercase font-bold text-slate-500 block">Depreciación Acumulada</span>
                <span className="text-lg font-black font-mono text-amber-900">
                  {formatMoney(inventarioData.meta?.resumenFinanciero?.totalDepreciacionAcumulada ?? 0)}
                </span>
              </div>
              <div className="px-3 py-1">
                <span className="text-[10px] font-mono uppercase font-bold text-slate-500 block">Saldo Neto en Libros</span>
                <span className="text-lg font-black font-mono text-emerald-900">
                  {formatMoney(inventarioData.meta?.resumenFinanciero?.totalValorNetoLibros ?? 0)}
                </span>
              </div>
            </div>

            {/* Hoja de Datos del Inventario */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold font-mono text-[10px] uppercase">
                  <tr>
                    <th className="px-4 py-3">Placa Institucional</th>
                    <th className="px-4 py-3">Nombre del Activo</th>
                    <th className="px-4 py-3">Sede Territorial</th>
                    <th className="px-4 py-3">Cuentadante Responsable</th>
                    <th className="px-4 py-3 text-right">Valor Compra</th>
                    <th className="px-4 py-3 text-right">Dep. Acumulada</th>
                    <th className="px-4 py-3 text-right">Saldo en Libros</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {inventarioData.data?.map((row: any) => (
                    <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-2.5 font-mono font-bold text-slate-900">
                        <Link href={`/dashboard/bienes/detalle?id=${row.id}`} className="hover:underline">
                          {row.placaInventario}
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 font-medium text-slate-900">
                        {row.nombre}
                        <span className="block text-[10px] text-slate-500 font-normal">
                          {row.categoria} &bull; {row.tipoBien}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{row.sede}</td>
                      <td className="px-4 py-2.5 text-slate-600">{row.cuentadante}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-900">
                        {formatMoney(row.valorAdquisicion)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-amber-900">
                        {formatMoney(row.depreciacionAcumulada)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold text-emerald-900">
                        {formatMoney(row.valorEnLibros)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 2. VISTA: DEPRECIACIÓN CONTABLE MENSUAL */}
        {activeTab === 'depreciacion' && !loading && depreciacionData && (
          <div>
            {/* Aviso Notarial de Exención */}
            <div className="p-3 bg-amber-50/60 border-b border-amber-200 text-xs text-amber-950 flex items-center gap-2">
              <Info className="h-4 w-4 text-amber-800 shrink-0" />
              <span>
                <strong>Norma Fiscal Aplicada:</strong> Los activos catalogados como <strong>CULTURAL</strong> (obras de arte, trajes folclóricos e instrumentos patrimoniales) están <strong>exentos de depreciación</strong> contable por mandato legal.
              </span>
            </div>

            {/* Cinta de Balance de Depreciación */}
            <div className="border-b border-slate-200 bg-slate-100/50 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 grid grid-cols-1 sm:grid-cols-4 p-4 text-xs">
              <div className="px-3 py-1">
                <span className="text-[10px] font-mono uppercase font-bold text-slate-500 block">Activos Evaluados</span>
                <span className="text-lg font-black font-mono text-slate-900">
                  {depreciacionData.meta?.totalActivos ?? 0} registros
                </span>
              </div>
              <div className="px-3 py-1">
                <span className="text-[10px] font-mono uppercase font-bold text-slate-500 block">Costo Histórico Total</span>
                <span className="text-lg font-black font-mono text-slate-900">
                  {formatMoney(depreciacionData.meta?.resumenContable?.totalValorAdquisicion ?? 0)}
                </span>
              </div>
              <div className="px-3 py-1">
                <span className="text-[10px] font-mono uppercase font-bold text-slate-500 block">Dep. Mensual Global</span>
                <span className="text-lg font-black font-mono text-amber-900">
                  {formatMoney(depreciacionData.meta?.resumenContable?.totalDepreciacionMensual ?? 0)}
                </span>
              </div>
              <div className="px-3 py-1">
                <span className="text-[10px] font-mono uppercase font-bold text-slate-500 block">Saldo Neto Contable</span>
                <span className="text-lg font-black font-mono text-emerald-900">
                  {formatMoney(depreciacionData.meta?.resumenContable?.totalValorNetoLibros ?? 0)}
                </span>
              </div>
            </div>

            {/* Hoja de Datos de Depreciación */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold font-mono text-[10px] uppercase">
                  <tr>
                    <th className="px-4 py-3">Placa</th>
                    <th className="px-4 py-3">Activo Devolutivo</th>
                    <th className="px-4 py-3 text-center">Vida Útil (Meses)</th>
                    <th className="px-4 py-3 text-center">Meses Uso</th>
                    <th className="px-4 py-3 text-right">Costo Adquisición</th>
                    <th className="px-4 py-3 text-right">Dep. Mensual</th>
                    <th className="px-4 py-3 text-right">Dep. Acumulada</th>
                    <th className="px-4 py-3 text-right">Saldo Libros</th>
                    <th className="px-4 py-3">Diagnóstico Notarial</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {depreciacionData.data?.map((row: any) => (
                    <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-2.5 font-mono font-bold text-slate-900">
                        <Link href={`/dashboard/bienes/detalle?id=${row.id}`} className="hover:underline">
                          {row.placaInventario}
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 font-medium text-slate-900">
                        {row.nombre}
                        <span className="block text-[10px] text-slate-500 font-normal">
                          {row.categoria} &bull; {row.sede}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-center font-mono">{row.vidaUtilMeses || '-'}</td>
                      <td className="px-4 py-2.5 text-center font-mono">{row.mesesTranscurridos || '-'}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-900">
                        {formatMoney(row.valorAdquisicion)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-700">
                        {formatMoney(row.depreciacionMensual)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-amber-900">
                        {formatMoney(row.depreciacionAcumulada)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold text-emerald-900">
                        {formatMoney(row.valorEnLibros)}
                      </td>
                      <td className="px-4 py-2.5">
                        {row.tipoBien === 'CULTURAL' ? (
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-900">
                            Patrimonio (Exento)
                          </span>
                        ) : row.mesesRestantes === 0 ? (
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                            Totalmente Depreciado
                          </span>
                        ) : (
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                            En Depreciación
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. VISTA: CENSO DE PATRIMONIO CULTURAL */}
        {activeTab === 'patrimonio' && !loading && patrimonioData && (
          <div>
            {/* Cinta de Balance de Patrimonio */}
            <div className="border-b border-slate-200 bg-amber-50/40 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 grid grid-cols-1 sm:grid-cols-2 p-4 text-xs">
              <div className="px-3 py-1">
                <span className="text-[10px] font-mono uppercase font-bold text-amber-900/70 block">
                  Piezas Culturales Catalogadas
                </span>
                <span className="text-xl font-black font-mono text-amber-950">
                  {patrimonioData.meta?.totalPiezasPatrimoniales ?? 0} obras y piezas históricas
                </span>
              </div>
              <div className="px-3 py-1">
                <span className="text-[10px] font-mono uppercase font-bold text-amber-900/70 block">
                  Avalúo Histórico Total Consolidado
                </span>
                <span className="text-xl font-black font-mono text-amber-950">
                  {formatMoney(patrimonioData.meta?.avaluoTotalPatrimonio ?? 0)}
                </span>
              </div>
            </div>

            {/* Hoja de Datos de Patrimonio */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold font-mono text-[10px] uppercase">
                  <tr>
                    <th className="px-4 py-3">Placa Oficial</th>
                    <th className="px-4 py-3">Obra / Pieza Patrimonial</th>
                    <th className="px-4 py-3">Autor / Creador</th>
                    <th className="px-4 py-3">Técnica y Dimensiones</th>
                    <th className="px-4 py-3">Año Creación</th>
                    <th className="px-4 py-3">Sede de Exhibición</th>
                    <th className="px-4 py-3 text-right">Avalúo Histórico</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {patrimonioData.data?.map((row: any) => (
                    <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-2.5 font-mono font-bold text-slate-900">
                        <Link href={`/dashboard/bienes/detalle?id=${row.id}`} className="hover:underline">
                          {row.placaInventario}
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 font-medium text-slate-900">
                        {row.nombreObra}
                        <span className="block text-[10px] text-slate-500 font-normal">
                          {row.tipoPatrimonio} &bull; Conservación: {row.estadoConservacion}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-medium text-slate-800">{row.autor}</td>
                      <td className="px-4 py-2.5 text-slate-600">
                        {row.tecnica}
                        {row.dimensiones !== 'N/A' && (
                          <span className="block text-[10px] text-slate-400">Dim: {row.dimensiones}</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-700">{row.anioCreacion}</td>
                      <td className="px-4 py-2.5 text-slate-600">{row.sedeUbicacion}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold text-amber-950">
                        {formatMoney(row.avaluoHistorico)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 4. VISTA: KARDEX HISTÓRICO */}
        {activeTab === 'kardex' && (
          <div className="p-5 space-y-5">
            <div className="max-w-xl">
              <span className="text-xs font-semibold text-slate-700 block mb-1">
                Consulta de Trazabilidad Notarial por Placa:
              </span>
              <form onSubmit={consultarKardex} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Ej: SEC-CULT-2026-00001"
                  value={kardexPlaca}
                  onChange={(e) => setKardexPlaca(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded bg-white font-mono uppercase focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
                <Button
                  type="submit"
                  disabled={kardexLoading}
                  className="shrink-0 bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs h-8 px-3"
                >
                  {kardexLoading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                      Consultando...
                    </>
                  ) : (
                    <>
                      <Clock className="h-3.5 w-3.5 mr-1.5" />
                      Consultar Kardex
                    </>
                  )}
                </Button>
              </form>
            </div>

            {kardexError && (
              <div className="p-3 rounded bg-red-50 border border-red-200 text-xs text-red-700">
                {kardexError}
              </div>
            )}

            {kardexData && (
              <div className="space-y-4 pt-2">
                <div className="p-4 bg-slate-50 border border-slate-200 rounded flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="font-mono font-bold text-slate-500 uppercase text-[10px]">
                      KARDEX OFICIAL &bull; {kardexData.bien?.placaInventario}
                    </span>
                    <h2 className="text-base font-bold text-slate-900 mt-0.5">
                      {kardexData.bien?.nombre}
                    </h2>
                    <p className="text-slate-600">
                      Sede Actual: {kardexData.bien?.sedeActual?.nombre} &bull; Categoría: {kardexData.bien?.categoria?.nombre}
                    </p>
                  </div>
                  <div className="text-right font-mono">
                    <span className="text-[10px] text-slate-500 uppercase block">Eventos Notariales</span>
                    <span className="text-xl font-bold text-slate-900">{kardexData.totalMovimientos ?? 0}</span>
                  </div>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold font-mono text-[10px] uppercase">
                      <tr>
                        <th className="px-4 py-2.5">Fecha</th>
                        <th className="px-4 py-2.5">Operación</th>
                        <th className="px-4 py-2.5">Acta Oficial</th>
                        <th className="px-4 py-2.5">Origen &rarr; Destino</th>
                        <th className="px-4 py-2.5">Cuentadante</th>
                        <th className="px-4 py-2.5">Motivo / Novedad</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {kardexData.movimientos?.map((m: any) => (
                        <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-4 py-2 font-mono text-slate-600 text-[11px]">
                            {formatDate(m.createdAt)}
                          </td>
                          <td className="px-4 py-2 font-bold text-slate-900 text-[11px]">
                            {m.tipo}
                          </td>
                          <td className="px-4 py-2 font-mono text-slate-800 text-[11px]">
                            {m.numeroActa}
                          </td>
                          <td className="px-4 py-2 text-slate-700 text-[11px]">
                            {m.sedeOrigen?.nombre || 'Almacén'} &rarr; {m.sedeDestino?.nombre || 'Almacén'}
                          </td>
                          <td className="px-4 py-2 text-slate-600 text-[11px]">
                            {m.cuentadanteReceptor?.nombreCompleto || m.cuentadanteEntrega?.nombreCompleto || 'Sin cuentadante'}
                          </td>
                          <td className="px-4 py-2 text-slate-500 text-[11px] max-w-xs truncate">
                            {m.motivo || 'Sin observaciones'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
