'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Bien, Sede, Categoria } from '@/types/api';
import { Button } from '@/components/ui/Button';
import { EstadoBadge } from '@/components/ui/Badge';
import { formatMoney } from '@/lib/utils';
import {
  Plus,
  Search,
  QrCode,
  Eye,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

export default function BienesListPage() {
  const [bienes, setBienes] = useState<Bien[]>([]);
  const [sedes, setSedes] = useState<Sede[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(15);
  const [search, setSearch] = useState('');
  const [selectedSede, setSelectedSede] = useState('');
  const [selectedCategoria, setSelectedCategoria] = useState('');
  const [selectedEstadoOp, setSelectedEstadoOp] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadFilters() {
      try {
        const [sedesData, catData] = await Promise.all([
          api.get<Sede[]>('/sedes'),
          api.get<Categoria[]>('/categorias'),
        ]);
        setSedes(sedesData || []);
        setCategorias(catData || []);
      } catch (err) {
        console.error('Error cargando catálogos de filtro:', err);
      }
    }
    loadFilters();
  }, []);

  const loadBienes = useCallback(async () => {
    setIsLoading(true);
    try {
      const res: any = await api.get('/bienes', {
        page,
        limit,
        search,
        sedeId: selectedSede || undefined,
        categoriaId: selectedCategoria || undefined,
        estadoOperativo: selectedEstadoOp || undefined,
      });
      setBienes(res?.data || []);
      setTotal(res?.meta?.total || 0);
    } catch (err) {
      console.error('Error cargando bienes:', err);
    } finally {
      setIsLoading(false);
    }
  }, [page, limit, search, selectedSede, selectedCategoria, selectedEstadoOp]);

  useEffect(() => {
    loadBienes();
  }, [loadBienes]);

  const handleDescargarEtiqueta = async (id: string, placa: string) => {
    try {
      await api.download(`/bienes/${id}/etiqueta-pdf`, `Etiqueta_Termica_${placa}.pdf`);
    } catch (err: any) {
      alert('Error descargando etiqueta: ' + err.message);
    }
  };

  const totalPages = Math.ceil(total / limit) || 1;

  return (
    <div className="space-y-6">
      <section className="surface-1 rounded-[10px] p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] uppercase font-medium text-[#64748B] tracking-[0.04em]">
                REGISTRO PATRIMONIAL Y FISCAL
              </span>
              <span className="text-[#CBD5E1]" aria-hidden="true">&bull;</span>
              <span className="text-[11px] font-mono font-medium text-[#0F172A]">
                PLACAS CONSECUTIVAS SEC-CULT
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-[-0.025em] mt-1">
              Inventario de Bienes
            </h1>
            <p className="text-[14px] text-[#64748B] mt-1">
              Registro público de activos devolutivos, consumibles y patrimonio cultural.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <span className="font-mono text-xs font-medium text-[#0F172A] bg-[#F1F5F9] px-3.5 py-2 rounded-full shadow-sm">
              {total} Activos
            </span>
            <Link href="/dashboard/bienes/nuevo">
              <Button variant="primary" size="md" icon={<Plus className="w-4 h-4" aria-hidden="true" />}>
                Registrar Nuevo Activo
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="surface-1 rounded-[10px] overflow-hidden">
        {/* Filtros integrados */}
        <div className="p-4 sm:p-5 border-b border-[#E2E8F0] bg-[#F8FAFC] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 text-xs">
          <div className="sm:col-span-2 lg:col-span-5 relative">
            <label htmlFor="bienes-search" className="visually-hidden">
              Buscar activo por placa, serial, nombre o marca
            </label>
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-2.5" aria-hidden="true" />
            <input
              id="bienes-search"
              type="text"
              placeholder="Buscar por placa, serial, nombre o marca..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-10 pr-3.5 py-2.5 bg-white border border-[#E2E8F0] rounded-[10px] text-[13px] text-[#0F172A] placeholder-[#94A3B8] focus-visible:outline-none focus-visible:border-[#1D4ED8] focus-visible:ring-1 focus-visible:ring-[#2563EB]"
            />
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="bienes-sede" className="visually-hidden">Filtrar por sede</label>
            <select
              id="bienes-sede"
              value={selectedSede}
              onChange={(e) => {
                setSelectedSede(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2.5 bg-white border border-[#E2E8F0] rounded-[10px] text-[13px] text-[#0F172A] font-medium focus-visible:outline-none focus-visible:border-[#1D4ED8]"
            >
              <option value="">Todas las Sedes</option>
              {sedes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="bienes-categoria" className="visually-hidden">Filtrar por categoría</label>
            <select
              id="bienes-categoria"
              value={selectedCategoria}
              onChange={(e) => {
                setSelectedCategoria(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2.5 bg-white border border-[#E2E8F0] rounded-[10px] text-[13px] text-[#0F172A] font-medium focus-visible:outline-none focus-visible:border-[#1D4ED8]"
            >
              <option value="">Todas las Categorías</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-2">
            <label htmlFor="bienes-estado" className="visually-hidden">Filtrar por estado operativo</label>
            <select
              id="bienes-estado"
              value={selectedEstadoOp}
              onChange={(e) => {
                setSelectedEstadoOp(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2.5 bg-white border border-[#E2E8F0] rounded-[10px] text-[13px] text-[#0F172A] font-medium focus-visible:outline-none focus-visible:border-[#1D4ED8]"
            >
              <option value="">Todos los Estados</option>
              <option value="DISPONIBLE">DISPONIBLE</option>
              <option value="ASIGNADO">ASIGNADO</option>
              <option value="EN_PRESTAMO">EN PRÉSTAMO</option>
              <option value="EN_MANTENIMIENTO">EN MANTENIMIENTO</option>
              <option value="DADO_DE_BAJA">DADO DE BAJA</option>
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="p-16 text-center text-[#64748B] flex flex-col items-center justify-center gap-2.5">
            <Loader2 className="w-7 h-7 animate-spin text-[#1D4ED8]" aria-hidden="true" />
            <p className="text-xs font-mono text-[#0F172A]">Cargando inventario público...</p>
          </div>
        ) : bienes.length === 0 ? (
          <div className="p-16 text-center text-[#64748B] text-sm">
            No se encontraron bienes con los criterios de búsqueda seleccionados.
          </div>
        ) : (
          <>
            {/* Vista móvil */}
            <div className="md:hidden divide-y divide-[#E2E8F0]">
              {bienes.map((b) => (
                <div key={b.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono font-semibold text-[#0F172A] text-xs">
                        {b.placaInventario}
                      </span>
                      <p className="text-sm font-medium text-[#0F172A] mt-0.5 leading-snug">
                        {b.nombre}
                      </p>
                      {(b.marca || b.modelo || b.serialFabricante) && (
                        <p className="text-xs text-[#64748B] mt-0.5">
                          {[b.marca, b.modelo, b.serialFabricante ? `SN: ${b.serialFabricante}` : '']
                            .filter(Boolean)
                            .join(' • ')}
                        </p>
                      )}
                    </div>
                    <EstadoBadge estado={b.estadoOperativo} />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
                    <span className="truncate">
                      {b.categoria?.nombre} &bull; {b.sedeActual?.nombre}
                    </span>
                    <span className="font-mono font-semibold text-[#0F172A]">
                      {formatMoney(b.valorAdquisicion)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleDescargarEtiqueta(b.id, b.placaInventario)}
                      className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full bg-[#F1F5F9] text-xs font-medium text-[#0F172A] hover:bg-[#E2E8F0]"
                    >
                      <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Etiqueta QR</span>
                    </button>
                    <Link
                      href={`/dashboard/bienes/detalle?id=${b.id}`}
                      className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-[#1E40AF] shadow-sm"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Ver Ficha</span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            {/* Tabla accesible escritorio */}
            <div
              tabIndex={0}
              role="region"
              aria-label="Tabla maestra de inventario de bienes"
              className="hidden md:block overflow-x-auto"
            >
              <table className="w-full text-left text-[13px] border-collapse">
                <caption className="visually-hidden">
                  Catálogo maestro de inventario de bienes de la Secretaría de Cultura
                </caption>
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] font-medium font-mono text-[11px] uppercase">
                  <tr>
                    <th scope="col" className="px-5 py-3.5">Placa Institucional</th>
                    <th scope="col" className="px-5 py-3.5">Nombre del Activo</th>
                    <th scope="col" className="px-5 py-3.5">Categoría / Tipo</th>
                    <th scope="col" className="px-5 py-3.5">Sede Territorial</th>
                    <th scope="col" className="px-5 py-3.5">Estado Operativo</th>
                    <th scope="col" className="px-5 py-3.5 text-right">Valor Compra</th>
                    <th scope="col" className="px-5 py-3.5 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {bienes.map((b) => (
                    <tr key={b.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <th scope="row" className="px-5 py-3 font-mono font-semibold text-[#0F172A] text-xs whitespace-nowrap">
                        {b.placaInventario}
                      </th>
                      <td className="px-5 py-3 font-medium text-[#0F172A]">
                        {b.nombre}
                        {(b.marca || b.modelo || b.serialFabricante) && (
                          <span className="block text-[11px] text-[#64748B] font-normal">
                            {[b.marca, b.modelo, b.serialFabricante ? `SN: ${b.serialFabricante}` : '']
                              .filter(Boolean)
                              .join(' • ')}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-[#0F172A]">
                        <span className="font-medium">{b.categoria?.nombre}</span>
                        <span className="block text-[11px] font-mono text-[#64748B]">{b.categoria?.tipoBien}</span>
                      </td>
                      <td className="px-5 py-3 text-[#64748B]">
                        {b.sedeActual?.nombre}
                      </td>
                      <td className="px-5 py-3">
                        <EstadoBadge estado={b.estadoOperativo} />
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-[#0F172A] font-medium whitespace-nowrap">
                        {formatMoney(b.valorAdquisicion)}
                      </td>
                      <td className="px-5 py-3 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDescargarEtiqueta(b.id, b.placaInventario)}
                            aria-label={`Descargar etiqueta QR de ${b.placaInventario}`}
                            className="w-8 h-8 rounded-full bg-[#F1F5F9] text-[#0F172A] hover:bg-[#E2E8F0] flex items-center justify-center transition-colors"
                          >
                            <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <Link
                            href={`/dashboard/bienes/detalle?id=${b.id}`}
                            aria-label={`Ver ficha técnica de ${b.placaInventario}`}
                            className="w-8 h-8 rounded-full bg-[#F1F5F9] text-[#1D4ED8] hover:bg-[#E2E8F0] flex items-center justify-center transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Paginador */}
        <div className="px-5 py-4 border-t border-[#E2E8F0] bg-[#F8FAFC] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <span className="text-[#64748B] font-mono">
            Mostrando {bienes.length} de {total} activos &bull; Página {page} de {totalPages}
          </span>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <Button
              variant="translucent"
              size="sm"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Anterior</span>
            </Button>
            <Button
              variant="translucent"
              size="sm"
              disabled={page >= totalPages || isLoading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              <span>Siguiente</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
