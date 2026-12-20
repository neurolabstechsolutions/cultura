import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as QRCode from 'qrcode';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const PDFDocument = require('pdfkit');

export interface BienLabelData {
  id: string;
  placaInventario: string;
  nombre: string;
  marca?: string | null;
  sedeNombre?: string;
}

@Injectable()
export class QrLabelService {
  private readonly appUrl: string;

  constructor(private readonly configService: ConfigService) {
    this.appUrl =
      this.configService.get<string>('NEXT_PUBLIC_APP_URL') || 'http://localhost:3000';
  }

  /**
   * Genera el código QR en buffer PNG a partir del ID del bien
   */
  async generateQrBuffer(bienId: string): Promise<Buffer> {
    const publicUrl = `${this.appUrl}/consultar/${bienId}`;
    return QRCode.toBuffer(publicUrl, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 180,
      color: {
        dark: '#000000',
        light: '#ffffff',
      },
    });
  }

  /**
   * Genera una etiqueta adhesiva térmica estándar en PDF (dimensiones: 200 x 115 puntos)
   */
  async generateLabelPdf(bien: BienLabelData): Promise<Buffer> {
    const qrBuffer = await this.generateQrBuffer(bien.id);

    return new Promise((resolve, reject) => {
      // 200pt ancho x 115pt alto (~70mm x 40mm, estándar térmico)
      const doc = new PDFDocument({
        size: [200, 115],
        margin: 6,
      });

      const buffers: Buffer[] = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => {
        const pdfData = Buffer.concat(buffers);
        resolve(pdfData);
      });
      doc.on('error', reject);

      // Marco exterior
      doc
        .roundedRect(4, 4, 192, 107, 3)
        .lineWidth(1)
        .strokeColor('#1e293b')
        .stroke();

      // Encabezado institucional
      doc
        .fontSize(7)
        .font('Helvetica-Bold')
        .fillColor('#0f172a')
        .text('SECRETARÍA DE CULTURA', 8, 8, { width: 184, align: 'center' });

      doc
        .fontSize(5.5)
        .font('Helvetica')
        .fillColor('#475569')
        .text('SISTEMA DE CONTROL DE ACTIVOS PÚBLICOS', 8, 17, { width: 184, align: 'center' });

      // Línea divisoria
      doc
        .moveTo(8, 25)
        .lineTo(192, 25)
        .lineWidth(0.5)
        .strokeColor('#cbd5e1')
        .stroke();

      // Código QR (Lado izquierdo)
      doc.image(qrBuffer, 8, 28, { width: 70, height: 70 });

      // Datos del activo (Lado derecho)
      const textX = 82;

      doc
        .fontSize(6)
        .font('Helvetica')
        .fillColor('#64748b')
        .text('PLACA INSTITUCIONAL:', textX, 30);

      doc
        .fontSize(8.5)
        .font('Helvetica-Bold')
        .fillColor('#0284c7')
        .text(bien.placaInventario, textX, 38);

      doc
        .fontSize(6)
        .font('Helvetica')
        .fillColor('#64748b')
        .text('ACTIVO:', textX, 50);

      const truncatedName =
        bien.nombre.length > 25 ? `${bien.nombre.substring(0, 23)}...` : bien.nombre;
      doc
        .fontSize(7)
        .font('Helvetica-Bold')
        .fillColor('#1e293b')
        .text(truncatedName, textX, 58, { width: 110 });

      if (bien.sedeNombre) {
        doc
          .fontSize(5.5)
          .font('Helvetica')
          .fillColor('#64748b')
          .text(`Sede: ${bien.sedeNombre}`, textX, 72, { width: 110 });
      }

      // Pie de etiqueta con advertencia legal
      doc
        .fontSize(4.5)
        .font('Helvetica-Oblique')
        .fillColor('#94a3b8')
        .text('Propiedad Estatal - Prohibida su enajenación', 8, 102, {
          width: 184,
          align: 'center',
        });

      doc.end();
    });
  }
}
