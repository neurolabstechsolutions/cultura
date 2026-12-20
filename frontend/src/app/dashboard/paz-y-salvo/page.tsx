'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { EstadoBadge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { formatDate, formatMoney } from '@/lib/utils';
import {
  FileCheck2,
  AlertTriangle,
  CheckCircle2,
  Download,
  Search,
  User,
  ShieldCheck,
  Building,
  Hash,
  Copy,
  Loader2,
  FileText,
  UserCheck,
  ArrowRight,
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

  // Modal de Certificado Exitoso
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
    <div className="space-y-5">
      {/* Encabezado Oficial */}
      <div className="bg-white border border-slate-200/90 rounded-md p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                CONTROL NOTARIAL DE DESVINCULACIÓN
              </span>
              <span className="text-slate-300">&bull;</span>
              <span className="text-[11px] font-mono font-semibold text-slate-700">
                FIRMA ELECTRÓNICA SHA-256
              </span>
            </div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight mt-1">
              Certificaciones Notariales de Paz y Salvo Fiscal
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Inspección obligatoria de cero bienes activos en custodia previo a liquidación o traslado de cargo público.
            </p>
          </div>
        </div>
      </div>

      {/* Terminal de Consulta de Custodia */}
      <div className="bg-white border border-slate-200/90 rounded-md shadow-xs overflow-hidden">
        {/* Selector Integrado de Funcionario */}
        {hasRole('SUPER_ADMIN', 'ALMACENISTA', 'AUDITOR') && (
          <div className="p-4 bg-slate-50/70 border-b border-slate-200">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-5">
                <span className="text-xs font-semibold text-slate-700 block mb-1">
                  1. Filtrar Funcionario por Nombre o Cédula:
                </span>
                <div className="relative">
                  <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Escriba apellido o documento..."
                    value={searchUser}
                    onChange={(e) => setSearchUser(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="md:col-span-7">
                <span className="text-xs font-semibold text-slate-700 block mb-1">
                  2. Seleccione Funcionario a Inspeccionar:
                </span>
                <select
                  value={selectedUserId}
                  onChange={(e) => handleSelectUsuario(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs font-medium border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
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

        {/* Estado de Carga */}
        {loading && (
          <div className="p-16 text-center text-slate-500 flex flex-col items-center justify-center gap-2">
            <Loader2 className="h-7 w-7 animate-spin text-slate-800" />
            <p className="text-xs font-semibold text-slate-800">
              Auditando custodia legal y base de datos de activos...
            </p>
          </div>
        )}

        {errorMsg && (
          <div className="p-4 m-4 rounded bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Expediente del Funcionario Inspeccionado */}
        {consulta && !loading && (
          <div>
            {/* Ficha Notarial del Funcionario */}
            <div className="p-5 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/20">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-800 text-white font-mono font-bold flex items-center justify-center text-sm shrink-0">
                  {consulta.usuario.nombreCompleto.substring(0, 2).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    {consulta.usuario.nombreCompleto}
                  </h2>
                  <p className="text-xs text-slate-600">
                    C.C. {consulta.usuario.numeroDocumento} &bull; {consulta.usuario.cargo || 'Funcionario'} &bull; {consulta.usuario.dependencia || 'Secretaría de Cultura'}
                  </p>
                </div>
              </div>

              {/* Sello de Dictamen Fiscal */}
              <div className="flex items-center gap-3">
                {consulta.pazYSalvo ? (
                  <div className="px-3 py-1.5 rounded bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <span>SOLVENTE &bull; 0 ACTIVOS A CARGO</span>
                  </div>
                ) : (
                  <div className="px-3 py-1.5 rounded bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    <span>RETENCIÓN &bull; {consulta.totalBienesPendientes} BIENES EN CUSTODIA</span>
                  </div>
                )}

                {consulta.pazYSalvo && hasRole('SUPER_ADMIN', 'ALMACENISTA') && (
                  <Button
                    onClick={handleGenerarPazYSalvo}
                    disabled={generando}
                    className="bg-emerald-800 hover:bg-emerald-900 text-white font-medium text-xs h-9 shadow-xs"
                  >
                    {generando ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                        Firmando PDF...
                      </>
                    ) : (
                      <>
                        <FileCheck2 className="h-3.5 w-3.5 mr-1.5" />
                        Expedir Certificado Oficial
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>

            {/* Si no está a Paz y Salvo: Lista de Descargo Obligatorio */}
            {!consulta.pazYSalvo ? (
              <div>
                <div className="px-5 py-3 bg-amber-50/70 border-b border-amber-200 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-amber-950">
                    <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
                    <span>
                      <strong>Impedimento Fiscal:</strong> No es legalmente admisible expedir el Paz y Salvo mientras existan bienes públicos activos bajo su responsabilidad.
                    </span>
                  </div>
                  <Link
                    href="/dashboard/movimientos"
                    className="font-bold text-amber-900 hover:underline shrink-0 ml-4"
                  >
                    Iniciar Traslado Masivo &rarr;
                  </Link>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold font-mono text-[10px] uppercase">
                      <tr>
                        <th className="px-4 py-3">Placa Institucional</th>
                        <th className="px-4 py-3">Descripción / Marca / Modelo</th>
                        <th className="px-4 py-3">Categoría</th>
                        <th className="px-4 py-3">Sede Actual</th>
                        <th className="px-4 py-3">Estado Físico</th>
                        <th className="px-4 py-3 text-right">Valor en Libros</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {consulta.bienesPendientes.map((bien) => (
                        <tr key={bien.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-4 py-2.5 font-mono font-bold text-slate-900">
                            <Link href={`/dashboard/bienes/detalle?id=${bien.id}`} className="hover:underline">
                              {bien.placaInventario}
                            </Link>
                          </td>
                          <td className="px-4 py-2.5 font-medium text-slate-900">
                            {bien.nombre}
                            {(bien.marca || bien.modelo) && (
                              <span className="block text-[10px] text-slate-500 font-normal">
                                {bien.marca} {bien.modelo}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-slate-600">{bien.categoria.nombre}</td>
                          <td className="px-4 py-2.5 text-slate-600">{bien.sedeActual.nombre}</td>
                          <td className="px-4 py-2.5">
                            <EstadoBadge estado={bien.estadoFisico} />
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono text-slate-900">
                            {formatMoney(bien.valorAdquisicion)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center bg-slate-50/30">
                <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto mb-2" />
                <h3 className="text-sm font-bold text-slate-900">
                  Custodia Verificada: Funcionario sin Pendientes Fiscales
                </h3>
                <p className="text-xs text-slate-600 mt-1 max-w-md mx-auto">
                  El servidor público no registra activos devolutivos ni de consumo asignados a su cargo. Puede proceder a la expedición del certificado notarial de desvinculación.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal de Certificado Oficial Emitido con SHA-256 */}
      {certificadoGenerado && (
        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title="Certificado Oficial de Paz y Salvo Expedido"
          description="Documento legal inmutable con código de verificación QR y firma criptográfica SHA-256."
        >
          <div className="space-y-4">
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded text-emerald-900 flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
              <div>
                <p className="text-xs font-bold">Certificado Generado con Éxito</p>
                <p className="text-[11px] text-emerald-800">
                  El documento oficial ha sido firmado digitalmente y archivado de forma inmutable.
                </p>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded p-4 space-y-2 text-xs">
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500 font-medium">Consecutivo Notarial:</span>
                <span className="font-mono font-bold text-slate-900 text-sm">
                  {certificadoGenerado.numeroCertificado}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500 font-medium">Funcionario Titular:</span>
                <span className="font-semibold text-slate-800">
                  {certificadoGenerado.funcionario.nombreCompleto} (CC: {certificadoGenerado.funcionario.numeroDocumento})
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500 font-medium">Fecha y Hora de Emisión:</span>
                <span className="text-slate-800">
                  {formatDate(certificadoGenerado.fechaEmision)}
                </span>
              </div>

              {/* Hash SHA-256 */}
              <div className="pt-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-slate-600 font-semibold flex items-center gap-1">
                    <Hash className="h-3 w-3 text-slate-500" />
                    Hash SHA-256 de Integridad:
                  </span>
                  <button
                    onClick={copiarHash}
                    className="text-slate-600 hover:text-slate-900 flex items-center gap-1 font-medium text-[11px]"
                  >
                    <Copy className="h-3 w-3" />
                    {copiadoHash ? 'Copiado!' : 'Copiar'}
                  </button>
                </div>
                <div className="font-mono bg-white border border-slate-300 p-2 rounded text-[11px] text-slate-800 break-all select-all">
                  {certificadoGenerado.hashIntegridad}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setModalOpen(false)}
              >
                Cerrar
              </Button>
              <a
                href={certificadoGenerado.pdfUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center font-medium rounded text-xs px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white transition-colors"
              >
                <Download className="h-3.5 w-3.5 mr-1.5" />
                Descargar Certificado Oficial en PDF
              </a>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
