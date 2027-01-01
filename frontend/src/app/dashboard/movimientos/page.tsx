'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import { Movimiento, Sede, Usuario, Bien } from '@/types/api';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { TechnicalFlow } from '@/components/ui/TechnicalFlow';
import { formatDateTime } from '@/lib/utils';
import {
  Plus,
  CheckCircle2,
  Loader2,
  Download,
  Copy,
} from 'lucide-react';

export default function MovimientosPage() {
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [sedes, setSedes] = useState<Sede[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [bienesDisponibles, setBienesDisponibles] = useState<Bien[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedBienesIds, setSelectedBienesIds] = useState<string[]>([]);
  const [sedeDestinoId, setSedeDestinoId] = useState('');
  const [usuarioRecibeId, setUsuarioRecibeId] = useState('');
  const [motivo, setMotivo] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [actaGenerada, setActaGenerada] = useState<{ id: string; numeroActa: string; hash: string } | null>(null);
  const [copiadoHash, setCopiadoHash] = useState(false);

  const loadMovimientos = useCallback(async () => {
    setIsLoading(true);
    try {
      const [movData, sedesData, usersData, bienesData]: any = await Promise.all([
        api.get('/movimientos', { limit: 50 }),
        api.get('/sedes'),
        api.get('/usuarios', { limit: 100 }),
        api.get('/bienes', { limit: 100 }),
      ]);
      setMovimientos(movData?.data || []);
      setSedes(sedesData || []);
      setUsuarios(usersData?.data || []);
      setBienesDisponibles((bienesData?.data || []).filter((b: Bien) => b.estadoOperativo !== 'DADO_DE_BAJA' && b.estadoOperativo !== 'EN_PRESTAMO'));
    } catch (err) {
      console.error('Error cargando movimientos:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMovimientos();
  }, [loadMovimientos]);

  const handleDescargarActa = async (movId: string, numeroActa: string) => {
    try {
      await api.download(`/movimientos/${movId}/pdf`, `${numeroActa}.pdf`);
    } catch (err: any) {
      alert('Error descargando acta: ' + err.message);
    }
  };

  const handleToggleBien = (id: string) => {
    setSelectedBienesIds((prev) =>
      prev.includes(id) ? prev.filter((bId) => bId !== id) : [...prev, id]
    );
  };

  const handleCrearTraslado = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (selectedBienesIds.length === 0) {
      setErrorMsg('Debe seleccionar al menos un bien para trasladar.');
      return;
    }
    if (!sedeDestinoId) {
      setErrorMsg('Debe seleccionar la sede de destino.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res: any = await api.post('/movimientos/traslado', {
        sedeDestinoId,
        usuarioRecibeId: usuarioRecibeId || undefined,
        motivo,
        observaciones: observaciones || undefined,
        bienesIds: selectedBienesIds,
      });

      setIsModalOpen(false);
      setSelectedBienesIds([]);
      setSedeDestinoId('');
      setUsuarioRecibeId('');
      setMotivo('');
      setObservaciones('');

      setActaGenerada({
        id: res.id,
        numeroActa: res.numeroActa,
        hash: res.hashIntegridad,
      });

      await loadMovimientos();
    } catch (err: any) {
      setErrorMsg(err.message || 'Error registrando el traslado.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const copiarHash = (hash: string) => {
    navigator.clipboard.writeText(hash);
    setCopiadoHash(true);
    setTimeout(() => setCopiadoHash(false), 2000);
  };

  return (
    <div className="space-y-6">
      <section className="surface-1 rounded-[10px] p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] uppercase font-medium text-[#64748B] tracking-[0.04em]">
                TRAZABILIDAD Y REGISTRO NOTARIAL
              </span>
              <span className="text-[#CBD5E1]" aria-hidden="true">&bull;</span>
              <span className="text-[11px] font-mono font-medium text-[#0F172A]">
                ACTAS SHA-256
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-[-0.025em] mt-1">
              Actas y Traslados de Inventario
            </h1>
            <p className="text-[14px] text-[#64748B] mt-1">
              Reubicación física de activos entre sedes territoriales y traspaso legal de cuentadantes.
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
            Generar Traslado Notarial
          </Button>
        </div>
      </section>

      <TechnicalFlow activeIndex={1} />

      <section className="surface-1 rounded-[10px] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <span className="font-medium text-[#0F172A]">
            Registro Histórico de Actas Emitidas ({movimientos.length})
          </span>
          <span className="font-mono text-[#64748B]">
            Integridad verificada SHA-256
          </span>
        </div>

        {isLoading ? (
          <div className="p-16 text-center text-[#64748B] flex flex-col items-center justify-center gap-2.5">
            <Loader2 className="w-7 h-7 animate-spin text-[#1D4ED8]" aria-hidden="true" />
            <p className="text-xs font-mono text-[#0F172A]">Cargando libro de actas...</p>
          </div>
        ) : movimientos.length === 0 ? (
          <div className="p-16 text-center text-[#64748B] text-sm">
            No se registran movimientos ni actas en la base de datos institucional.
          </div>
        ) : (
          <>
            <div className="md:hidden divide-y divide-[#E2E8F0]">
              {movimientos.map((m) => (
                <div key={m.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono font-semibold text-[#0F172A] text-xs">
                        {m.numeroActa}
                      </span>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        {m.sedeOrigen?.nombre || 'Bodega Central'} &rarr;{' '}
                        <span className="font-medium text-[#0F172A]">{m.sedeDestino?.nombre || m.externoNombre || 'Externo'}</span>
                      </p>
                    </div>
                    <Badge variant="default">{m.tipoMovimiento}</Badge>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#64748B]">
                    <span className="truncate">
                      Entrega: {m.usuarioEntrega?.nombreCompleto}
                    </span>
                    <span className="font-mono shrink-0">{formatDateTime(m.createdAt)}</span>
                  </div>
                  <div className="pt-1 flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-[#64748B] bg-white px-2.5 py-1 rounded-[6px] border border-[#E2E8F0]">
                      SHA: {m.hashIntegridad?.substring(0, 10)}...
                    </span>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleDescargarActa(m.id, m.numeroActa)}
                      icon={<Download className="w-3.5 h-3.5" aria-hidden="true" />}
                    >
                      Descargar PDF
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-label="Registro histórico de actas"
              className="hidden md:block overflow-x-auto"
            >
              <table className="w-full text-left text-[13px] border-collapse">
                <caption className="visually-hidden">
                  Actas oficiales de traslado y movimiento patrimonial
                </caption>
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] font-medium font-mono text-[11px] uppercase">
                  <tr>
                    <th scope="col" className="px-5 py-3.5">N° Acta Notarial</th>
                    <th scope="col" className="px-5 py-3.5">Tipo Operación</th>
                    <th scope="col" className="px-5 py-3.5">Fecha y Hora</th>
                    <th scope="col" className="px-5 py-3.5">Origen &rarr; Destino</th>
                    <th scope="col" className="px-5 py-3.5">Entrega / Recibe</th>
                    <th scope="col" className="px-5 py-3.5">Firma Digital SHA-256</th>
                    <th scope="col" className="px-5 py-3.5 text-center">Documento PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {movimientos.map((m) => (
                    <tr key={m.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <th scope="row" className="px-5 py-3 font-mono font-semibold text-[#0F172A] whitespace-nowrap text-xs">
                        {m.numeroActa}
                      </th>
                      <td className="px-5 py-3 whitespace-nowrap">
                        <Badge variant="default">{m.tipoMovimiento}</Badge>
                      </td>
                      <td className="px-5 py-3 font-mono text-[#64748B] whitespace-nowrap text-xs">
                        {formatDateTime(m.createdAt)}
                      </td>
                      <td className="px-5 py-3 text-[#64748B] whitespace-nowrap">
                        {m.sedeOrigen?.nombre || 'Bodega Central'} &rarr;{' '}
                        <span className="font-medium text-[#0F172A]">
                          {m.sedeDestino?.nombre || m.externoNombre || 'Externo'}
                        </span>
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        <span className="block font-medium text-[#0F172A]">{m.usuarioEntrega?.nombreCompleto}</span>
                        <span className="block text-[11px] text-[#64748B]">
                          Recibe: {m.usuarioRecibe?.nombreCompleto || m.externoNombre || 'N/A'}
                        </span>
                      </td>
                      <td className="px-5 py-3 font-mono text-[11px] text-[#64748B] whitespace-nowrap" title={m.hashIntegridad}>
                        <span className="bg-white px-2 py-1 rounded-[6px] border border-[#E2E8F0]">
                          {m.hashIntegridad?.substring(0, 12)}...
                        </span>
                      </td>
                      <td className="px-5 py-3 text-center">
                        <Button
                          variant="translucent"
                          size="sm"
                          onClick={() => handleDescargarActa(m.id, m.numeroActa)}
                          icon={<Download className="w-3.5 h-3.5" aria-hidden="true" />}
                        >
                          PDF
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Modal Nuevo Traslado */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Generar Acta Oficial de Traslado Masivo"
        description="Formalice la reubicación de activos con cálculo de firma digital SHA-256."
      >
        <form onSubmit={handleCrearTraslado} className="space-y-4 text-xs">
          {errorMsg && (
            <div role="alert" className="p-3 bg-[#F1F5F9] border border-[#FECACA] text-[#DC2626] rounded-[10px]">
              {errorMsg}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-medium text-[#0F172A]">
                Seleccione los Activos a Trasladar
              </span>
              <span className="font-mono text-[11px] text-[#1D4ED8]">
                {selectedBienesIds.length} seleccionados
              </span>
            </div>
            <div className="max-h-48 overflow-y-auto border border-[#E2E8F0] rounded-lg p-2 bg-white space-y-1">
              {bienesDisponibles.length === 0 ? (
                <p className="text-[#64748B] p-2">No hay bienes disponibles para trasladar.</p>
              ) : (
                bienesDisponibles.map((b) => (
                  <label
                    key={b.id}
                    className="flex items-center gap-2.5 p-2 hover:bg-white rounded-[8px] cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={selectedBienesIds.includes(b.id)}
                      onChange={() => handleToggleBien(b.id)}
                      className="rounded border-[#E2E8F0] bg-white text-[#1D4ED8] focus:ring-[#2563EB]"
                    />
                    <span className="font-mono font-semibold text-[#0F172A] text-xs">{b.placaInventario}</span>
                    <span className="text-[#0F172A] truncate">{b.nombre}</span>
                    <span className="text-[#64748B] text-[11px] ml-auto shrink-0">{b.sedeActual?.nombre}</span>
                  </label>
                ))
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="traslado-sede" className="block font-medium text-[#0F172A] mb-1.5">
                Sede Territorial de Destino *
              </label>
              <select
                id="traslado-sede"
                required
                value={sedeDestinoId}
                onChange={(e) => setSedeDestinoId(e.target.value)}
                className="w-full px-3 py-2.5 border border-[#E2E8F0] rounded-[10px] bg-white text-[#0F172A] focus-visible:outline-none focus-visible:border-[#1D4ED8]"
              >
                <option value="">-- Seleccionar Sede --</option>
                {sedes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre} ({s.codigo})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="traslado-recibe" className="block font-medium text-[#0F172A] mb-1.5">
                Funcionario Receptor (Opcional)
              </label>
              <select
                id="traslado-recibe"
                value={usuarioRecibeId}
                onChange={(e) => setUsuarioRecibeId(e.target.value)}
                className="w-full px-3 py-2.5 border border-[#E2E8F0] rounded-[10px] bg-white text-[#0F172A] focus-visible:outline-none focus-visible:border-[#1D4ED8]"
              >
                <option value="">-- Dejar en custodia de la Sede --</option>
                {usuarios.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nombreCompleto} ({u.cargo || 'Funcionario'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="traslado-motivo" className="block font-medium text-[#0F172A] mb-1.5">
              Motivo Institucional del Traslado *
            </label>
            <input
              id="traslado-motivo"
              type="text"
              required
              placeholder="Ej: Dotación para taller de cuerdas en Casa de la Cultura Norte"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#E2E8F0] rounded-[10px] bg-white text-[#0F172A] placeholder-[#94A3B8] focus-visible:outline-none focus-visible:border-[#1D4ED8]"
            />
          </div>

          <div>
            <label htmlFor="traslado-obs" className="block font-medium text-[#0F172A] mb-1.5">
              Observaciones Notariales de Entrega
            </label>
            <textarea
              id="traslado-obs"
              rows={2}
              placeholder="Estado de los empaques, transporte o condición física..."
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#E2E8F0] rounded-[10px] bg-white text-[#0F172A] placeholder-[#94A3B8] focus-visible:outline-none focus-visible:border-[#1D4ED8]"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="secondary" size="sm" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={isSubmitting} size="sm">
              {isSubmitting ? 'Firmando Acta...' : 'Emitir Acta de Traslado'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Éxito Acta Generada con Hash SHA-256 */}
      {actaGenerada && (
        <Modal
          isOpen={true}
          onClose={() => setActaGenerada(null)}
          title="Acta Notarial de Traslado Formalizada"
          description="Documento oficial firmado electrónicamente y almacenado en el repositorio inmutable."
        >
          <div className="space-y-4 text-xs">
            <div className="p-3.5 bg-[#F1F5F9] border border-[#A7F3D0] rounded-lg flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#059669] shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[#0F172A]">Acta Oficial Generada Exitosamente</p>
                <p className="text-[11px] text-[#64748B] mt-0.5">
                  Consecutivo Notarial: <strong className="font-mono text-[#0F172A]">{actaGenerada.numeroActa}</strong>
                </p>
              </div>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-lg p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-medium text-[#0F172A]">Firma Criptográfica SHA-256</span>
                <button
                  type="button"
                  onClick={() => copiarHash(actaGenerada.hash)}
                  className="text-[#1D4ED8] hover:underline font-medium text-[11px] flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" aria-hidden="true" />
                  {copiadoHash ? 'Copiado' : 'Copiar'}
                </button>
              </div>
              <p className="font-mono text-[11px] text-[#0F172A] bg-white p-2.5 rounded-[8px] border border-[#E2E8F0] break-all select-all">
                {actaGenerada.hash}
              </p>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <Button variant="secondary" size="sm" onClick={() => setActaGenerada(null)}>
                Cerrar
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleDescargarActa(actaGenerada.id, actaGenerada.numeroActa)}
                icon={<Download className="w-3.5 h-3.5" aria-hidden="true" />}
              >
                Descargar Acta Oficial PDF
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
