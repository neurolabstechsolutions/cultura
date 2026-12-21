'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import { PrestamoSemaforoItem, Bien } from '@/types/api';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { formatDateTime } from '@/lib/utils';
import {
  ClockAlert,
  Plus,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Clock,
  Loader2,
  ShieldCheck,
  Calendar,
} from 'lucide-react';

export default function PrestamosPage() {
  const [prestamos, setPrestamos] = useState<PrestamoSemaforoItem[]>([]);
  const [resumen, setResumen] = useState({ totalActivos: 0, verde: 0, amarillo: 0, rojo: 0 });
  const [bienesDisponibles, setBienesDisponibles] = useState<Bien[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal Nuevo Préstamo
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedBienesIds, setSelectedBienesIds] = useState<string[]>([]);
  const [externoNombre, setExternoNombre] = useState('');
  const [externoDocumento, setExternoDocumento] = useState('');
  const [externoTelefono, setExternoTelefono] = useState('');
  const [eventoMotivo, setEventoMotivo] = useState('');
  const [fechaLimite, setFechaLimite] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Modal Devolución
  const [devolucionItem, setDevolucionItem] = useState<PrestamoSemaforoItem | null>(null);
  const [estadoFisicoRetorno, setEstadoFisicoRetorno] = useState('BUENO');
  const [observacionRetorno, setObservacionRetorno] = useState('');
  const [isReturning, setIsReturning] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [semRes, bienesRes]: any = await Promise.all([
        api.get('/movimientos/prestamos/semaforo'),
        api.get('/bienes', { limit: 100 }),
      ]);
      setPrestamos(semRes?.prestamos || []);
      setResumen(semRes?.resumen || { totalActivos: 0, verde: 0, amarillo: 0, rojo: 0 });
      setBienesDisponibles((bienesRes?.data || []).filter((b: Bien) => b.estadoOperativo === 'DISPONIBLE'));
    } catch (err) {
      console.error('Error cargando préstamos:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCrearPrestamo = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (selectedBienesIds.length === 0) {
      setErrorMsg('Seleccione al menos un bien para el préstamo.');
      return;
    }
    if (!fechaLimite) {
      setErrorMsg('Defina la fecha límite de retorno.');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.post('/movimientos/prestamo', {
        bienesIds: selectedBienesIds,
        externoNombre,
        externoDocumento,
        externoTelefono: externoTelefono || undefined,
        eventoMotivo,
        fechaLimiteDevolucion: new Date(fechaLimite).toISOString(),
      });

      setIsModalOpen(false);
      setSelectedBienesIds([]);
      setExternoNombre('');
      setExternoDocumento('');
      setExternoTelefono('');
      setEventoMotivo('');
      setFechaLimite('');
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Error registrando el préstamo temporal.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEjecutarDevolucion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!devolucionItem) return;

    setIsReturning(true);
    try {
      const movDet: any = await api.get(`/movimientos/${devolucionItem.movimientoId}`);
      const payloadItems = (movDet?.detalles || []).map((d: any) => ({
        bienId: d.bienId,
        estadoFisico: estadoFisicoRetorno,
        observacionIndividual: observacionRetorno || 'Retorno verificado en almacén',
      }));

      await api.post(`/movimientos/${devolucionItem.movimientoId}/retorno`, {
        items: payloadItems,
        observaciones: observacionRetorno || 'Reintegro formal verificado por Almacén',
      });

      setDevolucionItem(null);
      await loadData();
    } catch (err: any) {
      alert('Error registrando retorno: ' + err.message);
    } finally {
      setIsReturning(false);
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
                CONTROL DE CUSTODIA TEMPORAL
              </span>
              <span className="text-slate-300">&bull;</span>
              <span className="text-[11px] font-mono font-semibold text-slate-700">
                SEMÁFORO 24 HORAS
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight mt-1">
              Préstamos para Festivales y Semáforo Notarial
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Monitoreo estricto de instrumentos, equipos y obras prestadas a terceros para eventos culturales.
            </p>
          </div>

          <Button
            size="sm"
            onClick={() => {
              setErrorMsg(null);
              setIsModalOpen(true);
            }}
            className="w-full md:w-auto bg-[#0B1528] hover:bg-[#162744] text-white font-medium text-xs h-9 shrink-0"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Registrar Préstamo Temporal
          </Button>
        </div>
      </div>

      {/* Terminal de Semáforo Tricolor */}
      <div className="bg-white border border-slate-200/80 rounded-lg overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50/70 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 grid grid-cols-1 sm:grid-cols-3 text-xs">
          <div className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-mono uppercase font-bold text-emerald-800 block">
                01 &bull; Término Vigente (&gt; 24h)
              </span>
              <span className="text-xl sm:text-2xl font-bold font-mono text-slate-900 mt-0.5 block">
                {resumen.verde} activos
              </span>
              <span className="text-[11px] text-slate-500">Dentro del plazo convenido</span>
            </div>
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs shrink-0">
              V
            </div>
          </div>

          <div className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-mono uppercase font-bold text-amber-800 block">
                02 &bull; Alerta Preventiva (&le; 24h)
              </span>
              <span className="text-xl sm:text-2xl font-bold font-mono text-amber-950 mt-0.5 block">
                {resumen.amarillo} activos
              </span>
              <span className="text-[11px] text-amber-700">Vencimiento en curso hoy</span>
            </div>
            <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-xs shrink-0">
              A
            </div>
          </div>

          <div className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-mono uppercase font-bold text-rose-800 block">
                03 &bull; Plazo Vencido (En Mora)
              </span>
              <span className="text-xl sm:text-2xl font-bold font-mono text-rose-950 mt-0.5 block">
                {resumen.rojo} activos
              </span>
              <span className="text-[11px] text-rose-700">Requiere reintegro o requerimiento</span>
            </div>
            <div className="w-8 h-8 rounded-full bg-rose-100 text-rose-800 flex items-center justify-center font-bold text-xs shrink-0">
              R
            </div>
          </div>
        </div>

        {/* Tabla Notarial de Préstamos */}
        {isLoading ? (
          <div className="p-16 text-center text-slate-500 flex flex-col items-center justify-center gap-2">
            <Loader2 className="w-7 h-7 animate-spin text-slate-800" />
            <p className="text-xs font-semibold text-slate-800">Calculando términos y semáforo notarial...</p>
          </div>
        ) : prestamos.length === 0 ? (
          <div className="p-16 text-center text-slate-400 text-xs">
            No hay préstamos temporales activos en este momento. Todos los bienes están en sede o almacén.
          </div>
        ) : (
          <>
            {/* Vista Móvil */}
            <div className="md:hidden divide-y divide-slate-100">
              {prestamos.map((item) => {
                const limitDate = item.fechaLimite || (item as { fechaLimiteDevolucion?: string }).fechaLimiteDevolucion || '';
                return (
                  <div key={item.movimientoId} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono font-bold text-slate-900 text-xs">
                          {item.numeroActa}
                        </span>
                        <p className="text-sm font-semibold text-slate-900 mt-0.5">
                          {item.solicitante || 'Funcionario'}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          C.C. {item.documento} &bull; {item.eventoMotivo || 'Evento Cultural'}
                        </p>
                      </div>
                      {item.semaforo === 'ROJO' && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-900 border border-rose-300 shrink-0">
                          ROJO
                        </span>
                      )}
                      {item.semaforo === 'AMARILLO' && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 shrink-0">
                          &le;24H
                        </span>
                      )}
                      {item.semaforo === 'VERDE' && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-300 shrink-0">
                          VIGENTE
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-700 space-y-0.5 bg-slate-50 p-2 rounded border border-slate-100">
                      {item.bienes.map((b) => (
                        <div key={b.placa} className="truncate">
                          <span className="font-mono font-bold text-slate-900 mr-1.5">{b.placa}</span>
                          <span>{b.nombre}</span>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="font-mono text-[11px] text-slate-500">
                        Límite: {limitDate ? formatDateTime(limitDate) : 'N/A'}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setDevolucionItem(item);
                          setObservacionRetorno('');
                        }}
                        className="text-xs h-8 px-3 border-slate-300"
                      >
                        <RotateCcw className="w-3.5 h-3.5 mr-1 text-slate-600" />
                        Recibir
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Vista Escritorio */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold font-mono text-[10px] uppercase">
                  <tr>
                    <th className="px-4 py-3">Semáforo</th>
                    <th className="px-4 py-3">Acta de Préstamo</th>
                    <th className="px-4 py-3">Bienes Involucrados</th>
                    <th className="px-4 py-3">Tercero / Funcionario Receptor</th>
                    <th className="px-4 py-3">Evento / Destino Cultural</th>
                    <th className="px-4 py-3">Fecha Límite Pactada</th>
                    <th className="px-4 py-3 text-center">Acción Notarial</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {prestamos.map((item) => {
                    const limitDate = item.fechaLimite || (item as { fechaLimiteDevolucion?: string }).fechaLimiteDevolucion || '';
                    return (
                      <tr key={item.movimientoId} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-4 py-3">
                          {item.semaforo === 'ROJO' && (
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-900 border border-rose-300">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-pulse" />
                              ROJO (VENCIDO)
                            </span>
                          )}
                          {item.semaforo === 'AMARILLO' && (
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-pulse" />
                              AMARILLO (&le;24H)
                            </span>
                          )}
                          {item.semaforo === 'VERDE' && (
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-300">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                              VERDE (VIGENTE)
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono font-bold text-slate-900">
                          {item.numeroActa}
                        </td>
                        <td className="px-4 py-3">
                          <div className="space-y-0.5">
                            {item.bienes.map((b) => (
                              <div key={b.placa} className="text-slate-800">
                                <span className="font-mono font-bold text-slate-900 mr-1.5">{b.placa}</span>
                                <span>{b.nombre}</span>
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          <span className="font-semibold block">{item.solicitante || 'Funcionario'}</span>
                          <span className="font-mono text-[10px] text-slate-500">C.C. {item.documento}</span>
                        </td>
                        <td className="px-4 py-3 text-slate-600 max-w-xs truncate">
                          {item.eventoMotivo || 'Préstamo para evento'}
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-700">
                          {limitDate ? formatDateTime(limitDate) : 'N/A'}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setDevolucionItem(item);
                              setObservacionRetorno('');
                            }}
                            className="text-xs h-7 px-2.5 border-slate-300 hover:bg-slate-100"
                          >
                            <RotateCcw className="w-3.5 h-3.5 mr-1 text-slate-600" />
                            Recepción Física
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Modal Nuevo Préstamo */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Expedir Préstamo Notarial para Evento Cultural"
        description="Emisión oficial con asignación de fecha de retorno y acta firmada SHA-256."
      >
        <form onSubmit={handleCrearPrestamo} className="space-y-4 text-xs">
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Seleccionar Activos Disponibles para Facilitar:
            </label>
            <div className="max-h-40 overflow-y-auto border border-slate-300 rounded p-2 bg-slate-50 space-y-1">
              {bienesDisponibles.length === 0 ? (
                <p className="text-slate-400 italic">No hay bienes con estado DISPONIBLE.</p>
              ) : (
                bienesDisponibles.map((b) => (
                  <label key={b.id} className="flex items-center gap-2 p-1 hover:bg-white rounded cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedBienesIds.includes(b.id)}
                      onChange={(e) => {
                        if (e.target.checked) setSelectedBienesIds([...selectedBienesIds, b.id]);
                        else setSelectedBienesIds(selectedBienesIds.filter((id) => id !== b.id));
                      }}
                      className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                    />
                    <span className="font-mono font-bold text-slate-900">{b.placaInventario}</span>
                    <span className="text-slate-700 truncate">{b.nombre}</span>
                  </label>
                ))
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nombre del Responsable / Tercero *</label>
              <input
                type="text"
                required
                placeholder="Nombre completo"
                value={externoNombre}
                onChange={(e) => setExternoNombre(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Cédula / Documento Identidad *</label>
              <input
                type="text"
                required
                placeholder="N° de documento"
                value={externoDocumento}
                onChange={(e) => setExternoDocumento(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white font-mono focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Teléfono de Contacto</label>
              <input
                type="text"
                placeholder="Ej: 3123456789"
                value={externoTelefono}
                onChange={(e) => setExternoTelefono(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Fecha y Hora Límite de Retorno *</label>
              <input
                type="datetime-local"
                required
                value={fechaLimite}
                onChange={(e) => setFechaLimite(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Motivo del Préstamo / Evento Cultural *</label>
            <input
              type="text"
              required
              placeholder="Ej: Festival Departamental de Teatro Comuna 2"
              value={eventoMotivo}
              onChange={(e) => setEventoMotivo(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              size="sm"
              className="bg-slate-900 hover:bg-slate-800 text-white font-medium"
            >
              {isSubmitting ? 'Firmando Acta...' : 'Emitir Acta de Préstamo'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Devolución Física */}
      {devolucionItem && (
        <Modal
          isOpen={true}
          onClose={() => setDevolucionItem(null)}
          title={`Inspección Física y Liquidación de Retorno`}
          description={`Acta de Préstamo: ${devolucionItem.numeroActa} • Responsable: ${devolucionItem.solicitante}`}
        >
          <form onSubmit={handleEjecutarDevolucion} className="space-y-4 text-xs">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded">
              <span className="font-semibold text-slate-700 block mb-1">Bienes a Reintegrar al Almacén:</span>
              <ul className="list-disc pl-4 space-y-0.5 text-slate-800">
                {devolucionItem.bienes.map((b) => (
                  <li key={b.placa}>
                    <strong className="font-mono">{b.placa}</strong> &bull; {b.nombre}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Calificación del Estado Físico al Momento del Retorno:
              </label>
              <select
                value={estadoFisicoRetorno}
                onChange={(e) => setEstadoFisicoRetorno(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white font-semibold focus:outline-none focus:ring-1 focus:ring-slate-900"
              >
                <option value="EXCELENTE">EXCELENTE (Sin desgaste apreciable)</option>
                <option value="BUENO">BUENO (Condición operativa normal)</option>
                <option value="REGULAR">REGULAR (Desgaste menor documentado)</option>
                <option value="MALO">MALO (Avería o novedad requerida)</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Observaciones Notariales de Inspección:
              </label>
              <textarea
                rows={3}
                placeholder="Detalle de la inspección física ocular de los instrumentos/equipos..."
                value={observacionRetorno}
                onChange={(e) => setObservacionRetorno(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <Button type="button" variant="outline" size="sm" onClick={() => setDevolucionItem(null)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isReturning}
                size="sm"
                className="bg-emerald-800 hover:bg-emerald-900 text-white font-medium"
              >
                {isReturning ? 'Liquidando Reintegro...' : 'Aprobar Retorno Físico'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
