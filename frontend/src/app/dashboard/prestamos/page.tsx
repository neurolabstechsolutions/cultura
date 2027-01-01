'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import { PrestamoSemaforoItem, Bien } from '@/types/api';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { formatDateTime } from '@/lib/utils';
import {
  Plus,
  RotateCcw,
  Loader2,
} from 'lucide-react';

export default function PrestamosPage() {
  const [prestamos, setPrestamos] = useState<PrestamoSemaforoItem[]>([]);
  const [resumen, setResumen] = useState({ totalActivos: 0, verde: 0, amarillo: 0, rojo: 0 });
  const [bienesDisponibles, setBienesDisponibles] = useState<Bien[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedBienesIds, setSelectedBienesIds] = useState<string[]>([]);
  const [externoNombre, setExternoNombre] = useState('');
  const [externoDocumento, setExternoDocumento] = useState('');
  const [externoTelefono, setExternoTelefono] = useState('');
  const [eventoMotivo, setEventoMotivo] = useState('');
  const [fechaLimite, setFechaLimite] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
    <div className="space-y-6">
      <section className="surface-1 rounded-[10px] p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] uppercase font-medium text-[#64748B] tracking-[0.04em]">
                CONTROL DE CUSTODIA TEMPORAL
              </span>
              <span className="text-[#CBD5E1]" aria-hidden="true">&bull;</span>
              <span className="text-[11px] font-mono font-medium text-[#0F172A]">
                SEMÁFORO 24 HORAS
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-[-0.025em] mt-1">
              Préstamos y Semáforo Notarial
            </h1>
            <p className="text-[14px] text-[#64748B] mt-1">
              Monitoreo estricto de instrumentos, equipos y obras prestadas a terceros para eventos culturales.
            </p>
          </div>

          <Button
            variant="primary"
            size="md"
            onClick={() => {
              setErrorMsg(null);
              setIsModalOpen(true);
            }}
            icon={<Plus className="w-4 h-4" aria-hidden="true" />}
          >
            Registrar Préstamo Temporal
          </Button>
        </div>
      </section>

      <section className="surface-1 rounded-[10px] overflow-hidden">
        <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0] grid grid-cols-1 sm:grid-cols-3 text-xs">
          <div className="p-5 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-mono uppercase font-medium text-[#047857] block">
                01 &bull; Término Vigente (&gt; 24h)
              </span>
              <span className="text-2xl font-bold font-mono text-[#0F172A] mt-1 block">
                {resumen.verde} activos
              </span>
              <span className="text-xs text-[#64748B]">Dentro del plazo convenido</span>
            </div>
            <div className="w-9 h-9 rounded-full bg-[#F1F5F9] text-[#047857] flex items-center justify-center font-mono font-bold text-xs shrink-0">
              V
            </div>
          </div>

          <div className="p-5 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-mono uppercase font-medium text-[#B45309] block">
                02 &bull; Alerta Preventiva (&le; 24h)
              </span>
              <span className="text-2xl font-bold font-mono text-[#0F172A] mt-1 block">
                {resumen.amarillo} activos
              </span>
              <span className="text-xs text-[#64748B]">Vencimiento en curso hoy</span>
            </div>
            <div className="w-9 h-9 rounded-full bg-[#F1F5F9] text-[#B45309] flex items-center justify-center font-mono font-bold text-xs shrink-0">
              A
            </div>
          </div>

          <div className="p-5 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-mono uppercase font-medium text-[#DC2626] block">
                03 &bull; Plazo Vencido (En Mora)
              </span>
              <span className="text-2xl font-bold font-mono text-[#0F172A] mt-1 block">
                {resumen.rojo} activos
              </span>
              <span className="text-xs text-[#64748B]">Requiere reintegro inmediato</span>
            </div>
            <div className="w-9 h-9 rounded-full bg-[#F1F5F9] text-[#DC2626] flex items-center justify-center font-mono font-bold text-xs shrink-0">
              R
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="p-16 text-center text-[#64748B] flex flex-col items-center justify-center gap-2.5">
            <Loader2 className="w-7 h-7 animate-spin text-[#1D4ED8]" aria-hidden="true" />
            <p className="text-xs font-mono text-[#0F172A]">Calculando términos y semáforo notarial...</p>
          </div>
        ) : prestamos.length === 0 ? (
          <div className="p-16 text-center text-[#64748B] text-sm">
            No hay préstamos temporales activos en este momento. Todos los bienes están en sede o almacén.
          </div>
        ) : (
          <>
            <div className="md:hidden divide-y divide-[#E2E8F0]">
              {prestamos.map((item) => {
                const limitDate = item.fechaLimite || (item as { fechaLimiteDevolucion?: string }).fechaLimiteDevolucion || '';
                return (
                  <div key={item.movimientoId} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono font-semibold text-[#0F172A] text-xs">
                          {item.numeroActa}
                        </span>
                        <p className="text-sm font-medium text-[#0F172A] mt-0.5">
                          {item.solicitante || 'Funcionario'}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          C.C. {item.documento} &bull; {item.eventoMotivo || 'Evento Cultural'}
                        </p>
                      </div>
                      <Badge
                        variant={
                          item.semaforo === 'ROJO'
                            ? 'danger'
                            : item.semaforo === 'AMARILLO'
                              ? 'warning'
                              : 'success'
                        }
                      >
                        {item.semaforo === 'ROJO' ? 'ROJO' : item.semaforo === 'AMARILLO' ? '<= 24H' : 'VIGENTE'}
                      </Badge>
                    </div>

                    <div className="text-xs text-[#0F172A] space-y-1 bg-white p-3 rounded-[10px] border border-[#E2E8F0]">
                      {item.bienes.map((b) => (
                        <div key={b.placa} className="truncate">
                          <span className="font-mono font-semibold text-[#0F172A] mr-2">{b.placa}</span>
                          <span className="text-[#64748B]">{b.nombre}</span>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="font-mono text-xs text-[#64748B]">
                        Límite: {limitDate ? formatDateTime(limitDate) : 'N/A'}
                      </span>
                      <Button
                        size="sm"
                        variant="translucent"
                        onClick={() => {
                          setDevolucionItem(item);
                          setObservacionRetorno('');
                        }}
                        icon={<RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />}
                      >
                        Recibir
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div tabIndex={0} role="region" aria-label="Tabla de préstamos vigentes" className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-[13px] border-collapse">
                <caption className="visually-hidden">Préstamos temporales vigentes y su semáforo de retorno</caption>
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] font-medium font-mono text-[11px] uppercase">
                  <tr>
                    <th scope="col" className="px-5 py-3.5">Semáforo</th>
                    <th scope="col" className="px-5 py-3.5">Acta de Préstamo</th>
                    <th scope="col" className="px-5 py-3.5">Bienes Involucrados</th>
                    <th scope="col" className="px-5 py-3.5">Tercero / Receptor</th>
                    <th scope="col" className="px-5 py-3.5">Evento / Destino</th>
                    <th scope="col" className="px-5 py-3.5">Fecha Límite Pactada</th>
                    <th scope="col" className="px-5 py-3.5 text-center">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {prestamos.map((item) => {
                    const limitDate = item.fechaLimite || (item as { fechaLimiteDevolucion?: string }).fechaLimiteDevolucion || '';
                    return (
                      <tr key={item.movimientoId} className="hover:bg-[#F8FAFC] transition-colors">
                        <td className="px-5 py-3.5">
                          <Badge
                            variant={
                              item.semaforo === 'ROJO'
                                ? 'danger'
                                : item.semaforo === 'AMARILLO'
                                  ? 'warning'
                                  : 'success'
                            }
                          >
                            {item.semaforo === 'ROJO'
                              ? 'ROJO (VENCIDO)'
                              : item.semaforo === 'AMARILLO'
                                ? 'AMARILLO (<=24H)'
                                : 'VERDE (VIGENTE)'}
                          </Badge>
                        </td>
                        <th scope="row" className="px-5 py-3.5 font-mono font-semibold text-[#0F172A] text-xs">
                          {item.numeroActa}
                        </th>
                        <td className="px-5 py-3.5">
                          <div className="space-y-0.5">
                            {item.bienes.map((b) => (
                              <div key={b.placa} className="text-[#0F172A] text-xs">
                                <span className="font-mono font-semibold mr-1.5">{b.placa}</span>
                                <span className="text-[#64748B]">{b.nombre}</span>
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-[#0F172A]">
                          <span className="font-medium block">{item.solicitante || 'Funcionario'}</span>
                          <span className="font-mono text-[11px] text-[#64748B]">C.C. {item.documento}</span>
                        </td>
                        <td className="px-5 py-3.5 text-[#64748B] max-w-xs truncate">
                          {item.eventoMotivo || 'Préstamo para evento'}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-[#0F172A] text-xs">
                          {limitDate ? formatDateTime(limitDate) : 'N/A'}
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <Button
                            size="sm"
                            variant="translucent"
                            onClick={() => {
                              setDevolucionItem(item);
                              setObservacionRetorno('');
                            }}
                            icon={<RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />}
                          >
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
      </section>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Expedir Préstamo Notarial para Evento Cultural"
        description="Emisión oficial con asignación de fecha de retorno y acta firmada SHA-256."
      >
        <form onSubmit={handleCrearPrestamo} className="space-y-4 text-xs">
          {errorMsg && (
            <div role="alert" className="p-3 bg-[#F1F5F9] border border-[#FECACA] text-[#DC2626] rounded-[10px]">
              {errorMsg}
            </div>
          )}

          <div>
            <span className="block font-medium text-[#0F172A] mb-1.5">
              Seleccionar Activos Disponibles
            </span>
            <div className="max-h-40 overflow-y-auto border border-[#E2E8F0] rounded-lg p-2 bg-white space-y-1">
              {bienesDisponibles.length === 0 ? (
                <p className="text-[#64748B] p-2">No hay bienes con estado DISPONIBLE.</p>
              ) : (
                bienesDisponibles.map((b) => (
                  <label key={b.id} className="flex items-center gap-2 p-1.5 hover:bg-white rounded-[8px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedBienesIds.includes(b.id)}
                      onChange={(e) => {
                        if (e.target.checked) setSelectedBienesIds([...selectedBienesIds, b.id]);
                        else setSelectedBienesIds(selectedBienesIds.filter((id) => id !== b.id));
                      }}
                      className="rounded border-[#E2E8F0] bg-white text-[#1D4ED8]"
                    />
                    <span className="font-mono font-semibold text-[#0F172A]">{b.placaInventario}</span>
                    <span className="text-[#64748B] truncate">{b.nombre}</span>
                  </label>
                ))
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="prest-nombre" className="block font-medium text-[#0F172A] mb-1.5">Nombre del Responsable / Tercero *</label>
              <input
                id="prest-nombre"
                type="text"
                required
                placeholder="Nombre completo"
                value={externoNombre}
                onChange={(e) => setExternoNombre(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#E2E8F0] rounded-[10px] bg-white text-[#0F172A] placeholder-[#94A3B8] focus-visible:outline-none focus-visible:border-[#1D4ED8]"
              />
            </div>
            <div>
              <label htmlFor="prest-doc" className="block font-medium text-[#0F172A] mb-1.5">Cédula / Documento *</label>
              <input
                id="prest-doc"
                type="text"
                required
                placeholder="N° de documento"
                value={externoDocumento}
                onChange={(e) => setExternoDocumento(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#E2E8F0] rounded-[10px] bg-white text-[#0F172A] font-mono placeholder-[#94A3B8] focus-visible:outline-none focus-visible:border-[#1D4ED8]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="prest-tel" className="block font-medium text-[#0F172A] mb-1.5">Teléfono de Contacto</label>
              <input
                id="prest-tel"
                type="text"
                placeholder="Ej: 3123456789"
                value={externoTelefono}
                onChange={(e) => setExternoTelefono(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#E2E8F0] rounded-[10px] bg-white text-[#0F172A] placeholder-[#94A3B8] focus-visible:outline-none focus-visible:border-[#1D4ED8]"
              />
            </div>
            <div>
              <label htmlFor="prest-fecha" className="block font-medium text-[#0F172A] mb-1.5">Fecha y Hora Límite *</label>
              <input
                id="prest-fecha"
                type="datetime-local"
                required
                value={fechaLimite}
                onChange={(e) => setFechaLimite(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#E2E8F0] rounded-[10px] bg-white text-[#0F172A] focus-visible:outline-none focus-visible:border-[#1D4ED8]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prest-motivo" className="block font-medium text-[#0F172A] mb-1.5">Motivo del Préstamo / Evento Cultural *</label>
            <input
              id="prest-motivo"
              type="text"
              required
              placeholder="Ej: Festival Departamental de Teatro Comuna 2"
              value={eventoMotivo}
              onChange={(e) => setEventoMotivo(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#E2E8F0] rounded-[10px] bg-white text-[#0F172A] placeholder-[#94A3B8] focus-visible:outline-none focus-visible:border-[#1D4ED8]"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="secondary" size="sm" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={isSubmitting} size="sm">
              {isSubmitting ? 'Firmando Acta...' : 'Emitir Acta de Préstamo'}
            </Button>
          </div>
        </form>
      </Modal>

      {devolucionItem && (
        <Modal
          isOpen={true}
          onClose={() => setDevolucionItem(null)}
          title="Inspección Física y Liquidación de Retorno"
          description={`Acta de Préstamo: ${devolucionItem.numeroActa} • Responsable: ${devolucionItem.solicitante}`}
        >
          <form onSubmit={handleEjecutarDevolucion} className="space-y-4 text-xs">
            <div className="p-3.5 bg-white border border-[#E2E8F0] rounded-lg">
              <span className="font-medium text-[#0F172A] block mb-1.5">Bienes a Reintegrar al Almacén</span>
              <ul className="list-disc pl-4 space-y-1 text-[#64748B]">
                {devolucionItem.bienes.map((b) => (
                  <li key={b.placa}>
                    <strong className="font-mono text-[#0F172A]">{b.placa}</strong> &bull; {b.nombre}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <label htmlFor="ret-estado" className="block font-medium text-[#0F172A] mb-1.5">
                Calificación del Estado Físico al Momento del Retorno
              </label>
              <select
                id="ret-estado"
                value={estadoFisicoRetorno}
                onChange={(e) => setEstadoFisicoRetorno(e.target.value)}
                className="w-full px-3 py-2.5 border border-[#E2E8F0] rounded-[10px] bg-white text-[#0F172A] focus-visible:outline-none focus-visible:border-[#1D4ED8]"
              >
                <option value="EXCELENTE">EXCELENTE (Sin desgaste apreciable)</option>
                <option value="BUENO">BUENO (Condición operativa normal)</option>
                <option value="REGULAR">REGULAR (Desgaste menor documentado)</option>
                <option value="MALO">MALO (Avería o novedad requerida)</option>
              </select>
            </div>

            <div>
              <label htmlFor="ret-obs" className="block font-medium text-[#0F172A] mb-1.5">
                Observaciones Notariales de Inspección
              </label>
              <textarea
                id="ret-obs"
                rows={3}
                placeholder="Detalle de la inspección física ocular de los instrumentos/equipos..."
                value={observacionRetorno}
                onChange={(e) => setObservacionRetorno(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#E2E8F0] rounded-[10px] bg-white text-[#0F172A] placeholder-[#94A3B8] focus-visible:outline-none focus-visible:border-[#1D4ED8]"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
              <Button type="button" variant="secondary" size="sm" onClick={() => setDevolucionItem(null)}>
                Cancelar
              </Button>
              <Button type="submit" variant="primary" disabled={isReturning} size="sm">
                {isReturning ? 'Liquidando Reintegro...' : 'Aprobar Retorno Físico'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
