# MATRIZ DE INTERESADOS (STAKEHOLDERS) Y GOBERNANZA RACI
## Sistema de Gestión de Inventario - Secretaría de Cultura

---

### 1. IDENTIFICACIÓN Y ANÁLISIS DE INTERESADOS

| ID | Interesado | Rol Institucional | Nivel de Poder | Nivel de Interés | Expectativas Clave | Estrategia de Gestión |
| :---: | :--- | :--- | :---: | :---: | :--- | :--- |
| **STK-01** | **Secretario(a) de Cultura** | Patrocinador y Representante Legal | **ALTO** | **ALTO** | Cumplimiento contractual, cero hallazgos fiscales de Contraloría y modernización tecnológica. | Informar periódicamente con reportes ejecutivos e hitos de entrega. |
| **STK-02** | **Almacenista General** | Líder Operativo de Inventarios | **MEDIO** | **ALTO** | Facilidad para ingresar bienes, generar códigos QR rápidos, emitir actas oficiales sin errores y controlar préstamos. | Participación continua en diseño de pantallas, pruebas UAT y validación diaria. |
| **STK-03** | **Director(a) de TIC** | Validador Técnico y de Infraestructura | **ALTO** | **MEDIO** | Código limpio, arquitectura mantenible, seguridad en servidores, base de datos relacional robusta y copias de seguridad. | Sesiones de revisión técnica de arquitectura, despliegue con Docker y documentación OpenAPI. |
| **STK-04** | **Jefe de Control Interno / Auditor** | Órgano de Control y Vigilancia | **ALTO** | **MEDIO** | Pistas de auditoría inmutables, kardex transparente, justificación legal de bajas y cero borrado físico de activos. | Presentación de módulos de auditoría, bitácoras de logs y exportación de reportes de fiscalización. |
| **STK-05** | **Directores de Casas de Cultura / Teatros** | Cuentadantes Principales | **MEDIO** | **ALTO** | Saber exactamente qué equipos están en su sede y formalizar traslados sin papeleos extensos. | Capacitación en firma digital/aceptación de actas y consulta móvil de bienes a cargo. |
| **STK-06** | **Docentes de Música y Directores de Bandas** | Cuentadantes Operativos | **BAJO** | **ALTO** | Proceso ágil para préstamo de instrumentos a estudiantes y mantenimiento de instrumentos dañados. | Interfaz móvil simplificada y sistema de alertas para devolución de instrumentos prestados. |
| **STK-07** | **Líderes Comunitarios y Gestores Culturales** | Solicitantes Externos de Préstamos | **BAJO** | **MEDIO** | Acceso a préstamos temporales para fiestas patronales, festivales y comparsas. | Formulario claro de salida temporal con constancia de estado físico y compromiso de entrega. |

---

### 2. MATRIZ DE RESPONSABILIDAD RACI

Definición de roles RACI:
- **R (Responsible):** Quien ejecuta la tarea o actividad.
- **A (Accountable):** Quien aprueba y asume la responsabilidad final de la entrega.
- **C (Consulted):** Quien proporciona insumos o es consultado por su criterio técnico/legal.
- **I (Informed):** Quien recibe notificación del resultado de la actividad.

| Fase / Entregable del Proyecto | Secretario Cultura | Almacenista | Director TIC | Control Interno | Cuentadantes | Equipo Desarrollo |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **1. Definición de Requisitos y Alcance (SRS)** | A | C | C | C | I | R |
| **2. Aprobación de Arquitectura y Stack Tecnológico** | I | I | A | C | I | R |
| **3. Aprobación del Modelo de Base de Datos y DDL** | I | C | A | C | I | R |
| **4. Sprint 1: Seguridad, JWT, RBAC y Audit Logs** | I | I | A | C | I | R |
| **5. Sprint 2: Registro de Bienes y Etiquetas QR** | I | A | C | I | I | R |
| **6. Sprint 3: Asignaciones, Traslados y Actas PDF** | I | A | C | C | C | R |
| **7. Sprint 3: Préstamos para Eventos y Alertas** | I | A | I | I | C | R |
| **8. Sprint 4: Bajas y Bitácora de Mantenimiento** | C | A | I | C | I | R |
| **9. Migración de Datos desde Plantillas Excel** | I | A | C | I | I | R |
| **10. Pruebas de Aceptación de Usuario (UAT)** | I | A | C | C | I | R |
| **11. Capacitación de Usuarios por Roles** | I | R | I | I | A | R |
| **12. Acta de Entrega y Liquidación Final** | A | C | C | C | I | R |

---

### 3. GOBERNANZA Y COMITÉ DE CONTROL DE CAMBIOS

Cualquier modificación al alcance definido en el SRS o en la estructura de datos deberá someterse al siguiente procedimiento:
1. **Solicitud de Cambio:** Redactada por el solicitante indicando justificación técnica, impacto en el cronograma y beneficios para la Secretaría.
2. **Evaluación de Impacto:** Realizada por el Director de TIC y el Almacenista en un plazo máximo de 3 días hábiles.
3. **Decisión del Comité:** Aprobación formal por el Secretario(a) de Cultura si implica adición de tiempo o alcance contractual.
