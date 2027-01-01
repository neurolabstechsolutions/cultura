'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { api, resolveApiAssetUrl } from '@/lib/api';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Badge, EstadoBadge } from '@/components/ui/Badge';
import { formatDate } from '@/lib/utils';
import {
  Landmark,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Camera,
  MapPin,
  Loader2,
  Search,
  ArrowLeft,
} from 'lucide-react';

interface PublicBienResponse {
  entidad: string;
  verificado: boolean;
  timestamp: string;
  bien: {
    id: string;
    placaInventario: string;
    nombre: string;
    marca: string | null;
    modelo: string | null;
    estadoFisico: string;
    estadoOperativo: string;
    sedeActual: {
      nombre: string;
      direccion: string | null;
    };
    categoria: {
      nombre: string;
      tipoBien: string;
    };
    fichaCultural?: {
      autor?: string;
      tecnica?: string;
      dimensiones?: string;
      anioCreacion?: string;
      estadoConservacion?: string;
      avaluoHistorico?: number;
      tipoPatrimonio?: string;
    } | null;
    archivos?: Array<{
      id: string;
      nombreOriginal: string;
      urlStorage: string;
    }>;
  };
}

function ConsultarBienContent() {
  const searchParams = useSearchParams();
  const initialPlaca = searchParams.get('placa') || searchParams.get('id') || '';

  const [queryInput, setQueryInput] = useState(initialPlaca);
  const [data, setData] = useState<PublicBienResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(initialPlaca));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const cargarInformacionPublica = async (placaOrId: string) => {
    const clean = placaOrId.trim();
    if (!clean) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.get<PublicBienResponse>(`/bienes/publico/${encodeURIComponent(clean)}`);
      setData(res);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      setData(null);
      setErrorMsg(
        msg ||
          `El activo con placa '${clean}' no fue encontrado en los registros públicos de la Secretaría.`,
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialPlaca) {
      setQueryInput(initialPlaca);
      cargarInformacionPublica(initialPlaca);
    }
  }, [initialPlaca]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    cargarInformacionPublica(queryInput);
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
            href="/validar-paz-y-salvo"
            className="text-[13px] font-semibold text-[#1D4ED8] hover:underline underline-offset-4"
          >
            Validar Paz y Salvo &rarr;
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <div className="surface-1 rounded-xl p-6 sm:p-8 text-center space-y-4">
          <div className="w-11 h-11 rounded-lg bg-[#0B0D12] text-white mx-auto flex items-center justify-center">
            <Landmark className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.05em] text-[#1D4ED8] font-semibold block">
              República de Colombia &bull; Portal Ciudadano
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-[-0.025em] mt-1">
              Consulta Pública de Placa
            </h1>
            <p className="text-[13.5px] text-[#64748B] mt-1.5">
              Verificación oficial de autenticidad, estado operativo y sede de custodia.
            </p>
          </div>

          <form onSubmit={handleSearch} className="pt-2 flex flex-col sm:flex-row gap-2.5 max-w-lg mx-auto">
            <label htmlFor="placa-consulta" className="visually-hidden">
              Placa institucional del activo
            </label>
            <input
              id="placa-consulta"
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Ej. SEC-CULT-2026-00001"
              className="flex-1 px-4 py-2.5 text-[13.5px] font-mono border border-[#CBD5E1] rounded-md bg-white text-[#0F172A] placeholder-[#94A3B8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/20 focus-visible:border-[#1D4ED8]"
            />
            <button
              type="submit"
              disabled={loading || !queryInput.trim()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] text-[13.5px] font-semibold rounded-md bg-[#1D4ED8] text-white hover:bg-[#1E40AF] disabled:opacity-45 motion-safe-transform cursor-pointer"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>Consultar</span>
            </button>
          </form>

          <div className="pt-3 border-t border-[#E2E8F0] flex justify-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-[11.5px] font-mono font-semibold bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Registro Público Oficial SICP
            </span>
          </div>
        </div>

        {loading && (
          <div className="surface-1 rounded-xl p-10 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-[#1D4ED8] mx-auto mb-3" aria-hidden="true" />
            <p className="text-sm font-semibold text-[#0F172A]">Consultando registro patrimonial...</p>
          </div>
        )}

        {errorMsg && !loading && (
          <div role="alert" className="bg-white rounded-xl border border-[#FECACA] p-6 text-center space-y-2 shadow-saas-sm">
            <div className="h-10 w-10 rounded-lg bg-[#FEF2F2] border border-[#FECACA] flex items-center justify-center text-[#DC2626] mx-auto">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="text-base font-bold text-[#0F172A]">Activo No Encontrado</h2>
            <p className="text-xs text-[#64748B] max-w-md mx-auto">{errorMsg}</p>
          </div>
        )}

        {data && !loading && (
          <div className="space-y-4">
            <Card className="overflow-hidden">
              <CardHeader className="bg-[#F8FAFC]">
                <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-mono uppercase tracking-[0.04em] text-[#64748B] block">
                      Placa Institucional Oficial
                    </span>
                    <span className="font-mono text-2xl font-bold tracking-tight text-[#1D4ED8]">
                      {data.bien.placaInventario}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-mono text-[#047857] font-semibold self-start sm:self-auto">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ACTIVO VERIFICADO
                  </span>
                </div>
              </CardHeader>

              <CardContent className="space-y-5">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0F172A]">
                    {data.bien.nombre}
                  </h2>
                  <div className="flex flex-wrap gap-2 mt-2.5">
                    <Badge variant="default">Categoría: {data.bien.categoria.nombre}</Badge>
                    <Badge variant="neutral">Tipo: {data.bien.categoria.tipoBien}</Badge>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-b border-[#E2E8F0] py-4 text-xs">
                  <div>
                    <span className="text-[#64748B] block">Marca</span>
                    <span className="font-semibold text-[#0F172A] mt-0.5 block">
                      {data.bien.marca || 'No registrada'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#64748B] block">Modelo</span>
                    <span className="font-semibold text-[#0F172A] mt-0.5 block">
                      {data.bien.modelo || 'No registrado'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#64748B] block">Estado Físico</span>
                    <div className="mt-1">
                      <EstadoBadge estado={data.bien.estadoFisico} />
                    </div>
                  </div>
                  <div>
                    <span className="text-[#64748B] block">Estado Operativo</span>
                    <div className="mt-1">
                      <EstadoBadge estado={data.bien.estadoOperativo} />
                    </div>
                  </div>
                </div>

                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 text-xs">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="h-4 w-4 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <span className="font-semibold text-[#0F172A] block">Sede de Asignación Actual</span>
                      <p className="text-[#475569] mt-0.5">{data.bien.sedeActual.nombre}</p>
                      {data.bien.sedeActual.direccion && (
                        <p className="text-[#64748B] text-[11px] mt-0.5">{data.bien.sedeActual.direccion}</p>
                      )}
                    </div>
                  </div>
                </div>

                {data.bien.categoria.tipoBien === 'CULTURAL' && data.bien.fichaCultural && (
                  <div className="bg-[#F5F3FF] rounded-lg border border-[#DDD6FE] p-4 text-xs space-y-2.5">
                    <h3 className="font-semibold text-[#5B21B6] flex items-center gap-1.5">
                      <Landmark className="h-4 w-4 text-[#6D28D9]" aria-hidden="true" />
                      Ficha de Patrimonio Cultural y Artístico
                    </h3>
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div>
                        <span className="text-[#64748B] block">Autor</span>
                        <span className="font-semibold text-[#0F172A]">{data.bien.fichaCultural.autor || 'Anónimo'}</span>
                      </div>
                      <div>
                        <span className="text-[#64748B] block">Técnica</span>
                        <span className="font-semibold text-[#0F172A]">{data.bien.fichaCultural.tecnica || 'No especificada'}</span>
                      </div>
                      <div>
                        <span className="text-[#64748B] block">Dimensiones</span>
                        <span className="text-[#0F172A]">{data.bien.fichaCultural.dimensiones || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-[#64748B] block">Año de Creación</span>
                        <span className="font-mono text-[#0F172A]">{data.bien.fichaCultural.anioCreacion || 'Desconocido'}</span>
                      </div>
                    </div>
                  </div>
                )}

                {data.bien.archivos && data.bien.archivos.length > 0 && (
                  <div>
                    <span className="text-xs font-semibold text-[#0F172A] mb-2 flex items-center gap-1.5">
                      <Camera className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                      Registro Fotográfico del Activo
                    </span>
                    <div className="grid grid-cols-3 gap-2.5">
                      {data.bien.archivos.map((foto) => {
                        const imgUrl = resolveApiAssetUrl(foto.urlStorage);
                        return (
                          <a
                            key={foto.id}
                            href={imgUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="group relative block aspect-square rounded-lg border border-[#E2E8F0] overflow-hidden bg-[#F1F5F9]"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={imgUrl} alt={foto.nombreOriginal} className="w-full h-full object-cover" />
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="text-center text-xs text-[#64748B] font-mono">
              Verificado el {formatDate(data.timestamp)} en el registro oficial de la entidad.
            </div>
          </div>
        )}
      </main>

      <footer className="bg-white border-t border-[#E2E8F0] py-5 text-center text-xs text-[#64748B]">
        Secretaría de Cultura &bull; República de Colombia &bull; Control Patrimonial
      </footer>
    </div>
  );
}

export default function ConsultarBienPublicoPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#1D4ED8]" aria-hidden="true" />
        </div>
      }
    >
      <ConsultarBienContent />
    </Suspense>
  );
}
