'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Sede, Categoria, Usuario, TipoBien } from '@/types/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { ArrowLeft, Save, Landmark, Package, QrCode, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

export default function NuevoBienPage() {
  const router = useRouter();
  const [sedes, setSedes] = useState<Sede[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [cuentadantes, setCuentadantes] = useState<Usuario[]>([]);
  const [isLoadingCatalogs, setIsLoadingCatalogs] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modal de éxito con placa y QR
  const [successData, setSuccessData] = useState<{ id: string; placa: string } | null>(null);

  // Form State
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
    // Ficha cultural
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
      {/* Botón Volver y Título */}
      <div className="flex items-center gap-3 pb-2 border-b border-slate-200">
        <Link href="/dashboard/bienes">
          <Button variant="outline" size="sm" icon={<ArrowLeft className="w-3.5 h-3.5" />}>
            Volver al Catálogo
          </Button>
        </Link>
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Registro y Alta de Activo Institucional
          </h1>
          <p className="text-xs text-slate-500">
            Incorporación al inventario público con consecutivo automático y marcación QR.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-md text-xs text-rose-800">
          <strong>Aviso:</strong> {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 1. Clasificación y Ubicación */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">1. Clasificación Normativa y Ubicación Física</CardTitle>
            <CardDescription>Defina la naturaleza pública del activo y el punto territorial de custodia</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Categoría del Bien <span className="text-rose-500">*</span>
                </label>
                <select
                  name="categoriaId"
                  value={formData.categoriaId}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-xs text-slate-900 focus:outline-none focus:border-cultura-600"
                >
                  {categorias.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre} &bull; ({c.tipoBien} - Vida útil: {c.vidaUtilMeses} meses)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Sede Inicial de Destino <span className="text-rose-500">*</span>
                </label>
                <select
                  name="sedeActualId"
                  value={formData.sedeActualId}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-xs text-slate-900 focus:outline-none focus:border-cultura-600"
                >
                  {sedes.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nombre} ({s.codigo})
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Funcionario Cuentadante Responsable (Opcional)
                </label>
                <select
                  name="cuentadanteActualId"
                  value={formData.cuentadanteActualId}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-xs text-slate-900 focus:outline-none focus:border-cultura-600"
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

        {/* 2. Ficha Cultural Especializada (Solo si TipoBien es CULTURAL) */}
        {isCultural && (
          <Card className="border-patrimonio-200 bg-patrimonio-50/20">
            <CardHeader className="border-b-patrimonio-100">
              <div className="flex items-center gap-2">
                <Landmark className="w-4 h-4 text-patrimonio-700" />
                <CardTitle className="text-sm text-patrimonio-900">
                  2. Ficha Técnica Catalográfica de Patrimonio Cultural
                </CardTitle>
              </div>
              <CardDescription>
                Registro patrimonial y curatorial conforme al Régimen Especial de Bienes Culturales (Sin depreciación contable)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Estado de Conservación Patrimonial
                  </label>
                  <select
                    name="estadoConservacion"
                    value={formData.estadoConservacion}
                    onChange={handleChange}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-xs text-slate-900 focus:outline-none focus:border-cultura-600"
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

        {/* 3. Características Físicas y de Identificación */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">
              {isCultural ? '3' : '2'}. Identificación y Especificaciones Técnicas
            </CardTitle>
            <CardDescription>Datos de fábrica y estado físico en el momento del ingreso</CardDescription>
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
                helperText="Si no posee número de serie legible, el sistema le asignará únicamente la placa oficial."
              />

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Estado Físico en Entrega <span className="text-rose-500">*</span>
                </label>
                <select
                  name="estadoFisico"
                  value={formData.estadoFisico}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-xs text-slate-900 focus:outline-none focus:border-cultura-600"
                >
                  <option value="EXCELENTE">Excelente (Nuevo o impecable)</option>
                  <option value="BUENO">Bueno (Uso normal funcional)</option>
                  <option value="REGULAR">Regular (Desgaste visible)</option>
                  <option value="MALO">Malo (Requiere reparación)</option>
                  <option value="INSERVIBLE">Inservible (Candidato a baja)</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Descripción Complementaria u Observaciones
                </label>
                <textarea
                  name="descripcion"
                  rows={2}
                  placeholder="Detalles de accesorios incluidos, estuches, cables o notas de entrega..."
                  value={formData.descripcion}
                  onChange={handleChange}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-xs text-slate-900 focus:outline-none focus:border-cultura-600"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 4. Información Presupuestal y Contable */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">
              {isCultural ? '4' : '3'}. Información Contable y Soporte de Adquisición
            </CardTitle>
            <CardDescription>Valores para cálculo de depreciación lineal y conciliación patrimonial</CardDescription>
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
          <CardFooter className="flex justify-end gap-3">
            <Link href="/dashboard/bienes">
              <Button variant="outline" type="button">
                Cancelar
              </Button>
            </Link>
            <Button type="submit" isLoading={isSubmitting} icon={<Save className="w-3.5 h-3.5" />}>
              Guardar y Asignar Placa
            </Button>
          </CardFooter>
        </Card>
      </form>

      {/* Modal de Éxito con Placa y Descarga QR */}
      {successData && (
        <Modal
          isOpen={!!successData}
          onClose={() => router.push('/dashboard/bienes')}
          title="Activo Registrado Exitosamente"
        >
          <div className="text-center py-4 space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-200">
              <CheckCircle2 className="w-6 h-6" />
            </div>

            <div>
              <p className="text-xs text-slate-500">Se ha generado la placa institucional única:</p>
              <h3 className="text-2xl font-mono font-bold text-cultura-900 mt-1">
                {successData.placa}
              </h3>
            </div>

            <p className="text-xs text-slate-600 max-w-sm mx-auto">
              El bien ha quedado incorporado en el inventario oficial. Ya puede imprimir la etiqueta térmica con código QR para su fijación física en el activo.
            </p>

            <div className="pt-3 flex items-center justify-center gap-3">
              <Button
                variant="primary"
                onClick={handleDescargarEtiquetaModal}
                icon={<QrCode className="w-4 h-4" />}
              >
                Descargar Etiqueta Adhesiva QR (PDF)
              </Button>
              <Button
                variant="outline"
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
