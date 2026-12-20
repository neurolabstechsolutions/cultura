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
    <div className="min-h-screen bg-slate-100 flex flex-col justify-between p-4 sm:p-6 lg:p-8 font-sans">
      <div className="max-w-2xl mx-auto w-full space-y-6">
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
            República de Colombia &bull; Gestión Pública
          </span>
          <h1 className="text-xl font-extrabold text-slate-900 mt-1">
            Secretaría de Cultura
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Consulta pública de autenticidad y custodia de bienes institucionales
          </p>

          <form onSubmit={handleSearch} className="mt-5 flex flex-col sm:flex-row gap-2 max-w-md mx-auto">
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Ingrese placa (ej. SEC-CULT-2026-00001)"
              className="flex-1 px-3 py-2 text-xs font-mono border border-slate-300 rounded-md bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
            <button
              type="submit"
              disabled={loading || !queryInput.trim()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-slate-900 hover:bg-slate-800 text-white disabled:opacity-50"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Consultar</span>
            </button>
          </form>

          <div className="mt-4 pt-4 border-t border-slate-200 flex justify-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Portal Público de Verificación
            </span>
          </div>
        </div>

        {loading && (
          <div className="bg-white rounded-lg border border-slate-200 p-10 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-slate-700 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-800">
              Verificando registro del activo...
            </p>
          </div>
        )}

        {errorMsg && !loading && (
          <div className="bg-white rounded-lg border border-rose-200 p-6 shadow-xs text-center space-y-2">
            <div className="h-11 w-11 rounded-full bg-rose-100 flex items-center justify-center text-rose-600 mx-auto">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-rose-900">
              Activo No Encontrado
            </h2>
            <p className="text-xs text-rose-700 max-w-md mx-auto">
              {errorMsg}
            </p>
          </div>
        )}

        {data && !loading && (
          <div className="space-y-4">
            <Card className="border-slate-200 shadow-xs overflow-hidden">
              <CardHeader className="bg-slate-900 text-white p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-400 block">
                      Placa Institucional Oficial
                    </span>
                    <span className="font-mono text-2xl font-bold tracking-tight">
                      {data.bien.placaInventario}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded bg-slate-800 border border-slate-700 text-xs font-mono text-emerald-400 font-semibold self-start sm:self-auto">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    ACTIVO VERIFICADO
                  </span>
                </div>
              </CardHeader>

              <CardContent className="p-6 space-y-5">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {data.bien.nombre}
                  </h2>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <Badge variant="outline" className="bg-slate-100 text-slate-800 text-xs font-medium">
                      Categoría: {data.bien.categoria.nombre}
                    </Badge>
                    <Badge variant="outline" className="bg-slate-100 text-slate-800 text-xs font-medium">
                      Tipo: {data.bien.categoria.tipoBien}
                    </Badge>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-b border-slate-200 py-4 text-xs">
                  <div>
                    <span className="text-slate-500 block">Marca:</span>
                    <span className="font-semibold text-slate-800">
                      {data.bien.marca || 'No registrada'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Modelo:</span>
                    <span className="font-semibold text-slate-800">
                      {data.bien.modelo || 'No registrado'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Estado Físico:</span>
                    <div className="mt-1">
                      <EstadoBadge estado={data.bien.estadoFisico} />
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Estado Operativo:</span>
                    <div className="mt-1">
                      <EstadoBadge estado={data.bien.estadoOperativo} />
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded p-4 text-xs">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="h-4 w-4 text-slate-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-slate-900 block">
                        Sede de Asignación Actual:
                      </span>
                      <p className="text-slate-700 font-medium">
                        {data.bien.sedeActual.nombre}
                      </p>
                      {data.bien.sedeActual.direccion && (
                        <p className="text-slate-500 text-[11px] mt-0.5">
                          {data.bien.sedeActual.direccion}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {data.bien.categoria.tipoBien === 'CULTURAL' && data.bien.fichaCultural && (
                  <div className="bg-amber-50/50 border border-amber-200 rounded p-4 text-xs space-y-2">
                    <h3 className="font-bold text-amber-950 flex items-center gap-1.5">
                      <Landmark className="h-4 w-4 text-amber-800" />
                      Ficha de Patrimonio Cultural y Artístico
                    </h3>
                    <div className="grid grid-cols-2 gap-2 text-slate-800 pt-1">
                      <div>
                        <span className="text-slate-500 block">Autor:</span>
                        <span className="font-semibold">{data.bien.fichaCultural.autor || 'Anónimo'}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Técnica:</span>
                        <span className="font-semibold">{data.bien.fichaCultural.tecnica || 'No especificada'}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Dimensiones:</span>
                        <span>{data.bien.fichaCultural.dimensiones || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Año de Creación:</span>
                        <span className="font-mono">{data.bien.fichaCultural.anioCreacion || 'Desconocido'}</span>
                      </div>
                    </div>
                  </div>
                )}

                {data.bien.archivos && data.bien.archivos.length > 0 && (
                  <div>
                    <span className="text-xs font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                      <Camera className="h-3.5 w-3.5 text-slate-500" />
                      Registro Fotográfico del Activo
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {data.bien.archivos.map((foto) => {
                        const imgUrl = resolveApiAssetUrl(foto.urlStorage);
                        return (
                          <a
                            key={foto.id}
                            href={imgUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="group relative block aspect-square rounded border border-slate-200 overflow-hidden bg-slate-100"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={imgUrl}
                              alt={foto.nombreOriginal}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="text-center text-xs text-slate-500">
              Verificado el {formatDate(data.timestamp)} en el registro oficial de la entidad.
            </div>
          </div>
        )}
      </div>

      <footer className="text-center text-xs text-slate-500 mt-8">
        Secretaría de Cultura &bull; República de Colombia &bull; Control Patrimonial
      </footer>
    </div>
  );
}

export default function ConsultarBienPublicoPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-100 flex items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-slate-700" />
        </div>
      }
    >
      <ConsultarBienContent />
    </Suspense>
  );
}
