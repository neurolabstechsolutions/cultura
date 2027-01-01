'use client';

import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { formatMoney, formatDate, cn } from '@/lib/utils';
import {
  FileSpreadsheet,
  Download,
  TrendingDown,
  Landmark,
  Clock,
  Search,
  Loader2,
  Info,
} from 'lucide-react';
import Link from 'next/link';

type TabReporte = 'inventario' | 'depreciacion' | 'patrimonio' | 'kardex';

export default function ReportesPage() {
  const [activeTab, setActiveTab] = useState<TabReporte>('inventario');
  const [loading, setLoading] = useState<boolean>(false);
  const [downloading, setDownloading] = useState<boolean>(false);

  const [sedes, setSedes] = useState<any[]>([]);
  const [categorias, setCategorias] = useState<any[]>([]);
  const [selectedSede, setSelectedSede] = useState<string>('');
  const [selectedCategoria, setSelectedCategoria] = useState<string>('');
  const [search, setSearch] = useState<string>('');

  const [inventarioData, setInventarioData] = useState<any>(null);
  const [depreciacionData, setDepreciacionData] = useState<any>(null);
  const [patrimonioData, setPatrimonioData] = useState<any>(null);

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

  const tabs: { id: TabReporte; label: string; icon: React.ElementType }[] = [
    { id: 'inventario', label: '01 · Inventario Valorizado', icon: FileSpreadsheet },
    { id: 'depreciacion', label: '02 · Depreciación Mensual', icon: TrendingDown },
    { id: 'patrimonio', label: '03 · Censo Cultural', icon: Landmark },
    { id: 'kardex', label: '04 · Kardex por Activo', icon: Clock },
  ];

  return (
    <div className="space-y-6">
      <section className="surface-1 rounded-[10px] p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] uppercase font-medium text-[#64748B] tracking-[0.04em]">
                CONTABILIDAD PÚBLICA & CONTROL NOTARIAL
              </span>
              <span className="text-[#CBD5E1]" aria-hidden="true">&bull;</span>
              <span className="text-[11px] font-mono font-medium text-[#0F172A]">
                EXPORTADOR EXCEL (.XLSX)
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-[-0.025em] mt-1">
              Balances e Informes Fiscales
            </h1>
            <p className="text-[14px] text-[#64748B] mt-1">
              Consolidados para órganos de control interno, Contraloría y archivo fiscal con cálculo de depreciación lineal.
            </p>
          </div>

          {activeTab !== 'kardex' && (
            <Button
              variant="primary"
              size="md"
              onClick={handleDescargarExcel}
              disabled={downloading}
              isLoading={downloading}
              icon={<Download className="h-4 w-4" aria-hidden="true" />}
            >
              {downloading ? 'Generando Libro Excel...' : 'Descargar Excel (.xlsx)'}
            </Button>
          )}
        </div>
      </section>

      <section className="surface-1 rounded-[10px] overflow-hidden">
        <div role="tablist" aria-label="Tipos de reporte fiscal" className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3 flex flex-wrap gap-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            const selected = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(t.id)}
                className={cn(
                  'px-3.5 py-2 text-xs font-semibold rounded-md transition-colors flex items-center gap-2 cursor-pointer',
                  selected
                    ? 'bg-[#1D4ED8] text-white shadow-sm'
                    : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0F172A]'
                )}
              >
                {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" aria-hidden="true" />}
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab !== 'kardex' && (
          <div className="p-5 border-b border-[#E2E8F0] bg-[#F8FAFC] grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label htmlFor="rep-sede" className="font-medium text-[#0F172A] block mb-1.5">Filtrar por Sede Territorial</label>
              <select
                id="rep-sede"
                value={selectedSede}
                onChange={(e) => setSelectedSede(e.target.value)}
                className="w-full px-3 py-2.5 border border-[#E2E8F0] rounded-[10px] bg-white text-[#0F172A] focus-visible:outline-none focus-visible:border-[#1D4ED8]"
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
              <label htmlFor="rep-cat" className="font-medium text-[#0F172A] block mb-1.5">Filtrar por Categoría</label>
              <select
                id="rep-cat"
                value={selectedCategoria}
                onChange={(e) => setSelectedCategoria(e.target.value)}
                className="w-full px-3 py-2.5 border border-[#E2E8F0] rounded-[10px] bg-white text-[#0F172A] focus-visible:outline-none focus-visible:border-[#1D4ED8]"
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
                <label htmlFor="rep-search" className="font-medium text-[#0F172A] block mb-1.5">Buscar por Placa o Descripción</label>
                <div className="flex gap-2">
                  <input
                    id="rep-search"
                    type="text"
                    placeholder="Ej: SEC-CULT, Computador, Yamaha..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && cargarInventario()}
                    className="w-full px-3.5 py-2 border border-[#E2E8F0] rounded-[10px] bg-white text-[#0F172A] placeholder-[#94A3B8] focus-visible:outline-none focus-visible:border-[#1D4ED8]"
                  />
                  <Button
                    variant="translucent"
                    size="sm"
                    onClick={cargarInventario}
                    aria-label="Buscar en reporte"
                  >
                    <Search className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {loading && (
          <div className="p-16 text-center text-[#64748B] flex flex-col items-center justify-center gap-2.5">
            <Loader2 className="h-7 w-7 animate-spin text-[#1D4ED8]" aria-hidden="true" />
            <p className="text-xs font-mono text-[#0F172A]">
              Consolidando balances y generando registros financieros...
            </p>
          </div>
        )}

        {activeTab === 'inventario' && !loading && inventarioData && (
          <div>
            <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0] grid grid-cols-1 sm:grid-cols-4 p-5 text-xs">
              <div className="px-3 py-1">
                <span className="text-[11px] font-mono uppercase text-[#64748B] block">Total Activos</span>
                <span className="text-xl font-bold font-mono text-[#0F172A] mt-1 block">
                  {inventarioData.meta?.totalRegistros ?? 0} unidades
                </span>
              </div>
              <div className="px-3 py-1">
                <span className="text-[11px] font-mono uppercase text-[#64748B] block">Costo Histórico Total</span>
                <span className="text-xl font-bold font-mono text-[#0F172A] mt-1 block">
                  {formatMoney(inventarioData.meta?.resumenFinanciero?.totalValorAdquisicion ?? 0)}
                </span>
              </div>
              <div className="px-3 py-1">
                <span className="text-[11px] font-mono uppercase text-[#64748B] block">Depreciación Acumulada</span>
                <span className="text-xl font-bold font-mono text-[#B45309] mt-1 block">
                  {formatMoney(inventarioData.meta?.resumenFinanciero?.totalDepreciacionAcumulada ?? 0)}
                </span>
              </div>
              <div className="px-3 py-1">
                <span className="text-[11px] font-mono uppercase text-[#64748B] block">Saldo Neto en Libros</span>
                <span className="text-xl font-bold font-mono text-[#047857] mt-1 block">
                  {formatMoney(inventarioData.meta?.resumenFinanciero?.totalValorNetoLibros ?? 0)}
                </span>
              </div>
            </div>

            <div tabIndex={0} role="region" aria-label="Inventario general valorizado" className="overflow-x-auto">
              <table className="w-full text-left text-[13px] border-collapse">
                <caption className="visually-hidden">Inventario general valorizado</caption>
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] font-medium font-mono text-[11px] uppercase">
                  <tr>
                    <th scope="col" className="px-5 py-3.5">Placa Institucional</th>
                    <th scope="col" className="px-5 py-3.5">Nombre del Activo</th>
                    <th scope="col" className="px-5 py-3.5">Sede Territorial</th>
                    <th scope="col" className="px-5 py-3.5">Cuentadante</th>
                    <th scope="col" className="px-5 py-3.5 text-right">Valor Compra</th>
                    <th scope="col" className="px-5 py-3.5 text-right">Dep. Acumulada</th>
                    <th scope="col" className="px-5 py-3.5 text-right">Saldo en Libros</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {inventarioData.data?.map((row: any) => (
                    <tr key={row.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <th scope="row" className="px-5 py-3 font-mono font-semibold text-xs">
                        <Link href={`/dashboard/bienes/detalle?id=${row.id}`} className="text-[#1D4ED8] hover:underline">
                          {row.placaInventario}
                        </Link>
                      </th>
                      <td className="px-5 py-3 font-medium text-[#0F172A]">
                        {row.nombre}
                        <span className="block text-[11px] text-[#64748B] font-normal">
                          {row.categoria} &bull; {row.tipoBien}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-[#64748B]">{row.sede}</td>
                      <td className="px-5 py-3 text-[#64748B]">{row.cuentadante}</td>
                      <td className="px-5 py-3 text-right font-mono text-[#0F172A]">
                        {formatMoney(row.valorAdquisicion)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-[#B45309]">
                        {formatMoney(row.depreciacionAcumulada)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono font-semibold text-[#047857]">
                        {formatMoney(row.valorEnLibros)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'depreciacion' && !loading && depreciacionData && (
          <div>
            <div className="px-5 py-3.5 bg-[#F1F5F9] border-b border-[#E2E8F0] text-xs text-[#0F172A] flex items-center gap-2.5">
              <Info className="h-4 w-4 text-[#B45309] shrink-0" aria-hidden="true" />
              <span>
                <strong>Norma Fiscal Aplicada:</strong> Los activos catalogados como <strong className="font-mono">CULTURAL</strong> están exentos de depreciación contable por mandato legal.
              </span>
            </div>

            <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0] grid grid-cols-1 sm:grid-cols-4 p-5 text-xs">
              <div className="px-3 py-1">
                <span className="text-[11px] font-mono uppercase text-[#64748B] block">Activos Evaluados</span>
                <span className="text-xl font-bold font-mono text-[#0F172A] mt-1 block">
                  {depreciacionData.meta?.totalActivos ?? 0} registros
                </span>
              </div>
              <div className="px-3 py-1">
                <span className="text-[11px] font-mono uppercase text-[#64748B] block">Costo Histórico Total</span>
                <span className="text-xl font-bold font-mono text-[#0F172A] mt-1 block">
                  {formatMoney(depreciacionData.meta?.resumenContable?.totalValorAdquisicion ?? 0)}
                </span>
              </div>
              <div className="px-3 py-1">
                <span className="text-[11px] font-mono uppercase text-[#64748B] block">Dep. Mensual Global</span>
                <span className="text-xl font-bold font-mono text-[#B45309] mt-1 block">
                  {formatMoney(depreciacionData.meta?.resumenContable?.totalDepreciacionMensual ?? 0)}
                </span>
              </div>
              <div className="px-3 py-1">
                <span className="text-[11px] font-mono uppercase text-[#64748B] block">Saldo Neto Contable</span>
                <span className="text-xl font-bold font-mono text-[#047857] mt-1 block">
                  {formatMoney(depreciacionData.meta?.resumenContable?.totalValorNetoLibros ?? 0)}
                </span>
              </div>
            </div>

            <div tabIndex={0} role="region" aria-label="Tabla de depreciación contable" className="overflow-x-auto">
              <table className="w-full text-left text-[13px] border-collapse">
                <caption className="visually-hidden">Cálculo de depreciación contable mensual</caption>
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] font-medium font-mono text-[11px] uppercase">
                  <tr>
                    <th scope="col" className="px-4 py-3.5">Placa</th>
                    <th scope="col" className="px-4 py-3.5">Activo Devolutivo</th>
                    <th scope="col" className="px-4 py-3.5 text-center">Vida Útil</th>
                    <th scope="col" className="px-4 py-3.5 text-center">Meses Uso</th>
                    <th scope="col" className="px-4 py-3.5 text-right">Costo Adq.</th>
                    <th scope="col" className="px-4 py-3.5 text-right">Dep. Mensual</th>
                    <th scope="col" className="px-4 py-3.5 text-right">Dep. Acum.</th>
                    <th scope="col" className="px-4 py-3.5 text-right">Saldo Libros</th>
                    <th scope="col" className="px-4 py-3.5">Diagnóstico</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {depreciacionData.data?.map((row: any) => (
                    <tr key={row.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <th scope="row" className="px-4 py-3 font-mono font-semibold text-xs">
                        <Link href={`/dashboard/bienes/detalle?id=${row.id}`} className="text-[#1D4ED8] hover:underline">
                          {row.placaInventario}
                        </Link>
                      </th>
                      <td className="px-4 py-3 font-medium text-[#0F172A]">
                        {row.nombre}
                        <span className="block text-[11px] text-[#64748B] font-normal">
                          {row.categoria} &bull; {row.sede}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center font-mono text-[#0F172A]">{row.vidaUtilMeses || '-'}</td>
                      <td className="px-4 py-3 text-center font-mono text-[#64748B]">{row.mesesTranscurridos || '-'}</td>
                      <td className="px-4 py-3 text-right font-mono text-[#0F172A]">
                        {formatMoney(row.valorAdquisicion)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[#64748B]">
                        {formatMoney(row.depreciacionMensual)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[#B45309]">
                        {formatMoney(row.depreciacionAcumulada)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-[#047857]">
                        {formatMoney(row.valorEnLibros)}
                      </td>
                      <td className="px-4 py-3">
                        {row.tipoBien === 'CULTURAL' ? (
                          <Badge variant="cultural">Patrimonio (Exento)</Badge>
                        ) : row.mesesRestantes === 0 ? (
                          <Badge variant="neutral">Depreciado</Badge>
                        ) : (
                          <Badge variant="success">En Depreciación</Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'patrimonio' && !loading && patrimonioData && (
          <div>
            <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 p-5 text-xs">
              <div className="px-3 py-1">
                <span className="text-[11px] font-mono uppercase text-[#64748B] block">
                  Piezas Culturales Catalogadas
                </span>
                <span className="text-xl font-bold font-mono text-[#0F172A] mt-1 block">
                  {patrimonioData.meta?.totalPiezasPatrimoniales ?? 0} obras y piezas históricas
                </span>
              </div>
              <div className="px-3 py-1">
                <span className="text-[11px] font-mono uppercase text-[#64748B] block">
                  Avalúo Histórico Total Consolidado
                </span>
                <span className="text-xl font-bold font-mono text-[#5B21B6] mt-1 block">
                  {formatMoney(patrimonioData.meta?.avaluoTotalPatrimonio ?? 0)}
                </span>
              </div>
            </div>

            <div tabIndex={0} role="region" aria-label="Censo de patrimonio cultural" className="overflow-x-auto">
              <table className="w-full text-left text-[13px] border-collapse">
                <caption className="visually-hidden">Censo de patrimonio cultural y artístico</caption>
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] font-medium font-mono text-[11px] uppercase">
                  <tr>
                    <th scope="col" className="px-5 py-3.5">Placa Oficial</th>
                    <th scope="col" className="px-5 py-3.5">Obra / Pieza Patrimonial</th>
                    <th scope="col" className="px-5 py-3.5">Autor / Creador</th>
                    <th scope="col" className="px-5 py-3.5">Técnica y Dimensiones</th>
                    <th scope="col" className="px-5 py-3.5">Año</th>
                    <th scope="col" className="px-5 py-3.5">Sede de Exhibición</th>
                    <th scope="col" className="px-5 py-3.5 text-right">Avalúo Histórico</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {patrimonioData.data?.map((row: any) => (
                    <tr key={row.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <th scope="row" className="px-5 py-3 font-mono font-semibold text-xs">
                        <Link href={`/dashboard/bienes/detalle?id=${row.id}`} className="text-[#1D4ED8] hover:underline">
                          {row.placaInventario}
                        </Link>
                      </th>
                      <td className="px-5 py-3 font-medium text-[#0F172A]">
                        {row.nombreObra}
                        <span className="block text-[11px] text-[#64748B] font-normal">
                          {row.tipoPatrimonio} &bull; Conservación: {row.estadoConservacion}
                        </span>
                      </td>
                      <td className="px-5 py-3 font-medium text-[#0F172A]">{row.autor}</td>
                      <td className="px-5 py-3 text-[#64748B]">
                        {row.tecnica}
                        {row.dimensiones !== 'N/A' && (
                          <span className="block text-[11px] text-[#64748B]">Dim: {row.dimensiones}</span>
                        )}
                      </td>
                      <td className="px-5 py-3 font-mono text-[#0F172A]">{row.anioCreacion}</td>
                      <td className="px-5 py-3 text-[#64748B]">{row.sedeUbicacion}</td>
                      <td className="px-5 py-3 text-right font-mono font-semibold text-[#0F172A]">
                        {formatMoney(row.avaluoHistorico)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'kardex' && (
          <div className="p-6 space-y-5">
            <div className="max-w-xl">
              <label htmlFor="kardex-placa" className="text-[13px] font-medium text-[#0F172A] block mb-1.5">
                Consulta de Trazabilidad Notarial por Placa
              </label>
              <form onSubmit={consultarKardex} className="flex gap-2.5">
                <input
                  id="kardex-placa"
                  type="text"
                  placeholder="Ej: SEC-CULT-2026-00001"
                  value={kardexPlaca}
                  onChange={(e) => setKardexPlaca(e.target.value)}
                  className="w-full px-4 py-2.5 text-xs border border-[#E2E8F0] rounded-full bg-white text-[#0F172A] font-mono uppercase placeholder-[#94A3B8] focus-visible:outline-none focus-visible:border-[#1D4ED8]"
                />
                <Button type="submit" variant="primary" size="md" disabled={kardexLoading} isLoading={kardexLoading}>
                  Consultar Kardex
                </Button>
              </form>
            </div>

            {kardexError && (
              <div role="alert" className="p-3.5 rounded-lg bg-[#F1F5F9] border border-[#FECACA] text-xs text-[#DC2626]">
                {kardexError}
              </div>
            )}

            {kardexData && (
              <div className="space-y-4 pt-2">
                <div className="p-4 surface-2 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="font-mono font-semibold text-[#64748B] uppercase text-[11px]">
                      KARDEX OFICIAL &bull; {kardexData.bien?.placaInventario}
                    </span>
                    <h2 className="text-base font-semibold text-[#0F172A] mt-0.5">
                      {kardexData.bien?.nombre}
                    </h2>
                    <p className="text-[#64748B]">
                      Sede Actual: {kardexData.bien?.sedeActual?.nombre} &bull; Categoría: {kardexData.bien?.categoria?.nombre}
                    </p>
                  </div>
                  <div className="text-right font-mono">
                    <span className="text-[11px] text-[#64748B] uppercase block">Eventos Notariales</span>
                    <span className="text-xl font-bold text-[#0F172A]">{kardexData.totalMovimientos ?? 0}</span>
                  </div>
                </div>

                <div tabIndex={0} role="region" aria-label="Kardex por placa" className="overflow-x-auto border border-[#E2E8F0] rounded-lg">
                  <table className="w-full text-left text-xs border-collapse">
                    <caption className="visually-hidden">Movimientos del bien consultado</caption>
                    <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] font-medium font-mono text-[11px] uppercase">
                      <tr>
                        <th scope="col" className="px-4 py-3">Fecha</th>
                        <th scope="col" className="px-4 py-3">Operación</th>
                        <th scope="col" className="px-4 py-3">Acta Oficial</th>
                        <th scope="col" className="px-4 py-3">Origen &rarr; Destino</th>
                        <th scope="col" className="px-4 py-3">Cuentadante</th>
                        <th scope="col" className="px-4 py-3">Motivo / Novedad</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {kardexData.movimientos?.map((m: any) => (
                        <tr key={m.id} className="hover:bg-[#F8FAFC] transition-colors">
                          <td className="px-4 py-2.5 font-mono text-[#64748B]">
                            {formatDate(m.createdAt)}
                          </td>
                          <td className="px-4 py-2.5 font-semibold text-[#0F172A]">
                            {m.tipo}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-[#0F172A]">
                            {m.numeroActa}
                          </td>
                          <td className="px-4 py-2.5 text-[#64748B]">
                            {m.sedeOrigen?.nombre || 'Almacén'} &rarr; {m.sedeDestino?.nombre || 'Almacén'}
                          </td>
                          <td className="px-4 py-2.5 text-[#0F172A]">
                            {m.cuentadanteReceptor?.nombreCompleto || m.cuentadanteEntrega?.nombreCompleto || 'Sin cuentadante'}
                          </td>
                          <td className="px-4 py-2.5 text-[#64748B] max-w-xs truncate">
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
      </section>
    </div>
  );
}
