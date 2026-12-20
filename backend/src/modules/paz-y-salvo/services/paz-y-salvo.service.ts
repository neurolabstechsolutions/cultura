import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../../../database/prisma.service';
import { PazYSalvoPdfService } from './paz-y-salvo-pdf.service';
import { StorageService } from '../../storage/storage.service';
import { EstadoOperativo } from '@prisma/client';

@Injectable()
export class PazYSalvoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pazYSalvoPdfService: PazYSalvoPdfService,
    private readonly storageService: StorageService,
  ) {}

  /**
   * Genera el siguiente consecutivo del certificado de Paz y Salvo
   */
  async generateNextCertificadoNumber(): Promise<string> {
    const currentYear = new Date().getFullYear();
    const prefix = `CERT-PYS-${currentYear}-`;

    const count = await this.prisma.auditLog.count({
      where: {
        tablaAfectada: 'paz_y_salvo',
      },
    });

    const nextNum = count + 1;
    const padded = String(nextNum).padStart(5, '0');
    return `${prefix}${padded}`;
  }

  /**
   * Consulta preventiva de custodia de bienes de un funcionario
   */
  async consultarEstado(userId: string) {
    const usuario = await this.prisma.usuario.findUnique({
      where: { id: userId },
      select: {
        id: true,
        nombreCompleto: true,
        numeroDocumento: true,
        cargo: true,
        dependencia: true,
        email: true,
        isActive: true,
      },
    });

    if (!usuario) {
      throw new NotFoundException('El usuario especificado no existe.');
    }

    const bienesPendientes = await this.prisma.bien.findMany({
      where: {
        cuentadanteActualId: userId,
        estadoOperativo: { not: EstadoOperativo.DADO_DE_BAJA },
        deletedAt: null,
      },
      include: {
        sedeActual: {
          select: {
            id: true,
            nombre: true,
            codigo: true,
          },
        },
        categoria: {
          select: {
            id: true,
            nombre: true,
            tipoBien: true,
          },
        },
      },
      orderBy: { nombre: 'asc' },
    });

    const puedeExpedirPazYSalvo = bienesPendientes.length === 0;

    return {
      usuario,
      pazYSalvo: puedeExpedirPazYSalvo,
      totalBienesPendientes: bienesPendientes.length,
      mensaje: puedeExpedirPazYSalvo
        ? 'El funcionario se encuentra a Paz y Salvo (0 bienes activos a su cargo).'
        : `El funcionario tiene ${bienesPendientes.length} bien(es) pendiente(s) a su cargo. Debe realizar el traslado o entrega formal antes de expedir el Paz y Salvo.`,
      bienesPendientes,
    };
  }

  /**
   * Emisión formal del Certificado Oficial de Paz y Salvo en PDF con QR y SHA-256
   */
  async generarCertificado(userId: string, emisorId: string) {
    // 1. Validar estado de custodia
    const estado = await this.consultarEstado(userId);

    if (!estado.pazYSalvo) {
      throw new BadRequestException(
        `Impedimento Fiscal: No es posible emitir el Certificado de Paz y Salvo. El funcionario tiene ${estado.totalBienesPendientes} bien(es) público(s) pendiente(s) a su cargo.`,
      );
    }

    const emisor = await this.prisma.usuario.findUnique({
      where: { id: emisorId },
    });
    if (!emisor) {
      throw new NotFoundException('Usuario emisor no encontrado.');
    }

    // 2. Consecutivo y fecha
    const numeroCertificado = await this.generateNextCertificadoNumber();
    const fechaEmision = new Date();

    // 3. Hash SHA-256 determinista
    const payloadIntegridad = `${numeroCertificado}|${fechaEmision.toISOString()}|${userId}|${emisorId}|PAZ_Y_SALVO_CULTURA`;
    const hashIntegridad = crypto.createHash('sha256').update(payloadIntegridad, 'utf8').digest('hex');

    // 4. URL de validación por QR
    const qrVerificationUrl = `http://localhost:4000/api/v1/paz-y-salvo/validar/${numeroCertificado}`;

    // 5. Renderizar PDF oficial
    const pdfBuffer = await this.pazYSalvoPdfService.generateCertificadoPdf({
      numeroCertificado,
      fechaEmision,
      usuarioNombre: estado.usuario.nombreCompleto,
      usuarioDocumento: estado.usuario.numeroDocumento,
      usuarioCargo: estado.usuario.cargo,
      usuarioDependencia: estado.usuario.dependencia,
      emisorNombre: emisor.nombreCompleto,
      emisorDocumento: emisor.numeroDocumento,
      emisorCargo: emisor.cargo || 'Almacenista General',
      hashIntegridad,
      qrVerificationUrl,
    });

    // 6. Subir PDF a MinIO S3
    const uploadResult = await this.storageService.uploadBuffer(
      pdfBuffer,
      `${numeroCertificado}.pdf`,
      'application/pdf',
      'paz-y-salvo',
    );

    // 7. Registrar evento en audit_logs de forma explícita
    await this.prisma.auditLog.create({
      data: {
        tablaAfectada: 'paz_y_salvo',
        registroId: userId,
        accion: 'INSERT',
        usuarioId: emisorId,
        datosNuevos: {
          numeroCertificado,
          funcionarioId: userId,
          funcionarioNombre: estado.usuario.nombreCompleto,
          funcionarioDoc: estado.usuario.numeroDocumento,
          hashIntegridad,
          pdfUrl: uploadResult.url,
          fechaEmision: fechaEmision.toISOString(),
        },
      },
    });

    return {
      message: 'Certificado de Paz y Salvo expedido exitosamente.',
      numeroCertificado,
      funcionario: estado.usuario,
      hashIntegridad,
      pdfUrl: uploadResult.url,
      fechaEmision,
      qrVerificationUrl,
    };
  }

  /**
   * Verificación pública de autenticidad de un certificado emitido
   */
  async validarCertificado(codigo: string) {
    const certLog = await this.prisma.auditLog.findFirst({
      where: {
        tablaAfectada: 'paz_y_salvo',
        datosNuevos: {
          path: ['numeroCertificado'],
          equals: codigo,
        },
      },
    });

    if (!certLog || !certLog.datosNuevos) {
      throw new NotFoundException(
        `El certificado N° '${codigo}' no fue encontrado o no ha sido expedido por la Secretaría de Cultura.`,
      );
    }

    const data: any = certLog.datosNuevos;

    return {
      valido: true,
      mensaje: 'Certificado Oficial Auténtico y Válido',
      numeroCertificado: data.numeroCertificado,
      funcionarioNombre: data.funcionarioNombre,
      funcionarioDocumento: data.funcionarioDoc,
      fechaEmision: data.fechaEmision,
      hashIntegridad: data.hashIntegridad,
      pdfUrl: data.pdfUrl,
      entidadEmisora: 'Secretaría de Cultura - Alcaldía / Gobernación',
    };
  }
}
