import { Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';

export interface HashIntegrityParams {
  numeroActa: string;
  createdAt: Date | string;
  usuarioEntregaId: string;
  receptorIdOrDocumento?: string | null;
  placasBienes: string[];
}

@Injectable()
export class HashIntegrityService {
  /**
   * Calcula el hash criptográfico SHA-256 de integridad para un acta oficial.
   * Garantiza inmutabilidad y no repudio.
   */
  calculateHash(params: HashIntegrityParams): string {
    const dateStr =
      params.createdAt instanceof Date
        ? params.createdAt.toISOString()
        : String(params.createdAt);

    const sortedPlacas = [...params.placasBienes].sort().join(',');

    const rawPayload = [
      params.numeroActa.trim().toUpperCase(),
      dateStr,
      params.usuarioEntregaId.trim(),
      (params.receptorIdOrDocumento || 'SIN_RECEPTOR').trim(),
      sortedPlacas,
    ].join('|');

    return createHash('sha256').update(rawPayload, 'utf8').digest('hex');
  }

  /**
   * Valida si un hash suministrado coincide exactamente con los datos del acta
   */
  verifyHash(params: HashIntegrityParams, expectedHash: string): boolean {
    const calculated = this.calculateHash(params);
    return calculated.toLowerCase() === expectedHash.trim().toLowerCase();
  }
}
