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
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col justify-between font-sans">
      <header className="h-14 border-b border-[#E2E8F0] bg-white">
        <div className="max-w-[1200px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#1D4ED8] hover:underline underline-offset-4"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Ir al acceso institucional</span>
          </Link>

          <Link
            href="/consultar"
            className="text-[13px] font-semibold text-[#1D4ED8] hover:underline underline-offset-4"
          >
            Consultar Placa &rarr;
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <div className="surface-1 rounded-xl p-6 sm:p-8 text-center space-y-4">
          <div className="w-11 h-11 rounded-lg bg-[#0B0D12] text-white mx-auto flex items-center justify-center">
            <Landmark className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.05em] text-[#1D4ED8] font-semibold block">
              República de Colombia &bull; Control Fiscal
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-[-0.025em] mt-1">
              Validación de Paz y Salvo
            </h1>
            <p className="text-[13.5px] text-[#64748B] mt-1.5">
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
              className="flex-1 px-4 py-2.5 text-[13.5px] font-mono border border-[#CBD5E1] rounded-md bg-white text-[#0F172A] placeholder-[#94A3B8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/20 focus-visible:border-[#1D4ED8]"
            />
            <button
              type="submit"
              disabled={loading || !codigoInput.trim()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] text-[13.5px] font-semibold rounded-md bg-[#1D4ED8] text-white hover:bg-[#1E40AF] disabled:opacity-45 motion-safe-transform cursor-pointer"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>Verificar</span>
            </button>
          </form>

          <div className="pt-3 border-t border-[#E2E8F0] flex justify-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-[11.5px] font-mono font-semibold bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Integridad Criptográfica SHA-256
            </span>
          </div>
        </div>

        {loading && (
          <div className="surface-1 rounded-xl p-10 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-[#1D4ED8] mx-auto mb-3" aria-hidden="true" />
            <p className="text-sm font-semibold text-[#0F172A]">Validando autenticidad del certificado...</p>
          </div>
        )}

        {errorMsg && !loading && (
          <div role="alert" className="bg-white rounded-xl border border-[#FECACA] p-6 text-center space-y-2 shadow-saas-sm">
            <div className="h-10 w-10 rounded-lg bg-[#FEF2F2] border border-[#FECACA] flex items-center justify-center text-[#DC2626] mx-auto">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="text-base font-bold text-[#0F172A]">Certificado No Válido o No Expedido</h2>
            <p className="text-xs text-[#64748B] max-w-md mx-auto">{errorMsg}</p>
          </div>
        )}

        {data && !loading && (
          <Card className="overflow-hidden border-[#A7F3D0]">
            <div className="bg-[#ECFDF5] border-b border-[#A7F3D0] p-6 text-center">
              <CheckCircle2 className="h-9 w-9 text-[#059669] mx-auto mb-2.5" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-[#065F46]">
                DOCUMENTO OFICIAL AUTÉNTICO Y VIGENTE
              </h2>
              <p className="text-xs text-[#047857] mt-1">
                El código de verificación coincide con los registros oficiales de la entidad.
              </p>
            </div>

            <CardContent className="space-y-4 text-xs">
              <div className="border-b border-[#E2E8F0] pb-3 flex justify-between items-center gap-2">
                <span className="text-[#64748B]">Consecutivo Oficial</span>
                <span className="font-mono font-bold text-sm text-[#1D4ED8]">{data.numeroCertificado}</span>
              </div>

              <div className="border-b border-[#E2E8F0] pb-3 flex justify-between items-center gap-2">
                <span className="text-[#64748B]">Funcionario Beneficiario</span>
                <span className="font-semibold text-[#0F172A] text-right">
                  {data.funcionarioNombre}
                  <span className="block text-[#64748B] font-mono text-[11px] font-normal">
                    C.C. {data.funcionarioDocumento}
                  </span>
                </span>
              </div>

              <div className="border-b border-[#E2E8F0] pb-3 flex justify-between items-center gap-2">
                <span className="text-[#64748B]">Fecha de Expedición</span>
                <span className="text-[#0F172A] font-mono font-semibold">{formatDate(data.fechaEmision)}</span>
              </div>

              <div className="border-b border-[#E2E8F0] pb-3 flex justify-between items-center gap-2">
                <span className="text-[#64748B]">Entidad Emisora</span>
                <span className="text-[#0F172A] font-semibold text-right">{data.entidadEmisora}</span>
              </div>

              <div className="pt-1">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[#0F172A] font-semibold flex items-center gap-1.5">
                    <Hash className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                    Código de Integridad SHA-256
                  </span>
                  <button
                    type="button"
                    onClick={copiarHash}
                    className="text-[#1D4ED8] hover:underline flex items-center gap-1 font-semibold text-[11px]"
                  >
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    {copiado ? 'Copiado' : 'Copiar'}
                  </button>
                </div>
                <div className="font-mono bg-[#F8FAFC] border border-[#E2E8F0] p-3 rounded-lg text-[11px] text-[#0F172A] break-all select-all leading-relaxed">
                  {data.hashIntegridad}
                </div>
              </div>

              <div className="pt-3 flex justify-center">
                <a
                  href={resolveApiAssetUrl(data.pdfUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full min-h-[42px] inline-flex items-center justify-center font-semibold rounded-md text-[13.5px] px-5 py-2.5 bg-[#059669] hover:bg-[#047857] text-white motion-safe-transform shadow-sm"
                >
                  <Download className="h-4 w-4 mr-2" aria-hidden="true" />
                  Descargar Copia Oficial en PDF
                </a>
              </div>
            </CardContent>
          </Card>
        )}
      </main>

      <footer className="bg-white border-t border-[#E2E8F0] py-5 text-center text-xs text-[#64748B]">
        Secretaría de Cultura &bull; República de Colombia &bull; Control Patrimonial
      </footer>
    </div>
  );
}

export default function ValidarPazYSalvoPublicoPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#1D4ED8]" aria-hidden="true" />
        </div>
      }
    >
      <ValidarPazYSalvoContent />
    </Suspense>
  );
}
