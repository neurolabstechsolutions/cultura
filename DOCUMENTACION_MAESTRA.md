# 📘 DOCUMENTACIÓN MAESTRA DEL PROYECTO
# SISTEMA DE GESTIÓN DE INVENTARIO PÚBLICO Y BIENES CULTURALES
## Secretaría de Cultura - Entidad Territorial

---

## ÍNDICE GENERAL

1. [Instrucciones de Sistema para el Agente (Antigravity Rules)](#1-instrucciones-de-sistema-para-el-agente-antigravity-rules)
2. [Fase de Inicio y Alcance Contractual](#2-fase-de-inicio-y-alcance-contractual)
   - 2.1. Acta de Constitución y Límites del Sistema
   - 2.2. Matriz de Interesados y Gobernanza (RACI)
3. [Especificación de Requisitos de Software (SRS - IEEE 830 & ISO/IEC 25010)](#3-especificación-de-requisitos-de-software-srs---ieee-830--isoiec-25010)
   - 3.1. Propósito y Usuarios del Sistema
   - 3.2. Clasificación Normativa de Bienes
   - 3.3. Requisitos Funcionales Detallados (RF-01 a RF-14)
   - 3.4. Requisitos No Funcionales (RNF-01 a RNF-05)
4. [Historias de Usuario Críticas (Formato Gherkin)](#4-historias-de-usuario-críticas-formato-gherkin)
5. [Arquitectura de Software y Stack Tecnológico (SAD)](#5-arquitectura-de-software-y-stack-tecnológico-sad)
   - 5.1. Stack Tecnológico Seleccionado
   - 5.2. Diagrama de Contenedores y Flujo de Datos
   - 5.3. Patrones de Diseño y Principios Arquitectónicos
6. [Diseño de Base de Datos y Modelo Relacional](#6-diseño-de-base-de-datos-y-modelo-relacional)
   - 6.1. Diagrama Entidad-Relación y Tablas Maestras
   - 6.2. Script DDL SQL Oficial (PostgreSQL 16)
   - 6.3. Diccionario de Datos Resumido
7. [Matriz de Seguridad y Control de Acceso (RBAC)](#7-matriz-de-seguridad-y-control-de-acceso-rbac)
8. [Plan de Pruebas de Calidad (QA) y Aceptación de Usuario (UAT)](#8-plan-de-pruebas-de-calidad-qa-y-aceptación-de-usuario-uat)
9. [Plan de Despliegue, Migración de Datos y Operación](#9-plan-de-despliegue-migración-de-datos-y-operación)
10. [Plan de Ejecución por Sprints y Primer Prompt para Antigravity](#10-plan-de-ejecución-por-sprints-y-primer-prompt-para-antigravity)

---

## 1. INSTRUCCIONES DE SISTEMA PARA EL AGENTE (ANTIGRAVITY RULES)

> **Rol del Agente:** Eres un Arquitecto de Software Senior y Desarrollador Full-Stack especialista en sistemas gubernamentales de alta disponibilidad, seguridad y auditoría pública. Tu misión es desarrollar el Sistema de Gestión de Inventario para la Secretaría de Cultura asegurando el 100% de cumplimiento con las siguientes directrices:

1. **INTEGRIDAD DE DATOS (CERO BORRADO FÍSICO):** Queda estrictamente prohibido ejecutar sentencias `DELETE` en la base de datos. Toda eliminación o baja debe gestionarse mediante borrado lógico (`deleted_at`, `is_active`) o cambio de estado operativo a `DADO_DE_BAJA` con su respectiva acta.
2. **TRAZABILIDAD TOTAL (AUDIT LOG):** Toda mutación de datos (`INSERT`, `UPDATE`, `SOFT_DELETE`) debe registrarse automáticamente en la tabla inmutable `audit_logs`, capturando: usuario ejecutor, fecha/hora UTC, dirección IP, snapshot JSON de datos anteriores y snapshot JSON de datos nuevos.
3. **TIPADO ESTRICTO Y VALIDACIÓN EN DOS CAPAS:** TypeScript en modo estricto, sin `any`. Validación DTO en backend mediante `class-validator` y `class-transformer`, y validación en frontend mediante `zod`.
4. **SEGURIDAD RBAC INTEGRAL:** Todo endpoint (a excepción de login y health check) debe estar protegido con JWT y verificar permisos granulares de rol (`SUPER_ADMIN`, `ALMACENISTA`, `CUENTADANTE`, `AUDITOR`).
5. **ARQUITECTURA LIMPIA (CLEAN ARCHITECTURE):** Separación estricta entre Controladores, Servicios (lógica de negocio pura), Repositorios y Entidades.
6. **DOCUMENTACIÓN AUTOMÁTICA Y VIVA:** Documentación OpenAPI 3.0 (Swagger) en cada controlador y comentarios TSDoc en algoritmos críticos (generación de placas, hashing SHA-256 de actas, depreciación contable).

---

## 2. FASE DE INICIO Y ALCANCE CONTRACTUAL

### 2.1. Acta de Constitución y Límites del Sistema

#### Objetivo General
Implementar una solución de software integral, web y accesible desde dispositivos móviles, que permita el registro, control físico, asignación a cuentadantes, traslados entre sedes culturales, préstamos para eventos, bajas justificadas y cálculo de depreciación de los bienes muebles, equipos de sonido/teatro, instrumentos musicales y patrimonio cultural de la Secretaría de Cultura, garantizando total trazabilidad y generación de actas con hash criptográfico SHA-256.

#### Límites del Sistema (Alcance Contractual)
- **DENTRO DEL ALCANCE (In-Scope):**
  - Registro de activos devolutivos, bienes de consumo y obras de arte / patrimonio cultural.
  - Generación de código de placa único consecutivo y etiquetas adhesivas con código QR imprimibles en PDF.
  - Consulta pública de la ficha básica del bien al escanear el QR desde smartphones.
  - Asignación de responsabilidad individual a funcionarios y contratistas (Cuentadantes).
  - Emisión de Actas de Entrega, Traslado, Préstamo y Baja en PDF con código hash SHA-256 y firma física/digital.
  - Módulo de préstamos temporales de instrumentos y equipos para festivales o escuelas con semáforo de vencimientos y alertas por correo.
  - Módulo de bitácora de mantenimientos correctivos y preventivos.
  - Exportación de reportes a Excel (.xlsx) y PDF (Inventario General Valorizado, Paz y Salvo de retiro, Estado de Conservación de Bienes Culturales, Kardex por bien).
  - Pistas de auditoría inmutables (Audit Logs) para órganos de control (Contraloría / Auditoría Interna).
  - Migración inicial de datos desde plantillas Excel.
- **FUERA DEL ALCANCE (Out-of-Scope):**
  - Liquidación de nómina de personal de la Secretaría.
  - Contabilidad general de partida doble (se limita a exportar datos y códigos contables para el ERP de Hacienda).
  - Módulo de compras públicas o licitaciones (el sistema recibe el bien una vez adquirido con su número de contrato/factura).

### 2.2. Matriz de Interesados y Gobernanza (RACI)

| Rol Institucional | Cargo / Dependencia | Responsabilidad en el Proyecto | Nivel RACI |
| :--- | :--- | :--- | :--- |
| **Patrocinador / Aprobador** | Secretario(a) de Despacho de Cultura | Aprobación final, firma de actas de liquidación y respaldo presupuestal. | **A** (Accountable) |
| **Usuario Líder Operativo** | Almacenista / Coordinador de Inventarios | Validación de flujos de bodegas, asignaciones, préstamos, actas y bajas. | **R** (Responsible) |
| **Validador Técnico** | Director(a) de la Oficina de TIC | Validación de arquitectura, seguridad, despliegue en servidores y backups. | **C** (Consulted) |
| **Órgano de Control** | Jefe de Oficina de Control Interno / Auditor | Verificación de trazabilidad, pistas de auditoría y cumplimiento de normas fiscales. | **C** (Consulted) |
| **Cuentadantes Finales** | Directores de Casas de Cultura, Bibliotecarios, Maestros de Música | Uso diario, consulta de bienes asignados, recepción con acta y reporte de novedades. | **I** (Informed) |

---

## 3. ESPECIFICACIÓN DE REQUISITOS DE SOFTWARE (SRS - IEEE 830 & ISO/IEC 25010)

### 3.1. Propósito y Usuarios del Sistema

El sistema atenderá las operaciones de la Secretaría de Cultura en su sede central y sus dependencias descentralizadas:
1. **Super Administrador (TIC):** Configuración de sedes, creación de usuarios, asignación de roles, gestión de parámetros globales y revisión de logs técnicos.
2. **Almacenista:** Operador principal que ingresa bienes, imprime códigos QR, formaliza traslados, autoriza préstamos para eventos, tramita bajas y emite reportes consolidados.
3. **Cuentadante:** Funcionario o docente que responde civil y fiscalmente por los bienes asignados. Puede visualizar su inventario a cargo, firmar digitalmente actas y reportar novedades (daños, pérdidas).
4. **Auditor / Control Interno:** Perfil de solo lectura con acceso a todos los módulos, reportes de depreciación, historial de traslados y pistas de auditoría inmutables.

### 3.2. Clasificación Normativa de Bienes

El sistema implementa tres categorías normativas estrictas:
- **Bienes Devolutivos:** Activos que no se consumen con el primer uso. Cada unidad posee placa única (Ej: `CULT-2026-00001`), cuentadante responsable, vida útil definida y cálculo de depreciación contable lineal mensual. Ejemplos: computadores, mesas, instrumentos musicales de formación regular, consolas de audio, proyectores, luces de teatro.
- **Bienes de Consumo:** Elementos fungibles que se agotan o consumen con su uso. Se controlan por cantidad y stock mínimo en bodega sin placa individual. Ejemplos: cuerdas de guitarra, plumillas, óleos, papel de acuarela, marcadores, cables auxiliares, cintas.
- **Bienes Culturales / Patrimoniales:** Obras artísticas, esculturas, instrumentos de colección histórica, archivos documentales y trajes típicos tradicionales.
  - Ficha técnica especializada (`ficha_cultural`): autor, técnica artística, dimensiones, año de creación/época, estado de conservación (Excelente, Bueno, En Riesgo, Deteriorado), avalúo histórico y póliza de seguro.
  - **Exención de depreciación:** No sufren depreciación lineal contable; su valor se preserva o incrementa.

### 3.3. Requisitos Funcionales Detallados (RF)

#### Módulo 1: Autenticación, Usuarios y Seguridad
- **RF-01 (Inicio de Sesión y Bloqueo):** Autenticación mediante correo institucional y contraseña (hasheada con Argon2 o Bcrypt). Bloqueo automático de la cuenta tras 5 intentos fallidos consecutivos por 30 minutos.
- **RF-02 (Sesión JWT Segura):** Emisión de Access Token (duración: 15 minutos) y Refresh Token (duración: 7 días, almacenado con rotación segura). Mecanismo de cierre de sesión con revocación de tokens.

#### Módulo 2: Sedes y Catálogos
- **RF-03 (Administración de Sedes y Espacios):** Registro de sedes (Sede Central, Casa de la Cultura Norte, Teatro Municipal, Biblioteca Pública, Bodega Central) con nombre, código, dirección, responsable del espacio y estado activo.
- **RF-04 (Catálogo Jerárquico de Categorías):** Definición de categorías y subcategorías tipificadas por naturaleza (`DEVOLUTIVO`, `CONSUMO`, `CULTURAL`), asociando vida útil en meses y código contable institucional.

#### Módulo 3: Hoja de Vida del Bien y Etiquetado QR
- **RF-05 (Registro Individual y Masivo):** Formulario de alta individual con validaciones estrictas y módulo de carga masiva vía plantilla Excel validando duplicados de seriales o placas.
- **RF-06 (Generación de Placa Única y Código QR):** Algoritmo automático que genera la placa consecutiva bajo el formato institucional `SEC-CULT-[AÑO]-[CONSECUTIVO]` (ej. `SEC-CULT-2026-00042`). Generación de etiqueta PDF con código QR y nombre de la entidad lista para impresión térmica o estándar.
- **RF-07 (Consulta Pública vía QR):** Al escanear el QR desde un dispositivo móvil sin autenticación, el sistema muestra una vista pública ligera con información básica del bien (nombre, placa, estado físico, sede actual) y un botón para que el usuario autenticado ingrese a la gestión completa.
- **RF-08 (Expediente Digital Multimedia):** Almacenamiento de hasta 5 fotografías de alta resolución por bien, PDF de factura o contrato de adquisición, manual técnico y certificado de garantía.
- **RF-09 (Ciclo de Estados del Bien):** Gestión controlada de estados: `DISPONIBLE`, `ASIGNADO`, `EN_PRESTAMO`, `EN_MANTENIMIENTO`, `EN_PROCESO_BAJA`, `DADO_DE_BAJA`, `PERDIDO_HURTADO`.

#### Módulo 4: Movimientos, Asignaciones, Préstamos y Actas
- **RF-10 (Asignación y Traslados entre Sedes):** Selección de uno o múltiples bienes para asignación a un nuevo cuentadante o cambio de sede. Generación automática del Acta Oficial de Traslado/Entrega en PDF con detalle de bienes, números de placa, estado físico y firmas.
- **RF-11 (Hash Criptográfico SHA-256 de Actas):** Cada acta generada calcula y almacena un hash SHA-256 inmutable de su contenido y metadatos, impreso en el pie de página del documento para verificación de autenticidad.
- **RF-12 (Préstamos Temporales para Eventos Culturales):** Módulo para autorizar préstamos de instrumentos, sonido o vestuario a terceros (agrupaciones folclóricas, festivales, talleres). Registra responsable externo (nombre, cédula, teléfono, entidad), evento, fecha de salida y fecha perentoria de retorno.
- **RF-13 (Alertas de Vencimiento de Préstamos):** Sistema de semaforización (Verde: En plazo, Amarillo: Por vencer en 24h, Rojo: Vencido) y envío automático de notificaciones por correo electrónico al solicitante y al almacenista.

#### Módulo 5: Mantenimientos y Bajas
- **RF-14 (Bitácora de Mantenimientos):** Registro de intervenciones técnicas preventivas y correctivas (proveedor, fecha, costo, diagnóstico y reporte técnico en PDF adjunto).
- **RF-15 (Flujo de Baja y Bloqueo Definitivo):** Solicitud formal de baja sustentada con concepto técnico de obsolescencia o daño irreparable -> Aprobación por Comité de Bajas -> Emisión de Acta de Baja Oficial -> Paso del bien a estado `DADO_DE_BAJA` bloqueando cualquier edición o movimiento posterior.

#### Módulo 6: Reportes y Auditoría
- **RF-16 (Generador de Reportes Institucionales):**
  - Inventario General Valorizado filtrado por sede, categoría y rango de fechas (exportable a Excel y PDF con membrete oficial).
  - Certificado de Paz y Salvo de Inventario para desvinculación de personal.
  - Reporte de Obras y Patrimonio Cultural con estado de conservación.
  - Kardex / Historial de trazabilidad cronológica por activo.
- **RF-17 (Pistas de Auditoría Inmutables):** Visualización de logs de auditoría para el perfil Auditor con filtros por usuario, tabla, fecha y tipo de acción.

### 3.4. Requisitos No Funcionales (ISO/IEC 25010)

- **RNF-01 (Rendimiento):** Tiempo de respuesta menor a 1.5 segundos en consultas de inventario paginadas y generación de etiquetas QR en menos de 1 segundo para un volumen de hasta 100,000 registros.
- **RNF-02 (Seguridad):** Cifrado de contraseñas con Argon2 o Bcrypt; protección contra Inyección SQL mediante consultas parametrizadas con Prisma; mitigación de XSS, CSRF y Rate Limiting en la API REST (máximo 100 peticiones por minuto por IP en endpoints estándar y 5 por minuto en login).
- **RNF-03 (Disponibilidad y Respaldo):** Despliegue en contenedores Docker. Copias de seguridad automáticas diarias de la base de datos PostgreSQL y sincronización de objetos MinIO/S3 con retención de 30 días (RTO < 2 horas, RPO < 24 horas).
- **RNF-04 (Usabilidad y Accesibilidad):** Interfaz responsive adaptada para tablets y teléfonos móviles (operación ágil en bodegas y salas de ensayo) cumpliendo con la norma WCAG 2.1 nivel AA (contraste adecuado, navegación por teclado y etiquetas accesibles).
- **RNF-05 (Interoperabilidad):** API RESTful documentada bajo la especificación OpenAPI 3.0 para facilitar la integración futura con el sistema de contabilidad y gestión documental de la entidad territorial.

---

## 4. HISTORIAS DE USUARIO CRÍTICAS (FORMATO GHERKIN)

### HU-01: Registro de un Instrumento Musical con Generación de Placa y Código QR
```gherkin
Característica: Registro de Bien Devolutivo
  Como Almacenista de la Secretaría de Cultura
  Quiero registrar un nuevo saxofón alto adquirido para la Banda Sinfónica
  Para asignarle una placa única institucional y generar su código QR de identificación física.

  Escenario: Registro exitoso de bien devolutivo
    Dado que he iniciado sesión con rol "ALMACENISTA"
    Y me encuentro en el formulario de "Nuevo Bien"
    Cuando ingreso los siguientes datos:
      | Campo | Valor |
      | Nombre | Saxofón Alto Eb |
      | Marca | Yamaha |
      | Modelo | YAS-280 |
      | Serial | Y12345678 |
      | Categoría | Instrumentos de Viento (Devolutivo) |
      | Sede | Casa de la Cultura Central |
      | Valor Adquisición | 4500000.00 |
      | Fecha Adquisición | 2026-03-15 |
      | Factura Contrato | FACT-9821 |
    Y presiono el botón "Guardar Bien"
    Entonces el sistema registra el bien con estado operativo "DISPONIBLE"
    Y genera automáticamente la placa única con formato "SEC-CULT-2026-XXXXX"
    Y genera el código QR asociado a la URL de consulta del bien
    Y registra la acción "INSERT" en la tabla "audit_logs"
    Y me presenta la vista previa de la etiqueta PDF lista para imprimir.
```

### HU-02: Registro de Obra de Arte con Ficha Técnica Cultural
```gherkin
Característica: Registro de Bien Patrimonial / Cultural
  Como Almacenista o Curador
  Quiero registrar un óleo histórico donado a la pinacoteca municipal
  Para documentar su autoría, técnica y estado de conservación sin aplicar depreciación comercial.

  Escenario: Registro de pintura colonial con ficha técnica
    Dado que me encuentro autenticado con permisos de gestión de inventario
    Cuando selecciono la categoría de tipo "CULTURAL"
    Entonces el sistema despliega la sección obligatoria "Ficha Técnica Patrimonial"
    Y completo los campos:
      | Campo | Valor |
      | Autor | Anónimo Escuela Cusqueña |
      | Técnica | Óleo sobre lienzo |
      | Dimensiones | 120 x 85 cm |
      | Año de Creación | 1780 circa |
      | Estado Conservación | REGULAR |
      | Avalúo Histórico | 25000000.00 |
    Y adjunto 3 fotografías de alta resolución del estado actual de la obra
    Y presiono "Guardar Patrimonio"
    Entonces el bien queda guardado con sus metadatos en la columna JSONB "ficha_cultural"
    Y el sistema marca el activo como "NO DEPRECIABLE" para efectos contables.
```

### HU-03: Asignación de Bien a un Cuentadante y Emisión de Acta con Hash SHA-256
```gherkin
Característica: Asignación de Activos y Generación de Acta Oficial
  Como Almacenista
  Quiero asignar una consola de sonido al Coordinador del Teatro Municipal
  Para transferir la responsabilidad civil y fiscal mediante acta oficial firmada.

  Escenario: Asignación de equipo y generación de acta con hash
    Dado que la consola con placa "SEC-CULT-2026-00012" está en estado "DISPONIBLE"
    Cuando selecciono el bien e inicio el proceso de "Asignación / Traslado"
    Y selecciono al funcionario "Carlos Gómez" como Cuentadante Receptor
    Y defino la sede destino como "Teatro Municipal"
    Y confirmo el movimiento
    Entonces el bien cambia su estado operativo a "ASIGNADO"
    Y su "cuentadante_actual_id" se actualiza al ID de Carlos Gómez
    Y se crea un registro en "movimientos" de tipo "ASIGNACION" con consecutivo "ACTA-ASIG-2026-XXXX"
    Y se calcula el hash criptográfico SHA-256 del contenido del acta
    Y se genera el archivo PDF oficial con el hash impreso y las líneas de firma del Almacenista y del Cuentadante.
```

### HU-04: Préstamo Temporal de Instrumentos para Festival Cultural con Alerta de Retorno
```gherkin
Característica: Control de Préstamos Temporales a Terceros
  Como Almacenista
  Quiero formalizar el préstamo de 5 tambores de batucada a una agrupación cultural comunitaria
  Para apoyar su participación en el Festival de Verano con fecha límite de devolución.

  Escenario: Préstamo temporal con semáforo de alerta
    Dado que los 5 tambores se encuentran en estado "DISPONIBLE" en la bodega
    Cuando registro un movimiento de tipo "PRESTAMO"
    E indico los datos del solicitante externo:
      | Campo | Valor |
      | Nombre Solicitante | Laura Restrepo (Directora Comparsa Sol) |
      | Documento Identidad | CC 1.098.765.432 |
      | Motivo / Evento | Festival Departamental de Comparsas |
      | Fecha Salida | 2026-07-10 |
      | Fecha Límite Devolución | 2026-07-15 18:00 |
    Entonces los 5 bienes pasan al estado operativo "EN_PRESTAMO"
    Y el sistema programa una alerta automática por correo 24 horas antes del vencimiento
    Y el módulo de préstamos muestra el registro con semáforo "VERDE"
    Y al superarse la fecha límite sin registro de devolución, el semáforo cambia automáticamente a "ROJO (VENCIDO)".
```

### HU-05: Emisión de Certificado de Paz y Salvo de Inventario para Funcionario Saliente
```gherkin
Característica: Paz y Salvo de Cuentadante
  Como Almacenista o Auditor
  Quiero consultar el estado de inventario de un docente de música que renuncia a su cargo
  Para emitir su Paz y Salvo laboral si no tiene bienes pendientes a su nombre.

  Escenario: Emisión de Paz y Salvo cuando no posee bienes a cargo
    Dado que el docente "Pedro Morales" ha devuelto todos los instrumentos mediante actas de reintegro
    Cuando accedo al módulo de "Paz y Salvo" e ingreso la cédula del docente
    Entonces el sistema verifica que la cantidad de bienes activos con su "cuentadante_actual_id" sea 0
    Y emite el certificado oficial de "Paz y Salvo de Inventario" en PDF con firma digital del Almacén y código de verificación QR.

  Escenario: Bloqueo de Paz y Salvo cuando registra bienes pendientes
    Dado que el docente aún tiene asignado un teclado electrónico placa "SEC-CULT-2026-00089"
    Cuando solicito la emisión del Paz y Salvo
    Entonces el sistema bloquea la emisión
    Y presenta un listado en pantalla con los activos pendientes por devolver o trasladar formalmente.
```

---

## 5. ARQUITECTURA DE SOFTWARE Y STACK TECNOLÓGICO (SAD)

### 5.1. Stack Tecnológico Seleccionado

| Capa | Tecnología | Justificación Técnica |
| :--- | :--- | :--- |
| **Frontend** | **Next.js 14+ (App Router) + TypeScript** | Server-Side Rendering y Static Generation para velocidad máxima, tipado estricto y rutas modulares. |
| **Diseño y UI** | **Tailwind CSS + Shadcn/UI + Lucide Icons** | Componentes modulares, modernos, sin dependencias pesadas y con accesibilidad WCAG 2.1 AA nativa. |
| **Tablas y Datos** | **TanStack Table v8** | Manejo fluido de tablas masivas con paginación, filtros multicriterio y ordenamiento desde el servidor. |
| **Backend API** | **NestJS (Node.js con TypeScript)** | Arquitectura empresarial basada en módulos, inyección de dependencias, decoradores OpenAPI y validación DTO estricta. |
| **ORM** | **Prisma ORM** | Generación de tipos TypeScript sincronizados con la base de datos, migraciones declarativas y seguridad anti-inyecciones. |
| **Base de Datos** | **PostgreSQL 16+** | Motor relacional ACID de nivel corporativo, soporte nativo de UUID, JSONB indexable y transacciones seguras. |
| **Almacenamiento** | **MinIO (Protocolo S3)** | Almacenamiento de objetos escalable en servidor local o nube (S3 compatible) para fotografías, contratos y actas PDF. |
| **Motor PDF y QR** | **Puppeteer / PDFKit + `qrcode`** | Generación precisa de actas oficiales con plantillas vectoriales y etiquetas para impresoras térmicas. |
| **Contenedores** | **Docker & Docker Compose** | Despliegue reproducible y aislado de PostgreSQL, MinIO y los servicios de aplicación. |

### 5.2. Diagrama de Contenedores y Flujo de Datos (C4 Model)

```mermaid
graph TD
    subgraph Cliente ["Capa de Presentación (Navegador / Móvil)"]
        UI_Web["Next.js Web App (Shadcn/UI + Tailwind)"]
        Cam_QR["Lector QR HTML5 (Cámara Móvil / Scanner)"]
    end

    subgraph API_Gateway ["Capa de Lógica de Negocio (NestJS API REST)"]
        Auth_Module["Auth Module (JWT / RBAC Guard)"]
        Bienes_Module["Bienes Module (Placas / Depreciación)"]
        Mov_Module["Movimientos & Préstamos Module"]
        PDF_Module["PDF & QR Engine (Puppeteer / qrcode)"]
        Audit_Interceptor["Audit Log Interceptor (Trazabilidad Global)"]
    end

    subgraph Persistencia ["Capa de Datos y Almacenamiento"]
        Postgres_DB[("PostgreSQL 16 (Relacional + JSONB)")]
        MinIO_S3[("MinIO S3 Storage (Fotos / PDFs / Actas)")]
    end

    UI_Web -->|HTTPS / REST API + JWT| Auth_Module
    Cam_QR -->|Escaneo URL Pública| Bienes_Module
    Auth_Module --> Bienes_Module
    Auth_Module --> Mov_Module
    Mov_Module --> PDF_Module
    
    Bienes_Module -.->|Pistas de Auditoría| Audit_Interceptor
    Mov_Module -.->|Pistas de Auditoría| Audit_Interceptor
    
    Audit_Interceptor -->|Insert Inmutable| Postgres_DB
    Bienes_Module -->|Prisma Client| Postgres_DB
    Mov_Module -->|Prisma Client| Postgres_DB
    PDF_Module -->|Guarda PDF Firmado| MinIO_S3
    Bienes_Module -->|Guarda Fotos / Facturas| MinIO_S3
```

---

## 6. DISEÑO DE BASE DE DATOS Y MODELO RELACIONAL

### 6.1. Diagrama Entidad-Relación

```mermaid
erDiagram
    SEDES ||--o{ BIENES : "alberga"
    SEDES ||--o{ MOVIMIENTOS : "origen/destino"
    CATEGORIAS ||--o{ BIENES : "clasifica"
    USUARIOS ||--o{ BIENES : "responde como cuentadante"
    USUARIOS ||--o{ MOVIMIENTOS : "entrega/recibe"
    USUARIOS ||--o{ AUDIT_LOGS : "ejecuta"
    BIENES ||--o{ BIEN_ARCHIVOS : "posee fotos y facturas"
    BIENES ||--o{ MOVIMIENTO_DETALLES : "incluido en"
    MOVIMIENTOS ||--|{ MOVIMIENTO_DETALLES : "contiene"

    SEDES {
        uuid id PK
        varchar codigo UK
        varchar nombre
        text direccion
        varchar responsable_nombre
        boolean is_active
    }

    USUARIOS {
        uuid id PK
        varchar numero_documento UK
        varchar nombre_completo
        varchar email UK
        text password_hash
        varchar rol
        boolean is_active
    }

    CATEGORIAS {
        uuid id PK
        varchar nombre
        varchar tipo_bien
        int vida_util_meses
        varchar codigo_contable
    }

    BIENES {
        uuid id PK
        varchar placa_inventario UK
        varchar serial_fabricante
        varchar nombre
        uuid categoria_id FK
        uuid sede_actual_id FK
        uuid cuentadante_actual_id FK
        varchar estado_fisico
        varchar estado_operativo
        numeric valor_adquisicion
        date fecha_adquisicion
        jsonb ficha_cultural
        timestamptz deleted_at
    }

    MOVIMIENTOS {
        uuid id PK
        varchar numero_acta UK
        varchar tipo_movimiento
        uuid sede_origen_id FK
        uuid sede_destino_id FK
        uuid usuario_entrega_id FK
        uuid usuario_recibe_id FK
        varchar hash_integridad
        text acta_pdf_url
    }

    AUDIT_LOGS {
        bigserial id PK
        varchar tabla_afectada
        uuid registro_id
        varchar accion
        uuid usuario_id FK
        jsonb datos_anteriores
        jsonb datos_nuevos
        timestamptz created_at
    }
```

### 6.2. Script DDL SQL Oficial (PostgreSQL 16)

```sql
-- Habilitar extensión para UUIDs criptográficos
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==========================================================
-- 1. TABLA: SEDES Y CASAS DE CULTURA
-- ==========================================================
CREATE TABLE sedes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre VARCHAR(150) NOT NULL,
    codigo VARCHAR(20) UNIQUE NOT NULL,
    direccion TEXT,
    telefono VARCHAR(50),
    responsable_nombre VARCHAR(150),
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    deleted_at TIMESTAMPTZ NULL
);

-- ==========================================================
-- 2. TABLA: USUARIOS Y ROLES (RBAC)
-- ==========================================================
CREATE TABLE usuarios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    numero_documento VARCHAR(30) UNIQUE NOT NULL,
    nombre_completo VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    telefono VARCHAR(50),
    cargo VARCHAR(100),
    dependencia VARCHAR(100),
    rol VARCHAR(30) NOT NULL CHECK (rol IN ('SUPER_ADMIN', 'ALMACENISTA', 'CUENTADANTE', 'AUDITOR')),
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    deleted_at TIMESTAMPTZ NULL
);

-- ==========================================================
-- 3. TABLA: CATEGORÍAS DE BIENES
-- ==========================================================
CREATE TABLE categorias (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    tipo_bien VARCHAR(30) NOT NULL CHECK (tipo_bien IN ('DEVOLUTIVO', 'CONSUMO', 'CULTURAL')),
    vida_util_meses INT DEFAULT 0 NOT NULL,
    codigo_contable VARCHAR(50),
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- ==========================================================
-- 4. TABLA: BIENES (TABLA MAESTRA DE ACTIVOS)
-- ==========================================================
CREATE TABLE bienes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    placa_inventario VARCHAR(50) UNIQUE NOT NULL,
    serial_fabricante VARCHAR(100),
    nombre VARCHAR(200) NOT NULL,
    descripcion TEXT,
    marca VARCHAR(100),
    modelo VARCHAR(100),
    categoria_id UUID NOT NULL REFERENCES categorias(id),
    sede_actual_id UUID NOT NULL REFERENCES sedes(id),
    cuentadante_actual_id UUID REFERENCES usuarios(id),
    estado_fisico VARCHAR(30) NOT NULL CHECK (estado_fisico IN ('EXCELENTE', 'BUENO', 'REGULAR', 'MALO', 'INSERVIBLE')),
    estado_operativo VARCHAR(30) NOT NULL CHECK (estado_operativo IN ('DISPONIBLE', 'ASIGNADO', 'EN_PRESTAMO', 'EN_MANTENIMIENTO', 'EN_PROCESO_BAJA', 'DADO_DE_BAJA', 'PERDIDO_HURTADO')),
    valor_adquisicion NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    valor_residual NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    fecha_adquisicion DATE NOT NULL,
    numero_factura_contrato VARCHAR(100),
    proveedor_nombre VARCHAR(150),
    ficha_cultural JSONB NULL,
    cantidad_stock INT NOT NULL DEFAULT 1,
    qr_code_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    deleted_at TIMESTAMPTZ NULL
);

-- Índices de alto rendimiento para búsquedas frecuentes
CREATE INDEX idx_bienes_placa ON bienes(placa_inventario);
CREATE INDEX idx_bienes_serial ON bienes(serial_fabricante);
CREATE INDEX idx_bienes_cuentadante ON bienes(cuentadante_actual_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_bienes_sede ON bienes(sede_actual_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_bienes_estado_operativo ON bienes(estado_operativo);
CREATE INDEX idx_bienes_categoria ON bienes(categoria_id);
CREATE INDEX idx_bienes_ficha_cultural_gin ON bienes USING GIN (ficha_cultural);

-- ==========================================================
-- 5. TABLA: EVIDENCIAS Y DOCUMENTOS DEL BIEN
-- ==========================================================
CREATE TABLE bien_archivos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bien_id UUID NOT NULL REFERENCES bienes(id),
    tipo_archivo VARCHAR(30) NOT NULL CHECK (tipo_archivo IN ('FOTO', 'FACTURA', 'MANUAL', 'CONCEPTO_TECNICO', 'OTRO')),
    nombre_original VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    tamanio_bytes BIGINT NOT NULL,
    url_storage TEXT NOT NULL,
    subido_por UUID NOT NULL REFERENCES usuarios(id),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- ==========================================================
-- 6. TABLA: MOVIMIENTOS Y ACTAS OFICIALES (KARDEX)
-- ==========================================================
CREATE TABLE movimientos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    numero_acta VARCHAR(50) UNIQUE NOT NULL,
    tipo_movimiento VARCHAR(30) NOT NULL CHECK (tipo_movimiento IN ('INGRESO', 'ASIGNACION', 'TRASLADO', 'PRESTAMO', 'DEVOLUCION_PRESTAMO', 'BAJA')),
    sede_origen_id UUID REFERENCES sedes(id),
    sede_destino_id UUID REFERENCES sedes(id),
    usuario_entrega_id UUID NOT NULL REFERENCES usuarios(id),
    usuario_recibe_id UUID REFERENCES usuarios(id),
    externo_nombre VARCHAR(150),
    externo_documento VARCHAR(50),
    externo_telefono VARCHAR(50),
    evento_motivo TEXT,
    fecha_limite_devolucion TIMESTAMPTZ,
    fecha_devolucion_real TIMESTAMPTZ,
    observaciones TEXT,
    acta_pdf_url TEXT,
    firmado_digitalmente BOOLEAN DEFAULT FALSE NOT NULL,
    hash_integridad VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- ==========================================================
-- 7. TABLA: DETALLE DE BIENES POR MOVIMIENTO
-- ==========================================================
CREATE TABLE movimiento_detalles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    movimiento_id UUID NOT NULL REFERENCES movimientos(id),
    bien_id UUID NOT NULL REFERENCES bienes(id),
    cantidad INT NOT NULL DEFAULT 1,
    estado_fisico_momento VARCHAR(30) NOT NULL,
    observacion_individual TEXT
);

-- ==========================================================
-- 8. TABLA: PISTAS DE AUDITORÍA INMUTABLE (CAJA NEGRA)
-- ==========================================================
CREATE TABLE audit_logs (
    id BIGSERIAL PRIMARY KEY,
    tabla_afectada VARCHAR(50) NOT NULL,
    registro_id UUID NOT NULL,
    accion VARCHAR(20) NOT NULL CHECK (accion IN ('INSERT', 'UPDATE', 'SOFT_DELETE')),
    usuario_id UUID REFERENCES usuarios(id),
    ip_address VARCHAR(45),
    datos_anteriores JSONB,
    datos_nuevos JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX idx_audit_tabla_registro ON audit_logs(tabla_afectada, registro_id);
CREATE INDEX idx_audit_usuario ON audit_logs(usuario_id);
CREATE INDEX idx_audit_fecha ON audit_logs(created_at);
```

---

## 7. MATRIZ DE SEGURIDAD Y CONTROL DE ACCESO (RBAC)

| Módulo / Recurso | Operación | SUPER_ADMIN | ALMACENISTA | CUENTADANTE | AUDITOR |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Usuarios y Roles** | Crear / Editar / Desactivar | ✅ | ❌ | ❌ | 👁️ (Solo lectura) |
| **Sedes y Espacios** | Crear / Modificar | ✅ | 👁️ (Solo lectura) | 👁️ (Solo lectura) | 👁️ (Solo lectura) |
| **Categorías** | Crear / Modificar | ✅ | 👁️ (Solo lectura) | ❌ | 👁️ (Solo lectura) |
| **Bienes (General)** | Registrar / Modificar datos | ✅ | ✅ | ❌ | 👁️ (Solo lectura) |
| **Bienes (Propios)** | Consultar asignados | ✅ | ✅ | ✅ (Solo los suyos) | 👁️ (Todos) |
| **Etiquetas QR** | Generar / Reimprimir | ✅ | ✅ | ❌ | 👁️ (Ver etiqueta) |
| **Traslados / Asignaciones** | Autorizar y Emitir Acta | ✅ | ✅ | ❌ | 👁️ (Solo lectura) |
| **Actas de Entrega** | Aceptar / Firmar digitalmente | ❌ | ✅ (Entrega) | ✅ (Recepción) | 👁️ (Ver firmas) |
| **Préstamos Culturales** | Registrar y Notificar | ✅ | ✅ | ❌ | 👁️ (Solo lectura) |
| **Bajas de Inventario** | Aprobar y Bloquear Bien | ❌ | ✅ (Con Comité) | ❌ | 👁️ (Auditar soporte) |
| **Paz y Salvo** | Generar Certificado | ✅ | ✅ | 👁️ (Consultar propio) | 👁️ (Solo lectura) |
| **Pistas de Auditoría** | Consultar Logs inmutables | ✅ | ❌ | ❌ | ✅ (Acceso total) |

---

## 8. PLAN DE PRUEBAS DE CALIDAD (QA) Y ACEPTACIÓN DE USUARIO (UAT)

### 8.1. Estrategia de Testing Automatizado
1. **Pruebas Unitarias (Jest / Vitest):**
   - Cálculo del dígito verificador y formato de placas consecutivas.
   - Algoritmo de cálculo de hash SHA-256 sobre actas en PDF.
   - Fórmulas de depreciación contable según vida útil de bienes devolutivos.
   - Validación de exclusión de depreciación para bienes de tipo `CULTURAL`.
2. **Pruebas de Integración (Supertest / NestJS Testing):**
   - Autenticación JWT, renovación de tokens y bloqueo de cuenta por 5 intentos fallidos.
   - Guard RBAC: verificar que un usuario `CUENTADANTE` reciba HTTP 403 Forbidden al intentar registrar un bien o autorizar una baja.
   - Disparo transaccional de registros en `audit_logs` ante inserción o edición en `bienes`.
   - Verificación de que ninguna consulta devuelva registros con `deleted_at IS NOT NULL`.
3. **Pruebas de Carga y Rendimiento (k6):**
   - Simulación de 50 peticiones simultáneas de consulta de inventario con respuesta < 1.2 segundos.

### 8.2. Protocolo de Pruebas de Aceptación de Usuario (UAT)
Se requiere la firma del **Acta de Pruebas UAT** por parte del Almacenista y el Jefe de Cultura antes del pase a producción, certificando:
- Ingesta correcta de 100 bienes de prueba con generación de placas y códigos QR.
- Generación y descarga de Acta de Entrega con código hash SHA-256 verificado.
- Realización de un préstamo para festival con fecha perentoria y verificación de semáforo.
- Emisión de Paz y Salvo exitoso para un usuario sin bienes pendientes.

---

## 9. PLAN DE DESPLIEGUE, MIGRACIÓN DE DATOS Y OPERACIÓN

### 9.1. Despliegue con Docker Compose
La infraestructura local y de servidores se orquesta con tres servicios principales:
1. `cultura_postgres`: PostgreSQL 16 con volumen persistente y script de inicialización de esquemas.
2. `cultura_minio`: Servidor de objetos compatible con S3 para fotos de activos y actas firmadas.
3. `cultura_api` & `cultura_web`: Backend NestJS y Frontend Next.js.

### 9.2. Plan de Migración desde Hojas de Cálculo Excel
1. **Fase de Extracción y Limpieza:**
   - Estandarización de nombres de sedes y categorías existentes.
   - Corrección de números de serial faltantes o duplicados.
   - Identificación y separación de obras de arte y bienes patrimoniales para completar su ficha cultural.
2. **Fase de Carga por Lotes:**
   - Script de carga masiva en Node.js/TypeScript que valida cada fila contra un esquema Zod.
   - Inserción en transacción con generación de placas automáticas para los registros que carezcan de ella.
   - Generación de log de inconsistencias para revisión humana.

---

## 10. PLAN DE EJECUCIÓN POR SPRINTS Y PRIMER PROMPT PARA ANTIGRAVITY

### Cronograma de Sprints

```mermaid
gantt
    title Plan de Desarrollo por Sprints
    dateFormat  YYYY-MM-DD
    section Sprint 1: Cimientos y Seguridad
    Docker Compose + PostgreSQL + MinIO       :done, s1_1, 2026-03-01, 2d
    Esquema Prisma + Migraciones + Seeds      :active, s1_2, after s1_1, 3d
    Auth JWT + RBAC Guards + Audit Interceptor: s1_3, after s1_2, 3d
    section Sprint 2: Hoja de Vida y QR
    CRUD Sedes, Categorías y Usuarios         :s2_1, after s1_3, 3d
    Módulo de Bienes (Devolutivo/Consumo/Arte):s2_2, after s2_1, 4d
    Generador de Placas y Etiquetas QR PDF    :s2_3, after s2_2, 3d
    section Sprint 3: Operaciones y Actas
    Módulo de Asignaciones y Traslados        :s3_1, after s2_3, 3d
    Motor de Actas PDF con Hash SHA-256       :s3_2, after s3_1, 3d
    Módulo de Préstamos para Eventos          :s3_3, after s3_2, 4d
    section Sprint 4: Bajas, Reportes y Cierre
    Flujo de Mantenimientos y Bajas           :s4_1, after s3_3, 3d
    Reportes Excel/PDF y Paz y Salvo          :s4_2, after s4_1, 3d
    Importador Masivo Excel + Pruebas QA/UAT  :s4_3, after s4_2, 4d
```

### Primer Prompt para Iniciar el Sprint 1 con Antigravity

> **Instrucción para copiar y pegar en Antigravity:**
> 
> "Lee atentamente el archivo `DOCUMENTACION_MAESTRA.md` y las reglas en `GEMINI.md`. Asume el rol de Arquitecto de Software Senior y ejecuta el **Sprint 1**:
> 1. Crea el archivo `docker-compose.yml` con los servicios de PostgreSQL 16 y MinIO (configurando buckets y credenciales seguras).
> 2. Crea el archivo `.env.example` con todas las variables documentadas.
> 3. Inicializa el proyecto backend con NestJS y Prisma ORM, implementando el esquema de base de datos exacto definido en la Sección 6.2.
> 4. Crea el script de seed inicial (`prisma/seed.ts`) que inserte las Sedes oficiales de la Secretaría, las Categorías base (Devolutivos, Consumo, Bienes Culturales) y el usuario Super Administrador por defecto.
> 5. Implementa el módulo de autenticación con JWT, el middleware/guard de RBAC y el interceptor global para registrar automáticamente todas las mutaciones en `audit_logs` con `datos_anteriores` y `datos_nuevos` en JSONB.
> 
> Muestra la estructura de directorios antes de comenzar a codificar."
