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
    <div className="min-h-screen bg-[#000000] text-white flex flex-col justify-between font-sans">
      {/* Top-nav 56px */}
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
            href="/validar-paz-y-salvo"
            className="text-[13px] font-medium text-[#0099FF] hover:underline underline-offset-4"
          >
            Validar Paz y Salvo &rarr;
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <div className="surface-1 rounded-[20px] p-6 sm:p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#1F1F1F] mx-auto flex items-center justify-center text-white shadow-[inset_0_0.5px_0_rgba(255,255,255,0.14)]">
            <Landmark className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.04em] text-[#999999] block">
              República de Colombia &bull; Portal Ciudadano
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-[-0.035em] mt-1">
              Consulta Pública de Placa
            </h1>
            <p className="text-[14px] text-[#999999] mt-1.5">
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
              className="flex-1 px-4 py-2.5 text-[13px] font-mono border border-white/[0.12] rounded-full bg-[#000000] text-white placeholder-[#999999] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0099FF] focus-visible:border-[#0099FF]"
            />
            <button
              type="submit"
              disabled={loading || !queryInput.trim()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-[14px] font-medium rounded-full bg-white text-black hover:bg-white/90 disabled:opacity-45 motion-safe-transform"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>Consultar</span>
            </button>
          </form>

          <div className="pt-3 border-t border-white/[0.12] flex justify-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-mono bg-[#1F1F1F] text-[#4ADE80]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Registro Público Verificable
            </span>
          </div>
        </div>

        {loading && (
          <div className="surface-1 rounded-[20px] p-10 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-[#0099FF] mx-auto mb-3" aria-hidden="true" />
            <p className="text-sm font-medium text-white">
              Verificando registro del activo...
            </p>
          </div>
        )}

        {errorMsg && !loading && (
          <div role="alert" className="surface-1 rounded-[20px] border border-[#FB7185]/40 p-6 text-center space-y-2">
            <div className="h-11 w-11 rounded-full bg-[#1F1F1F] flex items-center justify-center text-[#FB7185] mx-auto">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="text-base font-semibold text-white">
              Activo No Encontrado
            </h2>
            <p className="text-xs text-[#999999] max-w-md mx-auto">
              {errorMsg}
            </p>
          </div>
        )}

        {data && !loading && (
          <div className="space-y-4">
            <Card className="overflow-hidden">
              <CardHeader className="bg-[#1F1F1F]">
                <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-mono uppercase tracking-[0.04em] text-[#999999] block">
                      Placa Institucional Oficial
                    </span>
                    <span className="font-mono text-2xl font-bold tracking-tight text-white">
                      {data.bien.placaInventario}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#141414] text-xs font-mono text-[#4ADE80] font-medium self-start sm:self-auto">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ACTIVO VERIFICADO
                  </span>
                </div>
              </CardHeader>

              <CardContent className="space-y-5">
                <div>
                  <h2 className="text-lg font-semibold text-white tracking-[-0.02em]">
                    {data.bien.nombre}
                  </h2>
                  <div className="flex flex-wrap gap-2 mt-2.5">
                    <Badge variant="default">Categoría: {data.bien.categoria.nombre}</Badge>
                    <Badge variant="neutral">Tipo: {data.bien.categoria.tipoBien}</Badge>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-b border-white/[0.12] py-4 text-xs">
                  <div>
                    <span className="text-[#999999] block">Marca</span>
                    <span className="font-medium text-white mt-0.5 block">
                      {data.bien.marca || 'No registrada'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#999999] block">Modelo</span>
                    <span className="font-medium text-white mt-0.5 block">
                      {data.bien.modelo || 'No registrado'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#999999] block">Estado Físico</span>
                    <div className="mt-1">
                      <EstadoBadge estado={data.bien.estadoFisico} />
                    </div>
                  </div>
                  <div>
                    <span className="text-[#999999] block">Estado Operativo</span>
                    <div className="mt-1">
                      <EstadoBadge estado={data.bien.estadoOperativo} />
                    </div>
                  </div>
                </div>

                <div className="surface-2 rounded-[15px] p-4 text-xs">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="h-4 w-4 text-[#0099FF] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <span className="font-medium text-white block">
                        Sede de Asignación Actual
                      </span>
                      <p className="text-[#999999] mt-0.5">
                        {data.bien.sedeActual.nombre}
                      </p>
                      {data.bien.sedeActual.direccion && (
                        <p className="text-[#999999] text-[11px] mt-0.5">
                          {data.bien.sedeActual.direccion}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {data.bien.categoria.tipoBien === 'CULTURAL' && data.bien.fichaCultural && (
                  <div className="surface-2 rounded-[15px] border border-[#D44DF0]/30 p-4 text-xs space-y-2.5">
                    <h3 className="font-semibold text-white flex items-center gap-1.5">
                      <Landmark className="h-4 w-4 text-[#D44DF0]" aria-hidden="true" />
                      Ficha de Patrimonio Cultural y Artístico
                    </h3>
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div>
                        <span className="text-[#999999] block">Autor</span>
                        <span className="font-medium text-white">{data.bien.fichaCultural.autor || 'Anónimo'}</span>
                      </div>
                      <div>
                        <span className="text-[#999999] block">Técnica</span>
                        <span className="font-medium text-white">{data.bien.fichaCultural.tecnica || 'No especificada'}</span>
                      </div>
                      <div>
                        <span className="text-[#999999] block">Dimensiones</span>
                        <span className="text-white">{data.bien.fichaCultural.dimensiones || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-[#999999] block">Año de Creación</span>
                        <span className="font-mono text-white">{data.bien.fichaCultural.anioCreacion || 'Desconocido'}</span>
                      </div>
                    </div>
                  </div>
                )}

                {data.bien.archivos && data.bien.archivos.length > 0 && (
                  <div>
                    <span className="text-xs font-medium text-white mb-2 flex items-center gap-1.5">
                      <Camera className="h-3.5 w-3.5 text-[#999999]" aria-hidden="true" />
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
                            className="group relative block aspect-square rounded-[12px] border border-white/[0.12] overflow-hidden bg-[#000000]"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={imgUrl}
                              alt={foto.nombreOriginal}
                              className="w-full h-full object-cover"
                            />
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="text-center text-xs text-[#999999] font-mono">
              Verificado el {formatDate(data.timestamp)} en el registro oficial de la entidad.
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-white/[0.12] py-6 text-center text-xs text-[#999999]">
        Secretaría de Cultura &bull; República de Colombia &bull; Control Patrimonial
      </footer>
    </div>
  );
}

export default function ConsultarBienPublicoPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#000000] flex items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#0099FF]" aria-hidden="true" />
        </div>
      }
    >
      <ConsultarBienContent />
    </Suspense>
  );
}
