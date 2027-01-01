'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Sede, Categoria, Usuario } from '@/types/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { TechnicalFlow } from '@/components/ui/TechnicalFlow';
import { ArrowLeft, Save, Landmark, QrCode, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

export default function NuevoBienPage() {
  const router = useRouter();
  const [sedes, setSedes] = useState<Sede[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [cuentadantes, setCuentadantes] = useState<Usuario[]>([]);
  const [isLoadingCatalogs, setIsLoadingCatalogs] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [successData, setSuccessData] = useState<{ id: string; placa: string } | null>(null);

  const [formData, setFormData] = useState({
    nombre: '',
    marca: '',
    modelo: '',
    serialFabricante: '',
    categoriaId: '',
    sedeActualId: '',
    cuentadanteActualId: '',
    estadoFisico: 'BUENO',
    valorAdquisicion: '',
    valorResidual: '0',
    fechaAdquisicion: new Date().toISOString().substring(0, 10),
    numeroFacturaContrato: '',
    proveedorNombre: '',
    descripcion: '',
    autor: '',
    tecnica: '',
    dimensiones: '',
    anioCreacion: '',
    estadoConservacion: 'BUENO',
    avaluoHistorico: '',
    tipoPatrimonio: 'Mueble',
  });

  useEffect(() => {
    async function loadCatalogs() {
      try {
        const [sedesData, catData, usersData] = await Promise.all([
          api.get<Sede[]>('/sedes'),
          api.get<Categoria[]>('/categorias'),
          api.get<any>('/usuarios', { limit: 100 }),
        ]);
        setSedes(sedesData || []);
        setCategorias(catData || []);
        setCuentadantes(usersData?.data || []);

        if (sedesData?.length > 0) setFormData((prev) => ({ ...prev, sedeActualId: sedesData[0].id }));
        if (catData?.length > 0) setFormData((prev) => ({ ...prev, categoriaId: catData[0].id }));
      } catch (err) {
        console.error('Error cargando catálogos:', err);
      } finally {
        setIsLoadingCatalogs(false);
      }
    }
    loadCatalogs();
  }, []);

  const selectedCategory = categorias.find((c) => c.id === formData.categoriaId);
  const isCultural = selectedCategory?.tipoBien === 'CULTURAL';

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const payload: any = {
        nombre: formData.nombre.trim(),
        marca: formData.marca.trim() || undefined,
        modelo: formData.modelo.trim() || undefined,
        serialFabricante: formData.serialFabricante.trim() || undefined,
        categoriaId: formData.categoriaId,
        sedeActualId: formData.sedeActualId,
        cuentadanteActualId: formData.cuentadanteActualId || undefined,
        estadoFisico: formData.estadoFisico,
        valorAdquisicion: formData.valorAdquisicion ? Number(formData.valorAdquisicion) : 0,
        valorResidual: formData.valorResidual ? Number(formData.valorResidual) : 0,
        fechaAdquisicion: formData.fechaAdquisicion,
        numeroFacturaContrato: formData.numeroFacturaContrato.trim() || undefined,
        proveedorNombre: formData.proveedorNombre.trim() || undefined,
        descripcion: formData.descripcion.trim() || undefined,
      };

      if (isCultural) {
        payload.fichaCultural = {
          autor: formData.autor.trim() || 'Anónimo',
          tecnica: formData.tecnica.trim() || 'No especificada',
          dimensiones: formData.dimensiones.trim() || undefined,
          anioCreacion: formData.anioCreacion.trim() || undefined,
          estadoConservacion: formData.estadoConservacion,
          avaluoHistorico: formData.avaluoHistorico ? Number(formData.avaluoHistorico) : undefined,
          tipoPatrimonio: formData.tipoPatrimonio,
        };
      }

      const res: any = await api.post('/bienes', payload);
      setSuccessData({ id: res.id, placa: res.placaInventario });
    } catch (err: any) {
      setError(err?.message || 'Error al registrar el activo en el inventario.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDescargarEtiquetaModal = async () => {
    if (!successData) return;
    await api.download(`/bienes/${successData.id}/etiqueta-pdf`, `Etiqueta_${successData.placa}.pdf`);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#E2E8F0]">
        <div>
          <Link
            href="/dashboard/bienes"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1D4ED8] hover:underline underline-offset-4 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Volver al Catálogo</span>
          </Link>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-[-0.025em]">
            Registro y Alta de Activo
          </h1>
          <p className="text-[13px] text-[#64748B] mt-1">
            Incorporación al inventario público con consecutivo automático SEC-CULT y marcación QR.
          </p>
        </div>
      </div>

      <TechnicalFlow activeIndex={0} />

      {error && (
        <div role="alert" className="p-4 bg-[#F1F5F9] border border-[#FECACA] rounded-lg text-xs text-[#0F172A]">
          <strong className="text-[#DC2626]">Aviso:</strong> {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 1. Clasificación y Ubicación */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>01. Clasificación Normativa y Ubicación</CardTitle>
              <CardDescription>Defina la naturaleza pública del activo y el punto territorial de custodia</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="categoriaId" className="block text-[13px] font-medium text-[#0F172A] mb-1.5">
                  Categoría del Bien <span className="text-[#DC2626]" aria-hidden="true">*</span>
                </label>
                <select
                  id="categoriaId"
                  name="categoriaId"
                  value={formData.categoriaId}
                  onChange={handleChange}
                  required
                  disabled={isLoadingCatalogs}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#CBD5E1] rounded-[10px] text-[13px] text-[#0F172A] focus-visible:outline-none focus-visible:border-[#1D4ED8]"
                >
                  {categorias.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre} &bull; ({c.tipoBien} - Vida útil: {c.vidaUtilMeses} meses)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="sedeActualId" className="block text-[13px] font-medium text-[#0F172A] mb-1.5">
                  Sede Inicial de Destino <span className="text-[#DC2626]" aria-hidden="true">*</span>
                </label>
                <select
                  id="sedeActualId"
                  name="sedeActualId"
                  value={formData.sedeActualId}
                  onChange={handleChange}
                  required
                  disabled={isLoadingCatalogs}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#CBD5E1] rounded-[10px] text-[13px] text-[#0F172A] focus-visible:outline-none focus-visible:border-[#1D4ED8]"
                >
                  {sedes.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nombre} ({s.codigo})
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label htmlFor="cuentadanteActualId" className="block text-[13px] font-medium text-[#0F172A] mb-1.5">
                  Funcionario Cuentadante Responsable (Opcional)
                </label>
                <select
                  id="cuentadanteActualId"
                  name="cuentadanteActualId"
                  value={formData.cuentadanteActualId}
                  onChange={handleChange}
                  disabled={isLoadingCatalogs}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#CBD5E1] rounded-[10px] text-[13px] text-[#0F172A] focus-visible:outline-none focus-visible:border-[#1D4ED8]"
                >
                  <option value="">Bodega Central / Custodia Almacén General</option>
                  {cuentadantes.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.nombreCompleto} (CC {u.numeroDocumento} - {u.cargo || u.rol})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 2. Ficha Cultural Especializada */}
        {isCultural && (
          <Card featured className="border border-[#DDD6FE]">
            <CardHeader>
              <div>
                <div className="flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-[#6D28D9]" aria-hidden="true" />
                  <CardTitle>02. Ficha Catalográfica de Patrimonio Cultural</CardTitle>
                </div>
                <CardDescription>
                  Régimen especial sin depreciación contable; valorizable por avalúo histórico
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Autor / Creador / Maestro"
                  name="autor"
                  placeholder="Ej: Maestro Rodrigo Arenas Betancourt"
                  value={formData.autor}
                  onChange={handleChange}
                  required={isCultural}
                />

                <Input
                  label="Técnica / Material de Elaboración"
                  name="tecnica"
                  placeholder="Ej: Fundición en bronce a la cera perdida"
                  value={formData.tecnica}
                  onChange={handleChange}
                  required={isCultural}
                />

                <Input
                  label="Dimensiones (Alto x Ancho x Fondo)"
                  name="dimensiones"
                  placeholder="Ej: 185 cm x 90 cm x 75 cm"
                  value={formData.dimensiones}
                  onChange={handleChange}
                />

                <Input
                  label="Año / Época de Creación"
                  name="anioCreacion"
                  placeholder="Ej: 1974 o Siglo XIX"
                  value={formData.anioCreacion}
                  onChange={handleChange}
                />

                <div>
                  <label htmlFor="estadoConservacion" className="block text-[13px] font-medium text-[#0F172A] mb-1.5">
                    Estado de Conservación Patrimonial
                  </label>
                  <select
                    id="estadoConservacion"
                    name="estadoConservacion"
                    value={formData.estadoConservacion}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#CBD5E1] rounded-[10px] text-[13px] text-[#0F172A] focus-visible:outline-none focus-visible:border-[#1D4ED8]"
                  >
                    <option value="EXCELENTE">Excelente (Sin alteraciones)</option>
                    <option value="BUENO">Bueno (Pátina natural estable)</option>
                    <option value="REGULAR">Regular (Requiere intervención preventiva)</option>
                    <option value="MALO">Malo (Deterioro activo / En restauración)</option>
                  </select>
                </div>

                <Input
                  label="Avalúo Histórico / Estimado ($)"
                  name="avaluoHistorico"
                  type="number"
                  placeholder="Ej: 85000000"
                  value={formData.avaluoHistorico}
                  onChange={handleChange}
                />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Identificación y Especificaciones */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>{isCultural ? '03' : '02'}. Identificación y Especificaciones Técnicas</CardTitle>
              <CardDescription>Datos de fábrica y estado físico en el momento del ingreso</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <Input
                  label="Nombre Descriptivo del Activo"
                  name="nombre"
                  placeholder="Ej: Consola de Sonido Digital 32 Canales Behringer X32"
                  value={formData.nombre}
                  onChange={handleChange}
                  required
                />
              </div>

              <Input
                label="Marca del Fabricante"
                name="marca"
                placeholder="Ej: Behringer / Yamaha / Fender"
                value={formData.marca}
                onChange={handleChange}
              />

              <Input
                label="Modelo"
                name="modelo"
                placeholder="Ej: X32 Compact / YAS-280"
                value={formData.modelo}
                onChange={handleChange}
              />

              <Input
                label="Serial de Fábrica (Dejar vacío si no tiene)"
                name="serialFabricante"
                placeholder="Ej: BEH-908123-X"
                value={formData.serialFabricante}
                onChange={handleChange}
                helperText="Si no posee número de serie legible, el sistema asignará únicamente la placa oficial."
              />

              <div>
                <label htmlFor="estadoFisico" className="block text-[13px] font-medium text-[#0F172A] mb-1.5">
                  Estado Físico en Entrega <span className="text-[#DC2626]" aria-hidden="true">*</span>
                </label>
                <select
                  id="estadoFisico"
                  name="estadoFisico"
                  value={formData.estadoFisico}
                  onChange={handleChange}
                  required
                  className="w-full px-3.5 py-2.5 bg-white border border-[#CBD5E1] rounded-[10px] text-[13px] text-[#0F172A] focus-visible:outline-none focus-visible:border-[#1D4ED8]"
                >
                  <option value="EXCELENTE">Excelente (Nuevo o impecable)</option>
                  <option value="BUENO">Bueno (Uso normal funcional)</option>
                  <option value="REGULAR">Regular (Desgaste visible)</option>
                  <option value="MALO">Malo (Requiere reparación)</option>
                  <option value="INSERVIBLE">Inservible (Candidato a baja)</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label htmlFor="descripcion" className="block text-[13px] font-medium text-[#0F172A] mb-1.5">
                  Descripción Complementaria u Observaciones
                </label>
                <textarea
                  id="descripcion"
                  name="descripcion"
                  rows={2}
                  placeholder="Detalles de accesorios incluidos, estuches, cables o notas de entrega..."
                  value={formData.descripcion}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#CBD5E1] rounded-[10px] text-[13px] text-[#0F172A] placeholder-[#94A3B8] focus-visible:outline-none focus-visible:border-[#1D4ED8]"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Información Presupuestal y Contable */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>{isCultural ? '04' : '03'}. Información Contable y Soporte de Factura</CardTitle>
              <CardDescription>Valores para cálculo de depreciación lineal y conciliación patrimonial</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input
                label="Valor de Adquisición ($ COP)"
                name="valorAdquisicion"
                type="number"
                placeholder="0.00"
                value={formData.valorAdquisicion}
                onChange={handleChange}
                required
              />

              <Input
                label="Valor Residual Estimado ($ COP)"
                name="valorResidual"
                type="number"
                placeholder="0.00"
                value={formData.valorResidual}
                onChange={handleChange}
                disabled={isCultural}
                helperText={isCultural ? 'No aplica a bienes culturales' : 'Valor final al término de la vida útil'}
              />

              <Input
                label="Fecha de Adquisición"
                name="fechaAdquisicion"
                type="date"
                value={formData.fechaAdquisicion}
                onChange={handleChange}
                required
              />

              <div className="md:col-span-2">
                <Input
                  label="N° Contrato / Orden de Compra / Factura"
                  name="numeroFacturaContrato"
                  placeholder="Ej: CONTRATO-DOTACION-2026-089"
                  value={formData.numeroFacturaContrato}
                  onChange={handleChange}
                />
              </div>

              <Input
                label="Proveedor / Donante"
                name="proveedorNombre"
                placeholder="Ej: Instrumentos Musicales de Colombia S.A.S."
                value={formData.proveedorNombre}
                onChange={handleChange}
              />
            </div>
          </CardContent>
          <CardFooter className="justify-end">
            <Link href="/dashboard/bienes">
              <Button variant="secondary" type="button">
                Cancelar
              </Button>
            </Link>
            <Button type="submit" isLoading={isSubmitting} icon={<Save className="w-4 h-4" aria-hidden="true" />}>
              Guardar y Asignar Placa
            </Button>
          </CardFooter>
        </Card>
      </form>

      {successData && (
        <Modal
          isOpen={!!successData}
          onClose={() => router.push('/dashboard/bienes')}
          title="Activo Registrado Exitosamente"
        >
          <div className="text-center py-4 space-y-5">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#F1F5F9] text-[#059669] flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
            </div>

            <div>
              <p className="text-xs text-[#64748B]">Placa institucional única asignada</p>
              <h3 className="text-2xl font-mono font-bold text-[#0F172A] mt-1">
                {successData.placa}
              </h3>
            </div>

            <p className="text-xs text-[#64748B] max-w-sm mx-auto leading-relaxed">
              El bien ha quedado incorporado en el inventario oficial. Ya puede imprimir la etiqueta térmica con código QR para su fijación física.
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Button
                variant="primary"
                onClick={handleDescargarEtiquetaModal}
                icon={<QrCode className="w-4 h-4" aria-hidden="true" />}
              >
                Descargar Etiqueta QR (PDF)
              </Button>
              <Button
                variant="translucent"
                onClick={() => router.push(`/dashboard/bienes/detalle?id=${successData.id}`)}
              >
                Ver Hoja de Vida
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
