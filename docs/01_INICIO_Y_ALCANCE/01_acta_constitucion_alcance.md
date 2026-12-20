# ACTA DE CONSTITUCIÓN Y ALCANCE DEL PROYECTO (PROJECT CHARTER)
## Sistema de Gestión de Inventario Público y Patrimonio Cultural
**Entidad:** Secretaría de Cultura  
**Fecha de Elaboración:** Noviembre 2026  
**Versión:** 1.0  
**Estado:** Aprobado para Desarrollo  

---

### 1. INFORMACIÓN GENERAL DEL PROYECTO
- **Nombre Oficial:** Sistema de Gestión, Control Físico y Trazabilidad de Inventario y Bienes Culturales (SIG-CULTURA).
- **Entidad Contratante:** Secretaría de Cultura Departamental / Municipal.
- **Área Líder y Usuaria:** Coordinación de Almacén, Inventarios y Casas de la Cultura.
- **Área Técnica:** Dirección de Tecnologías de la Información y las Comunicaciones (TIC).
- **Órgano de Control Asesor:** Oficina de Control Interno / Revisoría Fiscal.

---

### 2. JUSTIFICACIÓN Y MARCO LEGAL
La gestión de los recursos públicos exige un estricto control administrativo, fiscal y disciplinario sobre los activos del Estado. La Secretaría de Cultura custodia no solo activos muebles estándar (computadores, mobiliario, vehículos), sino un volumen representativo de **bienes de uso cultural intensivo** (consolas de sonido, micrófonos, proyectores, instrumentos musicales de bandas y orquestas formativas) y **bienes de patrimonio cultural** (obras de arte, esculturas, archivos históricos y vestuarios folclóricos tradicionales).

El marco normativo que rige este sistema comprende:
1. **Régimen de Contabilidad Pública:** Normas Internacionales de Contabilidad del Sector Público (NICSP) sobre Propiedad, Planta y Equipo, y Bienes de Patrimonio Histórico y Cultural.
2. **Estatuto de Contratación Pública:** Trazabilidad de bienes adquiridos mediante contratos públicos, facturas y actas de liquidación.
3. **Control Fiscal y Responsabilidad de Cuentadantes:** Obligatoriedad de amparar cada activo con un funcionario responsable (cuentadante) mediante actas oficiales de entrega, evitando el detrimento patrimonial.
4. **Ley General de Cultura y Protección de Patrimonio:** Obligación de elaborar inventarios técnicos periódicos del patrimonio mueble con fichas de conservación y valoración histórica.

---

### 3. OBJETIVOS DEL PROYECTO

#### 3.1. Objetivo General
Desarrollar y poner en producción una plataforma tecnológica web y móvil para el control integral, asignación, seguimiento, préstamo, mantenimiento, depreciación y baja de los bienes de la Secretaría de Cultura, garantizando la trazabilidad histórica de cada activo y la validez jurídica de sus movimientos mediante actas con hash criptográfico SHA-256.

#### 3.2. Objetivos Específicos
1. **Identificación Física y Rápida:** Implementar un esquema automatizado de placas únicas institucionales y generación de etiquetas adhesivas con códigos QR para lectura rápida en inspecciones de campo.
2. **Control de Cuentadantes:** Gestionar la entrega, traslado y paz y salvo de los bienes asignados a funcionarios, docentes de música y directores de casas de cultura.
3. **Administración de Préstamos para Eventos Culturales:** Controlar los préstamos temporales de instrumentos y sonido a terceros o agrupaciones culturales para festivales, con alertas automáticas de vencimiento.
4. **Protección de Patrimonio Cultural:** Registrar fichas técnicas especializadas para obras de arte y bienes patrimoniales (autor, técnica, estado de conservación, avalúo) eximiéndolos de depreciación lineal.
5. **Cero Borrado y Auditoría Total:** Asegurar que ninguna acción de modificación o baja elimine información histórica de la base de datos, manteniendo una pista inmutable de auditoría (audit log).

---

### 4. LÍMITES DEL SISTEMA (ALCANCE DETALLADO)

#### 4.1. En el Alcance (In-Scope)
- **Módulo de Usuarios y Seguridad RBAC:** 4 perfiles estandarizados (Super Admin, Almacenista, Cuentadante, Auditor).
- **Módulo de Sedes:** Sede central, casas de la cultura barriales/rurales, bibliotecas públicas, teatros y bodegas.
- **Módulo de Catálogo y Clasificación:** Categorización en Devolutivos (con placa y depreciación), Consumo (por stock) y Culturales (con ficha artística).
- **Módulo de Hoja de Vida del Bien:** Placa automática, seriales, fotos de evidencia, manuales, facturas en PDF y estado operativo.
- **Módulo de Etiquetado QR:** Generación de PDF térmico/estándar con QR para escaneo y consulta pública de la ficha básica.
- **Módulo de Movimientos y Actas Oficiales:** Asignaciones, traslados y préstamos con actas en PDF descargables, hash SHA-256 y firma.
- **Módulo de Alertas:** Notificaciones en plataforma y por correo sobre préstamos por vencer y vencidos.
- **Módulo de Bajas y Mantenimiento:** Bitácora de mantenimiento y flujo de baja justificada con concepto técnico y bloqueo de activo.
- **Módulo de Reportes:** Inventario general valorizado, Paz y Salvo para funcionarios salientes, reporte de patrimonio y kardex por activo.
- **Migración de Datos Inicial:** Ingesta y saneamiento de inventarios preexistentes en hojas de cálculo Excel.

#### 4.2. Fuera del Alcance (Out-of-Scope)
- Liquidación contable general o balances de situación financiera (se entregan reportes y códigos contables para el software contable de Hacienda).
- Gestión de pagos a proveedores o facturación electrónica propia.
- Gestión de contratos de adquisición previa (el sistema toma como insumo el bien ya adquirido).
- Sistema de nómina o control biométrico de asistencia del personal.

---

### 5. ENTREGABLES CONTRACTUALES DEL SOFTWARE

1. **Código Fuente Completo y Documentado:** Repositorio estructurado en frontend (Next.js) y backend (NestJS con Prisma ORM) bajo licencia institucional.
2. **Documentación Técnica Completa:** Documento de Arquitectura (SAD), Especificación de Requisitos (SRS IEEE 830), Diccionario de Datos y Manual de Despliegue con Docker.
3. **Scripts de Base de Datos:** Esquema DDL en PostgreSQL 16 con índices, triggers de auditoría y script de datos iniciales (Seed).
4. **Suite de Pruebas Automatizadas:** Pruebas unitarias y de integración para flujos críticos (placas, actas, hash, RBAC, auditoría).
5. **Acta de Pruebas de Aceptación de Usuario (UAT) Firmada.**
6. **Manuales de Usuario Ilustrados:** Guía paso a paso para Almacenistas, Cuentadantes y Auditores.
7. **Base de Datos Migrada y Operativa:** Carga inicial validada del inventario físico actual.
8. **Acta de Entrega y Liquidación Final.**
