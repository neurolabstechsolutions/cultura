'use client';

import React, { Suspense, useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { api, resolveApiAssetUrl } from '@/lib/api';
import { Bien } from '@/types/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EstadoBadge, Badge } from '@/components/ui/Badge';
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
      <div className="p-12 text-center text-slate-400 flex flex-col items-center gap-2">
        <Loader2 className="w-6 h-6 animate-spin text-cultura-600" />
        <p className="text-xs">Cargando hoja de vida del activo...</p>
      </div>
    );
  }

  if (!bien) {
    return (
      <div className="bg-white border border-slate-200 rounded-md p-8 text-center space-y-3">
        <p className="text-sm font-semibold text-slate-800">No se encontró el activo solicitado.</p>
        <Link href="/dashboard/bienes">
          <Button variant="outline" size="sm">Volver al Catálogo</Button>
        </Link>
      </div>
    );
  }

  const isCultural = bien.categoria?.tipoBien === 'CULTURAL';
  const ficha = bien.fichaCultural || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/dashboard/bienes">
            <Button variant="outline" size="sm" icon={<ArrowLeft className="w-3.5 h-3.5" />}>
              Volver al Catálogo
            </Button>
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-cultura-100 text-cultura-900 font-bold border border-cultura-200">
                {bien.placaInventario}
              </span>
              <EstadoBadge estado={bien.estadoOperativo} />
              <EstadoBadge estado={bien.estadoFisico} />
            </div>
            <h1 className="text-xl font-bold text-slate-900 mt-1">{bien.nombre}</h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handleDescargarEtiqueta}
            icon={<QrCode className="w-3.5 h-3.5 text-cultura-700" />}
          >
            Descargar Etiqueta QR (PDF)
          </Button>

          {bien.estadoOperativo !== 'DADO_DE_BAJA' && (
            <Link href="/dashboard/bajas">
              <Button size="sm" variant="danger" icon={<AlertTriangle className="w-3.5 h-3.5" />}>
                Tramitar Baja
              </Button>
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Especificaciones Técnicas y Ubicación</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <p className="text-slate-400 font-medium">Marca</p>
                  <p className="text-slate-800 font-semibold mt-0.5">{bien.marca || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-slate-400 font-medium">Modelo</p>
                  <p className="text-slate-800 font-semibold mt-0.5">{bien.modelo || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-slate-400 font-medium">Serial Fabricante</p>
                  <p className="font-mono text-slate-800 font-semibold mt-0.5">
                    {bien.serialFabricante || 'S/N (Sin serial)'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400 font-medium">Categoría Oficial</p>
                  <p className="text-slate-800 font-semibold mt-0.5">{bien.categoria?.nombre}</p>
                </div>
                <div>
                  <p className="text-slate-400 font-medium">Naturaleza</p>
                  <p className="text-slate-800 font-semibold mt-0.5">{bien.categoria?.tipoBien}</p>
                </div>
                <div>
                  <p className="text-slate-400 font-medium">Sede Actual</p>
                  <p className="text-slate-800 font-semibold mt-0.5">{bien.sedeActual?.nombre}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-slate-400 font-medium">Funcionario Cuentadante</p>
                  <p className="text-slate-800 font-semibold mt-0.5">
                    {bien.cuentadanteActual ? (
                      `${bien.cuentadanteActual.nombreCompleto}`
                    ) : (
                      <span className="italic text-slate-500">Bodega Central / Almacén General</span>
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400 font-medium">Fecha de Ingreso</p>
                  <p className="text-slate-800 font-semibold mt-0.5 font-mono">{formatDate(bien.fechaAdquisicion)}</p>
                </div>
              </div>

              {bien.descripcion && (
                <div className="pt-3 border-t border-slate-100 text-xs">
                  <p className="text-slate-400 font-medium mb-1">Descripción / Observaciones:</p>
                  <p className="text-slate-700 whitespace-pre-line bg-slate-50 p-2.5 rounded border border-slate-200">
                    {bien.descripcion}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {isCultural && (
            <Card className="border-patrimonio-200 bg-patrimonio-50/20">
              <CardHeader className="border-b-patrimonio-100">
                <div className="flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-patrimonio-700" />
                  <CardTitle className="text-sm text-patrimonio-900">
                    Ficha Técnica Catalográfica de Patrimonio Cultural
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 pt-4 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div>
                    <p className="text-slate-500 font-medium">Autor / Creador</p>
                    <p className="text-slate-900 font-semibold mt-0.5">{ficha.autor || 'Anónimo'}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 font-medium">Técnica / Material</p>
                    <p className="text-slate-900 font-semibold mt-0.5">{ficha.tecnica || 'No especificada'}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 font-medium">Dimensiones</p>
                    <p className="text-slate-900 font-semibold mt-0.5">{ficha.dimensiones || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 font-medium">Año de Creación</p>
                    <p className="text-slate-900 font-semibold mt-0.5 font-mono">{ficha.anioCreacion || 'No registrado'}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 font-medium">Estado Conservación</p>
                    <p className="text-slate-900 font-semibold mt-0.5">{ficha.estadoConservacion || 'BUENO'}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 font-medium">Avalúo Patrimonial</p>
                    <p className="text-patrimonio-700 font-bold mt-0.5 font-mono">
                      {formatMoney(ficha.avaluoHistorico || bien.valorAdquisicion)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-cultura-700" />
                <CardTitle className="text-sm">Trazabilidad Histórica y Kardex de Actas</CardTitle>
              </div>
              <CardDescription>Registro cronológico inmutable de traslados, préstamos y cambios de custodia</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {kardex.length === 0 ? (
                <div className="p-6 text-center text-slate-400 text-xs">
                  Este activo no registra movimientos posteriores a su ingreso.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-2.5">Fecha</th>
                        <th className="px-4 py-2.5">N° Acta Oficial</th>
                        <th className="px-4 py-2.5">Tipo Movimiento</th>
                        <th className="px-4 py-2.5">Sede Destino</th>
                        <th className="px-4 py-2.5">Código de Integridad</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {kardex.map((k) => (
                        <tr key={String(k.movimientoId)} className="hover:bg-slate-50">
                          <td className="px-4 py-2.5 whitespace-nowrap text-slate-500 font-mono">
                            {formatDateTime(String(k.fecha))}
                          </td>
                          <td className="px-4 py-2.5 font-mono font-bold text-cultura-800 whitespace-nowrap">
                            {String(k.numeroActa)}
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            <Badge variant="neutral">{String(k.tipoMovimiento)}</Badge>
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap text-slate-700">
                            {String(k.sedeDestino || 'Almacén')}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-[10px] text-slate-400 whitespace-nowrap" title={String(k.hashIntegridad)}>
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
              <CardTitle className="text-sm">Balance Contable y Fiscal</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Valor de Adquisición:</span>
                <span className="font-mono font-bold text-slate-900">
                  {formatMoney(bien.valorAdquisicion)}
                </span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Valor Residual:</span>
                <span className="font-mono text-slate-700">
                  {formatMoney(bien.valorResidual)}
                </span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Vida Útil Catálogo:</span>
                <span className="text-slate-800 font-medium font-mono">
                  {bien.categoria?.vidaUtilMeses || 0} Meses
                </span>
              </div>
              <div className="flex justify-between items-center py-1.5">
                <span className="text-slate-500">Factura / Contrato:</span>
                <span className="text-slate-800 font-medium truncate max-w-[150px]">
                  {bien.numeroFacturaContrato || 'N/A'}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Fotografías y Evidencias</CardTitle>
              <CardDescription>Imágenes de placa, estado físico y soportes</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {bien.archivos && bien.archivos.length > 0 ? (
                <div className="grid grid-cols-2 gap-2">
                  {bien.archivos.map((arch) => {
                    const imgUrl = resolveApiAssetUrl(arch.urlStorage);
                    return (
                      <div key={arch.id} className="relative group rounded border border-slate-200 overflow-hidden bg-slate-100 aspect-square">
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
                <p className="text-xs text-slate-400 text-center py-4 bg-slate-50 rounded border border-dashed border-slate-200">
                  No hay fotografías adjuntas a la hoja de vida.
                </p>
              )}

              <div className="pt-2">
                <label className="w-full cursor-pointer">
                  <span className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded border border-slate-200 transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    {isUploading ? 'Guardando fotografía...' : 'Adjuntar Fotografía'}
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
        <div className="p-12 text-center text-slate-400 flex flex-col items-center gap-2">
          <Loader2 className="w-6 h-6 animate-spin text-cultura-600" />
          <p className="text-xs">Cargando hoja de vida del activo...</p>
        </div>
      }
    >
      <BienDetailContent />
    </Suspense>
  );
}
