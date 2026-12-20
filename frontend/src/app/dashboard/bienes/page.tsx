'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Bien, Sede, Categoria } from '@/types/api';
import { Button } from '@/components/ui/Button';
import { EstadoBadge } from '@/components/ui/Badge';
import { formatMoney, formatDate } from '@/lib/utils';
import {
  Package,
  Plus,
  Search,
  Filter,
  QrCode,
  Eye,
  FileDown,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Tag,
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
    <div className="space-y-5">
      {/* Encabezado Oficial */}
      <div className="bg-white border border-slate-200/90 rounded-md p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                REGISTRO PATRIMONIAL Y FISCAL
              </span>
              <span className="text-slate-300">&bull;</span>
              <span className="text-[11px] font-mono font-semibold text-slate-700">
                PLACAS CONSECUTIVAS SEC-CULT
              </span>
            </div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight mt-1">
              Catálogo Notarial de Inventario de Bienes
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Registro público de activos devolutivos, consumibles y patrimonio cultural de la Secretaría de Cultura.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-3 py-1.5 rounded border border-slate-200">
              {total} Activos Catalogados
            </span>
            <Link href="/dashboard/bienes/nuevo">
              <Button size="sm" className="bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs h-9 shadow-xs">
                <Plus className="w-3.5 h-3.5 mr-1.5" />
                Registrar Nuevo Activo
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Libro Maestro de Inventario (Tabla y Filtros Integrados - Sin Tarjetas Sueltas) */}
      <div className="bg-white border border-slate-200/90 rounded-md shadow-xs overflow-hidden">
        {/* Barra de Filtros Integrada */}
        <div className="p-4 border-b border-slate-200 bg-slate-50/70 grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
          {/* Buscador */}
          <div className="md:col-span-5 relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Buscar por placa, serial, nombre o marca..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          {/* Filtro Sede */}
          <div className="md:col-span-3">
            <select
              value={selectedSede}
              onChange={(e) => {
                setSelectedSede(e.target.value);
                setPage(1);
              }}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-slate-900"
            >
              <option value="">Todas las Sedes</option>
              {sedes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}
                </option>
              ))}
            </select>
          </div>

          {/* Filtro Categoría */}
          <div className="md:col-span-2">
            <select
              value={selectedCategoria}
              onChange={(e) => {
                setSelectedCategoria(e.target.value);
                setPage(1);
              }}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-slate-900"
            >
              <option value="">Todas las Categorías</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </div>

          {/* Filtro Estado */}
          <div className="md:col-span-2">
            <select
              value={selectedEstadoOp}
              onChange={(e) => {
                setSelectedEstadoOp(e.target.value);
                setPage(1);
              }}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-slate-900"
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

        {/* Tabla Notarial de Activos */}
        {isLoading ? (
          <div className="p-16 text-center text-slate-500 flex flex-col items-center justify-center gap-2">
            <Loader2 className="w-7 h-7 animate-spin text-slate-800" />
            <p className="text-xs font-semibold text-slate-800">Cargando inventario público...</p>
          </div>
        ) : bienes.length === 0 ? (
          <div className="p-16 text-center text-slate-400 text-xs">
            No se encontraron bienes con los criterios de búsqueda seleccionados.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold font-mono text-[10px] uppercase">
                <tr>
                  <th className="px-4 py-3">Placa Institucional</th>
                  <th className="px-4 py-3">Nombre del Activo</th>
                  <th className="px-4 py-3">Categoría / Tipo</th>
                  <th className="px-4 py-3">Sede Territorial</th>
                  <th className="px-4 py-3">Estado Operativo</th>
                  <th className="px-4 py-3 text-right">Valor Compra</th>
                  <th className="px-4 py-3 text-center">Acciones Notariales</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bienes.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-2.5 font-mono font-bold text-slate-900 text-xs">
                      {b.placaInventario}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-slate-900">
                      {b.nombre}
                      {(b.marca || b.modelo) && (
                        <span className="block text-[10px] text-slate-500 font-normal">
                          {b.marca} {b.modelo} {b.serialFabricante ? `&bull; SN: ${b.serialFabricante}` : ''}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">
                      <span className="font-medium text-slate-800">{b.categoria?.nombre}</span>
                      <span className="block text-[10px] text-slate-400">{b.categoria?.tipoBien}</span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {b.sedeActual?.nombre}
                    </td>
                    <td className="px-4 py-2.5">
                      <EstadoBadge estado={b.estadoOperativo} />
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-900 font-medium">
                      {formatMoney(b.valorAdquisicion)}
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => handleDescargarEtiqueta(b.id, b.placaInventario)}
                          title="Descargar Etiqueta Adhesiva Térmica con QR en PDF"
                          className="p-1 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                        >
                          <QrCode className="w-4 h-4" />
                        </button>
                        <Link
                          href={`/dashboard/bienes/detalle?id=${b.id}`}
                          title="Ver Ficha Técnica y Expediente"
                          className="p-1 rounded text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Paginador Notarial */}
        <div className="p-3 border-t border-slate-200 bg-slate-50/50 flex items-center justify-between text-xs">
          <span className="text-slate-500 font-mono text-[11px]">
            Mostrando {bienes.length} de {total} activos &bull; Página {page} de {totalPages}
          </span>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="text-xs h-7 px-2"
            >
              <ChevronLeft className="w-3.5 h-3.5 mr-1" /> Anterior
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages || isLoading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="text-xs h-7 px-2"
            >
              Siguiente <ChevronRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
