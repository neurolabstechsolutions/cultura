import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { PlacaGeneratorService } from './placa-generator.service';
import { QrLabelService } from './qr-label.service';
import { StorageService } from '../../storage/storage.service';
import { CreateBienDto } from '../dto/create-bien.dto';
import { UpdateBienDto } from '../dto/update-bien.dto';
import { QueryBienesDto } from '../dto/query-bienes.dto';
import { EstadoOperativo, TipoArchivo, TipoBien } from '@prisma/client';

@Injectable()
export class BienesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly placaGeneratorService: PlacaGeneratorService,
    private readonly qrLabelService: QrLabelService,
    private readonly storageService: StorageService,
  ) {}

  /**
   * Registro individual de activo con generación automática de placa y enlace QR
   */
  async create(createBienDto: CreateBienDto) {
    // 1. Validar existencia de categoría
    const categoria = await this.prisma.categoria.findUnique({
      where: { id: createBienDto.categoriaId },
    });
    if (!categoria || !categoria.isActive) {
      throw new NotFoundException('La categoría especificada no existe o se encuentra inactiva.');
    }

    // 2. Validar existencia de sede
    const sede = await this.prisma.sede.findUnique({
      where: { id: createBienDto.sedeActualId },
    });
    if (!sede || !sede.isActive) {
      throw new NotFoundException('La sede especificada no existe o se encuentra inactiva.');
    }

    // 3. Validar cuentadante si se suministró
    if (createBienDto.cuentadanteActualId) {
      const cuentadante = await this.prisma.usuario.findUnique({
        where: { id: createBienDto.cuentadanteActualId },
      });
      if (!cuentadante || !cuentadante.isActive) {
        throw new NotFoundException('El cuentadante especificado no existe o se encuentra inactivo.');
      }
    }

    // 4. Si la categoría es de tipo CULTURAL, la ficha cultural es obligatoria o recomendada
    if (categoria.tipoBien === TipoBien.CULTURAL && !createBienDto.fichaCultural) {
      throw new BadRequestException(
        'Los bienes de categoría CULTURAL requieren diligenciar la ficha técnica patrimonial (autor, técnica, etc.).',
      );
    }

    // 5. Generar placa institucional única
    const placaInventario = await this.placaGeneratorService.generateNextPlaca();

    // 6. Determinar estado operativo inicial
    let estadoOperativo = createBienDto.estadoOperativo || EstadoOperativo.DISPONIBLE;
    if (createBienDto.cuentadanteActualId && estadoOperativo === EstadoOperativo.DISPONIBLE) {
      estadoOperativo = EstadoOperativo.ASIGNADO;
    }

    // 7. Insertar en base de datos
    const bien = await this.prisma.bien.create({
      data: {
        placaInventario,
        serialFabricante: createBienDto.serialFabricante || null,
        nombre: createBienDto.nombre.trim(),
        descripcion: createBienDto.descripcion || null,
        marca: createBienDto.marca || null,
        modelo: createBienDto.modelo || null,
        categoriaId: createBienDto.categoriaId,
        sedeActualId: createBienDto.sedeActualId,
        cuentadanteActualId: createBienDto.cuentadanteActualId || null,
        estadoFisico: createBienDto.estadoFisico,
        estadoOperativo,
        valorAdquisicion: createBienDto.valorAdquisicion ?? 0,
        valorResidual: createBienDto.valorResidual ?? 0,
        fechaAdquisicion: new Date(createBienDto.fechaAdquisicion),
        numeroFacturaContrato: createBienDto.numeroFacturaContrato || null,
        proveedorNombre: createBienDto.proveedorNombre || null,
        fichaCultural: createBienDto.fichaCultural ? (createBienDto.fichaCultural as any) : undefined,
        cantidadStock: createBienDto.cantidadStock ?? 1,
        qrCodeUrl: `/consultar/${placaInventario}`,
      },
      include: {
        categoria: true,
        sedeActual: true,
        cuentadanteActual: {
          select: {
            id: true,
            nombreCompleto: true,
            numeroDocumento: true,
            email: true,
          },
        },
      },
    });

    return bien;
  }

  /**
   * Listado paginado de bienes con filtros avanzados
   */
  async findAll(query: QueryBienesDto) {
    const {
      page = 1,
      limit = 20,
      search,
      sedeId,
      categoriaId,
      cuentadanteId,
      tipoBien,
      estadoFisico,
      estadoOperativo,
    } = query;

    const skip = (page - 1) * limit;
    const where: any = {};

    if (search) {
      where.OR = [
        { placaInventario: { contains: search, mode: 'insensitive' } },
        { serialFabricante: { contains: search, mode: 'insensitive' } },
        { nombre: { contains: search, mode: 'insensitive' } },
        { marca: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (sedeId) where.sedeActualId = sedeId;
    if (categoriaId) where.categoriaId = categoriaId;
    if (cuentadanteId) where.cuentadanteActualId = cuentadanteId;
    if (estadoFisico) where.estadoFisico = estadoFisico;
    if (estadoOperativo) where.estadoOperativo = estadoOperativo;
    if (tipoBien) where.categoria = { tipoBien };

    const [total, bienes] = await Promise.all([
      this.prisma.bien.count({ where }),
      this.prisma.bien.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          categoria: true,
          sedeActual: true,
          cuentadanteActual: {
            select: {
              id: true,
              nombreCompleto: true,
              numeroDocumento: true,
              email: true,
            },
          },
          _count: {
            select: { archivos: true },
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
   * Consulta de bienes a cargo del cuentadante autenticado
   */
  async findMisBienes(userId: string, page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;
    const where = {
      cuentadanteActualId: userId,
    };

    const [total, bienes] = await Promise.all([
      this.prisma.bien.count({ where }),
      this.prisma.bien.findMany({
        where,
        skip,
        take: limit,
        orderBy: { nombre: 'asc' },
        include: {
          categoria: true,
          sedeActual: true,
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
   * Detalle completo de un activo por UUID
   */
  async findOne(id: string) {
    const bien = await this.prisma.bien.findUnique({
      where: { id },
      include: {
        categoria: true,
        sedeActual: true,
        cuentadanteActual: {
          select: {
            id: true,
            nombreCompleto: true,
            numeroDocumento: true,
            email: true,
            cargo: true,
            dependencia: true,
          },
        },
        archivos: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!bien) {
      throw new NotFoundException('El bien especificado no existe.');
    }

    return bien;
  }

  /**
   * Ficha pública ligera para consulta rápida al escanear el código QR con un teléfono
   */
  async findPublicInfo(idOrPlaca: string) {
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrPlaca);
    const bien = await this.prisma.bien.findFirst({
      where: isUuid ? { id: idOrPlaca } : { placaInventario: idOrPlaca },
      select: {
        id: true,
        placaInventario: true,
        nombre: true,
        marca: true,
        modelo: true,
        estadoFisico: true,
        estadoOperativo: true,
        sedeActual: {
          select: {
            nombre: true,
            direccion: true,
          },
        },
        categoria: {
          select: {
            nombre: true,
            tipoBien: true,
          },
        },
        fichaCultural: true,
        archivos: {
          where: { tipoArchivo: TipoArchivo.FOTO },
          select: {
            id: true,
            nombreOriginal: true,
            urlStorage: true,
          },
          take: 3,
        },
      },
    });

    if (!bien) {
      throw new NotFoundException('Activo no encontrado o no pertenece a la Secretaría.');
    }

    return {
      entidad: 'Secretaría de Cultura',
      bien,
      verificado: true,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Modificación de datos generales del activo
   */
  async update(id: string, updateBienDto: UpdateBienDto) {
    const bien = await this.findOne(id);

    if (bien.estadoOperativo === EstadoOperativo.DADO_DE_BAJA) {
      throw new BadRequestException(
        `El activo '${bien.placaInventario}' se encuentra DADO_DE_BAJA y está bloqueado permanentemente contra cualquier modificación operativa.`,
      );
    }

    const data: any = { ...updateBienDto };
    if (updateBienDto.fechaAdquisicion) {
      data.fechaAdquisicion = new Date(updateBienDto.fechaAdquisicion);
    }
    if (updateBienDto.fichaCultural) {
      data.fichaCultural = updateBienDto.fichaCultural as any;
    }

    return this.prisma.bien.update({
      where: { id },
      data,
      include: {
        categoria: true,
        sedeActual: true,
        cuentadanteActual: true,
      },
    });
  }

  /**
   * Borrado lógico del bien
   */
  async remove(id: string) {
    const bien = await this.findOne(id);
    if (bien.estadoOperativo === EstadoOperativo.DADO_DE_BAJA) {
      throw new BadRequestException(
        `El activo '${bien.placaInventario}' está en estado histórico DADO_DE_BAJA y debe preservarse inalterable para efectos de fiscalización.`,
      );
    }
    return this.prisma.bien.delete({
      where: { id },
    });
  }

  /**
   * Generación y transmisión de la etiqueta PDF térmica con código QR
   */
  async getEtiquetaPdf(id: string): Promise<Buffer> {
    const bien = await this.findOne(id);

    return this.qrLabelService.generateLabelPdf({
      id: bien.id,
      placaInventario: bien.placaInventario,
      nombre: bien.nombre,
      marca: bien.marca,
      sedeNombre: bien.sedeActual?.nombre,
    });
  }

  /**
   * Subida de archivo multimedia (Foto, Factura, etc.) a MinIO S3 y vinculación en BD
   */
  async uploadArchivo(
    bienId: string,
    file: Express.Multer.File,
    tipoArchivo: TipoArchivo,
    subidoPor: string,
  ) {
    await this.findOne(bienId);

    if (!file) {
      throw new BadRequestException('Debe adjuntar un archivo válido.');
    }

    // Subir a MinIO
    const { key, url } = await this.storageService.uploadBuffer(
      file.buffer,
      file.originalname,
      file.mimetype,
      `bienes/${bienId}`,
    );

    // Registrar en BD
    const archivo = await this.prisma.bienArchivo.create({
      data: {
        bienId,
        tipoArchivo,
        nombreOriginal: file.originalname,
        mimeType: file.mimetype,
        tamanioBytes: BigInt(file.size),
        urlStorage: url,
        subidoPor,
      },
    });

    return {
      ...archivo,
      tamanioBytes: archivo.tamanioBytes.toString(),
      storageKey: key,
    };
  }
}
