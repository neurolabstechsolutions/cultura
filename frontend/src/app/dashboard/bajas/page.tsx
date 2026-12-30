'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import { Bien } from '@/types/api';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Badge, EstadoBadge } from '@/components/ui/Badge';
import { formatMoney } from '@/lib/utils';
import { cn } from '@/lib/utils';
import {
  Plus,
  CheckCircle2,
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

  const [isSolicitudOpen, setIsSolicitudOpen] = useState(false);
  const [selectedBienId, setSelectedBienId] = useState('');
  const [motivo, setMotivo] = useState('');
  const [conceptoTexto, setConceptoTexto] = useState('');
  const [isSubmittingSol, setIsSubmittingSol] = useState(false);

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
    <div className="space-y-6">
      <section className="surface-1 rounded-[20px] p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] uppercase font-medium text-[#999999] tracking-[0.04em]">
                DESINCORPORACIÓN PATRIMONIAL Y FISCAL
              </span>
              <span className="text-white/25" aria-hidden="true">&bull;</span>
              <span className="text-[11px] font-mono font-medium text-[#FB7185] bg-[#1F1F1F] px-2.5 py-0.5 rounded-full">
                BLOQUEO OPERATIVO PERMANENTE
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-[-0.04em] mt-1">
              Comité Notarial de Bajas
            </h1>
            <p className="text-[14px] text-[#999999] mt-1">
              Desincorporación formal de activos públicos por inservibilidad técnica, obsolescencia o pérdida justificada.
            </p>
          </div>

          <Button
            variant="primary"
            size="md"
            onClick={() => setIsSolicitudOpen(true)}
            icon={<Plus className="w-4 h-4" aria-hidden="true" />}
          >
            Radicar Solicitud de Baja
          </Button>
        </div>
      </section>

      <section className="surface-1 rounded-[20px] overflow-hidden">
        <div role="tablist" aria-label="Bandeja de bajas" className="border-b border-white/[0.12] bg-[#000000]/40 px-5 py-3 flex flex-wrap gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'pendientes'}
            onClick={() => setActiveTab('pendientes')}
            className={cn(
              'px-4 py-2 text-xs font-medium rounded-full transition-colors flex items-center gap-2',
              activeTab === 'pendientes'
                ? 'bg-[#1F1F1F] text-white shadow-[inset_0_0.5px_0_rgba(255,255,255,0.12)]'
                : 'bg-[#000000] text-[#999999] hover:text-white'
            )}
          >
            {activeTab === 'pendientes' && <span className="w-1.5 h-1.5 rounded-full bg-[#0099FF]" aria-hidden="true" />}
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            <span>En Trámite del Comité ({pendientes.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'historico'}
            onClick={() => setActiveTab('historico')}
            className={cn(
              'px-4 py-2 text-xs font-medium rounded-full transition-colors flex items-center gap-2',
              activeTab === 'historico'
                ? 'bg-[#1F1F1F] text-white shadow-[inset_0_0.5px_0_rgba(255,255,255,0.12)]'
                : 'bg-[#000000] text-[#999999] hover:text-white'
            )}
          >
            {activeTab === 'historico' && <span className="w-1.5 h-1.5 rounded-full bg-[#0099FF]" aria-hidden="true" />}
            <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Histórico Definitivo ({historico.length})</span>
          </button>
        </div>

        {isLoading ? (
          <div className="p-16 text-center text-[#999999] flex flex-col items-center justify-center gap-2.5">
            <Loader2 className="w-7 h-7 animate-spin text-[#0099FF]" aria-hidden="true" />
            <p className="text-xs font-mono text-white">Cargando expediente de bajas...</p>
          </div>
        ) : activeTab === 'pendientes' ? (
          pendientes.length === 0 ? (
            <div className="p-16 text-center text-[#999999] text-sm">
              No hay solicitudes de baja pendientes en este momento.
            </div>
          ) : (
            <div tabIndex={0} role="region" aria-label="Solicitudes de baja en trámite" className="overflow-x-auto">
              <table className="w-full text-left text-[13px] border-collapse">
                <caption className="visually-hidden">Solicitudes de baja pendientes de dictamen</caption>
                <thead className="bg-[#000000]/60 border-b border-white/[0.12] text-[#999999] font-medium font-mono text-[11px] uppercase">
                  <tr>
                    <th scope="col" className="px-5 py-3.5">Placa</th>
                    <th scope="col" className="px-5 py-3.5">Activo a Desincorporar</th>
                    <th scope="col" className="px-5 py-3.5">Sede</th>
                    <th scope="col" className="px-5 py-3.5">Estado Físico</th>
                    <th scope="col" className="px-5 py-3.5 text-right">Valor en Libros</th>
                    <th scope="col" className="px-5 py-3.5 text-center">Dictamen Comité</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.12]">
                  {pendientes.map((b) => (
                    <tr key={b.id} className="hover:bg-[#1F1F1F]/70 transition-colors">
                      <th scope="row" className="px-5 py-3 font-mono font-semibold text-white text-xs">{b.placaInventario}</th>
                      <td className="px-5 py-3 font-medium text-white">
                        {b.nombre}
                        <span className="block text-[11px] text-[#999999] font-normal">{b.categoria?.nombre}</span>
                      </td>
                      <td className="px-5 py-3 text-[#999999]">{b.sedeActual?.nombre}</td>
                      <td className="px-5 py-3"><EstadoBadge estado={b.estadoFisico} /></td>
                      <td className="px-5 py-3 text-right font-mono text-white font-medium">{formatMoney(b.valorAdquisicion)}</td>
                      <td className="px-5 py-3 text-center">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => {
                            setAprobarBien(b);
                            setNumeroActaComite(`ACTA-COMITE-BAJAS-2026-${String(historico.length + 1).padStart(4, '0')}`);
                          }}
                          icon={<CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />}
                        >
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
            <div className="p-16 text-center text-[#999999] text-sm">
              No hay registros históricos de bajas definitivas.
            </div>
          ) : (
            <div tabIndex={0} role="region" aria-label="Histórico de bajas definitivas" className="overflow-x-auto">
              <table className="w-full text-left text-[13px] border-collapse">
                <caption className="visually-hidden">Bienes desincorporados históricamente</caption>
                <thead className="bg-[#000000]/60 border-b border-white/[0.12] text-[#999999] font-medium font-mono text-[11px] uppercase">
                  <tr>
                    <th scope="col" className="px-5 py-3.5">Placa Histórica</th>
                    <th scope="col" className="px-5 py-3.5">Activo Desincorporado</th>
                    <th scope="col" className="px-5 py-3.5">Categoría</th>
                    <th scope="col" className="px-5 py-3.5">Última Sede</th>
                    <th scope="col" className="px-5 py-3.5">Condición Notarial</th>
                    <th scope="col" className="px-5 py-3.5 text-right">Valor Desincorporado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.12]">
                  {historico.map((b) => (
                    <tr key={b.id} className="hover:bg-[#1F1F1F]/70 transition-colors">
                      <th scope="row" className="px-5 py-3 font-mono font-semibold text-[#999999] line-through text-xs">{b.placaInventario}</th>
                      <td className="px-5 py-3 font-medium text-white">{b.nombre}</td>
                      <td className="px-5 py-3 text-[#999999]">{b.categoria?.nombre}</td>
                      <td className="px-5 py-3 text-[#999999]">{b.sedeActual?.nombre}</td>
                      <td className="px-5 py-3">
                        <Badge variant="danger">DADO DE BAJA (HISTÓRICO)</Badge>
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-[#999999]">{formatMoney(b.valorAdquisicion)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </section>

      <Modal
        isOpen={isSolicitudOpen}
        onClose={() => setIsSolicitudOpen(false)}
        title="Radicar Solicitud Notarial de Baja de Inventario"
        description="Paso previo a la sesión formal del Comité de Bajas de la Secretaría."
      >
        <form onSubmit={handleSolicitarBaja} className="space-y-4 text-xs">
          <div>
            <label htmlFor="baja-bien" className="block font-medium text-white mb-1.5">
              Seleccione el Activo a Desincorporar
            </label>
            <select
              id="baja-bien"
              required
              value={selectedBienId}
              onChange={(e) => setSelectedBienId(e.target.value)}
              className="w-full px-3 py-2.5 border border-white/[0.12] rounded-[10px] bg-[#000000] text-white focus-visible:outline-none focus-visible:border-[#0099FF]"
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
            <label htmlFor="baja-motivo" className="block font-medium text-white mb-1.5">Motivo Legal de la Solicitud *</label>
            <input
              id="baja-motivo"
              type="text"
              required
              placeholder="Ej: Inservibilidad técnica irreparable según peritaje electrónico"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-white/[0.12] rounded-[10px] bg-[#000000] text-white placeholder-[#999999] focus-visible:outline-none focus-visible:border-[#0099FF]"
            />
          </div>

          <div>
            <label htmlFor="baja-concepto" className="block font-medium text-white mb-1.5">Concepto Técnico Pericial</label>
            <textarea
              id="baja-concepto"
              rows={3}
              placeholder="Dictamen técnico del almacén o técnico especialista..."
              value={conceptoTexto}
              onChange={(e) => setConceptoTexto(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-white/[0.12] rounded-[10px] bg-[#000000] text-white placeholder-[#999999] focus-visible:outline-none focus-visible:border-[#0099FF]"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-white/[0.12]">
            <Button type="button" variant="secondary" size="sm" onClick={() => setIsSolicitudOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={isSubmittingSol} size="sm">
              {isSubmittingSol ? 'Radicando...' : 'Radicar para Comité'}
            </Button>
          </div>
        </form>
      </Modal>

      {aprobarBien && (
        <Modal
          isOpen={true}
          onClose={() => setAprobarBien(null)}
          title="Dictamen Notarial del Comité de Bajas"
          description={`Activo: ${aprobarBien.placaInventario} • ${aprobarBien.nombre}`}
        >
          <form onSubmit={handleAprobarBaja} className="space-y-4 text-xs">
            <div className="p-3.5 bg-[#1F1F1F] border border-[#F59E0B]/40 rounded-[12px] text-[#FBBF24]">
              <span className="font-semibold block">Efecto Notarial Irreversible</span>
              <p className="text-[11px] text-[#999999] mt-0.5">
                Al emitir el dictamen favorable, el activo pasará a estado permanente <strong className="text-white">DADO_DE_BAJA</strong> y quedará bloqueado contra cualquier movimiento futuro.
              </p>
            </div>

            <div>
              <label htmlFor="baja-acta" className="block font-medium text-white mb-1.5">Consecutivo del Acta de Comité *</label>
              <input
                id="baja-acta"
                type="text"
                required
                value={numeroActaComite}
                onChange={(e) => setNumeroActaComite(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-white/[0.12] rounded-[10px] bg-[#000000] text-white font-mono focus-visible:outline-none focus-visible:border-[#0099FF]"
              />
            </div>

            <div>
              <label htmlFor="baja-disp" className="block font-medium text-white mb-1.5">Destino y Disposición Final *</label>
              <input
                id="baja-disp"
                type="text"
                required
                value={disposicionFinal}
                onChange={(e) => setDisposicionFinal(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-white/[0.12] rounded-[10px] bg-[#000000] text-white focus-visible:outline-none focus-visible:border-[#0099FF]"
              />
            </div>

            <div>
              <label htmlFor="baja-miembros" className="block font-medium text-white mb-1.5">Miembros del Comité Notarial *</label>
              <input
                id="baja-miembros"
                type="text"
                required
                value={miembrosComite}
                onChange={(e) => setMiembrosComite(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-white/[0.12] rounded-[10px] bg-[#000000] text-white focus-visible:outline-none focus-visible:border-[#0099FF]"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-white/[0.12]">
              <Button type="button" variant="secondary" size="sm" onClick={() => setAprobarBien(null)}>
                Cancelar
              </Button>
              <Button type="submit" variant="primary" disabled={isSubmittingAprobar} size="sm">
                {isSubmittingAprobar ? 'Emitiendo Dictamen...' : 'Aprobar Baja Definitiva'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
