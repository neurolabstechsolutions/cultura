'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { formatDate } from '@/lib/utils';
import {
  FileCheck2,
  CheckCircle2,
  AlertTriangle,
  Download,
  Landmark,
  ShieldCheck,
  Hash,
  Copy,
  Loader2,
  ExternalLink,
} from 'lucide-react';

interface CertificadoValidacionResponse {
  valido: boolean;
  mensaje: string;
  numeroCertificado: string;
  funcionarioNombre: string;
  funcionarioDocumento: string;
  fechaEmision: string;
  hashIntegridad: string;
  pdfUrl: string;
  entidadEmisora: string;
}

export default function ValidarPazYSalvoPublicoPage() {
  const params = useParams();
  const codigo = params?.codigo as string;

  const [data, setData] = useState<CertificadoValidacionResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiado, setCopiado] = useState<boolean>(false);

  useEffect(() => {
    if (codigo) {
      validarCertificado(codigo);
    }
  }, [codigo]);

  const validarCertificado = async (code: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.get<CertificadoValidacionResponse>(`/paz-y-salvo/validar/${code}`);
      setData(res);
    } catch (err: any) {
      setErrorMsg(
        err.message ||
          `El Certificado de Paz y Salvo N° '${code}' no fue encontrado o no ha sido expedido por la Secretaría de Cultura.`,
      );
    } finally {
      setLoading(false);
    }
  };

  const copiarHash = () => {
    if (data?.hashIntegridad) {
      navigator.clipboard.writeText(data.hashIntegridad);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      <div className="max-w-xl mx-auto w-full space-y-6">
        {/* Cabecera Oficial Institucional */}
        <div className="bg-white rounded-lg border border-slate-300 p-6 shadow-sm text-center">
          <div className="flex justify-center mb-3">
            <div className="h-12 w-12 rounded-full bg-slate-900 flex items-center justify-center text-amber-500 shadow-inner">
              <Landmark className="h-6 w-6" />
            </div>
          </div>
          <span className="text-xs font-bold uppercase tracking-widest text-slate-500 block">
            República de Colombia • Control Fiscal
          </span>
          <h1 className="text-xl font-extrabold text-slate-900 mt-1">
            Secretaría de Cultura
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Ventanilla Digital de Validación y Autenticidad de Documentos Oficiales
          </p>

          <div className="mt-4 pt-4 border-t border-slate-200 flex justify-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-300">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Validación Criptográfica de Paz y Salvo
            </span>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="bg-white rounded-lg border border-slate-300 p-12 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-slate-700 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-800">
              Validando firma digital del certificado...
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Verificando sello criptográfico SHA-256 en el registro inmutable.
            </p>
          </div>
        )}

        {/* Error / Not Found */}
        {errorMsg && (
          <div className="bg-white rounded-lg border border-red-300 p-6 shadow-sm text-center space-y-3">
            <div className="h-12 w-12 rounded-full bg-red-100 flex items-center justify-center text-red-600 mx-auto">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h2 className="text-base font-bold text-red-900">
              Certificado No Válido o No Expedido
            </h2>
            <p className="text-xs text-red-700 max-w-md mx-auto">
              {errorMsg}
            </p>
          </div>
        )}

        {/* Certificado Válido */}
        {data && !loading && (
          <Card className="border-emerald-300 shadow-md overflow-hidden">
            {/* Banner de Validación */}
            <div className="bg-emerald-800 text-white p-5 text-center">
              <CheckCircle2 className="h-10 w-10 text-emerald-300 mx-auto mb-2" />
              <h2 className="text-base font-bold tracking-tight">
                DOCUMENTO OFICIAL AUTÉNTICO Y VIGENTE
              </h2>
              <p className="text-xs text-emerald-200 mt-0.5">
                La firma digital y el código de verificación coinciden con los archivos notariales de la entidad.
              </p>
            </div>

            <CardContent className="p-6 space-y-4 text-xs">
              <div className="border-b border-slate-200 pb-3 flex justify-between items-center">
                <span className="text-slate-500 font-medium">Consecutivo Oficial:</span>
                <span className="font-mono font-bold text-sm text-slate-900">
                  {data.numeroCertificado}
                </span>
              </div>

              <div className="border-b border-slate-200 pb-3 flex justify-between items-center">
                <span className="text-slate-500 font-medium">Funcionario Beneficiario:</span>
                <span className="font-semibold text-slate-800 text-right">
                  {data.funcionarioNombre}
                  <span className="block text-slate-500 font-mono text-[11px]">
                    C.C. {data.funcionarioDocumento}
                  </span>
                </span>
              </div>

              <div className="border-b border-slate-200 pb-3 flex justify-between items-center">
                <span className="text-slate-500 font-medium">Fecha y Hora de Expedición:</span>
                <span className="text-slate-800 font-mono">
                  {formatDate(data.fechaEmision)}
                </span>
              </div>

              <div className="border-b border-slate-200 pb-3 flex justify-between items-center">
                <span className="text-slate-500 font-medium">Entidad Emisora:</span>
                <span className="text-slate-800 font-semibold text-right">
                  {data.entidadEmisora}
                </span>
              </div>

              {/* Hash SHA-256 */}
              <div className="pt-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-slate-600 font-semibold flex items-center gap-1">
                    <Hash className="h-3.5 w-3.5 text-slate-500" />
                    Hash SHA-256 de Integridad:
                  </span>
                  <button
                    onClick={copiarHash}
                    className="text-slate-600 hover:text-slate-900 flex items-center gap-1 font-medium text-[11px]"
                  >
                    <Copy className="h-3 w-3" />
                    {copiado ? 'Copiado!' : 'Copiar'}
                  </button>
                </div>
                <div className="font-mono bg-slate-50 border border-slate-300 p-2.5 rounded text-[11px] text-slate-800 break-all select-all leading-relaxed">
                  {data.hashIntegridad}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-center">
                <a
                  href={data.pdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center font-medium rounded-md text-sm px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white transition-colors"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Descargar Copia Oficial en PDF
                </a>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Pie de Página Institucional */}
      <footer className="text-center text-xs text-slate-500 mt-8">
        Secretaría de Cultura • República de Colombia • Sistema de Gestión de Inventario
      </footer>
    </div>
  );
}
