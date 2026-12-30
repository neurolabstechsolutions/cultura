'use client';

import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { formatDate } from '@/lib/utils';
import {
  Eye,
  Copy,
  ChevronLeft,
  ChevronRight,
  Loader2,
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
        return <Badge variant="success">INSERT</Badge>;
      case 'UPDATE':
        return <Badge variant="info">UPDATE</Badge>;
      case 'SOFT_DELETE':
        return <Badge variant="danger">SOFT_DELETE</Badge>;
      default:
        return <Badge variant="neutral">{accion}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <section className="surface-1 rounded-[20px] p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] uppercase font-medium text-[#999999] tracking-[0.04em]">
                TRAZABILIDAD FORENSE INMUTABLE
              </span>
              <span className="text-white/25" aria-hidden="true">&bull;</span>
              <span className="text-[11px] font-mono font-medium text-white">
                CERO BORRADO FÍSICO
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-[-0.04em] mt-1">
              Auditoría e Historial Inmutable
            </h1>
            <p className="text-[14px] text-[#999999] mt-1">
              Registro secuencial de mutaciones en base de datos con captura de estados anteriores y nuevos.
            </p>
          </div>

          <span className="font-mono text-xs font-medium text-white bg-[#1F1F1F] px-3.5 py-2 rounded-full shadow-[inset_0_0.5px_0_rgba(255,255,255,0.12)] shrink-0">
            {totalLogs} Eventos
          </span>
        </div>
      </section>

      <section className="surface-1 rounded-[20px] overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-white/[0.12] bg-[#000000]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
            <label htmlFor="audit-tabla" className="font-medium text-white">Filtrar por Tabla:</label>
            <select
              id="audit-tabla"
              value={selectedTabla}
              onChange={(e) => {
                setSelectedTabla(e.target.value);
                setPage(1);
              }}
              className="w-full sm:w-auto px-3 py-2 border border-white/[0.12] rounded-[10px] bg-[#141414] text-white text-xs font-medium focus-visible:outline-none focus-visible:border-[#0099FF]"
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

          <div className="text-[#999999] font-mono text-xs">
            Página {page} de {totalPages} ({totalLogs} eventos)
          </div>
        </div>

        {loading ? (
          <div className="p-16 text-center text-[#999999] flex flex-col items-center justify-center gap-2.5">
            <Loader2 className="h-7 w-7 animate-spin text-[#0099FF]" aria-hidden="true" />
            <p className="text-xs font-mono text-white">
              Leyendo registro forense inmutable de la base de datos...
            </p>
          </div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center text-[#999999] text-sm">
            No se encontraron eventos de auditoría para los criterios seleccionados.
          </div>
        ) : (
          <>
            <div className="md:hidden divide-y divide-white/[0.12]">
              {logs.map((log) => (
                <div key={log.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono font-semibold text-white text-xs">
                        {log.tablaAfectada}
                      </span>
                      <p className="text-xs font-medium text-[#999999] mt-0.5">
                        {log.usuario ? log.usuario.nombreCompleto : 'Sistema / Batch'}
                      </p>
                    </div>
                    {getAccionBadge(log.accion)}
                  </div>
                  <div className="flex items-center justify-between text-xs font-mono text-[#999999]">
                    <span>{formatDate(log.createdAt)}</span>
                    <Button
                      variant="translucent"
                      size="sm"
                      onClick={() => handleVerDiff(log)}
                      icon={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
                    >
                      Ver Diff
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            <div tabIndex={0} role="region" aria-label="Tabla de logs de auditoría" className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-[13px] border-collapse">
                <caption className="visually-hidden">Pistas de auditoría inmutable</caption>
                <thead className="bg-[#000000]/60 border-b border-white/[0.12] text-[#999999] font-medium font-mono text-[11px] uppercase">
                  <tr>
                    <th scope="col" className="px-5 py-3.5">Timestamp UTC</th>
                    <th scope="col" className="px-5 py-3.5">Tabla Afectada</th>
                    <th scope="col" className="px-5 py-3.5">Operación</th>
                    <th scope="col" className="px-5 py-3.5">Usuario Responsable</th>
                    <th scope="col" className="px-5 py-3.5">Dirección IP</th>
                    <th scope="col" className="px-5 py-3.5">UUID Registro</th>
                    <th scope="col" className="px-5 py-3.5 text-right">Snapshot Diff</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.12]">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#1F1F1F]/70 transition-colors">
                      <td className="px-5 py-3 font-mono text-[#999999] text-xs">
                        {formatDate(log.createdAt)}
                      </td>
                      <th scope="row" className="px-5 py-3 font-mono font-semibold text-white text-xs">
                        {log.tablaAfectada}
                      </th>
                      <td className="px-5 py-3">{getAccionBadge(log.accion)}</td>
                      <td className="px-5 py-3">
                        {log.usuario ? (
                          <div>
                            <span className="font-medium text-white block">{log.usuario.nombreCompleto}</span>
                            <span className="text-[#999999] text-[11px] font-mono">{log.usuario.rol}</span>
                          </div>
                        ) : (
                          <span className="text-[#999999]">Sistema / Batch</span>
                        )}
                      </td>
                      <td className="px-5 py-3 font-mono text-[#999999] text-xs">
                        {log.ipAddress || '127.0.0.1'}
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-[#999999] max-w-[140px] truncate" title={log.registroId}>
                        {log.registroId}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Button
                          variant="translucent"
                          size="sm"
                          onClick={() => handleVerDiff(log)}
                          icon={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
                        >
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

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-4 border-t border-white/[0.12] bg-[#000000]/40">
            <Button
              variant="translucent"
              size="sm"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Anterior</span>
            </Button>
            <span className="text-xs text-[#999999] font-mono">
              Página {page} de {totalPages}
            </span>
            <Button
              variant="translucent"
              size="sm"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              <span>Siguiente</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        )}
      </section>

      {selectedLog && (
        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title={`Snapshot Forense • Evento #${selectedLog.id}`}
          description={`Operación ${selectedLog.accion} ejecutada sobre la tabla ${selectedLog.tablaAfectada}.`}
          maxWidth="2xl"
        >
          <div className="space-y-4">
            <div className="bg-[#000000] border border-white/[0.12] rounded-[12px] p-3.5 text-xs grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="text-[#999999] block">Registro Afectado</span>
                <span className="font-mono text-white break-all">{selectedLog.registroId}</span>
              </div>
              <div>
                <span className="text-[#999999] block">Fecha y Hora</span>
                <span className="text-white font-mono">{formatDate(selectedLog.createdAt)}</span>
              </div>
              <div>
                <span className="text-[#999999] block">Responsable</span>
                <span className="text-white font-medium">
                  {selectedLog.usuario?.nombreCompleto || 'Sistema'} ({selectedLog.usuario?.rol || 'BATCH'})
                </span>
              </div>
              <div>
                <span className="text-[#999999] block">IP Origen</span>
                <span className="font-mono text-white">{selectedLog.ipAddress || '127.0.0.1'}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="border border-white/[0.12] rounded-[12px] overflow-hidden bg-[#000000]">
                <div className="bg-[#1F1F1F] border-b border-white/[0.12] px-3.5 py-2 flex items-center justify-between">
                  <span className="text-xs font-medium text-[#FB7185]">
                    Datos Anteriores (Pre-Mutación)
                  </span>
                  {selectedLog.accion === 'INSERT' && (
                    <span className="text-[10px] text-[#999999] font-mono">NULL en INSERT</span>
                  )}
                </div>
                <pre className="p-3 text-[11px] font-mono text-white max-h-64 overflow-y-auto whitespace-pre-wrap select-all">
                  {selectedLog.datosAnteriores
                    ? JSON.stringify(selectedLog.datosAnteriores, null, 2)
                    : '(Sin estado anterior - Creación inicial)'}
                </pre>
              </div>

              <div className="border border-white/[0.12] rounded-[12px] overflow-hidden bg-[#000000]">
                <div className="bg-[#1F1F1F] border-b border-white/[0.12] px-3.5 py-2">
                  <span className="text-xs font-medium text-[#4ADE80]">
                    Datos Nuevos (Post-Mutación)
                  </span>
                </div>
                <pre className="p-3 text-[11px] font-mono text-white max-h-64 overflow-y-auto whitespace-pre-wrap select-all">
                  {selectedLog.datosNuevos
                    ? JSON.stringify(selectedLog.datosNuevos, null, 2)
                    : '(Sin estado nuevo)'}
                </pre>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-white/[0.12]">
              <button
                type="button"
                onClick={copiarSnapshot}
                className="text-xs text-[#0099FF] hover:underline flex items-center gap-1.5 font-medium"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                {copiado ? 'JSON Copiado al Portapapeles' : 'Copiar Registro JSON'}
              </button>

              <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
                Cerrar Inspector
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
