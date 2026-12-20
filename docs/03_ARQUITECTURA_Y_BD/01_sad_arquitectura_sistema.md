# DOCUMENTO DE ARQUITECTURA DE SOFTWARE (SAD)
## Sistema de Gestión de Inventario - Secretaría de Cultura
**Estándar:** C4 Model & IEEE 1471 / ISO/IEC 42010  
**Versión:** 1.0  

---

## 1. VISIÓN GENERAL Y OBJETIVOS ARQUITECTÓNICOS

El **Sistema de Gestión de Inventario para la Secretaría de Cultura** está diseñado para operar bajo un modelo de arquitectura limpia (**Clean Architecture**) en capas desacopladas, asegurando alta disponibilidad, máxima seguridad en entornos gubernamentales, auditabilidad inmutable y adaptabilidad a infraestructura en la nube o servidores locales (on-premise).

### Metas Arquitectónicas Fundamentales
1. **Desacoplamiento Estricto:** La lógica de negocio reside en servicios puros independientes de la infraestructura HTTP o de base de datos.
2. **Inmutabilidad y Auditoría:** Todo cambio en los datos genera pistas de auditoría sin posibilidad de borrado destructivo (`DELETE`).
3. **Escalabilidad y Ligereza:** Frontend moderno renderizado del lado del servidor (SSR) para consultas rápidas en bodega con conectividad intermitente.
4. **Interoperabilidad:** Exposición de endpoints RESTful bajo el estándar OpenAPI 3.0 para consumo por otros sistemas del Estado (ERP Financiero, Gestión Documental).

---

## 2. STACK TECNOLÓGICO Y JUSTIFICACIÓN TÉCNICA

```
+---------------------------------------------------------------------------------------+
|                                    CAPA DE PRESENTACIÓN                               |
| Next.js 14+ (App Router) | TypeScript | Tailwind CSS | Shadcn/UI | TanStack Table v8  |
+---------------------------------------------------------------------------------------+
                                           |
                                [HTTPS / REST API + JWT]
                                           v
+---------------------------------------------------------------------------------------+
|                                  CAPA DE LÓGICA DE NEGOCIO                            |
| NestJS (Node.js) | TypeScript Estricto | Class-Validator | Swagger OpenAPI 3.0        |
+---------------------------------------------------------------------------------------+
        |                                       |                               |
  [ORM Prisma]                         [S3 Protocol SDK]              [PDF / QR Engine]
        v                                       v                               v
+--------------------+               +--------------------+           +-----------------+
|   PostgreSQL 16+   |               |   MinIO / AWS S3   |           | Puppeteer /     |
| (ACID / JSONB /    |               | (Fotos, Facturas,  |           | PDFKit + qrcode |
|   Triggers / UUID) |               |  Actas Digitales)  |           +-----------------+
+--------------------+               +--------------------+
```

### Componentes del Stack
- **Frontend:** **Next.js 14+ con App Router y TypeScript.** Proporciona renderizado híbrido (SSR para páginas públicas y optimización SEO, Client Components para paneles interactivos y escaneo de cámara QR). Se apoya en **Tailwind CSS** y **Shadcn/UI** para construir una interfaz limpia, accesible (WCAG 2.1 AA) y responsive.
- **Tablas Masivas:** **TanStack Table v8.** Permite paginación del lado del servidor, ordenamiento multicriterio y filtros dinámicos sobre miles de bienes sin degradar la memoria del navegador.
- **Backend:** **NestJS con TypeScript.** Framework modular empresarial que implementa inyección de dependencias, controladores tipados, validación automática mediante DTOs y generación nativa de documentación OpenAPI.
- **ORM:** **Prisma ORM.** Ofrece un esquema declarativo, migraciones controladas y tipado seguro de punta a punta entre la base de datos y la aplicación.
- **Base de Datos:** **PostgreSQL 16.** Motor relacional robusto con transacciones ACID completas, funciones criptográficas integradas (`gen_random_uuid`) y columnas **JSONB** indexadas con índices GIN para almacenar atributos específicos de patrimonio cultural y snapshots de auditoría.
- **Almacenamiento:** **MinIO (Protocolo compatible S3).** Servidor de almacenamiento de objetos de código abierto que se ejecuta en contenedor Docker local o puede conectarse directamente a AWS S3 o Cloudflare R2 sin cambiar una sola línea de código en la aplicación.
- **Motor de Actas PDF y QR:** **PDFKit / Puppeteer** junto a la librería `qrcode` para generar vectores e impresiones nítidas de actas oficiales con códigos hash SHA-256 embebidos.

---

## 3. DIAGRAMAS DE ARQUITECTURA (C4 MODEL)

### 3.1. Nivel 1: Diagrama de Contexto del Sistema

```mermaid
C4Context
    title Diagrama de Contexto del Sistema - Inventario Secretaría de Cultura
    
    Person(almacenista, "Almacenista", "Responsable operativo del ingreso, traslados, préstamos y bajas de activos.")
    Person(cuentadante, "Cuentadante", "Docente, director de casa de cultura o funcionario custodio de bienes.")
    Person(auditor, "Auditor / Control Interno", "Fiscalizador de movimientos, kardex y pistas de auditoría.")
    Person(ciudadano, "Inspector / Ciudadano", "Escanea etiquetas QR físicas en bienes culturales.")

    System(sistema_inventario, "Sistema de Gestión de Inventario", "Plataforma web centralizada para la administración física, jurídica y contable de los bienes culturales.")

    System_Ext(sistema_contable, "ERP Contable Municipal", "Sistema financiero para registro de depreciaciones consolidadas.")
    System_Ext(correo_smtp, "Servidor SMTP Institucional", "Envío de alertas de préstamos por vencer y notificaciones de actas.")

    Rel(almacenista, sistema_inventario, "Gestiona bienes, emite actas y autoriza préstamos vía Web/Móvil")
    Rel(cuentadante, sistema_inventario, "Consulta bienes a cargo y firma actas digitales")
    Rel(auditor, sistema_inventario, "Supervisa kardex, auditoría forense y paz y salvos")
    Rel(ciudadano, sistema_inventario, "Escanea código QR y consulta ficha básica del activo")

    Rel(sistema_inventario, sistema_contable, "Exporta reportes de inventario valorizado y depreciación")
    Rel(sistema_inventario, correo_smtp, "Dispara correos de alertas y confirmaciones")
```

### 3.2. Nivel 2: Diagrama de Contenedores

```mermaid
graph TD
    subgraph Browser ["Navegador Web / Dispositivo Móvil"]
        WebApp["Next.js App (SSR + React Components)"]
    end

    subgraph Backend_App ["Servidor de Aplicación (NestJS)"]
        API_REST["API RESTful (Controllers + Swagger)"]
        Services["Servicios de Negocio (Bienes, Movimientos, Préstamos)"]
        Audit_Log_Engine["Interceptor de Auditoría Global"]
        PDF_Service["Servicio de Generación PDF y QR"]
        Prisma_Client["Prisma ORM Client"]
    end

    subgraph Storage_Layer ["Capa de Persistencia"]
        DB[(PostgreSQL 16 Database)]
        S3[(MinIO Object Storage)]
    end

    WebApp -->|HTTPS / JSON + Bearer JWT| API_REST
    API_REST --> Services
    Services --> Audit_Log_Engine
    Services --> PDF_Service
    Services --> Prisma_Client

    Audit_Log_Engine -->|Persiste Snapshots JSONB| Prisma_Client
    Prisma_Client -->|TCP / SQL Parametrizado| DB
    PDF_Service -->|Subida de Archivos / S3 API| S3
```

---

## 4. PATRONES ARQUITECTÓNICOS Y DE DISEÑO

### 4.1. Clean Architecture y Separación de Responsabilidades
El backend en NestJS se divide estrictamente en módulos funcionales (`AuthModule`, `SedesModule`, `CategoriasModule`, `BienesModule`, `MovimientosModule`, `AuditModule`, `ReportsModule`):
- **Controllers:** Manejo exclusivo de peticiones HTTP, validación de DTOs con decoradores (`@IsNotEmpty`, `@IsUUID`, `@IsEnum`) y transformación de respuestas.
- **Services:** Lógica de negocio pura (algoritmo de generación de placas consecutivas, cálculo de depreciación lineal, cálculo de hash SHA-256 de actas, orquestación de transacciones).
- **Repositories / Prisma:** Abstracción del acceso a datos. Todas las operaciones compuestas (ej. crear un movimiento y actualizar el estado de 20 bienes) se ejecutan dentro de una transacción atómica `prisma.$transaction`.

### 4.2. Patrón Interceptor de Auditoría Inmutable (Caja Negra)
Para garantizar el cumplimiento de la **Regla 2 (Trazabilidad Total)**, el backend cuenta con un `AuditInterceptor` global:
```typescript
// Pseudocódigo arquitectónico del Interceptor de Auditoría
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private readonly prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const { method, user, ip } = req;

    // Solo audita mutaciones de datos
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      return next.handle().pipe(
        tap(async (responseBody) => {
          await this.prisma.auditLog.create({
            data: {
              tablaAfectada: this.extractTableName(req.route.path),
              registroId: responseBody.id || req.params.id,
              accion: this.mapMethodToAction(method),
              usuarioId: user?.id,
              ipAddress: ip,
              datosAnteriores: req.preloadedEntity || null,
              datosNuevos: responseBody,
              createdAt: new Date(),
            },
          });
        })
      );
    }
    return next.handle();
  }
}
```

### 4.3. Algoritmo Criptográfico de Generación y Validación de Actas
Para evitar falsificaciones o modificaciones arbitrarias de las actas de entrega, se aplica la siguiente función de hashing:
$$\text{Hash Integridad} = \text{SHA-256}(\text{numero\_acta} + \text{fecha\_utc} + \text{usuario\_entrega} + \text{usuario\_recibe} + \sum \text{placas\_bienes})$$
Este hash de 64 caracteres hexadecimales se imprime en el código de barras/QR del acta física y queda registrado de forma inalterable en la tabla `movimientos`.

---

## 5. SEGURIDAD Y CONTROL DE AMENAZAS

1. **Autenticación Robusta:** Tokens JWT firmados con clave secreta de 512 bits, cifrado de contraseñas mediante **Argon2id** (resistente a ataques basados en GPU y tablas arcoíris).
2. **Protección contra Inyección SQL:** El uso estricto de Prisma ORM garantiza que el 100% de las consultas se compilen como sentencias preparadas con parámetros tipados.
3. **Control de Flujo (Rate Limiting):** Integración de `@nestjs/throttler` configurado para mitigar ataques de denegación de servicio (DoS) y fuerza bruta en `/auth/login`.
4. **Sanitización de Archivos Subidos:**
   - Inspección del encabezado "Magic Bytes" de cada archivo para verificar que corresponda efectivamente a imágenes (JPEG, PNG, WebP) o documentos PDF, rechazando ejecutables disfrazados.
   - Restricción de tamaño máximo: 5 MB por archivo.
