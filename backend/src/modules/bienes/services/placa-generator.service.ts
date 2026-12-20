import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class PlacaGeneratorService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Genera de forma secuencial la placa única institucional: SEC-CULT-YYYY-XXXXX
   * Ejemplo: SEC-CULT-2026-00001
   */
  async generateNextPlaca(): Promise<string> {
    const currentYear = new Date().getFullYear();
    const prefix = `SEC-CULT-${currentYear}-`;

    // Buscar el bien con la placa más alta del año en curso
    const latestBien = await this.prisma.bien.findFirst({
      where: {
        placaInventario: {
          startsWith: prefix,
        },
      },
      orderBy: {
        placaInventario: 'desc',
      },
      select: {
        placaInventario: true,
      },
    });

    let nextNumber = 1;
    if (latestBien && latestBien.placaInventario) {
      const parts = latestBien.placaInventario.split('-');
      const lastDigits = parts[parts.length - 1];
      const parsed = parseInt(lastDigits, 10);
      if (!isNaN(parsed)) {
        nextNumber = parsed + 1;
      }
    }

    const paddedSequence = String(nextNumber).padStart(5, '0');
    return `${prefix}${paddedSequence}`;
  }
}
