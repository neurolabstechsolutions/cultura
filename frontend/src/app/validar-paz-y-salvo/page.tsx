'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { api, resolveApiAssetUrl } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/Card';
import { formatDate } from '@/lib/utils';
import {
  CheckCircle2,
  AlertTriangle,
  Download,
  Landmark,
  ShieldCheck,
  Hash,
  Copy,
  Loader2,
  Search,
  ArrowLeft,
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

function ValidarPazYSalvoContent() {
  const searchParams = useSearchParams();
  const initialCodigo = searchParams.get('codigo') || '';

  const [codigoInput, setCodigoInput] = useState(initialCodigo);
  const [data, setData] = useState<CertificadoValidacionResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(initialCodigo));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiado, setCopiado] = useState<boolean>(false);

  const validarCertificado = async (code: string) => {
    const clean = code.trim();
    if (!clean) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.get<CertificadoValidacionResponse>(
        `/paz-y-salvo/validar/${encodeURIComponent(clean)}`
      );
      setData(res);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      setData(null);
      setErrorMsg(
        msg ||
          `El Certificado de Paz y Salvo N° '${clean}' no fue encontrado o no ha sido expedido por la Secretaría de Cultura.`,
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialCodigo) {
      setCodigoInput(initialCodigo);
      validarCertificado(initialCodigo);
    }
  }, [initialCodigo]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    validarCertificado(codigoInput);
  };

  const copiarHash = () => {
    if (data?.hashIntegridad) {
      navigator.clipboard.writeText(data.hashIntegridad);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-between p-4 sm:p-6 lg:p-8 font-sans">
      <div className="max-w-xl mx-auto w-full space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Ir al acceso institucional</span>
          </Link>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 p-6 shadow-xs text-center">
          <div className="flex justify-center mb-3">
            <div className="h-12 w-12 rounded-full bg-slate-900 flex items-center justify-center text-amber-400">
              <Landmark className="h-6 w-6" />
            </div>
          </div>
          <span className="text-xs font-bold uppercase tracking-widest text-slate-500 block">
            República de Colombia &bull; Control Fiscal
          </span>
          <h1 className="text-xl font-extrabold text-slate-900 mt-1">
            Secretaría de Cultura
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Ventanilla Digital de Validación de Certificados Oficiales de Paz y Salvo
          </p>

          <form onSubmit={handleSearch} className="mt-5 flex flex-col sm:flex-row gap-2 max-w-md mx-auto">
            <input
              type="text"
              value={codigoInput}
              onChange={(e) => setCodigoInput(e.target.value)}
              placeholder="Ej. CERT-PYS-2026-00001"
              className="flex-1 px-3 py-2 text-xs font-mono border border-slate-300 rounded-md bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
            <button
              type="submit"
              disabled={loading || !codigoInput.trim()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-slate-900 hover:bg-slate-800 text-white disabled:opacity-50"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Verificar</span>
            </button>
          </form>

          <div className="mt-4 pt-4 border-t border-slate-200 flex justify-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Validación de Paz y Salvo
            </span>
          </div>
        </div>

        {loading && (
          <div className="bg-white rounded-lg border border-slate-200 p-10 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-slate-700 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-800">
              Validando autenticidad del certificado...
            </p>
          </div>
        )}

        {errorMsg && !loading && (
          <div className="bg-white rounded-lg border border-rose-200 p-6 shadow-xs text-center space-y-2">
            <div className="h-11 w-11 rounded-full bg-rose-100 flex items-center justify-center text-rose-600 mx-auto">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-rose-900">
              Certificado No Válido o No Expedido
            </h2>
            <p className="text-xs text-rose-700 max-w-md mx-auto">
              {errorMsg}
            </p>
          </div>
        )}

        {data && !loading && (
          <Card className="border-emerald-200 shadow-sm overflow-hidden">
            <div className="bg-emerald-800 text-white p-5 text-center">
              <CheckCircle2 className="h-10 w-10 text-emerald-300 mx-auto mb-2" />
              <h2 className="text-base font-bold tracking-tight">
                DOCUMENTO OFICIAL AUTÉNTICO Y VIGENTE
              </h2>
              <p className="text-xs text-emerald-100 mt-0.5">
                El código de verificación coincide con los registros oficiales de la entidad.
              </p>
            </div>

            <CardContent className="p-6 space-y-4 text-xs">
              <div className="border-b border-slate-200 pb-3 flex justify-between items-center gap-2">
                <span className="text-slate-500 font-medium">Consecutivo Oficial:</span>
                <span className="font-mono font-bold text-sm text-slate-900">
                  {data.numeroCertificado}
                </span>
              </div>

              <div className="border-b border-slate-200 pb-3 flex justify-between items-center gap-2">
                <span className="text-slate-500 font-medium">Funcionario Beneficiario:</span>
                <span className="font-semibold text-slate-800 text-right">
                  {data.funcionarioNombre}
                  <span className="block text-slate-500 font-mono text-[11px]">
                    C.C. {data.funcionarioDocumento}
                  </span>
                </span>
              </div>

              <div className="border-b border-slate-200 pb-3 flex justify-between items-center gap-2">
                <span className="text-slate-500 font-medium">Fecha de Expedición:</span>
                <span className="text-slate-800 font-mono">
                  {formatDate(data.fechaEmision)}
                </span>
              </div>

              <div className="border-b border-slate-200 pb-3 flex justify-between items-center gap-2">
                <span className="text-slate-500 font-medium">Entidad Emisora:</span>
                <span className="text-slate-800 font-semibold text-right">
                  {data.entidadEmisora}
                </span>
              </div>

              <div className="pt-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-slate-600 font-semibold flex items-center gap-1">
                    <Hash className="h-3.5 w-3.5 text-slate-500" />
                    Código de Integridad:
                  </span>
                  <button
                    type="button"
                    onClick={copiarHash}
                    className="text-slate-600 hover:text-slate-900 flex items-center gap-1 font-medium text-[11px]"
                  >
                    <Copy className="h-3 w-3" />
                    {copiado ? 'Copiado' : 'Copiar'}
                  </button>
                </div>
                <div className="font-mono bg-slate-50 border border-slate-200 p-2.5 rounded text-[11px] text-slate-800 break-all select-all leading-relaxed">
                  {data.hashIntegridad}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-center">
                <a
                  href={resolveApiAssetUrl(data.pdfUrl)}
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

      <footer className="text-center text-xs text-slate-500 mt-8">
        Secretaría de Cultura &bull; República de Colombia &bull; Control Patrimonial
      </footer>
    </div>
  );
}

export default function ValidarPazYSalvoPublicoPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-100 flex items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-slate-700" />
        </div>
      }
    >
      <ValidarPazYSalvoContent />
    </Suspense>
  );
}
