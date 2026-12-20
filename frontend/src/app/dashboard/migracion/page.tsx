'use client';

import React, { useState } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { formatMoney } from '@/lib/utils';
import {
  UploadCloud,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertTriangle,
  FileCheck,
  ShieldAlert,
  Loader2,
  Database,
  ArrowRight,
  Info,
  Check,
} from 'lucide-react';
import Link from 'next/link';

interface ValidacionFila {
  fila: number;
  nombre: string;
  serial?: string;
  sedeCodigo?: string;
  categoriaNombre?: string;
  estadoFisico?: string;
  valorCompra?: number;
  valida: boolean;
  errores: string[];
}

interface DiagnosticoResponse {
  totalFilas: number;
  validasCount: number;
  erroresCount: number;
  puedeImportar: boolean;
  mensaje: string;
  errores: ValidacionFila[];
  resumenFilas: ValidacionFila[];
}

interface ImportacionResponse {
  message: string;
  totalImportados: number;
  montoTotalCargado: number;
  rangoPlacasAsignadas: {
    primeraPlaca: string;
    ultimaPlaca: string;
  };
  bienes: Array<{
    id: string;
    placa: string;
    nombre: string;
    serial: string | null;
  }>;
}

export default function MigracionPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [validando, setValidando] = useState<boolean>(false);
  const [importando, setImportando] = useState<boolean>(false);
  const [downloadingTemplate, setDownloadingTemplate] = useState<boolean>(false);

  // Estados de Resultados
  const [diagnostico, setDiagnostico] = useState<DiagnosticoResponse | null>(null);
  const [resultadoImportacion, setResultadoImportacion] = useState<ImportacionResponse | null>(null);
  const [modalOpen, setModalOpen] = useState<boolean>(false);

  const handleDescargarPlantilla = async () => {
    setDownloadingTemplate(true);
    try {
      await api.download(
        '/migracion/plantilla',
        'Plantilla_Oficial_Carga_Inventario_Cultura.xlsx',
      );
    } catch (err: any) {
      alert(`Error al descargar plantilla: ${err.message}`);
    } finally {
      setDownloadingTemplate(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      setDiagnostico(null);
      setResultadoImportacion(null);
    }
  };

  const handleValidarArchivo = async () => {
    if (!selectedFile) return;
    setValidando(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const res = await api.upload<DiagnosticoResponse>('/migracion/validar', formData);
      setDiagnostico(res);
    } catch (err: any) {
      alert(`Error de validación: ${err.message}`);
    } finally {
      setValidando(false);
    }
  };

  const handleImportarDatos = async () => {
    if (!selectedFile || !diagnostico?.puedeImportar) return;
    setImportando(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const res = await api.upload<ImportacionResponse>('/migracion/importar', formData);
      setResultadoImportacion(res);
      setModalOpen(true);
    } catch (err: any) {
      alert(`Error durante la ingesta: ${err.message}`);
    } finally {
      setImportando(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Encabezado Oficial */}
      <div className="bg-white border border-slate-200/90 rounded-md p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                INGESTA MASIVA DE DATOS
              </span>
              <span className="text-slate-300">&bull;</span>
              <span className="text-[11px] font-mono font-semibold text-slate-700">
                VALIDACIÓN EN MEMORIA DRY-RUN
              </span>
            </div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight mt-1">
              Terminal de Migración y Carga Masiva por Lotes
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Incorporación de inventarios legados mediante hojas de cálculo Excel normalizadas y asignación consecutiva de placas.
            </p>
          </div>

          <Button
            onClick={handleDescargarPlantilla}
            disabled={downloadingTemplate}
            variant="outline"
            className="border-slate-300 text-slate-700 hover:bg-slate-100 text-xs h-9 shrink-0 shadow-xs"
          >
            {downloadingTemplate ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                Descargando...
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5 mr-1.5" />
                Descargar Plantilla Oficial (.xlsx)
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Terminal de Proceso en 3 Fases Lineales (Sin tarjetas apiladas) */}
      <div className="bg-white border border-slate-200/90 rounded-md shadow-xs overflow-hidden">
        {/* Barra de Progreso de las 3 Fases */}
        <div className="border-b border-slate-200 bg-slate-50/70 p-4 grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200 text-xs">
          <div className="px-3 py-1 flex items-center gap-3">
            <span className="w-6 h-6 rounded-full bg-slate-900 text-white font-mono font-bold flex items-center justify-center text-xs shrink-0">
              1
            </span>
            <div>
              <span className="font-bold text-slate-900 block">Diligenciar Plantilla</span>
              <span className="text-[11px] text-slate-500">Usar códigos de sedes y categorías</span>
            </div>
          </div>

          <div className="px-3 py-1 flex items-center gap-3">
            <span className={`w-6 h-6 rounded-full font-mono font-bold flex items-center justify-center text-xs shrink-0 ${diagnostico ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-600'}`}>
              2
            </span>
            <div>
              <span className="font-bold text-slate-900 block">Simulación en Memoria</span>
              <span className="text-[11px] text-slate-500">Detección de duplicados y errores</span>
            </div>
          </div>

          <div className="px-3 py-1 flex items-center gap-3">
            <span className={`w-6 h-6 rounded-full font-mono font-bold flex items-center justify-center text-xs shrink-0 ${diagnostico?.puedeImportar ? 'bg-emerald-800 text-white' : 'bg-slate-200 text-slate-600'}`}>
              3
            </span>
            <div>
              <span className="font-bold text-slate-900 block">Ingesta Transaccional</span>
              <span className="text-[11px] text-slate-500">Generación de placas oficiales</span>
            </div>
          </div>
        </div>

        {/* Zona de Carga Integrada */}
        <div className="p-6 border-b border-slate-200 bg-slate-50/20">
          <div className="max-w-2xl mx-auto border-2 border-dashed border-slate-300 rounded p-6 text-center hover:border-slate-400 transition-colors bg-white">
            <UploadCloud className="h-8 w-8 text-slate-400 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-800">
              Seleccione el archivo oficial diligenciado (.xlsx)
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 mb-3">
              Verifique haber consultado las pestañas Catalogo_Sedes y Catalogo_Categorias
            </p>

            <input
              type="file"
              accept=".xlsx, .xls"
              id="file-upload-input"
              onChange={handleFileChange}
              className="hidden"
            />
            <label
              htmlFor="file-upload-input"
              className="cursor-pointer inline-flex items-center px-3 py-1.5 border border-slate-300 text-xs font-semibold rounded text-slate-700 bg-white hover:bg-slate-50 shadow-xs transition-colors"
            >
              Examinar Libro Excel
            </label>

            {selectedFile && (
              <div className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-slate-900 bg-slate-100 border border-slate-200 px-3 py-1 rounded">
                <FileCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span>{selectedFile.name}</span>
                <span className="text-slate-500 font-normal">
                  ({(selectedFile.size / 1024).toFixed(1)} KB)
                </span>
              </div>
            )}
          </div>

          {selectedFile && (
            <div className="mt-4 flex justify-center">
              <Button
                onClick={handleValidarArchivo}
                disabled={validando}
                className="bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs h-9 shadow-xs"
              >
                {validando ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                    Analizando Archivo en Memoria...
                  </>
                ) : (
                  <>
                    <ShieldAlert className="h-3.5 w-3.5 mr-1.5" />
                    Ejecutar Simulación Dry-Run en Memoria
                  </>
                )}
              </Button>
            </div>
          )}
        </div>

        {/* Diagnóstico de la Simulación Dry-Run */}
        {diagnostico && (
          <div>
            {/* Cinta de Métricas de Validación */}
            <div className="border-b border-slate-200 bg-slate-100/50 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 grid grid-cols-1 sm:grid-cols-4 p-4 text-xs">
              <div className="px-3 py-1">
                <span className="text-[10px] font-mono uppercase font-bold text-slate-500 block">Total Filas Leídas</span>
                <span className="text-lg font-black font-mono text-slate-900">
                  {diagnostico.totalFilas} filas
                </span>
              </div>

              <div className="px-3 py-1">
                <span className="text-[10px] font-mono uppercase font-bold text-slate-500 block">Filas Válidas</span>
                <span className="text-lg font-black font-mono text-emerald-900">
                  {diagnostico.validasCount} sin errores
                </span>
              </div>

              <div className="px-3 py-1">
                <span className="text-[10px] font-mono uppercase font-bold text-slate-500 block">Filas con Inconsistencias</span>
                <span className="text-lg font-black font-mono text-red-900">
                  {diagnostico.erroresCount} rechazadas
                </span>
              </div>

              <div className="px-3 py-1 flex items-center justify-end">
                {diagnostico.puedeImportar ? (
                  <Button
                    onClick={handleImportarDatos}
                    disabled={importando}
                    className="bg-emerald-800 hover:bg-emerald-900 text-white font-medium text-xs h-8 shadow-xs"
                  >
                    {importando ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                        Ingestando...
                      </>
                    ) : (
                      <>
                        <Database className="h-3.5 w-3.5 mr-1.5" />
                        Confirmar Ingesta Transaccional
                      </>
                    )}
                  </Button>
                ) : (
                  <span className="text-[11px] font-bold text-red-700 bg-red-100 px-2.5 py-1 rounded">
                    Corrija las inconsistencias para proceder
                  </span>
                )}
              </div>
            </div>

            {/* Si hay errores: Detalle de Inconsistencias */}
            {diagnostico.erroresCount > 0 && (
              <div className="border-b border-slate-200">
                <div className="px-4 py-2 bg-red-50 text-red-900 font-bold text-xs flex items-center gap-1.5 border-b border-red-200">
                  <AlertTriangle className="h-4 w-4 text-red-600" />
                  <span>Detalle de Inconsistencias Detectadas (Fila por Fila)</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold font-mono text-[10px] uppercase">
                      <tr>
                        <th className="px-4 py-2.5">Línea Excel</th>
                        <th className="px-4 py-2.5">Activo en Hoja</th>
                        <th className="px-4 py-2.5">Serial</th>
                        <th className="px-4 py-2.5">Causas del Rechazo Notarial</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {diagnostico.errores.map((err) => (
                        <tr key={err.fila} className="hover:bg-slate-50">
                          <td className="px-4 py-2 font-mono font-bold text-red-700">
                            Fila {err.fila}
                          </td>
                          <td className="px-4 py-2 font-medium text-slate-900">
                            {err.nombre || '(Sin nombre)'}
                          </td>
                          <td className="px-4 py-2 font-mono text-slate-600">
                            {err.serial || 'S/N'}
                          </td>
                          <td className="px-4 py-2 text-red-800">
                            <ul className="list-disc pl-4 space-y-0.5">
                              {err.errores.map((e, idx) => (
                                <li key={idx}>{e}</li>
                              ))}
                            </ul>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Muestra de Filas Analizadas */}
            <div>
              <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 text-slate-700 font-bold text-xs">
                Muestra de Filas Analizadas (Primeros 50 Registros)
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold font-mono text-[10px] uppercase">
                    <tr>
                      <th className="px-4 py-2 text-center">Fila</th>
                      <th className="px-4 py-2">Nombre del Activo</th>
                      <th className="px-4 py-2">Sede</th>
                      <th className="px-4 py-2">Categoría</th>
                      <th className="px-4 py-2">Estado</th>
                      <th className="px-4 py-2 text-right">Valor Compra</th>
                      <th className="px-4 py-2 text-center">Diagnóstico</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {diagnostico.resumenFilas.map((row) => (
                      <tr key={row.fila} className="hover:bg-slate-50">
                        <td className="px-4 py-2 text-center font-mono text-slate-500">{row.fila}</td>
                        <td className="px-4 py-2 text-slate-900 font-medium">
                          {row.nombre}
                          {row.serial && (
                            <span className="block text-[10px] text-slate-500 font-mono">
                              SN: {row.serial}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2 text-slate-600">{row.sedeCodigo}</td>
                        <td className="px-4 py-2 text-slate-600">{row.categoriaNombre}</td>
                        <td className="px-4 py-2 font-semibold text-slate-700">{row.estadoFisico}</td>
                        <td className="px-4 py-2 text-right font-mono text-slate-900">
                          {formatMoney(row.valorCompra || 0)}
                        </td>
                        <td className="px-4 py-2 text-center">
                          {row.valida ? (
                            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                              Válido
                            </span>
                          ) : (
                            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-red-100 text-red-800">
                              Error
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal de Ingesta Exitosa */}
      {resultadoImportacion && (
        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title="Ingesta Masiva Ejecutada con Éxito"
          description="Los activos han sido incorporados formalmente al inventario oficial con sus respectivas placas consecutivas."
        >
          <div className="space-y-4">
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded text-emerald-900 flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
              <div>
                <p className="text-xs font-bold">Base de Datos Actualizada</p>
                <p className="text-[11px] text-emerald-800">{resultadoImportacion.message}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-50 p-3 rounded border border-slate-200">
                <span className="text-slate-500 block">Total Activos Creados</span>
                <span className="text-lg font-bold font-mono text-slate-900">
                  {resultadoImportacion.totalImportados} unidades
                </span>
              </div>
              <div className="bg-slate-50 p-3 rounded border border-slate-200">
                <span className="text-slate-500 block">Monto Total Ingestado</span>
                <span className="text-lg font-bold font-mono text-emerald-800">
                  {formatMoney(resultadoImportacion.montoTotalCargado)}
                </span>
              </div>
            </div>

            <div className="bg-slate-50 p-3 rounded border border-slate-200 text-xs">
              <span className="text-slate-500 block mb-1 font-semibold">
                Rango Consecutivo de Placas Asignadas:
              </span>
              <div className="flex items-center gap-2 font-mono text-slate-900 font-bold">
                <span className="bg-white px-2 py-1 border border-slate-300 rounded">
                  {resultadoImportacion.rangoPlacasAsignadas.primeraPlaca}
                </span>
                <span>&rarr;</span>
                <span className="bg-white px-2 py-1 border border-slate-300 rounded">
                  {resultadoImportacion.rangoPlacasAsignadas.ultimaPlaca}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setModalOpen(false)}
              >
                Cerrar
              </Button>
              <Link
                href="/dashboard/bienes"
                className="inline-flex items-center justify-center font-medium rounded text-xs px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white transition-colors"
              >
                Ver Catálogo de Bienes &rarr;
              </Link>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
