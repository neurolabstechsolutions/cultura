'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { api, resolveApiAssetUrl } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { EstadoBadge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { TechnicalFlow } from '@/components/ui/TechnicalFlow';
import { formatDate, formatMoney } from '@/lib/utils';
import {
  FileCheck2,
  AlertTriangle,
  CheckCircle2,
  Download,
  Search,
  Hash,
  Copy,
  Loader2,
} from 'lucide-react';
import Link from 'next/link';

interface CustodiaUsuario {
  id: string;
  nombreCompleto: string;
  numeroDocumento: string;
  cargo: string | null;
  dependencia: string | null;
  email: string;
}

interface BienPendiente {
  id: string;
  placaInventario: string;
  nombre: string;
  marca: string | null;
  modelo: string | null;
  estadoFisico: string;
  estadoOperativo: string;
  valorAdquisicion: number;
  sedeActual: {
    id: string;
    nombre: string;
    codigo: string;
  };
  categoria: {
    id: string;
    nombre: string;
    tipoBien: string;
  };
}

interface ConsultaResponse {
  usuario: CustodiaUsuario;
  pazYSalvo: boolean;
  totalBienesPendientes: number;
  mensaje: string;
  bienesPendientes: BienPendiente[];
}

interface CertificadoResponse {
  message: string;
  numeroCertificado: string;
  funcionario: CustodiaUsuario;
  hashIntegridad: string;
  pdfUrl: string;
  fechaEmision: string;
  qrVerificationUrl: string;
}

export default function PazYSalvoPage() {
  const { user, hasRole } = useAuth();
  const [usuarios, setUsuarios] = useState<CustodiaUsuario[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [searchUser, setSearchUser] = useState<string>('');
  const [consulta, setConsulta] = useState<ConsultaResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [generando, setGenerando] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [certificadoGenerado, setCertificadoGenerado] = useState<CertificadoResponse | null>(null);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [copiadoHash, setCopiadoHash] = useState<boolean>(false);

  useEffect(() => {
    if (hasRole('SUPER_ADMIN', 'ALMACENISTA', 'AUDITOR')) {
      cargarUsuarios();
    } else if (user) {
      setSelectedUserId(user.id);
      ejecutarConsulta(user.id);
    }
  }, [user]);

  const cargarUsuarios = async () => {
    try {
      const res = await api.get<{ data: CustodiaUsuario[] }>('/usuarios?limit=100');
      if (res?.data) {
        setUsuarios(res.data);
      }
    } catch (err: any) {
      console.error('Error cargando usuarios:', err);
    }
  };

  const ejecutarConsulta = async (userId: string) => {
    if (!userId) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await api.get<ConsultaResponse>(`/paz-y-salvo/consultar/${userId}`);
      setConsulta(data);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error al verificar la custodia del funcionario.');
      setConsulta(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectUsuario = (id: string) => {
    setSelectedUserId(id);
    ejecutarConsulta(id);
  };

  const handleGenerarPazYSalvo = async () => {
    if (!selectedUserId) return;
    setGenerando(true);
    try {
      const res = await api.post<CertificadoResponse>(`/paz-y-salvo/generar/${selectedUserId}`, {});
      setCertificadoGenerado(res);
      setModalOpen(true);
    } catch (err: any) {
      alert(`Error al expedir Paz y Salvo: ${err.message}`);
    } finally {
      setGenerando(false);
    }
  };

  const copiarHash = () => {
    if (certificadoGenerado?.hashIntegridad) {
      navigator.clipboard.writeText(certificadoGenerado.hashIntegridad);
      setCopiadoHash(true);
      setTimeout(() => setCopiadoHash(false), 2000);
    }
  };

  const filteredUsuarios = usuarios.filter(
    (u) =>
      u.nombreCompleto.toLowerCase().includes(searchUser.toLowerCase()) ||
      u.numeroDocumento.includes(searchUser),
  );

  return (
    <div className="space-y-6">
      <section className="surface-1 rounded-[10px] p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] uppercase font-medium text-[#64748B] tracking-[0.04em]">
            CONTROL NOTARIAL DE DESVINCULACIÓN
          </span>
          <span className="text-[#CBD5E1]" aria-hidden="true">&bull;</span>
          <span className="text-[11px] font-mono font-medium text-[#0F172A]">
            FIRMA ELECTRÓNICA SHA-256
          </span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-[-0.025em] mt-1">
          Certificaciones de Paz y Salvo Fiscal
        </h1>
        <p className="text-[14px] text-[#64748B] mt-1">
          Inspección obligatoria de cero bienes activos en custodia previo a liquidación o traslado de cargo público.
        </p>
      </section>

      <TechnicalFlow activeIndex={2} />

      <section className="surface-1 rounded-[10px] overflow-hidden">
        {hasRole('SUPER_ADMIN', 'ALMACENISTA', 'AUDITOR') && (
          <div className="p-5 bg-[#F8FAFC] border-b border-[#E2E8F0]">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              <div className="md:col-span-5">
                <label htmlFor="pys-search-user" className="text-[13px] font-medium text-[#0F172A] block mb-1.5">
                  01. Filtrar Funcionario por Nombre o Cédula
                </label>
                <div className="relative">
                  <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#64748B]" aria-hidden="true" />
                  <input
                    id="pys-search-user"
                    type="text"
                    placeholder="Escriba apellido o documento..."
                    value={searchUser}
                    onChange={(e) => setSearchUser(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 text-[13px] border border-[#E2E8F0] rounded-[10px] bg-white text-[#0F172A] placeholder-[#94A3B8] focus-visible:outline-none focus-visible:border-[#1D4ED8]"
                  />
                </div>
              </div>

              <div className="md:col-span-7">
                <label htmlFor="pys-select-user" className="text-[13px] font-medium text-[#0F172A] block mb-1.5">
                  02. Seleccione Funcionario a Inspeccionar
                </label>
                <select
                  id="pys-select-user"
                  value={selectedUserId}
                  onChange={(e) => handleSelectUsuario(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-[13px] font-medium border border-[#E2E8F0] rounded-[10px] bg-white text-[#0F172A] focus-visible:outline-none focus-visible:border-[#1D4ED8]"
                >
                  <option value="">-- Seleccionar funcionario del catálogo ({filteredUsuarios.length}) --</option>
                  {filteredUsuarios.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.nombreCompleto} &bull; C.C. {u.numeroDocumento} ({u.cargo || 'Funcionario'})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {loading && (
          <div className="p-16 text-center text-[#64748B] flex flex-col items-center justify-center gap-2.5">
            <Loader2 className="h-7 w-7 animate-spin text-[#1D4ED8]" aria-hidden="true" />
            <p className="text-xs font-mono text-[#0F172A]">
              Auditando custodia legal y base de datos de activos...
            </p>
          </div>
        )}

        {errorMsg && (
          <div role="alert" className="p-4 m-5 rounded-lg bg-[#F1F5F9] border border-[#FECACA] text-xs text-[#DC2626] flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {consulta && !loading && (
          <div>
            <div className="p-5 sm:p-6 border-b border-[#E2E8F0] flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-full bg-[#F1F5F9] text-[#0F172A] font-mono font-semibold flex items-center justify-center text-sm shrink-0">
                  {consulta.usuario.nombreCompleto.substring(0, 2).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[#0F172A]">
                    {consulta.usuario.nombreCompleto}
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    C.C. {consulta.usuario.numeroDocumento} &bull; {consulta.usuario.cargo || 'Funcionario'} &bull;{' '}
                    {consulta.usuario.dependencia || 'Secretaría de Cultura'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {consulta.pazYSalvo ? (
                  <div className="px-3.5 py-2 rounded-full bg-[#F1F5F9] border border-[#A7F3D0] text-[#047857] text-xs font-mono font-medium flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>SOLVENTE &bull; 0 ACTIVOS A CARGO</span>
                  </div>
                ) : (
                  <div className="px-3.5 py-2 rounded-full bg-[#F1F5F9] border border-[#FDE68A] text-[#B45309] text-xs font-mono font-medium flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    <span>RETENCIÓN &bull; {consulta.totalBienesPendientes} BIENES EN CUSTODIA</span>
                  </div>
                )}

                {consulta.pazYSalvo && hasRole('SUPER_ADMIN', 'ALMACENISTA') && (
                  <Button
                    variant="primary"
                    size="md"
                    onClick={handleGenerarPazYSalvo}
                    disabled={generando}
                    isLoading={generando}
                    icon={<FileCheck2 className="h-4 w-4" aria-hidden="true" />}
                  >
                    {generando ? 'Firmando PDF...' : 'Expedir Certificado Oficial'}
                  </Button>
                )}
              </div>
            </div>

            {!consulta.pazYSalvo ? (
              <div>
                <div className="px-6 py-3.5 bg-[#F1F5F9] border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-[#B45309]">
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      <strong>Impedimento Fiscal:</strong> No es admisible expedir Paz y Salvo mientras existan bienes públicos activos bajo custodia.
                    </span>
                  </div>
                  <Link
                    href="/dashboard/movimientos"
                    className="font-medium text-[#1D4ED8] hover:underline underline-offset-4 shrink-0"
                  >
                    Iniciar Traslado Masivo &rarr;
                  </Link>
                </div>

                <div tabIndex={0} role="region" aria-label="Bienes pendientes en custodia" className="overflow-x-auto">
                  <table className="w-full text-left text-[13px] border-collapse">
                    <caption className="visually-hidden">
                      Bienes públicos pendientes por descargo del funcionario
                    </caption>
                    <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] font-medium font-mono text-[11px] uppercase">
                      <tr>
                        <th scope="col" className="px-5 py-3.5">Placa Institucional</th>
                        <th scope="col" className="px-5 py-3.5">Descripción / Marca / Modelo</th>
                        <th scope="col" className="px-5 py-3.5">Categoría</th>
                        <th scope="col" className="px-5 py-3.5">Sede Actual</th>
                        <th scope="col" className="px-5 py-3.5">Estado Físico</th>
                        <th scope="col" className="px-5 py-3.5 text-right">Valor en Libros</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {consulta.bienesPendientes.map((bien) => (
                        <tr key={bien.id} className="hover:bg-[#F8FAFC] transition-colors">
                          <th scope="row" className="px-5 py-3 font-mono font-semibold text-xs">
                            <Link href={`/dashboard/bienes/detalle?id=${bien.id}`} className="text-[#1D4ED8] hover:underline">
                              {bien.placaInventario}
                            </Link>
                          </th>
                          <td className="px-5 py-3 font-medium text-[#0F172A]">
                            {bien.nombre}
                            {(bien.marca || bien.modelo) && (
                              <span className="block text-[11px] text-[#64748B] font-normal">
                                {bien.marca} {bien.modelo}
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-3 text-[#64748B]">{bien.categoria.nombre}</td>
                          <td className="px-5 py-3 text-[#64748B]">{bien.sedeActual.nombre}</td>
                          <td className="px-5 py-3">
                            <EstadoBadge estado={bien.estadoFisico} />
                          </td>
                          <td className="px-5 py-3 text-right font-mono text-[#0F172A]">
                            {formatMoney(bien.valorAdquisicion)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="p-10 text-center">
                <CheckCircle2 className="h-10 w-10 text-[#059669] mx-auto mb-3" aria-hidden="true" />
                <h3 className="text-base font-semibold text-[#0F172A]">
                  Custodia Verificada: Funcionario sin Pendientes Fiscales
                </h3>
                <p className="text-xs text-[#64748B] mt-1.5 max-w-md mx-auto leading-relaxed">
                  El servidor público no registra activos devolutivos ni de consumo asignados a su cargo. Puede proceder a la expedición del certificado oficial.
                </p>
              </div>
            )}
          </div>
        )}
      </section>

      {certificadoGenerado && (
        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title="Certificado Oficial de Paz y Salvo Expedido"
          description="Documento legal inmutable con código de verificación QR y firma criptográfica SHA-256."
        >
          <div className="space-y-4 text-xs">
            <div className="p-3.5 bg-[#F1F5F9] border border-[#A7F3D0] rounded-lg flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-[#059669] shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[#0F172A]">Certificado Generado con Éxito</p>
                <p className="text-[11px] text-[#64748B] mt-0.5">
                  El documento oficial ha sido firmado digitalmente y archivado de forma inmutable.
                </p>
              </div>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 space-y-2.5">
              <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
                <span className="text-[#64748B]">Consecutivo Notarial</span>
                <span className="font-mono font-bold text-[#0F172A] text-sm">
                  {certificadoGenerado.numeroCertificado}
                </span>
              </div>
              <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
                <span className="text-[#64748B]">Funcionario Titular</span>
                <span className="font-medium text-[#0F172A] text-right">
                  {certificadoGenerado.funcionario.nombreCompleto} (CC: {certificadoGenerado.funcionario.numeroDocumento})
                </span>
              </div>
              <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
                <span className="text-[#64748B]">Fecha de Emisión</span>
                <span className="text-[#0F172A] font-mono">
                  {formatDate(certificadoGenerado.fechaEmision)}
                </span>
              </div>

              <div className="pt-1">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[#0F172A] font-medium flex items-center gap-1">
                    <Hash className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                    Hash SHA-256 de Integridad
                  </span>
                  <button
                    type="button"
                    onClick={copiarHash}
                    className="text-[#1D4ED8] hover:underline flex items-center gap-1 font-medium text-[11px]"
                  >
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    {copiadoHash ? 'Copiado' : 'Copiar'}
                  </button>
                </div>
                <div className="font-mono bg-white border border-[#E2E8F0] p-2.5 rounded-[8px] text-[11px] text-[#0F172A] break-all select-all">
                  {certificadoGenerado.hashIntegridad}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
                Cerrar
              </Button>
              <a
                href={resolveApiAssetUrl(certificadoGenerado.pdfUrl)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center font-medium rounded-full text-xs px-4 py-2.5 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white shadow-sm motion-safe-transform"
              >
                <Download className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                Descargar Certificado PDF
              </a>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
