import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { HashIntegrityService } from '../../movimientos/services/hash-integrity.service';
import { ActaPdfService } from '../../movimientos/services/acta-pdf.service';
import { MovimientosService } from '../../movimientos/services/movimientos.service';
import { StorageService } from '../../storage/storage.service';
import { SolicitarBajaDto } from '../dto/solicitar-baja.dto';
import { AprobarBajaDto } from '../dto/aprobar-baja.dto';
import { RechazarBajaDto } from '../dto/rechazar-baja.dto';
import { QueryBajasDto } from '../dto/query-bajas.dto';
import { EstadoFisico, EstadoOperativo, TipoArchivo, TipoMovimiento } from '@prisma/client';

@Injectable()
export class BajasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly hashIntegrityService: HashIntegrityService,
    private readonly actaPdfService: ActaPdfService,
    private readonly movimientosService: MovimientosService,
    private readonly storageService: StorageService,
  ) {}

  /**
   * Registro de la solicitud formal de baja con concepto pericial
   */
  async solicitarBaja(dto: SolicitarBajaDto, usuarioId: string) {
    const bien = await this.prisma.bien.findUnique({
      where: { id: dto.bienId },
      include: {
        sedeActual: true,
        categoria: true,
      },
    });

    if (!bien) {
      throw new NotFoundException('El bien especificado no existe.');
    }

    if (bien.estadoOperativo === EstadoOperativo.DADO_DE_BAJA) {
      throw new BadRequestException('El bien ya se encuentra en estado DADO_DE_BAJA.');
    }

    if (bien.estadoOperativo === EstadoOperativo.EN_PROCESO_BAJA) {
      throw new BadRequestException('El bien ya tiene una solicitud de baja en trámite.');
    }

    if (bien.estadoOperativo === EstadoOperativo.EN_PRESTAMO) {
      throw new BadRequestException(
        'El bien se encuentra actualmente en préstamo. Debe registrarse su retorno antes de tramitar la baja.',
      );
    }

    // Actualizar estado a EN_PROCESO_BAJA y registrar concepto pericial si existe
    const updatedBien = await this.prisma.$transaction(async (tx) => {
      if (dto.soporteDocumentoUrl) {
        await tx.bienArchivo.create({
          data: {
            bienId: bien.id,
            tipoArchivo: TipoArchivo.CONCEPTO_TECNICO,
            nombreOriginal: `Concepto-Baja-${bien.placaInventario}.pdf`,
            mimeType: 'application/pdf',
            tamanioBytes: BigInt(0),
            urlStorage: dto.soporteDocumentoUrl,
            subidoPor: usuarioId,
          },
        });
      }

      return tx.bien.update({
        where: { id: bien.id },
        data: {
          estadoOperativo: EstadoOperativo.EN_PROCESO_BAJA,
          descripcion: dto.conceptoTecnicoTexto
            ? `${bien.descripcion || ''}\n[Solicitud Baja]: ${dto.motivo} - Concepto: ${dto.conceptoTecnicoTexto}`.trim()
            : bien.descripcion,
        },
        include: {
          sedeActual: true,
          categoria: true,
          cuentadanteActual: true,
        },
      });
    });

    return {
      message: 'Solicitud de baja registrada exitosamente. Pendiente de aprobación por Comité.',
      bien: updatedBien,
    };
  }

  /**
   * Aprobación formal de baja por el Comité: emisión de Acta Oficial con SHA-256 y bloqueo definitivo
   */
  async aprobarBaja(bienId: string, dto: AprobarBajaDto, usuarioId: string) {
    const bien = await this.prisma.bien.findUnique({
      where: { id: bienId },
      include: {
        sedeActual: true,
        categoria: true,
        cuentadanteActual: true,
      },
    });

    if (!bien) {
      throw new NotFoundException('El activo especificado no existe.');
    }

    if (bien.estadoOperativo === EstadoOperativo.DADO_DE_BAJA) {
      throw new BadRequestException('El activo ya se encuentra DADO_DE_BAJA.');
    }

    const usuarioEntrega = await this.prisma.usuario.findUnique({
      where: { id: usuarioId },
    });
    if (!usuarioEntrega) {
      throw new NotFoundException('Usuario aprobador no encontrado.');
    }

    // 1. Generar consecutivo oficial de baja
    const numeroActa = await this.movimientosService.generateNextNumeroActa('BAJA');
    const fechaActual = new Date();

    // 2. Calcular hash SHA-256 de autenticidad
    const hashIntegridad = this.hashIntegrityService.calculateHash({
      numeroActa,
      createdAt: fechaActual,
      usuarioEntregaId: usuarioId,
      receptorIdOrDocumento: dto.numeroActaComite,
      placasBienes: [bien.placaInventario],
    });

    // 3. Generar PDF oficial de baja
    const pdfBuffer = await this.actaPdfService.generateActaPdf({
      numeroActa,
      tipoMovimiento: 'BAJA DEFINITIVA',
      createdAt: fechaActual,
      sedeOrigenNombre: bien.sedeActual.nombre,
      usuarioEntregaNombre: usuarioEntrega.nombreCompleto,
      usuarioEntregaDoc: usuarioEntrega.numeroDocumento,
      usuarioEntregaCargo: usuarioEntrega.cargo || 'Almacenista General',
      externoNombre: `Comité de Bajas (${dto.numeroActaComite})`,
      externoDoc: dto.miembrosComite.join('; '),
      eventoMotivo: `Disposición Final: ${dto.disposicionFinal}. Justificación: ${dto.observaciones || 'Aprobada por Comité'}`,
      observaciones: `Acta Comité: ${dto.numeroActaComite} de fecha ${dto.fechaComite}. Miembros: ${dto.miembrosComite.join(', ')}`,
      hashIntegridad,
      bienes: [
        {
          placaInventario: bien.placaInventario,
          serialFabricante: bien.serialFabricante,
          nombre: bien.nombre,
          marca: bien.marca,
          modelo: bien.modelo,
          estadoFisico: EstadoFisico.INSERVIBLE,
        },
      ],
    });

    // 4. Subir PDF a MinIO S3
    const uploadResult = await this.storageService.uploadBuffer(
      pdfBuffer,
      `${numeroActa}.pdf`,
      'application/pdf',
      'actas-bajas',
    );

    // 5. Transacción atómica: Actualizar bien a DADO_DE_BAJA y registrar Movimiento
    const resultado = await this.prisma.$transaction(async (tx) => {
      // Registrar movimiento de baja
      const movimiento = await tx.movimiento.create({
        data: {
          numeroActa,
          tipoMovimiento: TipoMovimiento.BAJA,
          sedeOrigenId: bien.sedeActualId,
          usuarioEntregaId: usuarioId,
          externoNombre: `Comité de Bajas (${dto.numeroActaComite})`,
          externoDocumento: dto.numeroActaComite,
          eventoMotivo: `Disposición: ${dto.disposicionFinal}`,
          observaciones: `Acta Comité: ${dto.numeroActaComite}. Disposición: ${dto.disposicionFinal}. Miembros: ${dto.miembrosComite.join(', ')}`,
          actaPdfUrl: uploadResult.url,
          firmadoDigitalmente: true,
          hashIntegridad,
        },
      });

      // Registrar detalle
      await tx.movimientoDetalle.create({
        data: {
          movimientoId: movimiento.id,
          bienId: bien.id,
          cantidad: 1,
          estadoFisicoMomento: EstadoFisico.INSERVIBLE,
          observacionIndividual: `Baja formal autorizada por ${dto.numeroActaComite}. Disposición: ${dto.disposicionFinal}`,
        },
      });

      // Actualizar bien de forma irrevocable
      const bienActualizado = await tx.bien.update({
        where: { id: bien.id },
        data: {
          estadoOperativo: EstadoOperativo.DADO_DE_BAJA,
          cuentadanteActualId: null,
          estadoFisico: EstadoFisico.INSERVIBLE,
        },
        include: {
          sedeActual: true,
          categoria: true,
        },
      });

      return {
        movimiento,
        bien: bienActualizado,
      };
    });

    return {
      message: 'Baja del activo aprobada y formalizada exitosamente.',
      numeroActa: resultado.movimiento.numeroActa,
      hashIntegridad: resultado.movimiento.hashIntegridad,
      actaPdfUrl: resultado.movimiento.actaPdfUrl,
      bien: resultado.bien,
    };
  }

  /**
   * Rechazo de la solicitud de baja por parte del Comité
   */
  async rechazarBaja(bienId: string, dto: RechazarBajaDto, usuarioId: string) {
    const bien = await this.prisma.bien.findUnique({
      where: { id: bienId },
    });

    if (!bien) {
      throw new NotFoundException('El activo especificado no existe.');
    }

    if (bien.estadoOperativo !== EstadoOperativo.EN_PROCESO_BAJA) {
      throw new BadRequestException(
        `El bien no se encuentra en estado EN_PROCESO_BAJA (estado actual: ${bien.estadoOperativo}).`,
      );
    }

    const estadoDestino = dto.estadoDestino || EstadoOperativo.DISPONIBLE;

    const bienActualizado = await this.prisma.bien.update({
      where: { id: bienId },
      data: {
        estadoOperativo: estadoDestino,
        descripcion: `${bien.descripcion || ''}\n[Baja Rechazada]: ${dto.motivoRechazo}`.trim(),
      },
      include: {
        sedeActual: true,
        categoria: true,
        cuentadanteActual: true,
      },
    });

    return {
      message: `Solicitud de baja rechazada. El activo retornó a estado ${estadoDestino}.`,
      bien: bienActualizado,
    };
  }

  /**
   * Consulta de activos en trámite de baja
   */
  async getPendientes(query: QueryBajasDto) {
    const { page = 1, limit = 20, search, sedeId, categoriaId } = query;
    const skip = (page - 1) * limit;

    const where: any = {
      estadoOperativo: EstadoOperativo.EN_PROCESO_BAJA,
    };

    if (search) {
      where.OR = [
        { placaInventario: { contains: search, mode: 'insensitive' } },
        { nombre: { contains: search, mode: 'insensitive' } },
        { serialFabricante: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (sedeId) where.sedeActualId = sedeId;
    if (categoriaId) where.categoriaId = categoriaId;

    const [total, bienes] = await Promise.all([
      this.prisma.bien.count({ where }),
      this.prisma.bien.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          sedeActual: true,
          categoria: true,
          cuentadanteActual: true,
          archivos: {
            where: { tipoArchivo: TipoArchivo.CONCEPTO_TECNICO },
          },
        },
      }),
    ]);

    return {
      data: bienes,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Consulta del histórico de activos dados de baja
   */
  async getHistorico(query: QueryBajasDto) {
    const { page = 1, limit = 20, search, sedeId, categoriaId } = query;
    const skip = (page - 1) * limit;

    const where: any = {
      estadoOperativo: EstadoOperativo.DADO_DE_BAJA,
    };

    if (search) {
      where.OR = [
        { placaInventario: { contains: search, mode: 'insensitive' } },
        { nombre: { contains: search, mode: 'insensitive' } },
        { serialFabricante: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (sedeId) where.sedeActualId = sedeId;
    if (categoriaId) where.categoriaId = categoriaId;

    const [total, bienes] = await Promise.all([
      this.prisma.bien.count({ where }),
      this.prisma.bien.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          sedeActual: true,
          categoria: true,
          detallesMovimiento: {
            where: {
              movimiento: { tipoMovimiento: TipoMovimiento.BAJA },
            },
            include: {
              movimiento: true,
            },
            take: 1,
          },
        },
      }),
    ]);

    return {
      data: bienes,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
