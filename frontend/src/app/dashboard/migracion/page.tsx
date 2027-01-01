'use client';

import React, { useState } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { TechnicalFlow } from '@/components/ui/TechnicalFlow';
import { formatMoney } from '@/lib/utils';
import {
  UploadCloud,
  Download,
  CheckCircle2,
  AlertTriangle,
  FileCheck,
  ShieldAlert,
  Loader2,
  Database,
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

  const [diagnostico, setDiagnostico] = useState<DiagnosticoResponse | null>(null);
  const [resultadoImportacion, setResultadoImportacion] = useState<ImportacionResponse | null>(null);
  const [modalOpen, setModalOpen] = useState<boolean>(false);

  const handleDescargarPlantilla = async () => {
    setDownloadingTemplate(true);
    try {
      await api.download(
        '/migracion/plantilla',
        'Plantilla_Oficial_Carga_Inventario_Cultura.csv',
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

  const activePhase = diagnostico?.puedeImportar ? 2 : diagnostico ? 1 : 0;

  return (
    <div className="space-y-6">
      <section className="surface-1 rounded-[10px] p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] uppercase font-medium text-[#64748B] tracking-[0.04em]">
                INGESTA MASIVA DE DATOS
              </span>
              <span className="text-[#CBD5E1]" aria-hidden="true">&bull;</span>
              <span className="text-[11px] font-mono font-medium text-[#0F172A]">
                VALIDACIÓN EN MEMORIA DRY-RUN
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-[-0.025em] mt-1">
              Migración y Carga por Lotes
            </h1>
            <p className="text-[14px] text-[#64748B] mt-1">
              Incorporación de inventarios legados mediante hojas normalizadas y asignación consecutiva de placas.
            </p>
          </div>

          <Button
            variant="translucent"
            size="md"
            onClick={handleDescargarPlantilla}
            disabled={downloadingTemplate}
            isLoading={downloadingTemplate}
            icon={<Download className="h-4 w-4" aria-hidden="true" />}
          >
            {downloadingTemplate ? 'Descargando...' : 'Descargar Plantilla Oficial'}
          </Button>
        </div>
      </section>

      <TechnicalFlow
        activeIndex={activePhase}
        steps={[
          { code: '01', title: 'Diligenciar Plantilla', subtitle: 'Códigos oficiales de sedes y categorías' },
          { code: '02', title: 'Simulación Dry-Run', subtitle: 'Detección de duplicados e inconsistencias' },
          { code: '03', title: 'Ingesta Transaccional', subtitle: 'Asignación consecutiva de placas SEC-CULT' },
        ]}
      />

      <section className="surface-1 rounded-[10px] overflow-hidden">
        <div className="p-6 sm:p-8 border-b border-[#E2E8F0]">
          <div className="max-w-2xl mx-auto border border-dashed border-[#E2E8F0] rounded-[10px] p-8 text-center hover:border-[#93C5FD] transition-colors bg-white">
            <UploadCloud className="h-8 w-8 text-[#64748B] mx-auto mb-3" aria-hidden="true" />
            <p className="text-sm font-medium text-[#0F172A]">
              Seleccione el archivo oficial diligenciado (.xlsx o .csv)
            </p>
            <p className="text-xs text-[#64748B] mt-1 mb-4">
              Verifique haber consultado las hojas de catálogo de sedes y categorías
            </p>

            <input
              type="file"
              accept=".xlsx, .xls, .csv"
              id="file-upload-input"
              onChange={handleFileChange}
              className="hidden"
            />
            <label
              htmlFor="file-upload-input"
              className="cursor-pointer inline-flex items-center px-5 py-2.5 min-h-[40px] text-xs font-medium rounded-full text-white bg-[#1D4ED8] hover:bg-[#1E40AF] shadow-sm motion-safe-transform"
            >
              Examinar Archivo
            </label>

            {selectedFile && (
              <div className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-[#0F172A] bg-[#F1F5F9] px-3.5 py-1.5 rounded-full">
                <FileCheck className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                <span>{selectedFile.name}</span>
                <span className="text-[#64748B] font-mono">
                  ({(selectedFile.size / 1024).toFixed(1)} KB)
                </span>
              </div>
            )}
          </div>

          {selectedFile && (
            <div className="mt-5 flex justify-center">
              <Button
                variant="primary"
                size="md"
                onClick={handleValidarArchivo}
                disabled={validando}
                isLoading={validando}
                icon={<ShieldAlert className="h-4 w-4" aria-hidden="true" />}
              >
                {validando ? 'Analizando Archivo en Memoria...' : 'Ejecutar Simulación Dry-Run'}
              </Button>
            </div>
          )}
        </div>

        {diagnostico && (
          <div>
            <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0] grid grid-cols-1 sm:grid-cols-4 p-5 text-xs">
              <div className="px-3 py-1">
                <span className="text-[11px] font-mono uppercase text-[#64748B] block">Total Filas Leídas</span>
                <span className="text-xl font-bold font-mono text-[#0F172A] mt-1 block">
                  {diagnostico.totalFilas} filas
                </span>
              </div>

              <div className="px-3 py-1">
                <span className="text-[11px] font-mono uppercase text-[#64748B] block">Filas Válidas</span>
                <span className="text-xl font-bold font-mono text-[#047857] mt-1 block">
                  {diagnostico.validasCount} sin errores
                </span>
              </div>

              <div className="px-3 py-1">
                <span className="text-[11px] font-mono uppercase text-[#64748B] block">Inconsistencias</span>
                <span className="text-xl font-bold font-mono text-[#DC2626] mt-1 block">
                  {diagnostico.erroresCount} rechazadas
                </span>
              </div>

              <div className="px-3 py-1 flex items-center justify-end">
                {diagnostico.puedeImportar ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleImportarDatos}
                    disabled={importando}
                    isLoading={importando}
                    icon={<Database className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    {importando ? 'Ingestando...' : 'Confirmar Ingesta'}
                  </Button>
                ) : (
                  <Badge variant="danger">Corrija inconsistencias para proceder</Badge>
                )}
              </div>
            </div>

            {diagnostico.erroresCount > 0 && (
              <div className="border-b border-[#E2E8F0]">
                <div className="px-5 py-3 bg-[#F1F5F9] text-[#DC2626] font-medium text-xs flex items-center gap-2 border-b border-[#E2E8F0]">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Detalle de Inconsistencias Detectadas (Fila por Fila)</span>
                </div>
                <div tabIndex={0} role="region" aria-label="Inconsistencias detectadas" className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <caption className="visually-hidden">Filas rechazadas en validación</caption>
                    <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] font-medium font-mono text-[11px] uppercase">
                      <tr>
                        <th scope="col" className="px-4 py-3">Línea Excel</th>
                        <th scope="col" className="px-4 py-3">Activo en Hoja</th>
                        <th scope="col" className="px-4 py-3">Serial</th>
                        <th scope="col" className="px-4 py-3">Causas del Rechazo</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {diagnostico.errores.map((err) => (
                        <tr key={err.fila} className="hover:bg-[#F8FAFC]">
                          <th scope="row" className="px-4 py-2.5 font-mono font-semibold text-[#DC2626]">
                            Fila {err.fila}
                          </th>
                          <td className="px-4 py-2.5 font-medium text-[#0F172A]">
                            {err.nombre || '(Sin nombre)'}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-[#64748B]">
                            {err.serial || 'S/N'}
                          </td>
                          <td className="px-4 py-2.5 text-[#DC2626]">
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

            <div>
              <div className="px-5 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#0F172A] font-medium text-xs">
                Muestra de Filas Analizadas (Primeros 50 Registros)
              </div>
              <div tabIndex={0} role="region" aria-label="Muestra de filas analizadas" className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <caption className="visually-hidden">Resumen de filas analizadas en simulación</caption>
                  <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] font-medium font-mono text-[11px] uppercase">
                    <tr>
                      <th scope="col" className="px-4 py-3 text-center">Fila</th>
                      <th scope="col" className="px-4 py-3">Nombre del Activo</th>
                      <th scope="col" className="px-4 py-3">Sede</th>
                      <th scope="col" className="px-4 py-3">Categoría</th>
                      <th scope="col" className="px-4 py-3">Estado</th>
                      <th scope="col" className="px-4 py-3 text-right">Valor Compra</th>
                      <th scope="col" className="px-4 py-3 text-center">Diagnóstico</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {diagnostico.resumenFilas.map((row) => (
                      <tr key={row.fila} className="hover:bg-[#F8FAFC]">
                        <td className="px-4 py-2.5 text-center font-mono text-[#64748B]">{row.fila}</td>
                        <td className="px-4 py-2.5 text-[#0F172A] font-medium">
                          {row.nombre}
                          {row.serial && (
                            <span className="block text-[10px] text-[#64748B] font-mono">
                              SN: {row.serial}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-[#64748B]">{row.sedeCodigo}</td>
                        <td className="px-4 py-2.5 text-[#64748B]">{row.categoriaNombre}</td>
                        <td className="px-4 py-2.5 font-medium text-[#0F172A]">{row.estadoFisico}</td>
                        <td className="px-4 py-2.5 text-right font-mono text-[#0F172A]">
                          {formatMoney(row.valorCompra || 0)}
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          <Badge variant={row.valida ? 'success' : 'danger'}>
                            {row.valida ? 'Válido' : 'Error'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </section>

      {resultadoImportacion && (
        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title="Ingesta Masiva Ejecutada con Éxito"
          description="Los activos han sido incorporados formalmente al inventario oficial con sus respectivas placas consecutivas."
        >
          <div className="space-y-4 text-xs">
            <div className="p-3.5 bg-[#F1F5F9] border border-[#A7F3D0] rounded-lg flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-[#059669] shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[#0F172A]">Base de Datos Actualizada</p>
                <p className="text-[11px] text-[#64748B] mt-0.5">{resultadoImportacion.message}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white p-3.5 rounded-lg border border-[#E2E8F0]">
                <span className="text-[#64748B] block">Total Activos Creados</span>
                <span className="text-lg font-bold font-mono text-[#0F172A] mt-0.5 block">
                  {resultadoImportacion.totalImportados} unidades
                </span>
              </div>
              <div className="bg-white p-3.5 rounded-lg border border-[#E2E8F0]">
                <span className="text-[#64748B] block">Monto Total Ingestado</span>
                <span className="text-lg font-bold font-mono text-[#047857] mt-0.5 block">
                  {formatMoney(resultadoImportacion.montoTotalCargado)}
                </span>
              </div>
            </div>

            <div className="bg-white p-3.5 rounded-lg border border-[#E2E8F0]">
              <span className="text-[#64748B] block mb-2 font-medium">
                Rango Consecutivo de Placas Asignadas
              </span>
              <div className="flex items-center gap-2 font-mono text-[#0F172A] font-bold">
                <span className="bg-white px-3 py-1.5 border border-[#E2E8F0] rounded-[8px]">
                  {resultadoImportacion.rangoPlacasAsignadas.primeraPlaca}
                </span>
                <span className="text-[#64748B]">&rarr;</span>
                <span className="bg-white px-3 py-1.5 border border-[#E2E8F0] rounded-[8px]">
                  {resultadoImportacion.rangoPlacasAsignadas.ultimaPlaca}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
                Cerrar
              </Button>
              <Link
                href="/dashboard/bienes"
                className="inline-flex items-center justify-center font-medium rounded-full text-xs px-4 py-2.5 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white shadow-sm motion-safe-transform"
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
