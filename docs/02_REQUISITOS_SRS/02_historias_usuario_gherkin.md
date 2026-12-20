# HISTORIAS DE USUARIO Y CRITERIOS DE ACEPTACIÓN (FORMATO GHERKIN)
## Sistema de Gestión de Inventario - Secretaría de Cultura

Este documento contiene las Historias de Usuario formales que sirven como directrices operativas exactas para el desarrollo del software con **Antigravity**. Cada historia incluye criterios de aceptación redactados bajo el estándar **Gherkin** (`Dado que / Cuando / Entonces`).

---

### ÍNDICE DE HISTORIAS DE USUARIO
- **HU-01:** Inicio de sesión seguro con protección contra ataques de fuerza bruta.
- **HU-02:** Gestión de sedes y espacios culturales descentralizados.
- **HU-03:** Registro de activo devolutivo con generación automática de placa única y etiqueta QR.
- **HU-04:** Registro de obra de arte o patrimonio cultural con ficha técnica especializada.
- **HU-05:** Ingesta y validación masiva de bienes mediante plantilla Excel.
- **HU-06:** Escaneo y consulta pública de la ficha básica del activo mediante código QR.
- **HU-07:** Asignación y traslado masivo de bienes con generación de Acta oficial y hash SHA-256.
- **HU-08:** Préstamo temporal de instrumentos para festival cultural con semáforo de vencimiento.
- **HU-09:** Retorno e inspección física de bienes prestados con actualización de Kardex.
- **HU-10:** Trámite de baja de un bien inservible con soporte técnico y bloqueo definitivo.
- **HU-11:** Emisión de Certificado de Paz y Salvo de inventario para desvinculación laboral.
- **HU-12:** Auditoría forense inmutable mediante visor de pistas de auditoría (Audit Logs).

---

### HU-01: Inicio de Sesión Seguro con Bloqueo por Fuerza Bruta
```gherkin
Característica: Autenticación de Usuarios y Seguridad de Cuentas
  Como Funcionario o Almacenista de la Secretaría de Cultura
  Quiero autenticarme con mis credenciales institucionales
  Para acceder a los módulos autorizados según mi rol.

  Escenario: Inicio de sesión exitoso
    Dado que existe un usuario registrado con email "almacen@cultura.gov.co" y rol "ALMACENISTA"
    Y la cuenta se encuentra activa ("is_active = true") y no eliminada lógicamente
    Cuando envío una petición POST a "/api/v1/auth/login" con:
      | Campo | Valor |
      | email | almacen@cultura.gov.co |
      | password | SecreCult2026*! |
    Entonces el sistema responde con código HTTP 200 OK
    Y retorna un JSON con "accessToken" (JWT duración 15 minutos), "refreshToken" y perfil de usuario
    Y registra la sesión en "audit_logs" con la dirección IP de origen.

  Escenario: Bloqueo de cuenta tras 5 intentos fallidos consecutivos
    Dado que un usuario intenta ingresar repetidamente con una contraseña errónea
    Cuando se alcanza el 5° intento fallido dentro de una ventana de 15 minutos
    Entonces el sistema bloquea temporalmente la cuenta por 30 minutos
    Y responde con código HTTP 423 Locked y el mensaje "Cuenta bloqueada temporalmente por seguridad"
    Y envía una alerta de seguridad por correo electrónico al titular de la cuenta.
```

---

### HU-02: Gestión de Sedes y Espacios Culturales
```gherkin
Característica: Administración de Sedes Territoriales
  Como Super Administrador de TIC
  Quiero registrar una nueva Casa de la Cultura barrial
  Para habilitarla como punto de custodia y destino de activos culturales.

  Escenario: Registro exitoso de una nueva sede
    Dado que estoy autenticado como "SUPER_ADMIN"
    Cuando envío una petición POST a "/api/v1/sedes" con:
      | Campo | Valor |
      | nombre | Casa de la Cultura Comuna 4 - Los Fundadores |
      | codigo | SEDE-CC-04 |
      | direccion | Carrera 15 # 45-20 Barrio La Paz |
      | telefono | 6067891234 |
      | responsable_nombre | Marta Elena Quintero |
    Entonces el sistema crea la sede con un UUID único y "is_active = true"
    Y genera un registro en "audit_logs" con acción "INSERT"
    Y la sede queda disponible de inmediato para selección en altas y traslados.

  Escenario: Intento de desactivar una sede con bienes activos a cargo
    Dado que la sede "SEDE-CC-04" tiene 25 instrumentos musicales asignados
    Cuando el administrador intenta desactivar la sede marcando "is_active = false"
    Entonces el sistema rechaza la operación con código HTTP 400 Bad Request
    Y muestra el error "No se puede desactivar la sede: existen 25 bienes activos asignados en ella".
```

---

### HU-03: Registro de Activo Devolutivo con Placa Única y Etiqueta QR
```gherkin
Característica: Alta de Bienes Devolutivos y Marcación QR
  Como Almacenista
  Quiero registrar una consola de sonido digital para el auditorio central
  Para ingresarla al inventario con su placa oficial y generar la etiqueta adhesiva con código QR.

  Escenario: Alta de bien devolutivo con consecutivo automático
    Dado que me encuentro autenticado con rol "ALMACENISTA"
    Cuando diligencio el formulario de registro con:
      | Campo | Valor |
      | nombre | Consola Digital de Audio 32 Canales |
      | marca | Behringer |
      | modelo | X32 Compact |
      | serial_fabricante | BEH-X32-908123 |
      | categoria_id | [UUID Categoría Sonido y Grabación] |
      | sede_actual_id | [UUID Sede Central] |
      | estado_fisico | EXCELENTE |
      | valor_adquisicion | 12500000.00 |
      | fecha_adquisicion | 2026-04-10 |
      | numero_factura_contrato | CONTRATO-CULT-2026-089 |
    Y presiono el botón "Registrar Activo"
    Entonces el sistema genera automáticamente la placa con formato "SEC-CULT-2026-00055"
    Y establece "estado_operativo" en "DISPONIBLE"
    Y guarda el activo en la base de datos
    Y genera un archivo PDF con la etiqueta que contiene el código QR de consulta
    Y registra la acción "INSERT" en "audit_logs" incluyendo el snapshot JSON del bien.
```

---

### HU-04: Registro de Obra de Arte con Ficha Técnica Cultural
```gherkin
Característica: Registro de Bienes Culturales y Patrimoniales
  Como Curador o Almacenista de la Secretaría
  Quiero registrar una escultura histórica de bronce donada a la entidad
  Para catalogarla con su ficha técnica patrimonial sin aplicar depreciación lineal.

  Escenario: Registro de escultura con ficha técnica patrimonial
    Dado que estoy autenticado con rol "ALMACENISTA"
    Y selecciono una categoría cuyo "tipo_bien" es "CULTURAL"
    Cuando completo los datos generales y la ficha técnica cultural:
      | Campo Ficha | Valor |
      | autor | Maestro Rodrigo Arenas Betancourt |
      | tecnica | Fundición en bronce a la cera perdida |
      | dimensiones | 185 cm alto x 90 cm ancho x 75 cm fondo |
      | anio_creacion | 1974 |
      | estado_conservacion | BUENO |
      | avaluo_historico | 85000000.00 |
      | tipo_patrimonio | Escultura Monumental Mueble |
    Y adjunto 4 fotografías de diferentes ángulos en formato WebP
    Entonces el sistema guarda la información técnica en la columna JSONB "ficha_cultural"
    Y marca el activo con cálculo de depreciación igual a 0.00
    Y emite la ficha técnica catalográfica en PDF institucional.
```

---

### HU-05: Ingesta y Validación Masiva vía Plantilla Excel
```gherkin
Característica: Carga Masiva de Inventario desde Excel
  Como Almacenista
  Quiero cargar un archivo Excel con 200 instrumentos musicales de las bandas municipales
  Para incorporarlos al sistema sin tener que digitarlos uno a uno.

  Escenario: Validación previa y reporte de inconsistencias
    Dado que tengo una plantilla oficial en formato ".xlsx"
    Y una de las filas contiene un número de serial ya existente en el sistema
    Cuando subo el archivo al módulo de "Importación Masiva"
    Entonces el sistema analiza el archivo en memoria sin guardar en la base de datos
    Y muestra una tabla de previsualización con semáforo de validación:
      | Fila | Bien | Estado Validación | Detalle del Error |
      | 14 | Trompeta Sib Yamaha | ERROR | "El serial YAM-7721 ya se encuentra registrado en el activo SEC-CULT-2025-00120" |
    Y deshabilita el botón "Confirmar e Importar" hasta que el usuario corrija el archivo.

  Escenario: Carga masiva exitosa con generación secuencial de placas
    Dado que el archivo Excel ha superado el 100% de las validaciones de campos y no contiene duplicados
    Cuando presiono el botón "Confirmar e Importar"
    Entonces el sistema ejecuta una transacción atómica en la base de datos
    Y genera las placas consecutivas para cada fila
    Y crea los registros correspondientes en "bienes"
    Y genera un reporte descargable en Excel con la correspondencia entre la fila original y la placa asignada.
```

---

### HU-06: Escaneo y Consulta Pública de la Ficha Básica vía QR
```gherkin
Característica: Verificación Física en Campo mediante Código QR
  Como Inspector de Control Interno o Ciudadano
  Quiero escanear con la cámara de mi teléfono la etiqueta pegada a una guitarra clásica
  Para verificar al instante si el bien pertenece a la Secretaría y en qué sede debe estar.

  Escenario: Lectura del código QR sin autenticación previa
    Dado que escaneo el código QR impreso en el instrumento placa "SEC-CULT-2026-00078"
    Cuando mi navegador carga la URL pública del activo
    Entonces el sistema presenta una página web ligera y responsive que muestra:
      | Campo Visible | Valor Ejemplo |
      | Entidad | Secretaría de Cultura |
      | Placa | SEC-CULT-2026-00078 |
      | Bien | Guitarra Clásica de Concierto |
      | Marca / Modelo | Alhambra 7P |
      | Sede Asignada | Escuela Municipal de Música - Sede Norte |
      | Estado Físico | BUENO |
    Y NO muestra datos sensibles (valor contable, cédula del cuentadante)
    Y presenta un botón "Acceso Funcionarios" para ingresar a la gestión avanzada con credenciales.
```

---

### HU-07: Asignación y Traslado Masivo con Acta y Hash SHA-256
```gherkin
Característica: Traslado de Bienes y Emisión de Acta Oficial
  Como Almacenista
  Quiero trasladar 10 atriles metálicos y 2 teclados desde la Bodega Central hacia la Casa de la Cultura Sur
  Para dotar la nueva sala de ensayos mediante un acta oficial firmada.

  Escenario: Emisión de Acta de Traslado con Hash Criptográfico
    Dado que selecciono los 12 bienes disponibles en la Bodega Central
    Cuando selecciono la opción "Generar Traslado"
    E indico como destino "Casa de la Cultura Sur"
    Y selecciono al cuentadante receptor "Profesor Jorge Iván Martínez"
    Y confirmo la transacción
    Entonces el sistema actualiza "sede_actual_id" y "cuentadante_actual_id" de los 12 bienes
    Y crea un registro en "movimientos" con consecutivo "ACTA-TRAS-2026-00034"
    Y asocia los 12 bienes en "movimiento_detalles"
    Y calcula el hash SHA-256 sobre el contenido del acta
    Y genera el documento PDF oficial con el hash impreso en el pie de página
    Y envía un correo al docente para la firma/aceptación digital del acta.
```

---

### HU-08: Préstamo Temporal para Festival Cultural con Semáforo
```gherkin
Característica: Préstamo de Equipos a Terceros para Eventos Culturales
  Como Almacenista
  Quiero autorizar el préstamo de 4 micrófonos inalámbricos y 2 bafles activos para el Festival de Teatro Callejero
  Para apoyar el evento comunitario con un compromiso formal de devolución fechado.

  Escenario: Registro de préstamo temporal con fecha perentoria
    Dado que los equipos están en estado "DISPONIBLE"
    Cuando registro el movimiento de tipo "PRESTAMO" con:
      | Campo | Valor |
      | Solicitante Externo | Andrés Felipe Caicedo |
      | Cédula Solicitante | 1.112.345.678 |
      | Teléfono | 3157894512 |
      | Evento | XII Festival de Teatro Callejero de la Montaña |
      | Fecha Devolución Límite | 2026-08-20 18:00 |
    Entonces los bienes cambian su "estado_operativo" a "EN_PRESTAMO"
    Y el préstamo se visualiza en el panel con semáforo "VERDE"
    Y se programa un recordatorio automático que se enviará 24 horas antes de la fecha límite.
```

---

### HU-09: Retorno e Inspección Física de Bienes Prestados
```gherkin
Característica: Devolución de Préstamo y Verificación Física
  Como Almacenista
  Quiero registrar el reintegro de los micrófonos prestados para el festival
  Para verificar su estado físico y reintegrarlos al inventario disponible.

  Escenario: Devolución con novedad física (daño leve)
    Dado que el solicitante entrega los micrófonos en la bodega
    Cuando accedo al módulo de "Devolución de Préstamo"
    E inspecciono los bienes, detectando que uno de los micrófonos presenta rejilla abollada
    Entonces marco dicho micrófono con estado físico "REGULAR" y registro la observación técnica
    Y los otros micrófonos se confirman en estado "BUENO"
    Y el sistema cierra el préstamo con fecha real de devolución
    Y genera el Acta Oficial de Devolución con constancia de la novedad
    Y actualiza el Kardex de cada activo.
```

---

### HU-10: Trámite de Baja de Activo Inservible y Bloqueo Definitivo
```gherkin
Característica: Proceso Formal de Baja de Inventario
  Como Almacenista y Miembro del Comité de Bajas
  Quiero dar de baja un amplificador de guitarra quemado cuyo arreglo cuesta más que su reposición
  Para retirarlo del inventario activo cumpliendo las normas de control fiscal.

  Escenario: Aprobación de baja con concepto técnico y bloqueo
    Dado que el amplificador placa "SEC-CULT-2024-00102" está en estado físico "INSERVIBLE"
    Cuando adjunto el Concepto Técnico Pericial en PDF expedido por el servicio técnico
    Y el Comité de Bajas registra la aprobación mediante Acta de Comité N° 05
    Entonces el sistema genera el Acta Oficial de Baja "ACTA-BAJA-2026-00012"
    Y cambia el estado del bien a "DADO_DE_BAJA"
    Y bloquea permanentemente cualquier edición de cuentadante, sede o traslado
    Y el registro permanece en la base de datos para efectos de consulta y fiscalización histórica (Soft Delete / Estado Final).
```

---

### HU-11: Emisión de Paz y Salvo de Inventario
```gherkin
Característica: Expedición de Paz y Salvo de Responsabilidad Fiscal
  Como Funcionario o Docente de Casas de Cultura
  Quiero descargar mi certificado de Paz y Salvo de inventario
  Para adjuntarlo a mi trámite de retiro laboral o liquidación de contrato de servicios.

  Escenario: Emisión exitosa de Paz y Salvo
    Dado que el funcionario "Luis Alfredo Morales" entregó formalmente todos los activos a su cargo
    Y el sistema verifica en la base de datos:
      """
      SELECT COUNT(*) FROM bienes 
      WHERE cuentadante_actual_id = [ID_LUIS] 
        AND estado_operativo NOT IN ('DADO_DE_BAJA') 
        AND deleted_at IS NULL;
      """
    Y el resultado es 0 bienes pendientes
    Cuando presiono el botón "Generar Certificado de Paz y Salvo"
    Entonces el sistema genera un PDF con código de verificación QR y firma digital del Almacenista General
    Y registra la expedición del certificado en "audit_logs".
```

---

### HU-12: Auditoría Forense Inmutable (Audit Logs)
```gherkin
Característica: Pista de Auditoría para Órganos de Control
  Como Auditor de Control Interno
  Quiero consultar el historial de modificaciones sufridas por un piano de cola
  Para verificar quién cambió su valor contable o su sede física en los últimos 2 años.

  Escenario: Consulta del historial forense de un activo
    Dado que estoy autenticado con rol "AUDITOR"
    Cuando accedo al módulo de "Pistas de Auditoría" e ingreso la placa "SEC-CULT-2025-00003"
    Entonces el sistema lista cronológicamente todos los eventos de la tabla "audit_logs":
      | Fecha / Hora | Usuario | Acción | Campo Modificado | Valor Anterior | Valor Nuevo | IP Origen |
      | 2026-02-10 14:30 | Almacenista 1 | UPDATE | sede_actual_id | Bodega Central | Teatro Principal | 192.168.1.45 |
    Y me permite abrir el visor comparativo JSON (Diff)
    Y no presenta ninguna opción de edición o eliminación de dichos logs.
```
