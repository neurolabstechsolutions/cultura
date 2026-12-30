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
    <div className="min-h-screen bg-[#000000] text-white flex flex-col justify-between font-sans">
      <header className="h-14 border-b border-white/[0.12] bg-[#000000]">
        <div className="max-w-[1200px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 text-[13px] font-medium text-[#0099FF] hover:underline underline-offset-4"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Ir al acceso institucional</span>
          </Link>

          <Link
            href="/consultar"
            className="text-[13px] font-medium text-[#0099FF] hover:underline underline-offset-4"
          >
            Consultar Placa &rarr;
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <div className="surface-1 rounded-[20px] p-6 sm:p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#1F1F1F] mx-auto flex items-center justify-center text-white shadow-[inset_0_0.5px_0_rgba(255,255,255,0.14)]">
            <Landmark className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.04em] text-[#999999] block">
              República de Colombia &bull; Control Fiscal
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-[-0.035em] mt-1">
              Validación de Paz y Salvo
            </h1>
            <p className="text-[14px] text-[#999999] mt-1.5">
              Ventanilla digital de verificación de certificados con hash SHA-256.
            </p>
          </div>

          <form onSubmit={handleSearch} className="pt-2 flex flex-col sm:flex-row gap-2.5 max-w-md mx-auto">
            <label htmlFor="codigo-pys" className="visually-hidden">
              Código de certificado de Paz y Salvo
            </label>
            <input
              id="codigo-pys"
              type="text"
              value={codigoInput}
              onChange={(e) => setCodigoInput(e.target.value)}
              placeholder="Ej. CERT-PYS-2026-00001"
              className="flex-1 px-4 py-2.5 text-[13px] font-mono border border-white/[0.12] rounded-full bg-[#000000] text-white placeholder-[#999999] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0099FF] focus-visible:border-[#0099FF]"
            />
            <button
              type="submit"
              disabled={loading || !codigoInput.trim()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-[14px] font-medium rounded-full bg-white text-black hover:bg-white/90 disabled:opacity-45 motion-safe-transform"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>Verificar</span>
            </button>
          </form>

          <div className="pt-3 border-t border-white/[0.12] flex justify-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-mono bg-[#1F1F1F] text-[#4ADE80]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Integridad Criptográfica SHA-256
            </span>
          </div>
        </div>

        {loading && (
          <div className="surface-1 rounded-[20px] p-10 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-[#0099FF] mx-auto mb-3" aria-hidden="true" />
            <p className="text-sm font-medium text-white">
              Validando autenticidad del certificado...
            </p>
          </div>
        )}

        {errorMsg && !loading && (
          <div role="alert" className="surface-1 rounded-[20px] border border-[#FB7185]/40 p-6 text-center space-y-2">
            <div className="h-11 w-11 rounded-full bg-[#1F1F1F] flex items-center justify-center text-[#FB7185] mx-auto">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="text-base font-semibold text-white">
              Certificado No Válido o No Expedido
            </h2>
            <p className="text-xs text-[#999999] max-w-md mx-auto">
              {errorMsg}
            </p>
          </div>
        )}

        {data && !loading && (
          <Card className="overflow-hidden border border-[#22C55E]/30">
            <div className="bg-[#1F1F1F] border-b border-white/[0.12] p-6 text-center">
              <CheckCircle2 className="h-9 w-9 text-[#22C55E] mx-auto mb-2.5" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold tracking-[-0.025em] text-white">
                DOCUMENTO OFICIAL AUTÉNTICO Y VIGENTE
              </h2>
              <p className="text-xs text-[#999999] mt-1">
                El código de verificación coincide con los registros oficiales de la entidad.
              </p>
            </div>

            <CardContent className="space-y-4 text-xs">
              <div className="border-b border-white/[0.12] pb-3 flex justify-between items-center gap-2">
                <span className="text-[#999999]">Consecutivo Oficial</span>
                <span className="font-mono font-bold text-sm text-white">
                  {data.numeroCertificado}
                </span>
              </div>

              <div className="border-b border-white/[0.12] pb-3 flex justify-between items-center gap-2">
                <span className="text-[#999999]">Funcionario Beneficiario</span>
                <span className="font-medium text-white text-right">
                  {data.funcionarioNombre}
                  <span className="block text-[#999999] font-mono text-[11px]">
                    C.C. {data.funcionarioDocumento}
                  </span>
                </span>
              </div>

              <div className="border-b border-white/[0.12] pb-3 flex justify-between items-center gap-2">
                <span className="text-[#999999]">Fecha de Expedición</span>
                <span className="text-white font-mono">
                  {formatDate(data.fechaEmision)}
                </span>
              </div>

              <div className="border-b border-white/[0.12] pb-3 flex justify-between items-center gap-2">
                <span className="text-[#999999]">Entidad Emisora</span>
                <span className="text-white font-medium text-right">
                  {data.entidadEmisora}
                </span>
              </div>

              <div className="pt-1">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-white font-medium flex items-center gap-1.5">
                    <Hash className="h-3.5 w-3.5 text-[#999999]" aria-hidden="true" />
                    Código de Integridad SHA-256
                  </span>
                  <button
                    type="button"
                    onClick={copiarHash}
                    className="text-[#0099FF] hover:underline flex items-center gap-1 font-medium text-[11px]"
                  >
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    {copiado ? 'Copiado' : 'Copiar'}
                  </button>
                </div>
                <div className="font-mono bg-[#000000] border border-white/[0.12] p-3 rounded-[10px] text-[11px] text-white break-all select-all leading-relaxed">
                  {data.hashIntegridad}
                </div>
              </div>

              <div className="pt-3 flex justify-center">
                <a
                  href={resolveApiAssetUrl(data.pdfUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full min-h-[44px] inline-flex items-center justify-center font-medium rounded-full text-[14px] px-5 py-2.5 bg-white hover:bg-white/90 text-black motion-safe-transform"
                >
                  <Download className="h-4 w-4 mr-2" aria-hidden="true" />
                  Descargar Copia Oficial en PDF
                </a>
              </div>
            </CardContent>
          </Card>
        )}
      </main>

      <footer className="border-t border-white/[0.12] py-6 text-center text-xs text-[#999999]">
        Secretaría de Cultura &bull; República de Colombia &bull; Control Patrimonial
      </footer>
    </div>
  );
}

export default function ValidarPazYSalvoPublicoPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#000000] flex items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#0099FF]" aria-hidden="true" />
        </div>
      }
    >
      <ValidarPazYSalvoContent />
    </Suspense>
  );
}
