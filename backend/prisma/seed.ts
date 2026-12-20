import { PrismaClient, Rol, TipoBien } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando carga de datos semilla (Seed)...');

  // 1. Sedes Oficiales
  console.log('📌 Insertando Sedes...');
  const sedesData = [
    {
      nombre: 'Sede Central - Despacho de Cultura',
      codigo: 'SEDE-CENTRAL',
      direccion: 'Calle 20 # 14-10 Palacio de las Artes',
      telefono: '6067890001',
      responsableNombre: 'Secretario(a) de Despacho',
    },
    {
      nombre: 'Casa de la Cultura Norte',
      codigo: 'SEDE-CCNORTE',
      direccion: 'Carrera 8 # 32-15 Barrio El Recreo',
      telefono: '6067890002',
      responsableNombre: 'Coordinador Casa Norte',
    },
    {
      nombre: 'Teatro Municipal',
      codigo: 'SEDE-TEATRO',
      direccion: 'Plaza Mayor Bolivariana',
      telefono: '6067890003',
      responsableNombre: 'Director del Teatro Municipal',
    },
    {
      nombre: 'Biblioteca Pública Central',
      codigo: 'SEDE-BIBLIO',
      direccion: 'Avenida Los Estudiantes # 12-40',
      telefono: '6067890004',
      responsableNombre: 'Coordinador Red de Bibliotecas',
    },
    {
      nombre: 'Bodega Central de Almacén',
      codigo: 'SEDE-BODEGA',
      direccion: 'Zona Industrial Manzana B Lote 4',
      telefono: '6067890005',
      responsableNombre: 'Almacenista General',
    },
  ];

  for (const s of sedesData) {
    await prisma.sede.upsert({
      where: { codigo: s.codigo },
      update: {},
      create: s,
    });
  }

  // 2. Categorías de Bienes
  console.log('🏷️ Insertando Categorías...');
  const categoriasData = [
    {
      nombre: 'Instrumentos Musicales de Cuerda',
      descripcion: 'Guitarras, violines, violonchelos, tiples y bandolas',
      tipoBien: TipoBien.DEVOLUTIVO,
      vidaUtilMeses: 120,
      codigoContable: '167001',
    },
    {
      nombre: 'Instrumentos Musicales de Viento',
      descripcion: 'Trompetas, saxofones, clarinetes, flautas y tubas',
      tipoBien: TipoBien.DEVOLUTIVO,
      vidaUtilMeses: 120,
      codigoContable: '167002',
    },
    {
      nombre: 'Instrumentos Musicales de Percusión',
      descripcion: 'Baterías, timbales, congas, bombos y tambores',
      tipoBien: TipoBien.DEVOLUTIVO,
      vidaUtilMeses: 120,
      codigoContable: '167003',
    },
    {
      nombre: 'Equipos de Audio, Sonido y Grabación',
      descripcion: 'Consolas digitales, bafles, micrófonos e interfaces',
      tipoBien: TipoBien.DEVOLUTIVO,
      vidaUtilMeses: 60,
      codigoContable: '167004',
    },
    {
      nombre: 'Equipos de Iluminación y Teatro',
      descripcion: 'Focos pares, consolas DMX, cabezas móviles y reflectores',
      tipoBien: TipoBien.DEVOLUTIVO,
      vidaUtilMeses: 60,
      codigoContable: '167005',
    },
    {
      nombre: 'Mobiliario y Enseres de Salas Culturales',
      descripcion: 'Atriles, sillas apilables para auditorios y mesas',
      tipoBien: TipoBien.DEVOLUTIVO,
      vidaUtilMeses: 120,
      codigoContable: '166501',
    },
    {
      nombre: 'Insumos de Talleres Artísticos',
      descripcion: 'Pinturas acrílicas, óleos, lienzos y arcilla para modelar',
      tipoBien: TipoBien.CONSUMO,
      vidaUtilMeses: 0,
      codigoContable: '190501',
    },
    {
      nombre: 'Accesorios y Repuestos de Instrumentos',
      descripcion: 'Cuerdas, lengüetas, baquetas y cables de audio',
      tipoBien: TipoBien.CONSUMO,
      vidaUtilMeses: 0,
      codigoContable: '190502',
    },
    {
      nombre: 'Patrimonio Artístico - Pintura y Grabado',
      descripcion: 'Óleos, acuarelas, murales y serigrafías históricas',
      tipoBien: TipoBien.CULTURAL,
      vidaUtilMeses: 0,
      codigoContable: '168001',
    },
    {
      nombre: 'Patrimonio Artístico - Escultura y Talla',
      descripcion: 'Esculturas en bronce, madera, piedra y cerámica tradicional',
      tipoBien: TipoBien.CULTURAL,
      vidaUtilMeses: 0,
      codigoContable: '168002',
    },
    {
      nombre: 'Patrimonio Etnográfico y Vestuario Tradicional',
      descripcion: 'Trajes típicos tradicionales de danzas y trajes de gala',
      tipoBien: TipoBien.CULTURAL,
      vidaUtilMeses: 0,
      codigoContable: '168003',
    },
  ];

  for (const c of categoriasData) {
    const existing = await prisma.categoria.findFirst({ where: { nombre: c.nombre } });
    if (!existing) {
      await prisma.categoria.create({ data: c });
    }
  }

  // 3. Usuarios Base (1 por cada Rol)
  console.log('👤 Insertando Usuarios de los 4 Roles RBAC...');
  const salt = await bcrypt.genSalt(10);

  const usuariosData = [
    {
      numeroDocumento: '1000000001',
      nombreCompleto: 'Super Administrador TIC',
      email: 'admin@cultura.gov.co',
      passwordHash: await bcrypt.hash('AdminCultura2026!', salt),
      cargo: 'Líder de Sistemas y TIC',
      dependencia: 'Oficina de Tecnologías de la Información',
      rol: Rol.SUPER_ADMIN,
    },
    {
      numeroDocumento: '1000000002',
      nombreCompleto: 'Carlos Alberto Restrepo',
      email: 'almacen@cultura.gov.co',
      passwordHash: await bcrypt.hash('AlmacenCultura2026!', salt),
      cargo: 'Coordinador General de Almacén',
      dependencia: 'Dirección Administrativa y Financiera',
      rol: Rol.ALMACENISTA,
    },
    {
      numeroDocumento: '1000000003',
      nombreCompleto: 'Maestro Jorge Iván Gómez',
      email: 'docente@cultura.gov.co',
      passwordHash: await bcrypt.hash('DocenteCultura2026!', salt),
      cargo: 'Director de la Banda Sinfónica',
      dependencia: 'Escuela de Música Municipal',
      rol: Rol.CUENTADANTE,
    },
    {
      numeroDocumento: '1000000004',
      nombreCompleto: 'Dra. María Fernanda López',
      email: 'auditor@cultura.gov.co',
      passwordHash: await bcrypt.hash('AuditorCultura2026!', salt),
      cargo: 'Auditora de Control Interno',
      dependencia: 'Oficina de Control Interno y Fiscalización',
      rol: Rol.AUDITOR,
    },
  ];

  for (const u of usuariosData) {
    await prisma.usuario.upsert({
      where: { email: u.email },
      update: {},
      create: u,
    });
  }

  console.log('✅ Carga de datos semilla completada con éxito.');
}

main()
  .catch((e) => {
    console.error('❌ Error ejecutando seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
