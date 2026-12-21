'use client';

import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { formatDate } from '@/lib/utils';
import {
  ShieldCheck,
  Eye,
  Filter,
  Clock,
  User,
  Database,
  Hash,
  Copy,
  ChevronLeft,
  ChevronRight,
  Loader2,
  FileCode,
  ArrowRight,
} from 'lucide-react';

interface AuditLogItem {
  id: string;
  tablaAfectada: string;
  registroId: string;
  accion: 'INSERT' | 'UPDATE' | 'SOFT_DELETE';
  usuarioId: string | null;
  ipAddress: string | null;
  datosAnteriores: any;
  datosNuevos: any;
  createdAt: string;
  usuario?: {
    id: string;
    nombreCompleto: string;
    email: string;
    rol: string;
  } | null;
}

interface AuditResponse {
  data: AuditLogItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export default function AuditoriaPage() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalLogs, setTotalLogs] = useState<number>(0);
  const [selectedTabla, setSelectedTabla] = useState<string>('');

  // Modal de Detalle / Snapshot Diff
  const [selectedLog, setSelectedLog] = useState<AuditLogItem | null>(null);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [copiado, setCopiado] = useState<boolean>(false);

  useEffect(() => {
    cargarLogs();
  }, [page, selectedTabla]);

  const cargarLogs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', '20');
      if (selectedTabla) params.append('tablaAfectada', selectedTabla);

      const res = await api.get<AuditResponse>(`/audit-logs?${params.toString()}`);
      if (res?.data) {
        setLogs(res.data);
        setTotalPages(res.meta?.totalPages || 1);
        setTotalLogs(res.meta?.total || 0);
      }
    } catch (err: any) {
      console.error('Error cargando pistas de auditoría:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleVerDiff = (log: AuditLogItem) => {
    setSelectedLog(log);
    setModalOpen(true);
  };

  const copiarSnapshot = () => {
    if (selectedLog) {
      const snapshot = JSON.stringify(
        {
          id: selectedLog.id,
          tabla: selectedLog.tablaAfectada,
          accion: selectedLog.accion,
          datosAnteriores: selectedLog.datosAnteriores,
          datosNuevos: selectedLog.datosNuevos,
        },
        null,
        2,
      );
      navigator.clipboard.writeText(snapshot);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    }
  };

  const getAccionBadge = (accion: string) => {
    switch (accion) {
      case 'INSERT':
        return (
          <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800">
            INSERT
          </span>
        );
      case 'UPDATE':
        return (
          <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-sky-100 text-sky-800">
            UPDATE
          </span>
        );
      case 'SOFT_DELETE':
        return (
          <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-100 text-rose-800">
            SOFT_DELETE
          </span>
        );
      default:
        return <Badge variant="outline">{accion}</Badge>;
    }
  };

  return (
    <div className="space-y-5">
      {/* Encabezado Oficial */}
      <div className="bg-white border border-slate-200/80 rounded-lg p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                TRAZABILIDAD FORENSE INMUTABLE
              </span>
              <span className="text-slate-300">&bull;</span>
              <span className="text-[11px] font-mono font-semibold text-slate-700">
                CERO BORRADO FÍSICO
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight mt-1">
              Pistas Forenses de Auditoría e Integridad Notarial
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Registro secuencial de mutaciones en base de datos con captura de estados anteriores y nuevos.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-3 py-1.5 rounded border border-slate-200">
              {totalLogs} Eventos
            </span>
          </div>
        </div>
      </div>

      {/* Terminal de Auditoría Forense */}
      <div className="bg-white border border-slate-200/80 rounded-lg overflow-hidden">
        {/* Barra de Filtros Integrada */}
        <div className="p-3.5 sm:p-4 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
            <span className="font-bold text-slate-700">Filtrar por Tabla:</span>
            <select
              value={selectedTabla}
              onChange={(e) => {
                setSelectedTabla(e.target.value);
                setPage(1);
              }}
              className="w-full sm:w-auto px-2.5 py-1.5 border border-slate-300 rounded bg-white text-xs font-medium focus:outline-none focus:ring-1 focus:ring-slate-900"
            >
              <option value="">Todas las Tablas Auditadas</option>
              <option value="bienes">bienes (Inventario de Activos)</option>
              <option value="movimientos">movimientos (Traslados y Préstamos)</option>
              <option value="bajas">bajas (Comité de Bajas)</option>
              <option value="paz_y_salvo">paz_y_salvo (Certificaciones Notariales)</option>
              <option value="usuarios">usuarios (Cuentadantes y Roles)</option>
              <option value="sedes">sedes (Casas de Cultura)</option>
            </select>
          </div>

          <div className="text-slate-500 font-mono text-[11px]">
            Página {page} de {totalPages} ({totalLogs} eventos)
          </div>
        </div>

        {/* Tabla de Logs */}
        {loading ? (
          <div className="p-16 text-center text-slate-500 flex flex-col items-center justify-center gap-2">
            <Loader2 className="h-7 w-7 animate-spin text-slate-800" />
            <p className="text-xs font-semibold text-slate-800">
              Leyendo registro forense inmutable de la base de datos...
            </p>
          </div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs">
            No se encontraron eventos de auditoría para los criterios seleccionados.
          </div>
        ) : (
          <>
            {/* Vista Móvil */}
            <div className="md:hidden divide-y divide-slate-100">
              {logs.map((log) => (
                <div key={log.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-slate-900 text-xs">
                        {log.tablaAfectada}
                      </span>
                      <p className="text-xs font-medium text-slate-700 mt-0.5">
                        {log.usuario ? log.usuario.nombreCompleto : 'Sistema / Batch'}
                      </p>
                    </div>
                    {getAccionBadge(log.accion)}
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
                    <span>{formatDate(log.createdAt)}</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleVerDiff(log)}
                      className="text-xs h-7 px-2.5 border-slate-300"
                    >
                      <Eye className="h-3.5 w-3.5 mr-1" />
                      Ver Diff
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* Vista Escritorio */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold font-mono text-[10px] uppercase">
                  <tr>
                    <th className="px-4 py-3">Timestamp UTC</th>
                    <th className="px-4 py-3">Tabla Afectada</th>
                    <th className="px-4 py-3">Operación</th>
                    <th className="px-4 py-3">Usuario Responsable</th>
                    <th className="px-4 py-3">Dirección IP</th>
                    <th className="px-4 py-3">UUID Registro</th>
                    <th className="px-4 py-3 text-right">Snapshot Diff</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-2.5 font-mono text-slate-600 text-[11px]">
                        {formatDate(log.createdAt)}
                      </td>
                      <td className="px-4 py-2.5 font-mono font-bold text-slate-900">
                        {log.tablaAfectada}
                      </td>
                      <td className="px-4 py-2.5">{getAccionBadge(log.accion)}</td>
                      <td className="px-4 py-2.5">
                        {log.usuario ? (
                          <div>
                            <span className="font-semibold text-slate-900 block">{log.usuario.nombreCompleto}</span>
                            <span className="text-slate-500 text-[10px] font-mono">{log.usuario.rol}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Sistema / Batch</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-500 text-[11px]">
                        {log.ipAddress || '127.0.0.1'}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500 max-w-[140px] truncate" title={log.registroId}>
                        {log.registroId}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleVerDiff(log)}
                          className="text-xs h-7 px-2.5 border-slate-300 hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5 mr-1" />
                          Ver Diff
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Paginador */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-slate-200 bg-slate-50/50">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="text-xs h-8"
            >
              <ChevronLeft className="h-3.5 w-3.5 mr-1" /> Anterior
            </Button>
            <span className="text-xs text-slate-600 font-mono">
              Página {page} de {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="text-xs h-8"
            >
              Siguiente <ChevronRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </div>
        )}
      </div>

      {/* Modal de Snapshot Diff (Comparativa) */}
      {selectedLog && (
        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title={`Snapshot Forense de Auditoría • Evento #${selectedLog.id}`}
          description={`Operación ${selectedLog.accion} ejecutada sobre la tabla ${selectedLog.tablaAfectada}.`}
        >
          <div className="space-y-4">
            <div className="bg-slate-50 border border-slate-200 rounded p-3 text-xs grid grid-cols-2 gap-2">
              <div>
                <span className="text-slate-500 font-medium">Registro Afectado:</span>
                <span className="block font-mono text-slate-900">{selectedLog.registroId}</span>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Fecha y Hora:</span>
                <span className="block text-slate-900">{formatDate(selectedLog.createdAt)}</span>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Responsable:</span>
                <span className="block text-slate-900 font-semibold">
                  {selectedLog.usuario?.nombreCompleto || 'Sistema'} ({selectedLog.usuario?.rol || 'BATCH'})
                </span>
              </div>
              <div>
                <span className="text-slate-500 font-medium">IP Origen:</span>
                <span className="block font-mono text-slate-900">{selectedLog.ipAddress || '127.0.0.1'}</span>
              </div>
            </div>

            {/* Comparativa JSON Lado a Lado */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="border border-slate-300 rounded overflow-hidden">
                <div className="bg-red-50 border-b border-red-200 px-3 py-1.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-red-900">
                    Datos Anteriores (Pre-Mutación)
                  </span>
                  {selectedLog.accion === 'INSERT' && (
                    <span className="text-[10px] text-slate-500 italic">NULL en INSERT</span>
                  )}
                </div>
                <pre className="p-3 bg-white text-[11px] font-mono text-slate-700 max-h-64 overflow-y-auto whitespace-pre-wrap select-all">
                  {selectedLog.datosAnteriores
                    ? JSON.stringify(selectedLog.datosAnteriores, null, 2)
                    : '(Sin estado anterior - Creación inicial)'}
                </pre>
              </div>

              <div className="border border-slate-300 rounded overflow-hidden">
                <div className="bg-emerald-50 border-b border-emerald-200 px-3 py-1.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-900">
                    Datos Nuevos (Post-Mutación)
                  </span>
                </div>
                <pre className="p-3 bg-white text-[11px] font-mono text-slate-700 max-h-64 overflow-y-auto whitespace-pre-wrap select-all">
                  {selectedLog.datosNuevos
                    ? JSON.stringify(selectedLog.datosNuevos, null, 2)
                    : '(Sin estado nuevo)'}
                </pre>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-200">
              <button
                onClick={copiarSnapshot}
                className="text-xs text-slate-600 hover:text-slate-900 flex items-center gap-1 font-medium"
              >
                <Copy className="h-3.5 w-3.5" />
                {copiado ? 'JSON Copiado al Portapapeles!' : 'Copiar Registro JSON'}
              </button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setModalOpen(false)}
              >
                Cerrar Inspector
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
