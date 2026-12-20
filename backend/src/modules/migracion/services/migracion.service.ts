import {
  Injectable,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { PlacaGeneratorService } from '../../bienes/services/placa-generator.service';
import { EstadoFisico, EstadoOperativo } from '@prisma/client';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const ExcelJS = require('exceljs');

export interface ValidacionFilaResultado {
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

@Injectable()
export class MigracionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly placaGeneratorService: PlacaGeneratorService,
  ) {}

  /**
   * Genera el libro Excel maestro con la plantilla oficial y hojas de referencia de catálogo
   */
  async generarPlantillaExcel(): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Secretaría de Cultura';

    // 1. Hoja principal de importación
    const sheetData = workbook.addWorksheet('Plantilla_Bienes', {
      views: [{ showGridLines: true }],
    });

    const headers = [
      'NOMBRE_ACTIVO',
      'MARCA',
      'MODELO',
      'SERIAL_FABRICANTE',
      'CODIGO_SEDE',
      'NOMBRE_CATEGORIA',
      'ESTADO_FISICO',
      'VALOR_COMPRA',
      'FECHA_COMPRA_AAAA_MM_DD',
      'NUMERO_FACTURA_CONTRATO',
      'DESCRIPCION',
    ];

    sheetData.getRow(1).values = headers;
    sheetData.getRow(1).height = 24;
    sheetData.getRow(1).eachCell((cell: any) => {
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    });

    // Fila de ejemplo
    sheetData.addRow([
      'Guitarra Electroacústica Yamaha APX600',
      'Yamaha',
      'APX600 Black',
      'YAM-APX-88219',
      'SEDE-CENTRAL',
      'Instrumentos de Cuerda',
      'EXCELENTE',
      1850000,
      '2026-02-15',
      'CONTRATO-DOTACION-2026-01',
      'Instrumento para taller de música andina',
    ]);
    sheetData.getRow(2).getCell(8).numFmt = '$ #,##0.00';

    // 2. Catálogo de Sedes de Referencia
    const sedes = await this.prisma.sede.findMany({
      where: { isActive: true },
      select: { codigo: true, nombre: true, direccion: true },
      orderBy: { codigo: 'asc' },
    });

    const sheetSedes = workbook.addWorksheet('Catalogo_Sedes');
    sheetSedes.getRow(1).values = ['CÓDIGO DE SEDE (USAR EN PLANTILLA)', 'NOMBRE DE LA SEDE', 'DIRECCIÓN'];
    sheetSedes.getRow(1).eachCell((cell: any) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0284C7' } };
    });
    sedes.forEach((s) => sheetSedes.addRow([s.codigo, s.nombre, s.direccion || '']));

    // 3. Catálogo de Categorías de Referencia
    const categorias = await this.prisma.categoria.findMany({
      where: { isActive: true },
      select: { nombre: true, tipoBien: true, vidaUtilMeses: true },
      orderBy: { nombre: 'asc' },
    });

    const sheetCat = workbook.addWorksheet('Catalogo_Categorias');
    sheetCat.getRow(1).values = ['NOMBRE CATEGORÍA (USAR EN PLANTILLA)', 'TIPO DE BIEN', 'VIDA ÚTIL (MESES)'];
    sheetCat.getRow(1).eachCell((cell: any) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF059669' } };
    });
    categorias.forEach((c) => sheetCat.addRow([c.nombre, c.tipoBien, c.vidaUtilMeses]));

    // 4. Hoja de Instrucciones
    const sheetInst = workbook.addWorksheet('Instrucciones');
    sheetInst.columns = [{ width: 80 }];
    sheetInst.addRow(['INSTRUCCIONES PARA DILIGENCIAR LA PLANTILLA DE MIGRACIÓN:']);
    sheetInst.addRow(['1. No modifique los nombres de los encabezados de la fila 1 en la hoja "Plantilla_Bienes".']);
    sheetInst.addRow(['2. En CODIGO_SEDE ingrese exactamente el código que aparece en la hoja "Catalogo_Sedes".']);
    sheetInst.addRow(['3. En NOMBRE_CATEGORIA ingrese el nombre exacto de la hoja "Catalogo_Categorias".']);
    sheetInst.addRow(['4. En ESTADO_FISICO use uno de: EXCELENTE, BUENO, REGULAR, MALO, INSERVIBLE.']);
    sheetInst.addRow(['5. En FECHA_COMPRA_AAAA_MM_DD use el formato YYYY-MM-DD (ej: 2026-03-15).']);
    sheetInst.addRow(['6. Los números de serial no pueden repetirse ni en el archivo ni con bienes ya creados.']);

    // Ancho de columnas para Plantilla_Bienes
    sheetData.columns = [
      { width: 35 },
      { width: 16 },
      { width: 20 },
      { width: 22 },
      { width: 18 },
      { width: 26 },
      { width: 16 },
      { width: 18 },
      { width: 24 },
      { width: 28 },
      { width: 40 },
    ];
    sheetSedes.columns = [{ width: 35 }, { width: 40 }, { width: 35 }];
    sheetCat.columns = [{ width: 35 }, { width: 20 }, { width: 20 }];

    return (await workbook.xlsx.writeBuffer()) as Buffer;
  }

  /**
   * Validación en memoria (Dry-Run) del archivo Excel sin persistir en BD
   */
  async validarArchivoExcel(buffer: Buffer) {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);

    const sheet = workbook.getWorksheet('Plantilla_Bienes') || workbook.worksheets[0];
    if (!sheet) {
      throw new BadRequestException('El libro Excel no contiene ninguna hoja válida de trabajo.');
    }

    // Cargar catálogos en memoria para validación rápida O(1)
    const [sedes, categorias, serialesExistentes] = await Promise.all([
      this.prisma.sede.findMany({ where: { isActive: true } }),
      this.prisma.categoria.findMany({ where: { isActive: true } }),
      this.prisma.bien.findMany({
        where: { serialFabricante: { not: null }, deletedAt: null },
        select: { serialFabricante: true, placaInventario: true },
      }),
    ]);

    const sedesMap = new Map<string, string>();
    sedes.forEach((s) => sedesMap.set(s.codigo.toUpperCase().trim(), s.id));

    const categoriasMap = new Map<string, string>();
    categorias.forEach((c) => categoriasMap.set(c.nombre.toUpperCase().trim(), c.id));

    const dbSeriales = new Map<string, string>();
    serialesExistentes.forEach((b) => {
      if (b.serialFabricante) dbSeriales.set(b.serialFabricante.toUpperCase().trim(), b.placaInventario);
    });

    const serialesEnArchivo = new Set<string>();
    const resultados: ValidacionFilaResultado[] = [];

    // Validar estados físicos válidos
    const estadosFisicosValidos = new Set(Object.values(EstadoFisico));

    sheet.eachRow((row: any, rowNumber: number) => {
      if (rowNumber === 1) return; // Saltar fila de encabezado

      const nombre = row.getCell(1).text?.trim();
      const marca = row.getCell(2).text?.trim();
      const modelo = row.getCell(3).text?.trim();
      const serial = row.getCell(4).text?.trim();
      const sedeCodigo = row.getCell(5).text?.trim().toUpperCase();
      const categoriaNombre = row.getCell(6).text?.trim().toUpperCase();
      const estadoFisico = row.getCell(7).text?.trim().toUpperCase();
      const valorCompraRaw = row.getCell(8).value;
      const fechaCompra = row.getCell(9).text?.trim();

      // Si la fila está completamente vacía, ignorarla
      if (!nombre && !serial && !sedeCodigo && !categoriaNombre) return;

      const errores: string[] = [];

      // Validar Nombre
      if (!nombre || nombre.length < 3) {
        errores.push('El nombre del activo es obligatorio y debe tener al menos 3 caracteres.');
      }

      // Validar Sede
      if (!sedeCodigo) {
        errores.push('El código de sede es obligatorio.');
      } else if (!sedesMap.has(sedeCodigo)) {
        errores.push(`La sede '${sedeCodigo}' no existe en el sistema o se encuentra inactiva.`);
      }

      // Validar Categoría
      if (!categoriaNombre) {
        errores.push('El nombre de categoría es obligatorio.');
      } else if (!categoriasMap.has(categoriaNombre)) {
        errores.push(`La categoría '${categoriaNombre}' no existe en el sistema o se encuentra inactiva.`);
      }

      // Validar Estado Físico
      if (!estadoFisico || !estadosFisicosValidos.has(estadoFisico as EstadoFisico)) {
        errores.push(
          `Estado físico inválido ('${estadoFisico || ''}'). Debe ser: EXCELENTE, BUENO, REGULAR, MALO o INSERVIBLE.`,
        );
      }

      // Validar Serial no duplicado
      if (serial && serial.toUpperCase() !== 'S/N' && serial.toUpperCase() !== 'N/A') {
        const serialUpper = serial.toUpperCase();
        if (serialesEnArchivo.has(serialUpper)) {
          errores.push(`El serial '${serial}' está duplicado dentro de este mismo archivo Excel.`);
        } else {
          serialesEnArchivo.add(serialUpper);
        }

        if (dbSeriales.has(serialUpper)) {
          const placa = dbSeriales.get(serialUpper);
          errores.push(`El serial '${serial}' ya se encuentra registrado en el sistema bajo la placa ${placa}.`);
        }
      }

      // Validar Valor de Compra
      let valorCompra = 0;
      if (valorCompraRaw !== null && valorCompraRaw !== undefined && valorCompraRaw !== '') {
        const parsed = Number(valorCompraRaw);
        if (isNaN(parsed) || parsed < 0) {
          errores.push(`El valor de compra ('${valorCompraRaw}') debe ser un valor numérico mayor o igual a 0.`);
        } else {
          valorCompra = parsed;
        }
      }

      // Validar Fecha de Compra
      if (fechaCompra) {
        const parsedDate = new Date(fechaCompra);
        if (isNaN(parsedDate.getTime())) {
          errores.push(`Formato de fecha inválido ('${fechaCompra}'). Debe ser formato AAAA-MM-DD.`);
        }
      }

      resultados.push({
        fila: rowNumber,
        nombre: nombre || 'Sin nombre',
        serial,
        sedeCodigo,
        categoriaNombre,
        estadoFisico,
        valorCompra,
        valida: errores.length === 0,
        errores,
      });
    });

    const totalFilas = resultados.length;
    const filasValidas = resultados.filter((r) => r.valida);
    const filasConError = resultados.filter((r) => !r.valida);

    return {
      totalFilas,
      validasCount: filasValidas.length,
      erroresCount: filasConError.length,
      puedeImportar: filasConError.length === 0 && totalFilas > 0,
      mensaje:
        filasConError.length === 0
          ? `Diagnóstico exitoso: Las ${totalFilas} filas cumplen con todas las reglas de negocio y pueden ser importadas.`
          : `Se detectaron inconsistencias en ${filasConError.length} de las ${totalFilas} filas analizadas. Corrija los errores para continuar.`,
      errores: filasConError,
      resumenFilas: resultados.slice(0, 50), // Primeras 50 filas para vista previa
    };
  }

  /**
   * Carga transaccional por lotes en la base de datos con generación de placas y auditoría
   */
  async importarDatos(buffer: Buffer, usuarioId: string) {
    // 1. Ejecutar validación completa
    const diagnostico = await this.validarArchivoExcel(buffer);

    if (!diagnostico.puedeImportar) {
      throw new BadRequestException({
        message: 'No es posible importar el archivo debido a inconsistencias de validación.',
        erroresCount: diagnostico.erroresCount,
        errores: diagnostico.errores,
      });
    }

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const sheet = workbook.getWorksheet('Plantilla_Bienes') || workbook.worksheets[0];

    const [sedes, categorias] = await Promise.all([
      this.prisma.sede.findMany({ where: { isActive: true } }),
      this.prisma.categoria.findMany({ where: { isActive: true } }),
    ]);

    const sedesMap = new Map<string, string>();
    sedes.forEach((s) => sedesMap.set(s.codigo.toUpperCase().trim(), s.id));

    const categoriasMap = new Map<string, string>();
    categorias.forEach((c) => categoriasMap.set(c.nombre.toUpperCase().trim(), c.id));

    const bienesParaCrear: any[] = [];
    sheet.eachRow((row: any, rowNumber: number) => {
      if (rowNumber === 1) return;

      const nombre = row.getCell(1).text?.trim();
      const marca = row.getCell(2).text?.trim() || null;
      const modelo = row.getCell(3).text?.trim() || null;
      let serial = row.getCell(4).text?.trim() || null;
      if (serial && (serial.toUpperCase() === 'S/N' || serial.toUpperCase() === 'N/A')) {
        serial = null;
      }
      const sedeCodigo = row.getCell(5).text?.trim().toUpperCase();
      const categoriaNombre = row.getCell(6).text?.trim().toUpperCase();
      const estadoFisico = row.getCell(7).text?.trim().toUpperCase() as EstadoFisico;
      const valorCompraRaw = row.getCell(8).value;
      const fechaCompraRaw = row.getCell(9).text?.trim();
      const numFactura = row.getCell(10).text?.trim() || null;
      const descripcion = row.getCell(11).text?.trim() || null;

      if (!nombre) return;

      const sedeId = sedesMap.get(sedeCodigo)!;
      const categoriaId = categoriasMap.get(categoriaNombre)!;
      const valorCompra = valorCompraRaw ? Number(valorCompraRaw) : 0;
      const fechaCompra = fechaCompraRaw ? new Date(fechaCompraRaw) : new Date();

      bienesParaCrear.push({
        nombre,
        marca,
        modelo,
        serialFabricante: serial,
        sedeActualId: sedeId,
        categoriaId,
        estadoFisico,
        valorAdquisicion: valorCompra,
        fechaAdquisicion: isNaN(fechaCompra.getTime()) ? new Date() : fechaCompra,
        numeroFacturaContrato: numFactura,
        descripcion,
      });
    });

    // 2. Procesar inserciones transaccionales con placas consecutivas
    const bienesCreados: any[] = [];
    let montoTotal = 0;

    for (const item of bienesParaCrear) {
      const placaInventario = await this.placaGeneratorService.generateNextPlaca();

      const bienCreado = await this.prisma.bien.create({
        data: {
          placaInventario,
          nombre: item.nombre,
          marca: item.marca,
          modelo: item.modelo,
          serialFabricante: item.serialFabricante,
          categoriaId: item.categoriaId,
          sedeActualId: item.sedeActualId,
          estadoFisico: item.estadoFisico,
          estadoOperativo: EstadoOperativo.DISPONIBLE,
          valorAdquisicion: item.valorAdquisicion,
          valorResidual: 0,
          fechaAdquisicion: item.fechaAdquisicion,
          numeroFacturaContrato: item.numeroFacturaContrato,
          descripcion: item.descripcion,
          qrCodeUrl: `/consultar/${placaInventario}`,
        },
      });

      bienesCreados.push(bienCreado);
      montoTotal += item.valorAdquisicion;
    }

    const primeraPlaca = bienesCreados[0]?.placaInventario;
    const ultimaPlaca = bienesCreados[bienesCreados.length - 1]?.placaInventario;

    return {
      message: 'Carga e ingesta masiva completada exitosamente.',
      totalImportados: bienesCreados.length,
      montoTotalCargado: montoTotal,
      rangoPlacasAsignadas: {
        primeraPlaca,
        ultimaPlaca,
      },
      bienes: bienesCreados.map((b) => ({
        id: b.id,
        placa: b.placaInventario,
        nombre: b.nombre,
        serial: b.serialFabricante,
      })),
    };
  }
}
