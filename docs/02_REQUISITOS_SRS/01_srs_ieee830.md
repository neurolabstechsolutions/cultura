# ESPECIFICACIÓN DE REQUISITOS DE SOFTWARE (SRS)
## ESTÁNDAR IEEE 830 & ISO/IEC 25010
### Sistema de Gestión de Inventario - Secretaría de Cultura

---

## 1. INTRODUCCIÓN

### 1.1. Propósito
El propósito de este documento es especificar formal y exhaustivamente los requisitos funcionales y no funcionales para el desarrollo del **Sistema de Gestión de Inventario y Bienes Culturales de la Secretaría de Cultura**. Servirá como contrato técnico entre la entidad territorial y el equipo de ingeniería de software, y como base fundamental de conocimiento para el agente de desarrollo de inteligencia artificial (**Antigravity**).

### 1.2. Alcance del Producto
El sistema abarcará:
- Administración de sedes, bodegas, bibliotecas, teatros y casas de cultura.
- Hoja de vida digital de bienes muebles, equipos técnicos, instrumentos musicales y patrimonio cultural mueble.
- Generación de placas únicas y etiquetas con códigos QR para lectura móvil.
- Control de cuentadantes, traslados y préstamos temporales para eventos con actas oficiales en PDF firmables digitalmente y verificadas con hash criptográfico SHA-256.
- Control de bajas mediante comités formales y justificación técnica.
- Depreciación lineal contable para bienes devolutivos y protección patrimonial para bienes artísticos.
- Trazabilidad total inmutable (caja negra) para auditoría fiscal.

### 1.3. Definiciones y Acrónimos
- **Cuentadante:** Servidor público o contratista a quien se le asigna la tenencia, custodia, uso y cuidado de uno o varios bienes estatales.
- **Bien Devolutivo:** Activo fijo no consumible sujeto a depreciación, marcación con placa y asignación individual.
- **Bien de Consumo:** Insumo fungible que se desgasta o agota con el primer uso; controlado por volumen/stock.
- **Bien Cultural / Patrimonial:** Bien mueble de interés artístico, histórico, antropológico o identitario (ej. pinturas, esculturas, instrumentos centenarios, trajes de danzas folclóricas). Requiere ficha catalográfica y no se deprecia.
- **Kardex:** Registro cronológico estructurado de todas las entradas, salidas, traslados, mantenimientos y bajas de un bien.
- **RBAC:** Control de Acceso Basado en Roles (Role-Based Access Control).
- **Soft Delete:** Mecanismo de persistencia donde los registros nunca se borran físicamente con sentencias `DELETE`, sino que se ocultan mediante una marca temporal (`deleted_at`).

---

## 2. DESCRIPCIÓN GENERAL

### 2.1. Clases de Usuario y Características

```
+----------------------------------------------------------------------------+
|                             MATRIZ DE PERFILES                             |
+-------------------+--------------------------------------------------------+
| Rol               | Descripción y Atribuciones Operativas                  |
+-------------------+--------------------------------------------------------+
| SUPER_ADMIN       | Administrador de TI: gestión de cuentas, sedes,        |
|                   | catálogos de categorías, backups y visualización de    |
|                   | pistas de auditoría del sistema.                       |
+-------------------+--------------------------------------------------------+
| ALMACENISTA       | Operador Principal de Inventarios: alta de bienes,     |
|                   | asignación de placas/QR, generación de actas de        |
|                   | entrega, aprobación de traslados, préstamos para       |
|                   | eventos culturales y trámite de bajas.                 |
+-------------------+--------------------------------------------------------+
| CUENTADANTE       | Usuario Operativo (Funcionario / Docente / Gestor):   |
|                   | consulta de sus bienes asignados, firma de actas de    |
|                   | recepción, solicitud de traslados y reporte de daños.  |
+-------------------+--------------------------------------------------------+
| AUDITOR           | Control Interno / Revisoría: acceso de solo lectura    |
|                   | global, consulta de kardex, verificación de hash de    |
|                   | actas, reportes de depreciación y bitácora audit_logs. |
+-------------------+--------------------------------------------------------+
```

### 2.2. Entorno Operativo y Restricciones Técnicas
- **Navegadores Soportados:** Google Chrome (versión 100+), Mozilla Firefox (versión 100+), Microsoft Edge, Safari iOS 15+, Chrome Android.
- **Dispositivos Móviles:** Lectura de códigos QR utilizando la cámara trasera del smartphone directamente desde el navegador web (WebRTC / HTML5 QR Scanner).
- **Base de Datos:** PostgreSQL 16 con extensiones criptográficas nativas.
- **Restricción Legal Crítica:** Ninguna sentencia `DELETE` SQL está permitida en tablas de negocio.

---

## 3. REQUISITOS FUNCIONALES (RF)

### MÓDULO 1: AUTENTICACIÓN, USUARIOS Y PERMISOS

#### RF-01: Autenticación Segura y Recuperación de Acceso
- **Descripción:** El sistema debe permitir el ingreso seguro mediante correo electrónico institucional y contraseña hasheada.
- **Entradas:** `email` (string formato email), `password` (string mínimo 8 caracteres con mayúscula, minúscula y número).
- **Flujo Principal:**
  1. El usuario envía sus credenciales a `POST /api/v1/auth/login`.
  2. El sistema verifica que la cuenta esté activa (`is_active = true`) y no eliminada lógicamente (`deleted_at IS NULL`).
  3. Compara el hash con Argon2/Bcrypt. Si es válido, restablece el contador de intentos fallidos y emite un Access Token (JWT) y un Refresh Token.
- **Flujo de Bloqueo:** Si el usuario ingresa 5 contraseñas erróneas consecutivas, la cuenta se bloquea por 30 minutos y se emite una alerta de seguridad al correo registrado.

#### RF-02: Control de Acceso por Roles (RBAC)
- **Descripción:** Cada petición a la API REST debe validar el token JWT y comprobar que el rol del usuario posea privilegios para la ruta solicitada.
- **Regla:** Si un usuario con rol `CUENTADANTE` intenta invocar `POST /api/v1/bienes`, el sistema responderá `HTTP 403 Forbidden`.

---

### MÓDULO 2: SEDES Y CATÁLOGOS

#### RF-03: Gestión de Sedes y Casas de Cultura
- **Descripción:** Permitir la administración de las sedes territoriales donde se ubican los bienes.
- **Campos:** `nombre`, `codigo` (único, ej. `SEDE-01`), `direccion`, `telefono`, `responsable_nombre`.
- **Regla de Negocio:** No se puede desactivar una sede si tiene bienes activos asignados en estado disponible o asignado en ella.

#### RF-04: Catálogo Jerárquico de Categorías
- **Descripción:** Parametrizar las categorías y subcategorías de bienes.
- **Atributos:**
  - `tipo_bien`: Enum (`DEVOLUTIVO`, `CONSUMO`, `CULTURAL`).
  - `vida_util_meses`: Entero que determina los meses de vida útil estimada para depreciación (solo aplica para `DEVOLUTIVO`).
  - `codigo_contable`: Código según plan general de contabilidad pública.

---

### MÓDULO 3: HOJA DE VIDA DEL BIEN Y ETIQUETADO QR

#### RF-05: Registro Individual de Bienes
- **Descripción:** Registro completo de un activo en la tabla `bienes`.
- **Datos Requeridos:**
  - Datos Generales: Nombre, descripción, marca, modelo, serial de fábrica.
  - Clasificación: Categoría, sede actual, cuentadante inicial (opcional si queda en bodega).
  - Estado Físico: Enum (`EXCELENTE`, `BUENO`, `REGULAR`, `MALO`, `INSERVIBLE`).
  - Estado Operativo: Inicialmente `DISPONIBLE` o `ASIGNADO`.
  - Financieros: Valor de adquisición, valor residual, fecha de compra, número de factura o contrato de adquisición, proveedor.
  - Para bienes de consumo: `cantidad_stock` inicial.

#### RF-06: Generación Automática de Placa Única Institucional
- **Descripción:** El sistema debe asignar de forma automática y secuencial la placa de inventario sin intervención manual, garantizando unicidad.
- **Formato:** `SEC-CULT-[AÑO_ACTUAL]-[CONSECUTIVO_5_DIGITOS]` (Ejemplo: `SEC-CULT-2026-00001`).
- **Postcondición:** La placa no puede ser modificada una vez creada.

#### RF-07: Ficha Técnica para Patrimonio Cultural
- **Descripción:** Si la categoría seleccionada tiene `tipo_bien = 'CULTURAL'`, el sistema exigirá el diligenciamiento de los campos específicos de patrimonio, almacenados en la columna `ficha_cultural` (JSONB):
  - `autor`: Nombre del creador o "Anónimo".
  - `tecnica`: Ej. "Óleo sobre tela", "Talla en madera", "Fundición en bronce", "Bordado tradicional".
  - `dimensiones`: Alto, ancho, profundidad o peso.
  - `anio_creacion`: Año exacto o siglo aproximado.
  - `estado_conservacion`: `EXCELENTE`, `BUENO`, `REGULAR`, `EN_RIESGO`, `DETERIORADO`.
  - `avaluo_historico`: Monto estimado pericial.
  - `observaciones_conservacion`: Recomendaciones de temperatura, humedad o iluminación.

#### RF-08: Generación de Etiquetas con Código QR e Impresión
- **Descripción:** Generar un documento PDF con la etiqueta del bien que contiene el logotipo institucional, nombre de la Secretaría, placa de inventario, nombre abreviado del activo y un código QR bidimensional.
- **Contenido del QR:** Enlace web público seguro a la ficha del activo (Ej: `https://inventario.cultura.gov.co/consultar/[UUID]`).
- **Formatos de Salida:** PDF tamaño estándar carta (múltiples etiquetas en cuadrícula) y formato térmico continuo de 50mm x 30mm.

#### RF-09: Consulta Pública Ligera vía QR
- **Descripción:** Cuando cualquier ciudadano o inspector escanea el código QR físico, el sistema presenta una vista pública responsiva y liviana que muestra:
  - Nombre del bien y placa de inventario.
  - Estado físico y operativo.
  - Sede donde debe estar ubicado.
  - Fotografías de referencia.
  - Enlace seguro "Iniciar sesión para gestionar este activo".

#### RF-10: Carga de Evidencias Digitales
- **Descripción:** Permitir adjuntar hasta 5 fotografías (JPEG/PNG/WebP, máx 5MB c/u) y documentos PDF (factura, póliza, concepto técnico).
- **Destino:** Almacenamiento seguro en MinIO/S3 con URLs firmadas temporalmente.

---

### MÓDULO 4: MOVIMIENTOS, ASIGNACIONES, PRÉSTAMOS Y ACTAS

#### RF-11: Asignaciones y Traslados entre Sedes
- **Descripción:** Proceso para cambiar la sede o el cuentadante de uno o varios bienes simultáneamente (selección múltiple / carrito de activos).
- **Validación:** No se puede trasladar un bien que se encuentre en estado `EN_PRESTAMO`, `EN_MANTENIMIENTO` o `DADO_DE_BAJA`.
- **Generación de Acta Oficial:** Se emite un documento PDF numerado (`ACTA-TRAS-[AÑO]-[CONSECUTIVO]`) con:
  - Fecha y hora del movimiento.
  - Datos completos de la sede de origen y sede de destino.
  - Funcionario que entrega y funcionario que recibe (con número de documento y cargo).
  - Tabla detallada con los bienes trasladados (placa, serial, nombre, marca, estado físico al momento de la entrega).
  - Cláusula legal de responsabilidad civil y custodia de bienes públicos.
  - Código Hash SHA-256 de verificación en el pie de página.
  - Espacio para firma física o aceptación digital (PIN / OTP).

#### RF-12: Préstamos para Eventos Culturales y Festivales
- **Descripción:** Módulo especializado para préstamos de instrumentos musicales, consolas de sonido, micrófonos y vestuarios típicos a agrupaciones culturales, juntas de acción comunal o directores de eventos.
- **Datos Registrados:**
  - Solicitante externo: Nombre completo, cédula, teléfono, entidad/comparsa que representa.
  - Evento cultural / motivo del préstamo.
  - Fecha y hora de salida.
  - Fecha y hora límite improrrogable de retorno.
  - Estado físico inicial de cada elemento.
- **Actualización:** Los bienes seleccionados pasan al estado operativo `EN_PRESTAMO`.

#### RF-13: Semáforo y Alertas de Préstamos Vencidos
- **Descripción:** El sistema debe evaluar constantemente las fechas límites de los préstamos:
  - **Verde:** Préstamo dentro del plazo acordado (más de 24 horas restantes).
  - **Amarillo:** Préstamo próximo a vencer (24 horas o menos para el límite). Dispara correo recordatorio automático al solicitante y al almacenista.
  - **Rojo:** Préstamo vencido. Alerta prioritaria en el panel de control del Almacenista y del Jefe de Cultura.

---

### MÓDULO 5: MANTENIMIENTO, BAJAS Y DEPRECIACIÓN

#### RF-14: Bitácora de Mantenimientos
- **Descripción:** Registrar intervenciones técnicas preventivas y correctivas por cada bien.
- **Datos:** Fecha de ingreso al taller, proveedor/luthier/técnico, diagnóstico, descripción de repuestos o ajustes realizados, costo económico y concepto técnico en PDF.
- **Estado Operativo:** El bien cambia temporalmente a `EN_MANTENIMIENTO` y regresa a `DISPONIBLE` o `ASIGNADO` al concluir la reparación.

#### RF-15: Procedimiento de Bajas Justificadas
- **Descripción:** Tramitar la salida definitiva de servicio de un bien por deterioro inservible, obsolescencia tecnológica irrecuperable o hurto debidamente denunciado ante fiscalía.
- **Flujo:**
  1. El Almacenista crea una Solicitud de Baja y adjunta el Dictamen Técnico Pericial (PDF) o la Denuncia de Hurto.
  2. El bien pasa a estado `EN_PROCESO_BAJA`.
  3. El Comité de Bajas aprueba formalmente la solicitud.
  4. Se genera el Acta Oficial de Baja (`ACTA-BAJA-[AÑO]-[CONSECUTIVO]`) con firma electrónica de los miembros del comité.
  5. El bien pasa a estado irrevocable `DADO_DE_BAJA`.
  6. Se bloquea permanentemente cualquier posibilidad de asignación, traslado o préstamo de dicho activo.

#### RF-16: Cálculo de Depreciación Contable Lineal
- **Descripción:** Calcular la depreciación mensual acumulada y el valor en libros de cada bien devolutivo.
- **Fórmula:**
  $$\text{Depreciación Mensual} = \frac{\text{Valor Adquisición} - \text{Valor Residual}}{\text{Vida Útil en Meses}}$$
- **Exclusión Expresa:** Los bienes con categoría de tipo `CULTURAL` están exentos de este cálculo.

---

### MÓDULO 6: REPORTES, PAZ Y SALVO Y AUDITORÍA

#### RF-17: Certificado de Paz y Salvo de Inventario
- **Descripción:** Emisión del documento oficial que certifica que un funcionario, docente o contratista no tiene bienes públicos pendientes bajo su cuentadancia.
- **Regla:** Si el usuario tiene al menos un bien con `cuentadante_actual_id = user.id` y `estado_operativo != 'DADO_DE_BAJA'`, el sistema bloqueará la generación del Paz y Salvo y listará los pendientes.

#### RF-18: Exportación de Reportes Dinámicos
- **Formatos:** Excel (.xlsx estructurado con fórmulas) y PDF institucional con membrete.
- **Reportes Disponibles:**
  - Inventario General Valorizado (por sede, por categoría y por estado).
  - Inventario Individual por Cuentadante.
  - Censo de Patrimonio Cultural y Obras de Arte con Estado de Conservación.
  - Relación de Préstamos Activos y Vencidos.
  - Histórico de Activos Dados de Baja.

#### RF-19: Trazabilidad y Caja Negra de Auditoría
- **Descripción:** Interfaz de consulta para el Auditor donde se visualiza el registro inalterable de la tabla `audit_logs`.
- **Filtros:** Por usuario, por rango de fechas, por tabla afectada y por tipo de operación (`INSERT`, `UPDATE`, `SOFT_DELETE`).
- **Visor Diff:** Comparador visual entre `datos_anteriores` y `datos_nuevos` en formato JSON con resaltado de cambios.

---

## 4. REQUISITOS NO FUNCIONALES (RNF - ISO/IEC 25010)

| ID | Dimensión de Calidad | Especificación Técnica Medible |
| :--- | :--- | :--- |
| **RNF-01** | **Rendimiento y Eficiencia** | Tiempo de respuesta de endpoints de consulta < 1.5s en el percentil 95 (P95) para 100,000 registros de bienes con paginación de 50 elementos. |
| **RNF-02** | **Generación de Etiquetas** | Generación y renderizado de etiqueta PDF con QR en < 1 segundo. |
| **RNF-03** | **Seguridad Criptográfica** | Hasheo de contraseñas con Argon2id o Bcrypt (coste mínimo 10). Tokens JWT firmados con clave simétrica HS256 o asimétrica RS256 de al menos 256 bits. |
| **RNF-04** | **Protección de Datos** | Parametrización estricta de consultas SQL vía Prisma ORM (cero vulnerabilidad a Inyecciones SQL según OWASP Top 10). |
| **RNF-05** | **Integridad de Documentos** | Cada acta PDF generada debe contener en su pie de página su firma digital hash SHA-256 inmutable calculada sobre su contenido. |
| **RNF-06** | **Disponibilidad y Resiliencia** | Disponibilidad garantizada de 99.5% en horario hábil. Contenedores Docker auto-recuperables con reinicio automático (`restart: unless-stopped`). |
| **RNF-07** | **Accesibilidad y Usabilidad** | Cumplimiento del nivel AA de las pautas WCAG 2.1 (relación de contraste de texto mínimo 4.5:1, etiquetas ARIA completas y navegación por teclado). |
| **RNF-08** | **Políticas de Respaldo (Backup)** | Volcado diario automático de base de datos (`pg_dump`) y sincronización de MinIO con retención de 30 días. RPO < 24 horas y RTO < 2 horas. |

---

## 5. REGLAS DE NEGOCIO DEL SISTEMA (RN)

- **RN-01 (Unicidad de Placa):** No pueden existir dos bienes en el sistema con el mismo código de placa de inventario, aun si uno de ellos está en estado dado de baja.
- **RN-02 (Custodia Obligatoria en Devolutivos):** Todo bien devolutivo que no se encuentre físicamente en bodega bajo la cuentadancia general del Almacenista debe tener obligatoriamente un funcionario cuentadante asignado.
- **RN-03 (Impedimento de Préstamo a Deudores):** Si un solicitante externo tiene un préstamo registrado con estado vencido sin devolver, el sistema impedirá autorizarle nuevos préstamos de bienes culturales.
- **RN-04 (Inmutabilidad de Actas Emitidas):** Una vez que un acta de traslado o baja ha sido formalizada y firmada, sus datos no pueden ser editados. Cualquier corrección requiere emitir un Acta de Corrección/Aclaratoria con su propio hash y consecutivo.
- **RN-05 (Protección Patrimonial):** Los bienes clasificados como patrimonio cultural no pueden ser dados de baja por simple obsolescencia; requieren concepto vinculante del Consejo Departamental/Nacional de Patrimonio Cultural.
