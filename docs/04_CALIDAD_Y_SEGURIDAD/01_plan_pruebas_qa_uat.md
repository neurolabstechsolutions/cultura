# PLAN DE PRUEBAS DE SOFTWARE (QA) Y ACEPTACIÓN DE USUARIO (UAT)
## Sistema de Gestión de Inventario - Secretaría de Cultura
**Versión:** 1.0  
**Enfoque:** Pruebas Automatizadas (TDD/BDD) y Validación de Aceptación Contractual  

---

## 1. OBJETIVOS DEL PLAN DE PRUEBAS

Garantizar que el sistema cumpla con:
1. El 100% de los Requisitos Funcionales (RF-01 a RF-19) y No Funcionales (RNF-01 a RNF-08) descritos en el SRS.
2. Cero tolerancia a eliminación física de datos (**Soft Delete Estricto**).
3. Integridad y veracidad de las pistas de auditoría inmutables en la tabla `audit_logs`.
4. Validez legal de las actas oficiales mediante verificación del hash SHA-256.
5. Obtención formal de la **Firma del Acta de Aceptación UAT** por parte de la Secretaría de Cultura.

---

## 2. NIVELES DE PRUEBA Y ESTRATEGIA TÉCNICA

```
+---------------------------------------------------------------------------------+
|                                 PIRÁMIDE DE PRUEBAS                             |
+---------------------------------------------------------------------------------+
|  [UAT] Pruebas de Aceptación con Usuarios Finales (Almacén, Cultura, TIC)       |
+---------------------------------------------------------------------------------+
|  [E2E] Pruebas de Flujos Completos en Navegador (Playwright / Cypress)          |
+---------------------------------------------------------------------------------+
|  [INTEGRACIÓN] Pruebas de API REST + Base de Datos Real (Supertest + NestJS)    |
+---------------------------------------------------------------------------------+
|  [UNITARIAS] Funciones Puras, Cálculo de Hash, Placas y Depreciación (Jest)     |
+---------------------------------------------------------------------------------+
```

### 2.1. Pruebas Unitarias (Jest / Vitest)
- **Cobertura Objetivo:** > 85% de ramas de código en servicios de negocio.
- **Módulos Críticos a Probar:**
  - `PlacaGeneratorService`: Generación secuencial sin saltos, formato `SEC-CULT-[AÑO]-[CONSECUTIVO]`, manejo de cambio de año fiscal.
  - `HashIntegrityService`: Cálculo determinista del hash SHA-256 de las actas a partir de su contenido vectorial.
  - `DepreciacionService`: Cálculo mensual de depreciación lineal con valor residual, y validación estricta de depreciación = 0.00 para categorías de tipo `CULTURAL`.
  - `QrCodeService`: Codificación adecuada de la URL de consulta pública y generación de buffers PNG/SVG sin corrupción.

### 2.2. Pruebas de Integración (Supertest + Base de Datos en Test Container)
- **Seguridad RBAC:** Verificar que usuarios autenticados con rol `CUENTADANTE` o `AUDITOR` no puedan ejecutar operaciones de escritura en `/api/v1/bienes` o `/api/v1/movimientos`.
- **Bloqueo por Fuerza Bruta:** Ejecutar 5 intentos de login erróneos y verificar respuesta `HTTP 423 Locked`.
- **Audit Interceptor:** Ejecutar un `PATCH /api/v1/bienes/[id]` y verificar que en la base de datos se inserte un registro en `audit_logs` con `datos_anteriores` y `datos_nuevos` correctos.
- **Soft Delete:** Ejecutar `DELETE /api/v1/bienes/[id]` y verificar que el registro permanezca en la base de datos con `deleted_at IS NOT NULL`, y que las consultas normales `GET /api/v1/bienes` no lo retornen.

### 2.3. Pruebas de Carga y Rendimiento (k6)
- **Escenario:** 50 usuarios virtuales concurrentes navegando el inventario y filtrando bienes en el catálogo durante 5 minutos.
- **Criterio de Aceptación:** P95 < 1.500 ms y tasa de error HTTP < 0.1%.

---

## 3. MATRIZ DE CASOS DE PRUEBA CRÍTICOS (TEST SUITE)

| ID Caso | Módulo | Descripción de la Prueba | Resultado Esperado | Prioridad |
| :---: | :--- | :--- | :--- | :---: |
| **TC-01** | Auth | Login con credenciales válidas. | HTTP 200, JWT emitido con claims de rol correctos. | Alta |
| **TC-02** | Auth | 5 intentos de contraseña errónea en < 15 min. | Cuenta bloqueada por 30 min (HTTP 423). | Alta |
| **TC-03** | RBAC | Cuentadante intenta crear una nueva sede. | HTTP 403 Forbidden. | Alta |
| **TC-04** | Bienes | Alta de activo devolutivo sin número de serie. | Se guarda con serial NULL y placa generada automáticamente. | Media |
| **TC-05** | Bienes | Intento de alta con placa duplicada manual. | Error de validación previo o constraint violada (HTTP 409). | Alta |
| **TC-06** | Cultura | Alta de bien cultural sin autor ni técnica. | Validación DTO rechaza con HTTP 400 indicando campos faltantes. | Alta |
| **TC-07** | QR | Generación de etiqueta PDF térmica. | Buffer PDF válido con dimensiones 50x30mm y QR legible. | Alta |
| **TC-08** | Movimientos | Traslado masivo de 10 activos entre sedes. | Actualización atómica en BD y generación de Acta con SHA-256. | Alta |
| **TC-09** | Préstamos | Registro de préstamo con fecha límite en el pasado. | Error de validación: fecha límite debe ser futura. | Media |
| **TC-10** | Bajas | Baja de bien sin adjuntar concepto técnico. | Rechazo de solicitud: el soporte documental es obligatorio. | Alta |
| **TC-11** | Paz y Salvo | Solicitud de Paz y Salvo para funcionario con 1 bien activo. | Sistema bloquea emisión y lista el bien pendiente. | Alta |
| **TC-12** | Auditoría | Modificación de sede de un bien. | Se genera registro inmutable en `audit_logs` con IP y usuario. | Alta |

---

## 4. PROTOCOLO Y ACTA DE PRUEBAS DE ACEPTACIÓN DE USUARIO (UAT)

Las pruebas UAT se llevarán a cabo en el entorno de pre-producción (Staging) con datos reales anonimizados o inventario piloto (mínimo 100 activos físicos).

### Formato de Acta de Pruebas de Aceptación de Usuario (UAT)

```
================================================================================
          SECRETARÍA DE CULTURA - ACTA DE PRUEBAS DE ACEPTACIÓN (UAT)
================================================================================
Proyecto: Sistema de Gestión de Inventario y Bienes Culturales (SIG-CULTURA)
Fecha de Ejecución de Pruebas: _____________________________
Lugar: Bodega Central de Inventarios / Oficina de TIC

CRITERIOS VERIFICADOS Y APROBADOS EN CAMPO:
[ ] 1. Inicio de sesión y restricciones de acceso por rol (Super Admin, Almacén, Cuentadante, Auditor).
[ ] 2. Registro exitoso de activos devolutivos, de consumo e instrumentos musicales.
[ ] 3. Registro de obras de arte patrimoniales con su ficha técnica catalográfica.
[ ] 4. Generación, impresión física y lectura con smartphone de etiquetas adhesivas con código QR.
[ ] 5. Asignación de activos a cuentadantes y generación de Acta Oficial con hash SHA-256.
[ ] 6. Préstamo de instrumentos a agrupaciones para eventos y verificación de alertas por correo.
[ ] 7. Trámite de baja de un bien inservible con soporte técnico y comprobación de bloqueo.
[ ] 8. Emisión de Certificado de Paz y Salvo de Inventario libre de errores.
[ ] 9. Exportación de reportes consolidados en formato Excel y PDF.
[ ] 10. Comprobación en base de datos de cero borrado físico y registro de pistas en audit_logs.

OBSERVACIONES O SALVEDADES DE LA COMISIÓN:
________________________________________________________________________________
________________________________________________________________________________

CERTIFICACIÓN DE CONFORMIDAD:
Los abajo firmantes, en representación de la Secretaría de Cultura y la Dirección de TIC,
certifican que las pruebas UAT fueron ejecutadas a satisfacción, cumpliendo con los
requisitos contractuales y autorizan el paso a Despliegue en Producción.

_______________________________            _______________________________
       ALMACENISTA GENERAL                      DIRECTOR(A) DE TIC
   Líder Operativo de Pruebas                 Validador Técnico Oficial

_______________________________            _______________________________
  DELEGADO DE CONTROL INTERNO             SECRETARIO(A) DE DESPACHO DE CULTURA
       Órgano Fiscalizador                        Aprobador Final
================================================================================
```
