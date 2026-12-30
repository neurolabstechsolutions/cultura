'use client';

import React, { Suspense, useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { api, resolveApiAssetUrl } from '@/lib/api';
import { Bien } from '@/types/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EstadoBadge, Badge } from '@/components/ui/Badge';
import { TechnicalFlow } from '@/components/ui/TechnicalFlow';
import { formatMoney, formatDate, formatDateTime } from '@/lib/utils';
import {
  ArrowLeft,
  QrCode,
  Landmark,
  History,
  AlertTriangle,
  Loader2,
  Upload,
} from 'lucide-react';
import Link from 'next/link';

function BienDetailContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id') || '';

  const [bien, setBien] = useState<Bien | null>(null);
  const [kardex, setKardex] = useState<Array<Record<string, unknown>>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);

  const loadData = useCallback(async () => {
    if (!id) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const [bienData, kardexData] = await Promise.all([
        api.get<Bien>(`/bienes/${encodeURIComponent(id)}`),
        api.get<{ kardex?: Array<Record<string, unknown>> }>(`/reportes/kardex/${encodeURIComponent(id)}`),
      ]);
      setBien(bienData);
      setKardex(kardexData?.kardex || []);
    } catch (err) {
      console.error('Error cargando hoja de vida:', err);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDescargarEtiqueta = async () => {
    if (!bien) return;
    try {
      await api.download(`/bienes/${bien.id}/etiqueta-pdf`, `Etiqueta_${bien.placaInventario}.pdf`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error desconocido';
      alert('Error descargando etiqueta: ' + msg);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0 || !bien) return;
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('tipoArchivo', 'FOTO');

    setIsUploading(true);
    try {
      await api.upload(`/bienes/${bien.id}/archivos`, formData);
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error desconocido';
      alert('Error guardando evidencia: ' + msg);
    } finally {
      setIsUploading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-12 text-center text-[#999999] flex flex-col items-center gap-2.5">
        <Loader2 className="w-6 h-6 animate-spin text-[#0099FF]" aria-hidden="true" />
        <p className="text-xs font-mono">Cargando hoja de vida del activo...</p>
      </div>
    );
  }

  if (!bien) {
    return (
      <div className="surface-1 rounded-[20px] p-8 text-center space-y-4">
        <p className="text-sm font-medium text-white">No se encontró el activo solicitado.</p>
        <Link href="/dashboard/bienes">
          <Button variant="translucent" size="sm">Volver al Catálogo</Button>
        </Link>
      </div>
    );
  }

  const isCultural = bien.categoria?.tipoBien === 'CULTURAL';
  const ficha = bien.fichaCultural || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-4 border-b border-white/[0.12]">
        <div>
          <Link
            href="/dashboard/bienes"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0099FF] hover:underline underline-offset-4 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Volver al Catálogo</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <span className="font-mono text-xs px-2.5 py-1 rounded-[6px] bg-[#1F1F1F] text-white font-semibold border border-white/[0.12]">
              {bien.placaInventario}
            </span>
            <EstadoBadge estado={bien.estadoOperativo} />
            <EstadoBadge estado={bien.estadoFisico} />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-[-0.035em] mt-2">
            {bien.nombre}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            size="md"
            variant="translucent"
            onClick={handleDescargarEtiqueta}
            icon={<QrCode className="w-4 h-4" aria-hidden="true" />}
          >
            Etiqueta QR (PDF)
          </Button>

          {bien.estadoOperativo !== 'DADO_DE_BAJA' && (
            <Link href="/dashboard/bajas">
              <Button size="md" variant="danger" icon={<AlertTriangle className="w-4 h-4" aria-hidden="true" />}>
                Tramitar Baja
              </Button>
            </Link>
          )}
        </div>
      </div>

      <TechnicalFlow activeIndex={1} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Especificaciones Técnicas y Ubicación</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <p className="text-[#999999]">Marca</p>
                  <p className="text-white font-medium mt-1">{bien.marca || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-[#999999]">Modelo</p>
                  <p className="text-white font-medium mt-1">{bien.modelo || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-[#999999]">Serial Fabricante</p>
                  <p className="font-mono text-white font-medium mt-1">
                    {bien.serialFabricante || 'S/N (Sin serial)'}
                  </p>
                </div>
                <div>
                  <p className="text-[#999999]">Categoría Oficial</p>
                  <p className="text-white font-medium mt-1">{bien.categoria?.nombre}</p>
                </div>
                <div>
                  <p className="text-[#999999]">Naturaleza</p>
                  <p className="font-mono text-white font-medium mt-1">{bien.categoria?.tipoBien}</p>
                </div>
                <div>
                  <p className="text-[#999999]">Sede Actual</p>
                  <p className="text-white font-medium mt-1">{bien.sedeActual?.nombre}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-[#999999]">Funcionario Cuentadante</p>
                  <p className="text-white font-medium mt-1">
                    {bien.cuentadanteActual ? (
                      `${bien.cuentadanteActual.nombreCompleto}`
                    ) : (
                      <span className="text-[#999999]">Bodega Central / Almacén General</span>
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-[#999999]">Fecha de Ingreso</p>
                  <p className="text-white font-medium mt-1 font-mono">{formatDate(bien.fechaAdquisicion)}</p>
                </div>
              </div>

              {bien.descripcion && (
                <div className="pt-4 border-t border-white/[0.12] text-xs">
                  <p className="text-[#999999] mb-1.5">Descripción / Observaciones</p>
                  <p className="text-white whitespace-pre-line bg-[#000000] p-3.5 rounded-[12px] border border-white/[0.12]">
                    {bien.descripcion}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {isCultural && (
            <Card featured className="border border-[#D44DF0]/35">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-[#D44DF0]" aria-hidden="true" />
                  <CardTitle>Ficha Catalográfica de Patrimonio Cultural</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div>
                    <p className="text-[#999999]">Autor / Creador</p>
                    <p className="text-white font-medium mt-1">{ficha.autor || 'Anónimo'}</p>
                  </div>
                  <div>
                    <p className="text-[#999999]">Técnica / Material</p>
                    <p className="text-white font-medium mt-1">{ficha.tecnica || 'No especificada'}</p>
                  </div>
                  <div>
                    <p className="text-[#999999]">Dimensiones</p>
                    <p className="text-white font-medium mt-1">{ficha.dimensiones || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-[#999999]">Año de Creación</p>
                    <p className="text-white font-medium mt-1 font-mono">{ficha.anioCreacion || 'No registrado'}</p>
                  </div>
                  <div>
                    <p className="text-[#999999]">Estado Conservación</p>
                    <p className="text-white font-medium mt-1">{ficha.estadoConservacion || 'BUENO'}</p>
                  </div>
                  <div>
                    <p className="text-[#999999]">Avalúo Patrimonial</p>
                    <p className="text-white font-bold mt-1 font-mono">
                      {formatMoney(ficha.avaluoHistorico || bien.valorAdquisicion)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="overflow-hidden">
            <CardHeader>
              <div>
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-[#0099FF]" aria-hidden="true" />
                  <CardTitle>Trazabilidad Histórica y Kardex de Actas</CardTitle>
                </div>
                <CardDescription>Registro cronológico inmutable de traslados, préstamos y cambios de custodia</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {kardex.length === 0 ? (
                <div className="p-8 text-center text-[#999999] text-xs">
                  Este activo no registra movimientos posteriores a su ingreso.
                </div>
              ) : (
                <div tabIndex={0} role="region" aria-label="Kardex de actas del bien" className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <caption className="visually-hidden">
                      Historial cronológico de movimientos y actas del bien
                    </caption>
                    <thead className="bg-[#000000]/60 text-[#999999] font-mono text-[11px] uppercase border-b border-white/[0.12]">
                      <tr>
                        <th scope="col" className="px-4 py-3">Fecha</th>
                        <th scope="col" className="px-4 py-3">N° Acta Oficial</th>
                        <th scope="col" className="px-4 py-3">Tipo Movimiento</th>
                        <th scope="col" className="px-4 py-3">Sede Destino</th>
                        <th scope="col" className="px-4 py-3">Código de Integridad</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.12]">
                      {kardex.map((k) => (
                        <tr key={String(k.movimientoId)} className="hover:bg-[#1F1F1F]/60 transition-colors">
                          <td className="px-4 py-3 whitespace-nowrap text-[#999999] font-mono">
                            {formatDateTime(String(k.fecha))}
                          </td>
                          <th scope="row" className="px-4 py-3 font-mono font-semibold text-white whitespace-nowrap">
                            {String(k.numeroActa)}
                          </th>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <Badge variant="default">{String(k.tipoMovimiento)}</Badge>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-white">
                            {String(k.sedeDestino || 'Almacén')}
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px] text-[#999999] whitespace-nowrap" title={String(k.hashIntegridad)}>
                            {String(k.hashIntegridad || '').substring(0, 16)}...
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Balance Contable y Fiscal</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex justify-between items-center py-2 border-b border-white/[0.12]">
                <span className="text-[#999999]">Valor de Adquisición</span>
                <span className="font-mono font-bold text-white">
                  {formatMoney(bien.valorAdquisicion)}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-white/[0.12]">
                <span className="text-[#999999]">Valor Residual</span>
                <span className="font-mono text-white">
                  {formatMoney(bien.valorResidual)}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-white/[0.12]">
                <span className="text-[#999999]">Vida Útil Catálogo</span>
                <span className="text-white font-medium font-mono">
                  {bien.categoria?.vidaUtilMeses || 0} Meses
                </span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-[#999999]">Factura / Contrato</span>
                <span className="text-white font-mono truncate max-w-[150px]">
                  {bien.numeroFacturaContrato || 'N/A'}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Fotografías y Evidencias</CardTitle>
                <CardDescription>Imágenes de placa, estado físico y soportes</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {bien.archivos && bien.archivos.length > 0 ? (
                <div className="grid grid-cols-2 gap-2.5">
                  {bien.archivos.map((arch) => {
                    const imgUrl = resolveApiAssetUrl(arch.urlStorage);
                    return (
                      <div key={arch.id} className="relative rounded-[12px] border border-white/[0.12] overflow-hidden bg-[#000000] aspect-square">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={imgUrl}
                          alt={arch.nombreOriginal}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-[#999999] text-center py-6 bg-[#000000] rounded-[12px] border border-dashed border-white/[0.12]">
                  No hay fotografías adjuntas a la hoja de vida.
                </p>
              )}

              <div>
                <label className="w-full cursor-pointer block">
                  <span className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#1F1F1F] hover:bg-[#2A2A2A] text-white text-xs font-medium rounded-full transition-colors">
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isUploading ? 'Guardando fotografía...' : 'Adjuntar Fotografía'}</span>
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    disabled={isUploading}
                    className="hidden"
                  />
                </label>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function BienDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-[#999999] flex flex-col items-center gap-2">
          <Loader2 className="w-6 h-6 animate-spin text-[#0099FF]" aria-hidden="true" />
          <p className="text-xs font-mono">Cargando hoja de vida del activo...</p>
        </div>
      }
    >
      <BienDetailContent />
    </Suspense>
  );
}
