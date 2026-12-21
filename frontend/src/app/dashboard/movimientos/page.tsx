'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import { Movimiento, Sede, Usuario, Bien } from '@/types/api';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { formatDateTime } from '@/lib/utils';
import {
  ArrowLeftRight,
  Plus,
  FileDown,
  ShieldCheck,
  CheckCircle2,
  Loader2,
  Hash,
  Download,
  Copy,
} from 'lucide-react';

export default function MovimientosPage() {
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [sedes, setSedes] = useState<Sede[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [bienesDisponibles, setBienesDisponibles] = useState<Bien[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal Traslado
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedBienesIds, setSelectedBienesIds] = useState<string[]>([]);
  const [sedeDestinoId, setSedeDestinoId] = useState('');
  const [usuarioRecibeId, setUsuarioRecibeId] = useState('');
  const [motivo, setMotivo] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Modal Éxito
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
    <div className="space-y-5">
      {/* Encabezado Oficial */}
      <div className="bg-white border border-slate-200/80 rounded-lg p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                TRAZABILIDAD Y REGISTRO NOTARIAL
              </span>
              <span className="text-slate-300">&bull;</span>
              <span className="text-[11px] font-mono font-semibold text-slate-700">
                ACTAS SHA-256
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight mt-1">
              Traslados y Movimientos de Inventario
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Reubicación física de activos entre sedes territoriales y traspaso legal de cuentadantes.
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
            Generar Traslado Notarial
          </Button>
        </div>
      </div>

      {/* Terminal de Actas de Movimiento (PC + Móvil) */}
      <div className="bg-white border border-slate-200/80 rounded-lg overflow-hidden">
        <div className="p-3.5 sm:p-4 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
          <span className="font-bold text-slate-800">
            Registro Histórico de Actas Emitidas ({movimientos.length})
          </span>
          <span className="text-[11px] font-mono text-slate-500">
            Integridad verificada SHA-256
          </span>
        </div>

        {isLoading ? (
          <div className="p-16 text-center text-slate-500 flex flex-col items-center justify-center gap-2">
            <Loader2 className="w-7 h-7 animate-spin text-slate-800" />
            <p className="text-xs font-semibold text-slate-800">Cargando libro de actas...</p>
          </div>
        ) : movimientos.length === 0 ? (
          <div className="p-16 text-center text-slate-400 text-xs">
            No se registran movimientos ni actas en la base de datos institucional.
          </div>
        ) : (
          <>
            {/* Vista Móvil */}
            <div className="md:hidden divide-y divide-slate-100">
              {movimientos.map((m) => (
                <div key={m.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-slate-900 text-xs">
                        {m.numeroActa}
                      </span>
                      <p className="text-xs font-medium text-slate-800 mt-0.5">
                        {m.sedeOrigen?.nombre || 'Bodega Central'} &rarr;{' '}
                        <span className="font-bold">{m.sedeDestino?.nombre || m.externoNombre || 'Externo'}</span>
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200 shrink-0">
                      {m.tipoMovimiento}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="truncate">
                      Entrega: {m.usuarioEntrega?.nombreCompleto}
                    </span>
                    <span className="font-mono shrink-0">{formatDateTime(m.createdAt)}</span>
                  </div>
                  <div className="pt-1 flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-slate-500 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-200">
                      SHA: {m.hashIntegridad?.substring(0, 10)}...
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDescargarActa(m.id, m.numeroActa)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-900 text-white text-xs font-medium"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Descargar PDF</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Vista Escritorio */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold font-mono text-[10px] uppercase">
                  <tr>
                    <th className="px-4 py-3">N° Acta Notarial</th>
                    <th className="px-4 py-3">Tipo Operación</th>
                    <th className="px-4 py-3">Fecha y Hora</th>
                    <th className="px-4 py-3">Origen &rarr; Destino</th>
                    <th className="px-4 py-3">Entrega / Recibe</th>
                    <th className="px-4 py-3">Firma Digital SHA-256</th>
                    <th className="px-4 py-3 text-center">Documento Oficial</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {movimientos.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-2.5 font-mono font-bold text-slate-900 whitespace-nowrap">
                        {m.numeroActa}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
                          {m.tipoMovimiento}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-500 whitespace-nowrap text-[11px]">
                        {formatDateTime(m.createdAt)}
                      </td>
                      <td className="px-4 py-2.5 text-slate-800 whitespace-nowrap">
                        {m.sedeOrigen?.nombre || 'Bodega Central'} &rarr;{' '}
                        <span className="font-bold text-slate-900">
                          {m.sedeDestino?.nombre || m.externoNombre || 'Externo'}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">
                        <span className="block font-medium text-slate-800">{m.usuarioEntrega?.nombreCompleto}</span>
                        <span className="block text-[10px] text-slate-400">
                          Recibe: {m.usuarioRecibe?.nombreCompleto || m.externoNombre || 'N/A'}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500 whitespace-nowrap" title={m.hashIntegridad}>
                        <span className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                          {m.hashIntegridad?.substring(0, 12)}...
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <button
                          onClick={() => handleDescargarActa(m.id, m.numeroActa)}
                          className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-slate-900 px-2 py-1 rounded hover:bg-slate-100 text-xs transition-colors"
                        >
                          <Download className="w-3.5 h-3.5 text-slate-600" />
                          <span>PDF</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Modal Nuevo Traslado */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Generar Acta Oficial de Traslado Masivo"
        description="Formalice la reubicación de activos con cálculo de firma digital SHA-256."
      >
        <form onSubmit={handleCrearTraslado} className="space-y-4 text-xs">
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded">
              {errorMsg}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-semibold text-slate-700">
                Seleccione los Activos a Trasladar:
              </label>
              <span className="font-mono text-[11px] text-slate-500">
                {selectedBienesIds.length} seleccionados
              </span>
            </div>
            <div className="max-h-48 overflow-y-auto border border-slate-300 rounded p-2 bg-slate-50 space-y-1">
              {bienesDisponibles.length === 0 ? (
                <p className="text-slate-400 italic">No hay bienes disponibles para trasladar.</p>
              ) : (
                bienesDisponibles.map((b) => (
                  <label
                    key={b.id}
                    className="flex items-center gap-2 p-1.5 hover:bg-white rounded cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={selectedBienesIds.includes(b.id)}
                      onChange={() => handleToggleBien(b.id)}
                      className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                    />
                    <span className="font-mono font-bold text-slate-900 text-xs">{b.placaInventario}</span>
                    <span className="text-slate-800 truncate">{b.nombre}</span>
                    <span className="text-slate-400 text-[10px] ml-auto shrink-0">{b.sedeActual?.nombre}</span>
                  </label>
                ))
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Sede Territorial de Destino *</label>
              <select
                required
                value={sedeDestinoId}
                onChange={(e) => setSedeDestinoId(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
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
              <label className="block font-semibold text-slate-700 mb-1">Funcionario Receptor (Opcional)</label>
              <select
                value={usuarioRecibeId}
                onChange={(e) => setUsuarioRecibeId(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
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
            <label className="block font-semibold text-slate-700 mb-1">Motivo Institucional del Traslado *</label>
            <input
              type="text"
              required
              placeholder="Ej: Dotación para taller de cuerdas en Casa de la Cultura Norte"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Observaciones Notariales de Entrega</label>
            <textarea
              rows={2}
              placeholder="Estado de los empaques, transporte o condición física..."
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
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
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <p className="font-bold text-emerald-900">Acta Oficial Generada Exitosamente</p>
                <p className="text-[11px] text-emerald-800">
                  Consecutivo Notarial: <strong className="font-mono">{actaGenerada.numeroActa}</strong>
                </p>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded p-3 space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700">Firma Criptográfica SHA-256:</span>
                <button
                  onClick={() => copiarHash(actaGenerada.hash)}
                  className="text-slate-600 hover:text-slate-900 font-medium text-[11px] flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" />
                  {copiadoHash ? 'Copiado!' : 'Copiar'}
                </button>
              </div>
              <p className="font-mono text-[10px] text-slate-800 bg-white p-2 rounded border border-slate-200 break-all select-all">
                {actaGenerada.hash}
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setActaGenerada(null)}>
                Cerrar
              </Button>
              <Button
                size="sm"
                onClick={() => handleDescargarActa(actaGenerada.id, actaGenerada.numeroActa)}
                className="bg-slate-900 hover:bg-slate-800 text-white font-medium"
              >
                <Download className="w-3.5 h-3.5 mr-1.5" />
                Descargar Acta Oficial en PDF
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
