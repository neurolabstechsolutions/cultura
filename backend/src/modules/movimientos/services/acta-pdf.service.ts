import { Injectable } from '@nestjs/common';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const PDFDocument = require('pdfkit');

export interface ActaBienItem {
  placaInventario: string;
  serialFabricante?: string | null;
  nombre: string;
  marca?: string | null;
  modelo?: string | null;
  estadoFisico: string;
}

export interface ActaPdfData {
  numeroActa: string;
  tipoMovimiento: string;
  createdAt: Date;
  sedeOrigenNombre?: string;
  sedeDestinoNombre?: string;
  usuarioEntregaNombre: string;
  usuarioEntregaDoc: string;
  usuarioEntregaCargo?: string | null;
  usuarioRecibeNombre?: string | null;
  usuarioRecibeDoc?: string | null;
  usuarioRecibeCargo?: string | null;
  externoNombre?: string | null;
  externoDoc?: string | null;
  eventoMotivo?: string | null;
  fechaLimiteDevolucion?: Date | null;
  observaciones?: string | null;
  hashIntegridad: string;
  bienes: ActaBienItem[];
}

@Injectable()
export class ActaPdfService {
  /**
   * Genera el documento PDF oficial tamaño Carta con el membrete institucional y hash SHA-256
   */
  async generateActaPdf(data: ActaPdfData): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({
        size: 'LETTER',
        margin: 40,
        info: {
          Title: data.numeroActa,
          Author: 'Secretaría de Cultura',
          Subject: `Acta Oficial de ${data.tipoMovimiento}`,
        },
      });

      const buffers: Buffer[] = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', reject);

      // 1. Encabezado Oficial
      doc
        .fontSize(10)
        .font('Helvetica-Bold')
        .fillColor('#0f172a')
        .text('REPÚBLICA DE COLOMBIA', { align: 'center' });

      doc
        .fontSize(12)
        .font('Helvetica-Bold')
        .fillColor('#0369a1')
        .text('SECRETARÍA DE CULTURA', { align: 'center' });

      doc
        .fontSize(8.5)
        .font('Helvetica')
        .fillColor('#475569')
        .text('DIRECCIÓN ADMINISTRATIVA Y DE PATRIMONIO - ÁREA DE INVENTARIOS', {
          align: 'center',
        });

      doc.moveDown(0.5);

      // Marco del título
      doc
        .rect(40, doc.y, 532, 24)
        .fillColor('#f1f5f9')
        .fill()
        .strokeColor('#cbd5e1')
        .stroke();

      doc
        .fontSize(11)
        .font('Helvetica-Bold')
        .fillColor('#0f172a')
        .text(`ACTA OFICIAL DE ${data.tipoMovimiento} DE BIENES`, 40, doc.y - 18, {
          align: 'center',
        });

      doc.moveDown(1);

      // 2. Información del Movimiento
      doc
        .fontSize(9)
        .font('Helvetica-Bold')
        .fillColor('#0f172a')
        .text(`NÚMERO DE ACTA: ${data.numeroActa}`, { continued: true })
        .font('Helvetica')
        .text(`          Fecha: ${data.createdAt.toISOString().replace('T', ' ').substring(0, 19)} UTC`);

      doc.moveDown(0.4);

      if (data.sedeOrigenNombre || data.sedeDestinoNombre) {
        doc
          .font('Helvetica-Bold')
          .text('Sede Origen: ', { continued: true })
          .font('Helvetica')
          .text(data.sedeOrigenNombre || 'Bodega Central', { continued: true })
          .font('Helvetica-Bold')
          .text('          Sede Destino: ', { continued: true })
          .font('Helvetica')
          .text(data.sedeDestinoNombre || 'No aplica (Uso Externo)');
      }

      doc.moveDown(0.4);

      // Entrega / Receptor
      doc
        .font('Helvetica-Bold')
        .text('Entrega: ', { continued: true })
        .font('Helvetica')
        .text(
          `${data.usuarioEntregaNombre} (CC ${data.usuarioEntregaDoc} - ${data.usuarioEntregaCargo || 'Almacenista'})`,
        );

      const receptorTexto = data.usuarioRecibeNombre
        ? `${data.usuarioRecibeNombre} (CC ${data.usuarioRecibeDoc} - ${data.usuarioRecibeCargo || 'Cuentadante'})`
        : `${data.externoNombre || 'Solicitante Externo'} (Doc: ${data.externoDoc || 'N/A'})`;

      doc
        .font('Helvetica-Bold')
        .text('Recibe: ', { continued: true })
        .font('Helvetica')
        .text(receptorTexto);

      if (data.eventoMotivo) {
        doc.moveDown(0.3);
        doc
          .font('Helvetica-Bold')
          .text('Evento / Motivo: ', { continued: true })
          .font('Helvetica')
          .text(data.eventoMotivo);
      }

      if (data.fechaLimiteDevolucion) {
        doc.moveDown(0.3);
        doc
          .font('Helvetica-Bold')
          .fillColor('#b91c1c')
          .text('Fecha Límite de Retorno: ', { continued: true })
          .font('Helvetica')
          .text(
            data.fechaLimiteDevolucion.toISOString().replace('T', ' ').substring(0, 16) + ' UTC',
          )
          .fillColor('#0f172a');
      }

      doc.moveDown(0.8);

      // 3. Tabla de Bienes Relacionados
      doc
        .fontSize(9.5)
        .font('Helvetica-Bold')
        .fillColor('#0369a1')
        .text(`RELACIÓN DE ACTIVOS (${data.bienes.length} Elementos)`);

      doc.moveDown(0.4);

      const tableTop = doc.y;
      const colPlaca = 40;
      const colSerial = 145;
      const colNombre = 245;
      const colMarca = 420;
      const colEstado = 510;

      // Encabezado de tabla
      doc.rect(40, tableTop, 532, 16).fillColor('#e2e8f0').fill();
      doc
        .fontSize(8)
        .font('Helvetica-Bold')
        .fillColor('#1e293b')
        .text('PLACA', colPlaca + 4, tableTop + 4)
        .text('SERIAL', colSerial, tableTop + 4)
        .text('NOMBRE / DESCRIPCIÓN', colNombre, tableTop + 4)
        .text('MARCA/MODELO', colMarca, tableTop + 4)
        .text('ESTADO', colEstado, tableTop + 4);

      let currentY = tableTop + 18;

      data.bienes.forEach((b, idx) => {
        const bg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
        doc.rect(40, currentY - 2, 532, 16).fillColor(bg).fill();

        doc
          .fontSize(7.5)
          .font('Helvetica-Bold')
          .fillColor('#0f172a')
          .text(b.placaInventario, colPlaca + 4, currentY + 1)
          .font('Helvetica')
          .fillColor('#334155')
          .text(b.serialFabricante || 'S/N', colSerial, currentY + 1)
          .text(b.nombre.length > 32 ? b.nombre.substring(0, 30) + '..' : b.nombre, colNombre, currentY + 1)
          .text(`${b.marca || ''} ${b.modelo || ''}`.trim() || 'N/A', colMarca, currentY + 1)
          .font('Helvetica-Bold')
          .fillColor(b.estadoFisico === 'INSERVIBLE' ? '#b91c1c' : '#059669')
          .text(b.estadoFisico, colEstado, currentY + 1);

        currentY += 16;
      });

      doc.y = currentY + 15;

      // 4. Cláusula de Custodia Legal
      doc
        .fontSize(7.5)
        .font('Helvetica')
        .fillColor('#475569')
        .text(
          'CLÁUSULA DE RESPONSABILIDAD: Los bienes relacionados en la presente acta quedan bajo custodia, uso y tenencia de quien los recibe, quien se compromete a velar por su conservación, mantenimiento y uso exclusivo en fines institucionales o culturales autorizados, respondiendo civil, fiscal y disciplinariamente por cualquier pérdida, daño o deterioro imputable a negligencia, conforme a la normativa vigente de administración de bienes públicos.',
          { align: 'justify' },
        );

      doc.moveDown(2);

      // 5. Espacios de Firma
      const signatureY = doc.y + 10;
      doc
        .moveTo(60, signatureY)
        .lineTo(260, signatureY)
        .lineWidth(1)
        .strokeColor('#64748b')
        .stroke();

      doc
        .moveTo(312, signatureY)
        .lineTo(512, signatureY)
        .lineWidth(1)
        .strokeColor('#64748b')
        .stroke();

      doc
        .fontSize(8)
        .font('Helvetica-Bold')
        .fillColor('#0f172a')
        .text('ENTREGADO POR (ALMACÉN / RESPONSABLE)', 60, signatureY + 4, {
          width: 200,
          align: 'center',
        })
        .text('RECIBIDO A CONFORMIDAD (CUENTADANTE / RECEPTOR)', 312, signatureY + 4, {
          width: 200,
          align: 'center',
        });

      doc
        .fontSize(7)
        .font('Helvetica')
        .fillColor('#64748b')
        .text(data.usuarioEntregaNombre, 60, signatureY + 16, { width: 200, align: 'center' })
        .text(data.usuarioRecibeNombre || data.externoNombre || 'Receptor', 312, signatureY + 16, {
          width: 200,
          align: 'center',
        });

      // 6. Pie de Página con Código Hash SHA-256
      doc
        .rect(40, 720, 532, 35)
        .fillColor('#f8fafc')
        .fill()
        .strokeColor('#e2e8f0')
        .stroke();

      doc
        .fontSize(6)
        .font('Courier-Bold')
        .fillColor('#0284c7')
        .text(`HASH INTEGRIDAD (SHA-256): ${data.hashIntegridad}`, 46, 726);

      doc
        .fontSize(5.5)
        .font('Helvetica')
        .fillColor('#64748b')
        .text(
          'Documento oficial generado digitalmente. La firma criptográfica SHA-256 garantiza que el acta no ha sido alterada ni repudiada.',
          46,
          738,
        );

      doc.end();
    });
  }
}
