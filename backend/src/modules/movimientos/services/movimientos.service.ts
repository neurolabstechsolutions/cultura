import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { HashIntegrityService } from './hash-integrity.service';
import { ActaPdfService } from './acta-pdf.service';
import { StorageService } from '../../storage/storage.service';
import { CreateTrasladoDto } from '../dto/create-traslado.dto';
import { CreatePrestamoDto } from '../dto/create-prestamo.dto';
import { RetornoPrestamoDto } from '../dto/retorno-prestamo.dto';
import { QueryMovimientosDto } from '../dto/query-movimientos.dto';
import { EstadoOperativo, TipoMovimiento } from '@prisma/client';

@Injectable()
export class MovimientosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly hashIntegrityService: HashIntegrityService,
    private readonly actaPdfService: ActaPdfService,
    private readonly storageService: StorageService,
  ) {}

  /**
   * Genera el siguiente consecutivo de acta institucional por tipología y año fiscal
   */
  async generateNextNumeroActa(tipo: 'TRAS' | 'ASIG' | 'PRES' | 'DEV' | 'BAJA'): Promise<string> {
    const currentYear = new Date().getFullYear();
    const prefix = `ACTA-${tipo}-${currentYear}-`;

    const latest = await this.prisma.movimiento.findFirst({
      where: {
        numeroActa: {
          startsWith: prefix,
        },
      },
      orderBy: {
        numeroActa: 'desc',
      },
      select: {
        numeroActa: true,
      },
    });

    let nextNum = 1;
    if (latest && latest.numeroActa) {
      const parts = latest.numeroActa.split('-');
      const lastDigits = parts[parts.length - 1];
      const parsed = parseInt(lastDigits, 10);
      if (!isNaN(parsed)) {
        nextNum = parsed + 1;
      }
    }

    const padded = String(nextNum).padStart(5, '0');
    return `${prefix}${padded}`;
  }

  /**
   * Registro transaccional de Asignación / Traslado masivo entre sedes con Acta y Hash SHA-256
   */
  async createTraslado(dto: CreateTrasladoDto, usuarioEntregaId: string) {
    // 1. Validar sede destino
    const sedeDestino = await this.prisma.sede.findUnique({
      where: { id: dto.sedeDestinoId },
    });
    if (!sedeDestino || !sedeDestino.isActive) {
      throw new NotFoundException('La sede de destino no existe o se encuentra inactiva.');
    }

    // 2. Validar usuario receptor si se suministró
    let usuarioRecibe: any = null;
    if (dto.usuarioRecibeId) {
      usuarioRecibe = await this.prisma.usuario.findUnique({
        where: { id: dto.usuarioRecibeId },
      });
      if (!usuarioRecibe || !usuarioRecibe.isActive) {
        throw new NotFoundException('El usuario receptor no existe o se encuentra inactivo.');
      }
    }

    const usuarioEntrega = await this.prisma.usuario.findUnique({
      where: { id: usuarioEntregaId },
    });
    if (!usuarioEntrega) {
      throw new NotFoundException('Usuario de entrega no encontrado.');
    }

    // 3. Validar bienes involucrados
    const bienes = await this.prisma.bien.findMany({
      where: {
        id: { in: dto.bienesIds },
      },
      include: {
        sedeActual: true,
      },
    });

    if (bienes.length !== dto.bienesIds.length) {
      throw new BadRequestException('Uno o más bienes seleccionados no fueron encontrados.');
    }

    // Comprobar que ningún bien esté en estado no trasladable
    for (const b of bienes) {
      if (
        b.estadoOperativo === EstadoOperativo.DADO_DE_BAJA ||
        b.estadoOperativo === EstadoOperativo.EN_PRESTAMO ||
        b.estadoOperativo === EstadoOperativo.PERDIDO_HURTADO
      ) {
        throw new BadRequestException(
          `El bien '${b.nombre}' (${b.placaInventario}) no puede trasladarse: su estado actual es ${b.estadoOperativo}.`,
        );
      }
    }

    // Tomar sede origen del primer activo
    const sedeOrigenId = bienes[0].sedeActualId;
    const tipoMov = dto.usuarioRecibeId ? TipoMovimiento.ASIGNACION : TipoMovimiento.TRASLADO;
    const prefijoTipo = dto.usuarioRecibeId ? 'ASIG' : 'TRAS';

    // 4. Consecutivo y Hash
    const numeroActa = await this.generateNextNumeroActa(prefijoTipo);
    const now = new Date();
    const placas = bienes.map((b) => b.placaInventario);

    const hashIntegridad = this.hashIntegrityService.calculateHash({
      numeroActa,
      createdAt: now,
      usuarioEntregaId,
      receptorIdOrDocumento: usuarioRecibe?.numeroDocumento || 'BODEGA',
      placasBienes: placas,
    });

    // 5. Transacción atómica
    const movimiento = await this.prisma.$transaction(async (tx) => {
      // a. Crear movimiento
      const mov = await tx.movimiento.create({
        data: {
          numeroActa,
          tipoMovimiento: tipoMov,
          sedeOrigenId,
          sedeDestinoId: dto.sedeDestinoId,
          usuarioEntregaId,
          usuarioRecibeId: dto.usuarioRecibeId || null,
          eventoMotivo: dto.motivo || null,
          observaciones: dto.observaciones || null,
          hashIntegridad,
          createdAt: now,
        },
      });

      // b. Crear detalles por cada bien
      for (const b of bienes) {
        await tx.movimientoDetalle.create({
          data: {
            movimientoId: mov.id,
            bienId: b.id,
            cantidad: 1,
            estadoFisicoMomento: b.estadoFisico,
          },
        });
      }

      // c. Actualizar bienes a la nueva sede y cuentadante
      await tx.bien.updateMany({
        where: { id: { in: dto.bienesIds } },
        data: {
          sedeActualId: dto.sedeDestinoId,
          cuentadanteActualId: dto.usuarioRecibeId || null,
          estadoOperativo: EstadoOperativo.ASIGNADO,
        },
      });

      return mov;
    });

    // 6. Generar Acta PDF y subir a MinIO
    try {
      const pdfBuffer = await this.actaPdfService.generateActaPdf({
        numeroActa,
        tipoMovimiento: tipoMov,
        createdAt: now,
        sedeOrigenNombre: bienes[0].sedeActual?.nombre,
        sedeDestinoNombre: sedeDestino.nombre,
        usuarioEntregaNombre: usuarioEntrega.nombreCompleto,
        usuarioEntregaDoc: usuarioEntrega.numeroDocumento,
        usuarioEntregaCargo: usuarioEntrega.cargo,
        usuarioRecibeNombre: usuarioRecibe?.nombreCompleto,
        usuarioRecibeDoc: usuarioRecibe?.numeroDocumento,
        usuarioRecibeCargo: usuarioRecibe?.cargo,
        eventoMotivo: dto.motivo,
        observaciones: dto.observaciones,
        hashIntegridad,
        bienes: bienes.map((b) => ({
          placaInventario: b.placaInventario,
          serialFabricante: b.serialFabricante,
          nombre: b.nombre,
          marca: b.marca,
          modelo: b.modelo,
          estadoFisico: b.estadoFisico,
        })),
      });

      const { url } = await this.storageService.uploadBuffer(
        pdfBuffer,
        `${numeroActa}.pdf`,
        'application/pdf',
        'actas',
      );

      await this.prisma.movimiento.update({
        where: { id: movimiento.id },
        data: { actaPdfUrl: url },
      });

      movimiento.actaPdfUrl = url;
    } catch {
      // Se preserva el movimiento aun si falla la carga en S3
    }

    return movimiento;
  }

  /**
   * Registro de Préstamo Temporal a terceros para eventos culturales
   */
  async createPrestamo(dto: CreatePrestamoDto, usuarioEntregaId: string) {
    const usuarioEntrega = await this.prisma.usuario.findUnique({
      where: { id: usuarioEntregaId },
    });
    if (!usuarioEntrega) {
      throw new NotFoundException('Usuario de entrega no encontrado.');
    }

    // Validar bienes
    const bienes = await this.prisma.bien.findMany({
      where: { id: { in: dto.bienesIds } },
      include: { sedeActual: true },
    });

    if (bienes.length !== dto.bienesIds.length) {
      throw new BadRequestException('Uno o más bienes seleccionados no existen.');
    }

    for (const b of bienes) {
      if (b.estadoOperativo !== EstadoOperativo.DISPONIBLE) {
        throw new BadRequestException(
          `El bien '${b.nombre}' (${b.placaInventario}) no está DISPONIBLE para préstamo (Estado actual: ${b.estadoOperativo}).`,
        );
      }
    }

    const numeroActa = await this.generateNextNumeroActa('PRES');
    const now = new Date();
    const placas = bienes.map((b) => b.placaInventario);
    const fechaLimite = new Date(dto.fechaLimiteDevolucion);

    const hashIntegridad = this.hashIntegrityService.calculateHash({
      numeroActa,
      createdAt: now,
      usuarioEntregaId,
      receptorIdOrDocumento: dto.externoDocumento,
      placasBienes: placas,
    });

    const movimiento = await this.prisma.$transaction(async (tx) => {
      const mov = await tx.movimiento.create({
        data: {
          numeroActa,
          tipoMovimiento: TipoMovimiento.PRESTAMO,
          sedeOrigenId: bienes[0].sedeActualId,
          usuarioEntregaId,
          externoNombre: dto.externoNombre.trim(),
          externoDocumento: dto.externoDocumento.trim(),
          externoTelefono: dto.externoTelefono || null,
          eventoMotivo: dto.eventoMotivo.trim(),
          fechaLimiteDevolucion: fechaLimite,
          observaciones: dto.observaciones || null,
          hashIntegridad,
          createdAt: now,
        },
      });

      for (const b of bienes) {
        await tx.movimientoDetalle.create({
          data: {
            movimientoId: mov.id,
            bienId: b.id,
            cantidad: 1,
            estadoFisicoMomento: b.estadoFisico,
          },
        });
      }

      await tx.bien.updateMany({
        where: { id: { in: dto.bienesIds } },
        data: {
          estadoOperativo: EstadoOperativo.EN_PRESTAMO,
        },
      });

      return mov;
    });

    // Generar PDF del Acta de Préstamo
    try {
      const pdfBuffer = await this.actaPdfService.generateActaPdf({
        numeroActa,
        tipoMovimiento: 'PRÉSTAMO TEMPORAL',
        createdAt: now,
        sedeOrigenNombre: bienes[0].sedeActual?.nombre,
        usuarioEntregaNombre: usuarioEntrega.nombreCompleto,
        usuarioEntregaDoc: usuarioEntrega.numeroDocumento,
        usuarioEntregaCargo: usuarioEntrega.cargo,
        externoNombre: dto.externoNombre,
        externoDoc: dto.externoDocumento,
        eventoMotivo: dto.eventoMotivo,
        fechaLimiteDevolucion: fechaLimite,
        observaciones: dto.observaciones,
        hashIntegridad,
        bienes: bienes.map((b) => ({
          placaInventario: b.placaInventario,
          serialFabricante: b.serialFabricante,
          nombre: b.nombre,
          marca: b.marca,
          modelo: b.modelo,
          estadoFisico: b.estadoFisico,
        })),
      });

      const { url } = await this.storageService.uploadBuffer(
        pdfBuffer,
        `${numeroActa}.pdf`,
        'application/pdf',
        'actas',
      );

      await this.prisma.movimiento.update({
        where: { id: movimiento.id },
        data: { actaPdfUrl: url },
      });

      movimiento.actaPdfUrl = url;
    } catch {}

    return movimiento;
  }

  /**
   * Registro de retorno e inspección física de bienes prestados
   */
  async retornoPrestamo(movimientoId: string, dto: RetornoPrestamoDto, usuarioRecibeId: string) {
    const prestamo = await this.prisma.movimiento.findUnique({
      where: { id: movimientoId },
      include: {
        detalles: {
          include: { bien: true },
        },
        sedeOrigen: true,
      },
    });

    if (!prestamo) {
      throw new NotFoundException('El préstamo especificado no existe.');
    }
    if (prestamo.tipoMovimiento !== TipoMovimiento.PRESTAMO) {
      throw new BadRequestException('El movimiento seleccionado no es un préstamo.');
    }
    if (prestamo.fechaDevolucionReal) {
      throw new BadRequestException('Este préstamo ya fue devuelto anteriormente.');
    }

    const usuarioRecibe = await this.prisma.usuario.findUnique({
      where: { id: usuarioRecibeId },
    });

    const now = new Date();
    const numeroActaDev = await this.generateNextNumeroActa('DEV');
    const placas = prestamo.detalles.map((d) => d.bien.placaInventario);

    const hashIntegridad = this.hashIntegrityService.calculateHash({
      numeroActa: numeroActaDev,
      createdAt: now,
      usuarioEntregaId: prestamo.usuarioEntregaId,
      receptorIdOrDocumento: prestamo.externoDocumento,
      placasBienes: placas,
    });

    // Transacción de reintegro
    const actaDevolucion = await this.prisma.$transaction(async (tx) => {
      // 1. Cerrar préstamo original
      await tx.movimiento.update({
        where: { id: movimientoId },
        data: { fechaDevolucionReal: now },
      });

      // 2. Crear acta de devolución
      const dev = await tx.movimiento.create({
        data: {
          numeroActa: numeroActaDev,
          tipoMovimiento: TipoMovimiento.DEVOLUCION_PRESTAMO,
          sedeOrigenId: prestamo.sedeOrigenId,
          sedeDestinoId: prestamo.sedeOrigenId,
          usuarioEntregaId: usuarioRecibeId,
          externoNombre: prestamo.externoNombre,
          externoDocumento: prestamo.externoDocumento,
          eventoMotivo: `Reintegro de préstamo ${prestamo.numeroActa}`,
          observaciones: dto.observaciones || null,
          hashIntegridad,
          createdAt: now,
        },
      });

      // 3. Actualizar bienes con el nuevo estado físico inspeccionado
      for (const item of dto.items) {
        await tx.bien.update({
          where: { id: item.bienId },
          data: {
            estadoOperativo: EstadoOperativo.DISPONIBLE,
            estadoFisico: item.estadoFisico,
          },
        });

        await tx.movimientoDetalle.create({
          data: {
            movimientoId: dev.id,
            bienId: item.bienId,
            cantidad: 1,
            estadoFisicoMomento: item.estadoFisico,
            observacionIndividual: item.observacionIndividual || null,
          },
        });
      }

      return dev;
    });

    return actaDevolucion;
  }

  /**
   * Consulta del semáforo de préstamos culturales (Verde / Amarillo / Rojo)
   */
  async getSemaforoPrestamos() {
    const prestamosActivos = await this.prisma.movimiento.findMany({
      where: {
        tipoMovimiento: TipoMovimiento.PRESTAMO,
        fechaDevolucionReal: null,
      },
      include: {
        detalles: {
          include: {
            bien: {
              select: {
                id: true,
                placaInventario: true,
                nombre: true,
                marca: true,
              },
            },
          },
        },
        usuarioEntrega: {
          select: {
            nombreCompleto: true,
            email: true,
          },
        },
      },
      orderBy: {
        fechaLimiteDevolucion: 'asc',
      },
    });

    const now = new Date();
    const veinticuatroHoras = 24 * 60 * 60 * 1000;

    const categorizados = prestamosActivos.map((p) => {
      const fechaLimite = p.fechaLimiteDevolucion ? new Date(p.fechaLimiteDevolucion) : now;
      const diffMs = fechaLimite.getTime() - now.getTime();

      let semaforo: 'VERDE' | 'AMARILLO' | 'ROJO' = 'VERDE';
      let diasRestantes = Math.round(diffMs / (1000 * 60 * 60 * 24));

      if (diffMs < 0) {
        semaforo = 'ROJO'; // Vencido
      } else if (diffMs <= veinticuatroHoras) {
        semaforo = 'AMARILLO'; // Por vencer en 24h
      } else {
        semaforo = 'VERDE'; // En plazo
      }

      return {
        ...p,
        semaforo,
        diasRestantes,
      };
    });

    const resumen = {
      totalActivos: categorizados.length,
      verde: categorizados.filter((p) => p.semaforo === 'VERDE').length,
      amarillo: categorizados.filter((p) => p.semaforo === 'AMARILLO').length,
      rojo: categorizados.filter((p) => p.semaforo === 'ROJO').length,
    };

    return {
      resumen,
      prestamos: categorizados,
    };
  }

  /**
   * Listado paginado de movimientos con filtros
   */
  async findAll(query: QueryMovimientosDto) {
    const { page = 1, limit = 20, tipoMovimiento, search, sedeId } = query;
    const skip = (page - 1) * limit;
    const where: any = {};

    if (tipoMovimiento) where.tipoMovimiento = tipoMovimiento;
    if (sedeId) {
      where.OR = [{ sedeOrigenId: sedeId }, { sedeDestinoId: sedeId }];
    }
    if (search) {
      where.OR = [
        { numeroActa: { contains: search, mode: 'insensitive' } },
        { externoNombre: { contains: search, mode: 'insensitive' } },
        { eventoMotivo: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [total, data] = await Promise.all([
      this.prisma.movimiento.count({ where }),
      this.prisma.movimiento.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          sedeOrigen: true,
          sedeDestino: true,
          usuarioEntrega: {
            select: { nombreCompleto: true, email: true },
          },
          usuarioRecibe: {
            select: { nombreCompleto: true, email: true },
          },
          _count: {
            select: { detalles: true },
          },
        },
      }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Detalle completo de un movimiento por UUID
   */
  async findOne(id: string) {
    const mov = await this.prisma.movimiento.findUnique({
      where: { id },
      include: {
        sedeOrigen: true,
        sedeDestino: true,
        usuarioEntrega: true,
        usuarioRecibe: true,
        detalles: {
          include: {
            bien: {
              include: {
                categoria: true,
              },
            },
          },
        },
      },
    });

    if (!mov) {
      throw new NotFoundException('El movimiento solicitado no existe.');
    }

    return mov;
  }

  /**
   * Generación y retorno del Buffer PDF del acta oficial para streaming
   */
  async getActaPdf(id: string): Promise<Buffer> {
    const mov = await this.findOne(id);

    return this.actaPdfService.generateActaPdf({
      numeroActa: mov.numeroActa,
      tipoMovimiento: mov.tipoMovimiento,
      createdAt: mov.createdAt,
      sedeOrigenNombre: mov.sedeOrigen?.nombre,
      sedeDestinoNombre: mov.sedeDestino?.nombre,
      usuarioEntregaNombre: mov.usuarioEntrega.nombreCompleto,
      usuarioEntregaDoc: mov.usuarioEntrega.numeroDocumento,
      usuarioEntregaCargo: mov.usuarioEntrega.cargo,
      usuarioRecibeNombre: mov.usuarioRecibe?.nombreCompleto,
      usuarioRecibeDoc: mov.usuarioRecibe?.numeroDocumento,
      usuarioRecibeCargo: mov.usuarioRecibe?.cargo,
      externoNombre: mov.externoNombre,
      externoDoc: mov.externoDocumento,
      eventoMotivo: mov.eventoMotivo,
      fechaLimiteDevolucion: mov.fechaLimiteDevolucion,
      observaciones: mov.observaciones,
      hashIntegridad: mov.hashIntegridad,
      bienes: mov.detalles.map((d) => ({
        placaInventario: d.bien.placaInventario,
        serialFabricante: d.bien.serialFabricante,
        nombre: d.bien.nombre,
        marca: d.bien.marca,
        modelo: d.bien.modelo,
        estadoFisico: d.estadoFisicoMomento,
      })),
    });
  }

  /**
   * Firma digital o aceptación de acta
   */
  async firmarActa(id: string) {
    await this.findOne(id);
    return this.prisma.movimiento.update({
      where: { id },
      data: { firmadoDigitalmente: true },
    });
  }
}
