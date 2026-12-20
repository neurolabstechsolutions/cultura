# PLAN DE MIGRACIÓN DE DATOS (EXCEL A POSTGRESQL)
## Sistema de Gestión de Inventario - Secretaría de Cultura
**Versión:** 1.0  
**Objetivo:** Trasladar el inventario físico existente en libros de cálculo Excel a la base de datos relacional sin pérdida de información ni inconsistencias.

---

## 1. DIAGNÓSTICO DEL ESTADO ACTUAL DE LOS DATOS

La Secretaría de Cultura gestiona actualmente sus inventarios mediante múltiples archivos de Excel dispersos entre sedes, los cuales presentan las siguientes problemáticas recurrentes:
1. **Nombres de Sedes y Categorías Dispares:** Variaciones tipográficas (ej. "Casa Cultura Norte", "C.C. Norte", "Casa Norte").
2. **Seriales Faltantes o Genéricos:** Equipos sin número de serie registrado o con textos como "NO TIENE", "S/N", "BORROSO".
3. **Mezcla de Bienes de Distinta Naturaleza:** Pinturas al óleo catalogadas en la misma hoja con resmas de papel e instrumentos musicales.
4. **Fechas y Valores No Estandarizados:** Formatos de fecha mixtos (DD/MM/AAAA vs MM/DD/AAAA) y cifras monetarias con símbolos o texto.

---

## 2. ESTRATEGIA DE MIGRACIÓN EN 4 FASES

```
+-----------------------------------------------------------------------------------+
| 1. EXTRACCIÓN Y CONSOLIDACIÓN                                                     |
|    Recopilar todas las hojas Excel de las diferentes casas de cultura.            |
+-----------------------------------------------------------------------------------+
                                         |
                                         v
+-----------------------------------------------------------------------------------+
| 2. HOMOLOGACIÓN Y SANEAMIENTO (STAGING)                                           |
|    Mapear columnas a la plantilla maestra y normalizar catálogos.                 |
+-----------------------------------------------------------------------------------+
                                         |
                                         v
+-----------------------------------------------------------------------------------+
| 3. VALIDACIÓN PREVIA AUTOMATIZADA (DRY-RUN)                                       |
|    Script de análisis que detecta duplicados y errores antes de escribir en BD.  |
+-----------------------------------------------------------------------------------+
                                         |
                                         v
+-----------------------------------------------------------------------------------+
| 4. CARGA POR LOTES Y AUDITORÍA DE CONCILIACIÓN                                    |
|    Inserción transaccional, generación de placas automáticas y firma de acta.     |
+-----------------------------------------------------------------------------------+
```

---

## 3. DICCIONARIO DE HOMOLOGACIÓN Y MAPEO DE CAMPOS

| Columna en Excel Tradicional | Campo Destino en PostgreSQL | Regla de Transformación / Validación |
| :--- | :--- | :--- |
| `PLACA ANTIGUA` / `PLACA` | `placa_inventario` | Si existe placa válida, se conserva; si está vacía, el sistema genera la nueva placa institucional (`SEC-CULT-2026-XXXXX`). |
| `DESCRIPCIÓN DEL ELEMENTO` | `nombre` y `descripcion` | Se extrae el título principal para `nombre` y el texto complementario para `descripcion`. |
| `MARCA` | `marca` | Se normaliza en mayúsculas tipo título (ej. "YAMAHA" -> "Yamaha"). |
| `MODELO` | `modelo` | Se preserva tal como esté registrado. |
| `SERIAL` / `SERIE` | `serial_fabricante` | Textos como "S/N", "N/A", "NINGUNO" se transforman a `NULL`. |
| `SEDE` / `UBICACIÓN` | `sede_actual_id` | Se homologa contra el código oficial de la tabla `sedes`. |
| `CATEGORÍA` / `GRUPO` | `categoria_id` | Se asocia con la categoría correspondiente (`DEVOLUTIVO`, `CONSUMO`, `CULTURAL`). |
| `RESPONSABLE` / `CUSTODIO` | `cuentadante_actual_id` | Se cruza por número de cédula con la tabla `usuarios`. Si no existe, se asigna temporalmente al Almacenista. |
| `ESTADO` | `estado_fisico` | Valores "BUENO", "REGULAR", "MALO" se homologan con el Enum oficial. |
| `VALOR COMPRA` | `valor_adquisicion` | Se eliminan signos de moneda ($) y puntos de miles, convirtiendo a tipo `NUMERIC(15,2)`. |
| `FECHA INGRESO` | `fecha_adquisicion` | Se convierte a formato ISO `AAAA-MM-DD`. |
| `AUTOR` / `TÉCNICA` (Arte) | `ficha_cultural` (JSONB) | Si el bien es cultural, se extraen los datos para construir el objeto JSONB de patrimonio. |

---

## 4. PIPELINE DE VALIDACIÓN Y SCRIPT DE INGESTA

El backend NestJS cuenta con un servicio `MigracionExcelService` que implementa la siguiente lógica:
1. **Lectura Segura en Memoria:** Uso de `exceljs` para parsear el archivo sin escribir en disco temporal.
2. **Validación Fila a Fila con Zod:**
   - Comprobación de tipos de datos.
   - Verificación de no duplicidad de números de serie dentro del archivo y contra la base de datos activa.
   - Comprobación de existencia de las llaves foráneas (`sede_id`, `categoria_id`).
3. **Generación de Reporte de Diagnóstico:**
   - Si se detectan errores, se retorna un archivo Excel con una columna adicional resaltada en rojo especificando el motivo exacto del fallo en cada fila.
4. **Carga Transaccional (`prisma.$transaction`):**
   - Una vez el archivo esté 100% limpio, se procesa en lotes de 50 registros por transacción.
   - Cada bien insertado registra automáticamente un evento en `audit_logs` con `accion = 'INSERT'` y `usuario_id = ALMACENISTA`.

---

## 5. PROTOCOLO DE CONCILIACIÓN Y CIERRE DE MIGRACIÓN

Al finalizar la carga masiva:
1. Se emitirá el **Reporte de Conciliación de Migración**, comparando:
   - Total de filas en el archivo Excel fuente.
   - Total de registros creados en la tabla `bienes`.
   - Suma total del valor de adquisición contable ($ fuente vs $ cargado en BD).
2. El Almacenista General y el Director de TIC firmarán el **Certificado de Validación de Carga Inicial de Datos**, declarando oficialmente el inicio de operaciones del nuevo sistema sobre una base de datos saneada.
