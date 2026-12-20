import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { ReporteQueryDto } from '../dto/reporte-query.dto';
import { TipoBien } from '@prisma/client';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const ExcelJS = require('exceljs');

@Injectable()
export class ReportesService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 1. Reporte de Inventario General Valorizado
   */
  async getInventarioGeneral(query: ReporteQueryDto): Promise<{ data: any[]; meta: any } | Buffer> {
    const where: any = {};
    if (query.sedeId) where.sedeActualId = query.sedeId;
    if (query.categoriaId) where.categoriaId = query.categoriaId;
    if (query.estadoFisico) where.estadoFisico = query.estadoFisico;
    if (query.estadoOperativo) where.estadoOperativo = query.estadoOperativo;
    if (query.tipoBien) where.categoria = { tipoBien: query.tipoBien };

    if (query.search) {
      where.OR = [
        { placaInventario: { contains: query.search, mode: 'insensitive' } },
        { nombre: { contains: query.search, mode: 'insensitive' } },
        { serialFabricante: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const bienes = await this.prisma.bien.findMany({
      where,
      orderBy: { placaInventario: 'asc' },
      include: {
        categoria: true,
        sedeActual: true,
        cuentadanteActual: true,
      },
    });

    const now = new Date();

    const rows = bienes.map((b) => {
      const costo = Number(b.valorAdquisicion);
      const residual = Number(b.valorResidual || 0);
      let depAcumulada = 0;
      let valorLibros = costo;

      if (b.categoria.tipoBien === TipoBien.DEVOLUTIVO) {
        const fechaAdq = new Date(b.fechaAdquisicion);
        const mesesTranscurridos = Math.max(
          0,
          (now.getFullYear() - fechaAdq.getFullYear()) * 12 + (now.getMonth() - fechaAdq.getMonth()),
        );
        const vidaUtil = b.categoria.vidaUtilMeses || 60;
        const mesesEfectivos = Math.min(mesesTranscurridos, vidaUtil);
        const base = Math.max(0, costo - residual);
        const depMensual = vidaUtil > 0 ? base / vidaUtil : 0;
        depAcumulada = Math.round(depMensual * mesesEfectivos * 100) / 100;
        valorLibros = Math.max(residual, Math.round((costo - depAcumulada) * 100) / 100);
      }

      return {
        id: b.id,
        placaInventario: b.placaInventario,
        serialFabricante: b.serialFabricante || 'S/N',
        nombre: b.nombre,
        marca: b.marca || 'N/A',
        modelo: b.modelo || 'N/A',
        categoria: b.categoria.nombre,
        tipoBien: b.categoria.tipoBien,
        sede: b.sedeActual.nombre,
        cuentadante: b.cuentadanteActual ? b.cuentadanteActual.nombreCompleto : 'Almacén General (Sin asignar)',
        cuentadanteDoc: b.cuentadanteActual ? b.cuentadanteActual.numeroDocumento : 'N/A',
        estadoFisico: b.estadoFisico,
        estadoOperativo: b.estadoOperativo,
        fechaAdquisicion: b.fechaAdquisicion.toISOString().substring(0, 10),
        valorAdquisicion: costo,
        valorResidual: residual,
        depreciacionAcumulada: depAcumulada,
        valorEnLibros: valorLibros,
      };
    });

    if (query.formato === 'excel') {
      return this.exportInventarioGeneralExcel(rows);
    }

    const totalValorAdquisicion = rows.reduce((acc, r) => acc + r.valorAdquisicion, 0);
    const totalDepreciacion = rows.reduce((acc, r) => acc + r.depreciacionAcumulada, 0);
    const totalValorEnLibros = rows.reduce((acc, r) => acc + r.valorEnLibros, 0);

    return {
      data: rows,
      meta: {
        totalRegistros: rows.length,
        resumenFinanciero: {
          totalValorAdquisicion,
          totalDepreciacionAcumulada: totalDepreciacion,
          totalValorNetoLibros: totalValorEnLibros,
        },
      },
    };
  }

  /**
   * 2. Reporte de Depreciación Contable Mensual
   */
  async getDepreciacion(query: ReporteQueryDto): Promise<{ data: any[]; meta: any } | Buffer> {
    const where: any = {};
    if (query.sedeId) where.sedeActualId = query.sedeId;
    if (query.categoriaId) where.categoriaId = query.categoriaId;

    const bienes = await this.prisma.bien.findMany({
      where,
      orderBy: { placaInventario: 'asc' },
      include: {
        categoria: true,
        sedeActual: true,
      },
    });

    const now = new Date();

    const rows = bienes.map((b) => {
      const costo = Number(b.valorAdquisicion);
      const residual = Number(b.valorResidual || 0);
      const esCultural = b.categoria.tipoBien === TipoBien.CULTURAL;

      if (esCultural) {
        return {
          id: b.id,
          placaInventario: b.placaInventario,
          nombre: b.nombre,
          categoria: b.categoria.nombre,
          tipoBien: b.categoria.tipoBien,
          sede: b.sedeActual.nombre,
          fechaAdquisicion: b.fechaAdquisicion.toISOString().substring(0, 10),
          vidaUtilMeses: 0,
          mesesTranscurridos: 0,
          mesesRestantes: 0,
          valorAdquisicion: costo,
          valorResidual: residual,
          depreciacionMensual: 0,
          depreciacionAcumulada: 0,
          valorEnLibros: costo,
          notaContable: 'EXENTO DE DEPRECIACIÓN (Patrimonio Cultural / Obra de Arte)',
        };
      }

      const fechaAdq = new Date(b.fechaAdquisicion);
      const mesesTranscurridos = Math.max(
        0,
        (now.getFullYear() - fechaAdq.getFullYear()) * 12 + (now.getMonth() - fechaAdq.getMonth()),
      );
      const vidaUtil = b.categoria.vidaUtilMeses || 60;
      const base = Math.max(0, costo - residual);
      const depMensual = vidaUtil > 0 ? Math.round((base / vidaUtil) * 100) / 100 : 0;
      const mesesEfectivos = Math.min(mesesTranscurridos, vidaUtil);
      const depAcumulada = Math.round(depMensual * mesesEfectivos * 100) / 100;
      const valorLibros = Math.max(residual, Math.round((costo - depAcumulada) * 100) / 100);
      const mesesRestantes = Math.max(0, vidaUtil - mesesTranscurridos);

      return {
        id: b.id,
        placaInventario: b.placaInventario,
        nombre: b.nombre,
        categoria: b.categoria.nombre,
        tipoBien: b.categoria.tipoBien,
        sede: b.sedeActual.nombre,
        fechaAdquisicion: b.fechaAdquisicion.toISOString().substring(0, 10),
        vidaUtilMeses: vidaUtil,
        mesesTranscurridos,
        mesesRestantes,
        valorAdquisicion: costo,
        valorResidual: residual,
        depreciacionMensual: depMensual,
        depreciacionAcumulada: depAcumulada,
        valorEnLibros: valorLibros,
        notaContable: mesesRestantes === 0 ? 'TOTALMENTE DEPRECIADO (En valor residual)' : 'ACTIVO EN DEPRECIACIÓN',
      };
    });

    if (query.formato === 'excel') {
      return this.exportDepreciacionExcel(rows);
    }

    const totalCosto = rows.reduce((acc, r) => acc + r.valorAdquisicion, 0);
    const totalDepMensual = rows.reduce((acc, r) => acc + r.depreciacionMensual, 0);
    const totalDepAcumulada = rows.reduce((acc, r) => acc + r.depreciacionAcumulada, 0);
    const totalSaldoLibros = rows.reduce((acc, r) => acc + r.valorEnLibros, 0);

    return {
      data: rows,
      meta: {
        totalActivos: rows.length,
        resumenContable: {
          totalValorAdquisicion: totalCosto,
          totalDepreciacionMensual: Math.round(totalDepMensual * 100) / 100,
          totalDepreciacionAcumulada: Math.round(totalDepAcumulada * 100) / 100,
          totalValorNetoLibros: Math.round(totalSaldoLibros * 100) / 100,
        },
      },
    };
  }

  /**
   * 3. Reporte de Censo de Patrimonio Cultural y Obras de Arte
   */
  async getPatrimonioCultural(query: ReporteQueryDto): Promise<{ data: any[]; meta: any } | Buffer> {
    const where: any = {
      categoria: { tipoBien: TipoBien.CULTURAL },
    };

    if (query.sedeId) where.sedeActualId = query.sedeId;
    if (query.categoriaId) where.categoriaId = query.categoriaId;
    if (query.estadoFisico) where.estadoFisico = query.estadoFisico;

    const bienes = await this.prisma.bien.findMany({
      where,
      orderBy: { placaInventario: 'asc' },
      include: {
        categoria: true,
        sedeActual: true,
        cuentadanteActual: true,
      },
    });

    const rows = bienes.map((b) => {
      const ficha: any = b.fichaCultural || {};

      return {
        id: b.id,
        placaInventario: b.placaInventario,
        nombreObra: b.nombre,
        autor: ficha.autor || 'Anónimo / Desconocido',
        tecnica: ficha.tecnica || 'No especificada',
        dimensiones: ficha.dimensiones || 'N/A',
        anioCreacion: ficha.anioCreacion || 'No registrado',
        estadoConservacion: ficha.estadoConservacion || b.estadoFisico,
        tipoPatrimonio: ficha.tipoPatrimonio || 'Patrimonio Mueble',
        avaluoHistorico: ficha.avaluoHistorico ? Number(ficha.avaluoHistorico) : Number(b.valorAdquisicion),
        sedeUbicacion: b.sedeActual.nombre,
        custodio: b.cuentadanteActual ? b.cuentadanteActual.nombreCompleto : 'Curaduría / Almacén Central',
        estadoOperativo: b.estadoOperativo,
      };
    });

    if (query.formato === 'excel') {
      return this.exportPatrimonioCulturalExcel(rows);
    }

    const totalAvaluo = rows.reduce((acc, r) => acc + r.avaluoHistorico, 0);

    return {
      data: rows,
      meta: {
        totalPiezasPatrimoniales: rows.length,
        avaluoTotalPatrimonio: totalAvaluo,
      },
    };
  }

  /**
   * 4. Kardex Cronológico Completo de un Activo
   */
  async getKardexBien(bienId: string) {
    const bien = await this.prisma.bien.findUnique({
      where: { id: bienId },
      include: {
        categoria: true,
        sedeActual: true,
        cuentadanteActual: true,
        detallesMovimiento: {
          include: {
            movimiento: {
              include: {
                sedeOrigen: true,
                sedeDestino: true,
                usuarioEntrega: true,
                usuarioRecibe: true,
              },
            },
          },
          orderBy: {
            movimiento: { createdAt: 'asc' },
          },
        },
      },
    });

    if (!bien) {
      throw new NotFoundException('El activo especificado no existe.');
    }

    const movimientos = bien.detallesMovimiento.map((det) => ({
      movimientoId: det.movimiento.id,
      numeroActa: det.movimiento.numeroActa,
      tipoMovimiento: det.movimiento.tipoMovimiento,
      fecha: det.movimiento.createdAt,
      sedeOrigen: det.movimiento.sedeOrigen?.nombre || 'Bodega Central',
      sedeDestino: det.movimiento.sedeDestino?.nombre || 'N/A',
      responsableEntrega: det.movimiento.usuarioEntrega.nombreCompleto,
      receptor: det.movimiento.usuarioRecibe
        ? det.movimiento.usuarioRecibe.nombreCompleto
        : det.movimiento.externoNombre || 'N/A',
      estadoFisicoEnMomento: det.estadoFisicoMomento,
      observacion: det.observacionIndividual || det.movimiento.observaciones || '',
      hashIntegridad: det.movimiento.hashIntegridad,
      actaPdfUrl: det.movimiento.actaPdfUrl,
    }));

    return {
      bien: {
        id: bien.id,
        placaInventario: bien.placaInventario,
        serialFabricante: bien.serialFabricante,
        nombre: bien.nombre,
        marca: bien.marca,
        modelo: bien.modelo,
        categoria: bien.categoria.nombre,
        tipoBien: bien.categoria.tipoBien,
        sedeActual: bien.sedeActual.nombre,
        cuentadanteActual: bien.cuentadanteActual?.nombreCompleto || 'Sin asignar',
        estadoFisico: bien.estadoFisico,
        estadoOperativo: bien.estadoOperativo,
        valorAdquisicion: Number(bien.valorAdquisicion),
        fechaAdquisicion: bien.fechaAdquisicion,
      },
      totalMovimientos: movimientos.length,
      kardex: movimientos,
    };
  }

  // ============================================================================
  // EXPORTADORES A EXCEL CON ESTILOS INSTITUCIONALES (EXCELJS)
  // ============================================================================

  private async exportInventarioGeneralExcel(rows: any[]): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Secretaría de Cultura';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet('Inventario General', {
      views: [{ showGridLines: true }],
    });

    // 1. Encabezado principal
    sheet.mergeCells('A1:O1');
    const titleCell = sheet.getCell('A1');
    titleCell.value = 'SECRETARÍA DE CULTURA - INVENTARIO GENERAL VALORIZADO DE ACTIVOS';
    titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.getRow(1).height = 32;

    // Subtítulo
    sheet.mergeCells('A2:O2');
    const subCell = sheet.getCell('A2');
    subCell.value = `Reporte generado automáticamente el ${new Date().toISOString().replace('T', ' ').substring(0, 19)} UTC`;
    subCell.font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF475569' } };
    subCell.alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.getRow(2).height = 18;

    // 2. Encabezados de Columnas
    const headers = [
      'N°',
      'Placa Inventario',
      'Serial',
      'Nombre del Activo',
      'Marca',
      'Modelo',
      'Categoría',
      'Tipo Bien',
      'Sede Asignada',
      'Cuentadante Responsable',
      'Cédula',
      'Estado Físico',
      'Estado Operativo',
      'Valor Adquisición',
      'Depreciación Acum.',
      'Valor en Libros',
    ];

    sheet.getRow(4).values = headers;
    sheet.getRow(4).height = 24;

    sheet.getRow(4).eachCell((cell: any) => {
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0284C7' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' },
      };
    });

    // 3. Filas de Datos
    let rowIndex = 5;
    rows.forEach((r, idx) => {
      const row = sheet.getRow(rowIndex);
      row.values = [
        idx + 1,
        r.placaInventario,
        r.serialFabricante,
        r.nombre,
        r.marca,
        r.modelo,
        r.categoria,
        r.tipoBien,
        r.sede,
        r.cuentadante,
        r.cuentadanteDoc,
        r.estadoFisico,
        r.estadoOperativo,
        r.valorAdquisicion,
        r.depreciacionAcumulada,
        r.valorEnLibros,
      ];

      // Formato numérico de moneda
      row.getCell(14).numFmt = '$ #,##0.00';
      row.getCell(15).numFmt = '$ #,##0.00';
      row.getCell(16).numFmt = '$ #,##0.00';

      const bg = idx % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC';
      row.eachCell((cell: any) => {
        cell.font = { name: 'Calibri', size: 9 };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        };
      });

      row.height = 18;
      rowIndex++;
    });

    // 4. Fila de Totales
    const totalRow = sheet.getRow(rowIndex);
    totalRow.getCell(1).value = 'TOTALES GENERALES:';
    sheet.mergeCells(`A${rowIndex}:M${rowIndex}`);
    totalRow.getCell(1).font = { name: 'Calibri', size: 10, bold: true };
    totalRow.getCell(1).alignment = { horizontal: 'right' };

    totalRow.getCell(14).value = { formula: `SUM(N5:N${rowIndex - 1})` };
    totalRow.getCell(15).value = { formula: `SUM(O5:O${rowIndex - 1})` };
    totalRow.getCell(16).value = { formula: `SUM(P5:P${rowIndex - 1})` };

    [14, 15, 16].forEach((colIdx) => {
      const cell = totalRow.getCell(colIdx);
      cell.numFmt = '$ #,##0.00';
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      cell.border = { top: { style: 'double' }, bottom: { style: 'double' } };
    });

    // Auto-ajuste de anchos de columnas
    sheet.columns.forEach((column: any) => {
      let maxLen = 12;
      column.eachCell({ includeEmpty: false }, (cell: any) => {
        const len = cell.value ? cell.value.toString().length : 10;
        if (len > maxLen) maxLen = len;
      });
      column.width = Math.min(maxLen + 3, 35);
    });

    return (await workbook.xlsx.writeBuffer()) as Buffer;
  }

  private async exportDepreciacionExcel(rows: any[]): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Secretaría de Cultura';
    const sheet = workbook.addWorksheet('Depreciación Contable');

    // Título
    sheet.mergeCells('A1:N1');
    const titleCell = sheet.getCell('A1');
    titleCell.value = 'SECRETARÍA DE CULTURA - CÁLCULO DE DEPRECIACIÓN CONTABLE Y SALDOS EN LIBROS';
    titleCell.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF065F46' } };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.getRow(1).height = 30;

    const headers = [
      'N°',
      'Placa',
      'Nombre del Activo',
      'Categoría',
      'Tipo Bien',
      'Sede',
      'Vida Útil (Meses)',
      'Meses Transcurridos',
      'Meses Restantes',
      'Valor Compra',
      'Depreciación Mensual',
      'Depreciación Acumulada',
      'Valor Neto en Libros',
      'Estado / Observación Fiscal',
    ];

    sheet.getRow(3).values = headers;
    sheet.getRow(3).height = 22;
    sheet.getRow(3).eachCell((cell: any) => {
      cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF059669' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    });

    let rowIndex = 4;
    rows.forEach((r, idx) => {
      const row = sheet.getRow(rowIndex);
      row.values = [
        idx + 1,
        r.placaInventario,
        r.nombre,
        r.categoria,
        r.tipoBien,
        r.sede,
        r.vidaUtilMeses,
        r.mesesTranscurridos,
        r.mesesRestantes,
        r.valorAdquisicion,
        r.depreciacionMensual,
        r.depreciacionAcumulada,
        r.valorEnLibros,
        r.notaContable,
      ];

      row.getCell(10).numFmt = '$ #,##0.00';
      row.getCell(11).numFmt = '$ #,##0.00';
      row.getCell(12).numFmt = '$ #,##0.00';
      row.getCell(13).numFmt = '$ #,##0.00';

      const bg = idx % 2 === 0 ? 'FFFFFFFF' : 'FFF0FDF4';
      row.eachCell((cell: any) => {
        cell.font = { name: 'Calibri', size: 9 };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        };
      });

      row.height = 18;
      rowIndex++;
    });

    // Totales
    const totalRow = sheet.getRow(rowIndex);
    totalRow.getCell(1).value = 'TOTALES CONSOLIDADOS:';
    sheet.mergeCells(`A${rowIndex}:I${rowIndex}`);
    totalRow.getCell(1).font = { name: 'Calibri', size: 10, bold: true };
    totalRow.getCell(1).alignment = { horizontal: 'right' };

    totalRow.getCell(10).value = { formula: `SUM(J4:J${rowIndex - 1})` };
    totalRow.getCell(11).value = { formula: `SUM(K4:K${rowIndex - 1})` };
    totalRow.getCell(12).value = { formula: `SUM(L4:L${rowIndex - 1})` };
    totalRow.getCell(13).value = { formula: `SUM(M4:M${rowIndex - 1})` };

    [10, 11, 12, 13].forEach((colIdx) => {
      const cell = totalRow.getCell(colIdx);
      cell.numFmt = '$ #,##0.00';
      cell.font = { name: 'Calibri', size: 10, bold: true };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
    });

    sheet.columns.forEach((col: any) => {
      col.width = 18;
    });

    return (await workbook.xlsx.writeBuffer()) as Buffer;
  }

  private async exportPatrimonioCulturalExcel(rows: any[]): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Secretaría de Cultura';
    const sheet = workbook.addWorksheet('Censo Patrimonio Cultural');

    sheet.mergeCells('A1:L1');
    const titleCell = sheet.getCell('A1');
    titleCell.value = 'SECRETARÍA DE CULTURA - CENSO DE BIENES CULTURALES Y PATRIMONIO HISTÓRICO';
    titleCell.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF7C2D12' } };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.getRow(1).height = 30;

    const headers = [
      'N°',
      'Placa Inventario',
      'Nombre de la Obra / Pieza',
      'Autor / Creador',
      'Técnica / Material',
      'Dimensiones',
      'Año Creación',
      'Tipo de Patrimonio',
      'Estado Conservación',
      'Avalúo Histórico',
      'Sede de Custodia',
      'Cuentadante / Curador',
    ];

    sheet.getRow(3).values = headers;
    sheet.getRow(3).height = 22;
    sheet.getRow(3).eachCell((cell: any) => {
      cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFC2410C' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    });

    let rowIndex = 4;
    rows.forEach((r, idx) => {
      const row = sheet.getRow(rowIndex);
      row.values = [
        idx + 1,
        r.placaInventario,
        r.nombreObra,
        r.autor,
        r.tecnica,
        r.dimensiones,
        r.anioCreacion,
        r.tipoPatrimonio,
        r.estadoConservacion,
        r.avaluoHistorico,
        r.sedeUbicacion,
        r.custodio,
      ];

      row.getCell(10).numFmt = '$ #,##0.00';
      const bg = idx % 2 === 0 ? 'FFFFFFFF' : 'FFFFF7ED';
      row.eachCell((cell: any) => {
        cell.font = { name: 'Calibri', size: 9 };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        };
      });

      row.height = 18;
      rowIndex++;
    });

    sheet.columns.forEach((col: any) => {
      col.width = 20;
    });

    return (await workbook.xlsx.writeBuffer()) as Buffer;
  }
}
