import { Injectable } from '@nestjs/common';
import * as QRCode from 'qrcode';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const PDFDocument = require('pdfkit');

export interface PazYSalvoPdfData {
  numeroCertificado: string;
  fechaEmision: Date;
  usuarioNombre: string;
  usuarioDocumento: string;
  usuarioCargo?: string | null;
  usuarioDependencia?: string | null;
  emisorNombre: string;
  emisorDocumento: string;
  emisorCargo?: string | null;
  hashIntegridad: string;
  qrVerificationUrl: string;
}

@Injectable()
export class PazYSalvoPdfService {
  /**
   * Genera el Certificado Oficial de Paz y Salvo en PDF tamaño Carta con QR y Hash SHA-256
   */
  async generateCertificadoPdf(data: PazYSalvoPdfData): Promise<Buffer> {
    // Generar buffer del código QR
    const qrBuffer = await QRCode.toBuffer(data.qrVerificationUrl, {
      width: 140,
      margin: 1,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    });

    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({
        size: 'LETTER',
        margin: 50,
        info: {
          Title: data.numeroCertificado,
          Author: 'Secretaría de Cultura',
          Subject: 'Certificado de Paz y Salvo de Inventario y Bienes Públicos',
        },
      });

      const buffers: Buffer[] = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', reject);

      // Marco decorativo perimetral
      doc
        .rect(30, 30, 552, 732)
        .lineWidth(2)
        .strokeColor('#0284c7')
        .stroke();

      doc
        .rect(34, 34, 544, 724)
        .lineWidth(0.5)
        .strokeColor('#94a3b8')
        .stroke();

      // 1. Encabezado Oficial
      doc.moveDown(1.5);
      doc
        .fontSize(11)
        .font('Helvetica-Bold')
        .fillColor('#0f172a')
        .text('REPÚBLICA DE COLOMBIA', { align: 'center' });

      doc
        .fontSize(14)
        .font('Helvetica-Bold')
        .fillColor('#0369a1')
        .text('SECRETARÍA DE CULTURA', { align: 'center' });

      doc
        .fontSize(9)
        .font('Helvetica')
        .fillColor('#475569')
        .text('DIRECCIÓN ADMINISTRATIVA Y FINANCIERA - ÁREA DE ALMACÉN E INVENTARIOS', {
          align: 'center',
        });

      doc.moveDown(2);

      // Consecutivo del Certificado
      doc
        .fontSize(10)
        .font('Helvetica-Bold')
        .fillColor('#0284c7')
        .text(`CERTIFICADO N° ${data.numeroCertificado}`, { align: 'center' });

      doc.moveDown(1.5);

      // Título del Documento
      doc
        .fontSize(15)
        .font('Helvetica-Bold')
        .fillColor('#0f172a')
        .text('CERTIFICADO OFICIAL DE PAZ Y SALVO', { align: 'center' });

      doc
        .fontSize(11)
        .font('Helvetica-Bold')
        .fillColor('#334155')
        .text('DE RESPONSABILIDAD FISCAL Y BIENES PÚBLICOS', { align: 'center' });

      doc.moveDown(2.5);

      // Texto Notarial / Certificación
      doc
        .fontSize(10)
        .font('Helvetica')
        .fillColor('#1e293b')
        .text('EL SUSCRITO RESPONSABLE DEL ÁREA DE ALMACÉN E INVENTARIOS DE LA SECRETARÍA DE CULTURA,', {
          align: 'justify',
        });

      doc.moveDown(1.5);

      doc
        .fontSize(12)
        .font('Helvetica-Bold')
        .fillColor('#0369a1')
        .text('CERTIFICA:', { align: 'center' });

      doc.moveDown(1.5);

      const fechaTexto = data.fechaEmision.toLocaleDateString('es-CO', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

      const parrafo =
        `Que una vez verificada la base de datos oficial del Sistema de Gestión de Inventario y Bienes Culturales al día de hoy, ${fechaTexto}, el(la) funcionario(a) o contratista:` +
        `\n\n` +
        `  • Nombre Completo: ${data.usuarioNombre.toUpperCase()}\n` +
        `  • Documento de Identidad: C.C. N° ${data.usuarioDocumento}\n` +
        `  • Cargo / Función: ${data.usuarioCargo || 'Docente / Gestor Cultural'}\n` +
        `  • Dependencia: ${data.usuarioDependencia || 'Casas de la Cultura y Escuelas de Formación'}\n\n` +
        `NO TIENE BIENES DEVOLUTIVOS, MUEBLES, EQUIPOS TÉCNICOS, INSTRUMENTOS MUSICALES NI BIENES CULTURALES PENDIENTES BAJO SU CUSTODIA O CUENTADANCIA, encontrándose a la fecha totalmente a **PAZ Y SALVO** por concepto de administración, tenencia y responsabilidad fiscal de activos públicos en esta entidad.`;

      doc
        .fontSize(10)
        .font('Helvetica')
        .fillColor('#1e293b')
        .text(parrafo, { align: 'justify', lineGap: 3 });

      doc.moveDown(1.5);

      doc
        .fontSize(8.5)
        .font('Helvetica-Oblique')
        .fillColor('#64748b')
        .text(
          'Se expide la presente certificación a solicitud de la parte interesada para los fines pertinentes de trámite de retiro, desvinculación laboral o liquidación contractual, en cumplimiento de las normas de control fiscal y disciplinario vigentes.',
          { align: 'justify' },
        );

      doc.moveDown(2);

      // Sección inferior: QR de verificación y Firmas
      const bottomY = 560;

      // Imagen del código QR
      doc.image(qrBuffer, 60, bottomY, { width: 95, height: 95 });

      doc
        .fontSize(7)
        .font('Helvetica-Bold')
        .fillColor('#0369a1')
        .text('ESCANEE PARA VERIFICAR', 55, bottomY + 100, { width: 105, align: 'center' })
        .font('Helvetica')
        .fillColor('#64748b')
        .text('Validez digital en línea', 55, bottomY + 110, { width: 105, align: 'center' });

      // Línea de firma institucional
      const lineX = 260;
      doc
        .moveTo(lineX, bottomY + 60)
        .lineTo(lineX + 240, bottomY + 60)
        .lineWidth(1)
        .strokeColor('#334155')
        .stroke();

      doc
        .fontSize(9)
        .font('Helvetica-Bold')
        .fillColor('#0f172a')
        .text(data.emisorNombre, lineX, bottomY + 65, { width: 240, align: 'center' })
        .fontSize(8)
        .font('Helvetica')
        .fillColor('#475569')
        .text(`${data.emisorCargo || 'Almacenista General'} - CC ${data.emisorDocumento}`, lineX, bottomY + 78, {
          width: 240,
          align: 'center',
        })
        .text('Secretaría de Cultura', lineX, bottomY + 90, { width: 240, align: 'center' });

      // Pie de Página de Seguridad Criptográfica
      doc
        .rect(40, 715, 532, 32)
        .fillColor('#f8fafc')
        .fill()
        .strokeColor('#cbd5e1')
        .stroke();

      doc
        .fontSize(6)
        .font('Courier-Bold')
        .fillColor('#0284c7')
        .text(`HASH DE INTEGRIDAD (SHA-256): ${data.hashIntegridad}`, 46, 720);

      doc
        .fontSize(5.5)
        .font('Helvetica')
        .fillColor('#64748b')
        .text(
          'Documento oficial generado digitalmente. Su autenticidad puede ser validada en cualquier momento escaneando el código QR o en el portal oficial de la Secretaría.',
          46,
          732,
        );

      doc.end();
    });
  }
}
