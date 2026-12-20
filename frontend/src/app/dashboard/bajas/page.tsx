'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import { Bien } from '@/types/api';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Badge, EstadoBadge } from '@/components/ui/Badge';
import { formatMoney, formatDate } from '@/lib/utils';
import {
  FileX,
  Plus,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  ShieldAlert,
  FileCheck2,
} from 'lucide-react';

export default function BajasPage() {
  const [pendientes, setPendientes] = useState<Bien[]>([]);
  const [historico, setHistorico] = useState<Bien[]>([]);
  const [bienesInservibles, setBienesInservibles] = useState<Bien[]>([]);
  const [activeTab, setActiveTab] = useState<'pendientes' | 'historico'>('pendientes');
  const [isLoading, setIsLoading] = useState(true);

  // Modal Solicitud de Baja
  const [isSolicitudOpen, setIsSolicitudOpen] = useState(false);
  const [selectedBienId, setSelectedBienId] = useState('');
  const [motivo, setMotivo] = useState('');
  const [conceptoTexto, setConceptoTexto] = useState('');
  const [isSubmittingSol, setIsSubmittingSol] = useState(false);

  // Modal Aprobación Comité
  const [aprobarBien, setAprobarBien] = useState<Bien | null>(null);
  const [numeroActaComite, setNumeroActaComite] = useState('ACTA-COMITE-BAJAS-2026-');
  const [disposicionFinal, setDisposicionFinal] = useState('Disposición ambiental de residuos RAEE con gestor certificado');
  const [miembrosComite, setMiembrosComite] = useState('Secretaria de Cultura, Director Control Interno, Almacenista General');
  const [isSubmittingAprobar, setIsSubmittingAprobar] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [pendRes, histRes, bienesRes]: any = await Promise.all([
        api.get('/bajas/pendientes'),
        api.get('/bajas/historico'),
        api.get('/bienes', { limit: 100 }),
      ]);
      setPendientes(pendRes?.data || []);
      setHistorico(histRes?.data || []);
      setBienesInservibles(
        (bienesRes?.data || []).filter(
          (b: Bien) => b.estadoOperativo !== 'DADO_DE_BAJA' && b.estadoOperativo !== 'EN_PROCESO_BAJA'
        )
      );
    } catch (err) {
      console.error('Error cargando bajas:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSolicitarBaja = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBienId || !motivo) return;

    setIsSubmittingSol(true);
    try {
      await api.post('/bajas/solicitar', {
        bienId: selectedBienId,
        motivo,
        conceptoTecnicoTexto: conceptoTexto || undefined,
      });

      setIsSolicitudOpen(false);
      setSelectedBienId('');
      setMotivo('');
      setConceptoTexto('');
      await loadData();
    } catch (err: any) {
      alert('Error solicitando baja: ' + err.message);
    } finally {
      setIsSubmittingSol(false);
    }
  };

  const handleAprobarBaja = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aprobarBien) return;

    setIsSubmittingAprobar(true);
    try {
      await api.post(`/bajas/${aprobarBien.id}/aprobar`, {
        numeroActaComite,
        disposicionFinal,
        miembrosComite: miembrosComite.split(',').map((m) => m.trim()),
      });

      setAprobarBien(null);
      await loadData();
    } catch (err: any) {
      alert('Error aprobando baja: ' + err.message);
    } finally {
      setIsSubmittingAprobar(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Encabezado Oficial */}
      <div className="bg-white border border-slate-200/90 rounded-md p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                DESINCORPORACIÓN PATRIMONIAL Y FISCAL
              </span>
              <span className="text-slate-300">&bull;</span>
              <span className="text-[11px] font-mono font-semibold text-rose-800 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                BLOQUEO OPERATIVO PERMANENTE
              </span>
            </div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight mt-1">
              Comité Notarial de Bajas de Inventario
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Desincorporación formal de activos públicos por inservibilidad técnica, obsolescencia o pérdida justificada.
            </p>
          </div>

          <Button
            size="sm"
            onClick={() => setIsSolicitudOpen(true)}
            className="bg-rose-900 hover:bg-rose-950 text-white font-medium text-xs h-9 shrink-0 shadow-xs"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Radicar Solicitud de Baja
          </Button>
        </div>
      </div>

      {/* Terminal de Bajas (Sin Tarjetas Sueltas) */}
      <div className="bg-white border border-slate-200/90 rounded-md shadow-xs overflow-hidden">
        {/* Selector de Pestañas Integrado */}
        <div className="border-b border-slate-200 bg-slate-50/70 px-5 flex gap-2 pt-2">
          <button
            onClick={() => setActiveTab('pendientes')}
            className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
              activeTab === 'pendientes'
                ? 'border-slate-900 text-slate-900 bg-white shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            En Trámite del Comité ({pendientes.length})
          </button>

          <button
            onClick={() => setActiveTab('historico')}
            className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
              activeTab === 'historico'
                ? 'border-slate-900 text-slate-900 bg-white shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileCheck2 className="h-3.5 w-3.5" />
            Histórico Notarial Definitivo ({historico.length})
          </button>
        </div>

        {/* Tabla de Bajas */}
        {isLoading ? (
          <div className="p-16 text-center text-slate-500 flex flex-col items-center justify-center gap-2">
            <Loader2 className="w-7 h-7 animate-spin text-slate-800" />
            <p className="text-xs font-semibold text-slate-800">Cargando expediente de bajas...</p>
          </div>
        ) : activeTab === 'pendientes' ? (
          pendientes.length === 0 ? (
            <div className="p-16 text-center text-slate-400 text-xs">
              No hay solicitudes de baja pendientes en este momento.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold font-mono text-[10px] uppercase">
                  <tr>
                    <th className="px-4 py-3">Placa</th>
                    <th className="px-4 py-3">Activo a Desincorporar</th>
                    <th className="px-4 py-3">Sede</th>
                    <th className="px-4 py-3">Estado Físico</th>
                    <th className="px-4 py-3 text-right">Valor en Libros</th>
                    <th className="px-4 py-3 text-center">Dictamen Comité</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pendientes.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-2.5 font-mono font-bold text-slate-900">{b.placaInventario}</td>
                      <td className="px-4 py-2.5 font-medium text-slate-900">
                        {b.nombre}
                        <span className="block text-[10px] text-slate-500">{b.categoria?.nombre}</span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{b.sedeActual?.nombre}</td>
                      <td className="px-4 py-2.5"><EstadoBadge estado={b.estadoFisico} /></td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-900 font-medium">{formatMoney(b.valorAdquisicion)}</td>
                      <td className="px-4 py-2.5 text-center">
                        <Button
                          size="sm"
                          onClick={() => {
                            setAprobarBien(b);
                            setNumeroActaComite(`ACTA-COMITE-BAJAS-2026-${String(historico.length + 1).padStart(4, '0')}`);
                          }}
                          className="bg-emerald-800 hover:bg-emerald-900 text-white font-medium text-xs h-7 px-2.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                          Dictaminar y Aprobar
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : (
          historico.length === 0 ? (
            <div className="p-16 text-center text-slate-400 text-xs">
              No hay registros históricos de bajas definitivas.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold font-mono text-[10px] uppercase">
                  <tr>
                    <th className="px-4 py-3">Placa Histórica</th>
                    <th className="px-4 py-3">Activo Desincorporado</th>
                    <th className="px-4 py-3">Categoría</th>
                    <th className="px-4 py-3">Última Sede</th>
                    <th className="px-4 py-3">Condición Notarial</th>
                    <th className="px-4 py-3 text-right">Valor Desincorporado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {historico.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-2.5 font-mono font-bold text-slate-500 line-through">{b.placaInventario}</td>
                      <td className="px-4 py-2.5 font-medium text-slate-800">
                        {b.nombre}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{b.categoria?.nombre}</td>
                      <td className="px-4 py-2.5 text-slate-600">{b.sedeActual?.nombre}</td>
                      <td className="px-4 py-2.5">
                        <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-900 border border-rose-300">
                          DADO DE BAJA (HISTÓRICO)
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-500">{formatMoney(b.valorAdquisicion)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>

      {/* Modal Radicar Solicitud de Baja */}
      <Modal
        isOpen={isSolicitudOpen}
        onClose={() => setIsSolicitudOpen(false)}
        title="Radicar Solicitud Notarial de Baja de Inventario"
        description="Paso previo a la sesión formal del Comité de Bajas de la Secretaría."
      >
        <form onSubmit={handleSolicitarBaja} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Seleccione el Activo a Desincorporar:
            </label>
            <select
              required
              value={selectedBienId}
              onChange={(e) => setSelectedBienId(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-xs font-medium focus:outline-none focus:ring-1 focus:ring-slate-900"
            >
              <option value="">-- Seleccionar bien del catálogo ({bienesInservibles.length}) --</option>
              {bienesInservibles.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.placaInventario} &bull; {b.nombre} ({b.estadoFisico})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Motivo Legal de la Solicitud *</label>
            <input
              type="text"
              required
              placeholder="Ej: Inservibilidad técnica irreparable según peritaje electrónico"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Concepto Técnico Pericial</label>
            <textarea
              rows={3}
              placeholder="Dictamen técnico del almacén o técnico especialista..."
              value={conceptoTexto}
              onChange={(e) => setConceptoTexto(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsSolicitudOpen(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isSubmittingSol}
              size="sm"
              className="bg-rose-900 hover:bg-rose-950 text-white font-medium"
            >
              {isSubmittingSol ? 'Radicando...' : 'Radicar para Comité'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Aprobación Comité */}
      {aprobarBien && (
        <Modal
          isOpen={true}
          onClose={() => setAprobarBien(null)}
          title={`Dictamen Notarial del Comité de Bajas`}
          description={`Activo: ${aprobarBien.placaInventario} • ${aprobarBien.nombre}`}
        >
          <form onSubmit={handleAprobarBaja} className="space-y-4 text-xs">
            <div className="p-3 bg-amber-50 border border-amber-200 rounded text-amber-950">
              <span className="font-bold block">Efecto Notarial Irreversible:</span>
              <p className="text-[11px] mt-0.5">
                Al emitir el dictamen favorable, el activo pasará a estado permanente <strong>DADO_DE_BAJA</strong> y quedará bloqueado contra cualquier movimiento futuro.
              </p>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Consecutivo del Acta de Comité *</label>
              <input
                type="text"
                required
                value={numeroActaComite}
                onChange={(e) => setNumeroActaComite(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white font-mono focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Destino y Disposición Final *</label>
              <input
                type="text"
                required
                value={disposicionFinal}
                onChange={(e) => setDisposicionFinal(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Miembros del Comité Notarial *</label>
              <input
                type="text"
                required
                value={miembrosComite}
                onChange={(e) => setMiembrosComite(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <Button type="button" variant="outline" size="sm" onClick={() => setAprobarBien(null)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSubmittingAprobar}
                size="sm"
                className="bg-emerald-800 hover:bg-emerald-900 text-white font-medium"
              >
                {isSubmittingAprobar ? 'Emitiendo Dictamen...' : 'Aprobar Baja Definitiva'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
