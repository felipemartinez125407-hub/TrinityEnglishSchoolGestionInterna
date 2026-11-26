# Cuotas automáticas, deuda visible y seed repetible

Fecha: 2026-11-26
Estado: propuesto

## Intención

Que el sistema genere solo las cuotas mensuales que corresponden, entre marzo y diciembre de cada año, con estado `pendiente`, y que dejen de considerarse deuda únicamente cuando se registran como `pagado`. El dashboard debe mostrar, debajo del gráfico de ingresos y gastos, un listado de los alumnos activos que deben cuotas del mes anterior y del mes actual. Además, el seed debe dejar de tener nombres repetidos o demasiado genéricos y pasar a generar datos de ejemplo aleatorios pero repetibles.

## Por qué

Hoy las cuotas se cargan a mano desde `/pagos` y el indicador `Cuotas pendientes` solo suma pagos `pendiente` del año, sin controlar mes, concepto ni duplicados. Eso obliga a cargar cada cuota manualmente y hace que el indicador y cualquier listado puedan mostrar números que no coinciden. Con generación automática, la deuda pasa a ser un estado del sistema y no una tarea manual. El seed actual solo carga catálogos con nombres solapados (`Materiales`, `Otro`/`Otros`) y no sirve para probar pantallas con datos realistas.

## Objetivos

- Generar cuotas para alumnos activos entre marzo y diciembre, con estado inicial `pendiente`.
- Usar el monto configurado para el curso del alumno.
- Evitar duplicados aunque la generación se ejecute varias veces.
- Permitir que pagar una cuota actualice la fila pendiente existente a `pagado`.
- Mostrar en el dashboard, debajo del gráfico, los alumnos que deben cuotas del mes anterior y del actual.
- Agregar `Inscripción` como concepto de pago, sin generarla automáticamente.
- Rehacer el seed con datos variados, únicos y repetibles.

## No objetivos

- No generar cuotas en enero ni febrero.
- No generar automáticamente un cobro de inscripción al crear un alumno; solo existe el concepto para cargarlo a mano.
- No cambiar el alta/edición de alumnos más allá de respetar su curso y su monto.
- No introducir login, roles ni aprobaciones.
- No depender de cron de pago ni de infraestructura adicional.

## Anti-objetivos

- Que se creen dos cuotas generadas para el mismo alumno, año y mes.
- Que una cuota generada deje de deber por anularla en lugar de pagarla.
- Que el dashboard muestre deuda de meses fuera de la ventana anterior/actual.
- Que el seed cambie los datos en cada ejecución o llene la base con duplicados.
- Que el indicador `Cuotas pendientes` y la nueva tabla muestren criterios distintos.

## Restricciones

- Stack actual: Next.js, Drizzle ORM, Postgres/Neon, Vitest y Playwright.
- `drizzle-kit` no carga `.env.local`; las migraciones y el seed se ejecutan con `DATABASE_URL` inyectada manualmente.
- La base ya contiene datos de pruebas e2e; cualquier cambio de esquema o seed debe ser seguro para ejecutar sobre datos existentes.
- Los nombres `Cuota` e `Inscripción` son identificadores funcionales: el generador y la lógica de pago los buscan por nombre, no por UUID.
- El estado canónico en código es `pagado`; la documentación usa esa misma palabra.

## Enfoques considerados

1. **Generación idempotente en el primer acceso de cada mes desde el layout del servidor.** Un helper comprueba qué cuotas generadas ya existen y crea solo las faltantes. Es gratis, no necesita cron y el sistema ya consulta la base en cada página. Es el elegido.
2. **Generación con tarea programada mensual de Vercel.** Correría aunque nadie abra el sistema, pero agrega configuración, permisos y un endpoint protegido; en el plan Hobby puede requerir revisión y no aporta valor para un uso interno breve. Se descarta por ahora.
3. **Generación solo desde el seed.** Es simple, pero no es automática: si el mes cambia y no se corre el seed, no aparecen cuotas nuevas. Se descarta.

Para el seed se consideró aleatorio en cada ejecución (rechazado por el usuario, porque contamina la base) y aleatorio con semilla fija e IDs estables (elegido).

## Decisiones

- Período de generación: marzo a diciembre del año corriente. En enero y febrero no se genera nada; si el sistema se abre recién en marzo se generan marzo y los meses posteriores hasta el actual.
- Monto: campo `monto_cuota` editable por curso en Configuración. Si un curso no tiene monto, se omite en ese momento; cuando se cargue, una ejecución posterior genera las cuotas que faltaban porque no hay un marcador que bloquee meses anteriores.
- Inscripción: concepto de pago nuevo, cargado por el seed y editable en Configuración; no se crea automáticamente.
- Cuota generada: fila de `pagos` con `es_generada = true`. Solo esas filas participan en la generación, en el pago automático y en la lista de deuda. Los pagos manuales de concepto `Cuota` siguen siendo pagos comunes y no se anulan automáticamente por esta regla.
- Pago: al guardar un pago de concepto `Cuota` para un alumno/año/mes, si existe una cuota generada pendiente, se actualiza esa fila; si no, se inserta una fila generada. Los demás conceptos siguen insertando pagos normales.
- Anulación: la acción `Anular pago` no se muestra para cuotas generadas. Para el resto de los pagos se mantiene sin cambios.
- Indicador y tabla: `Cuotas pendientes` pasa a usar la misma ventana mes anterior/mes actual y el mismo conjunto de cuotas generadas que la tabla nueva.
- Periodicidad: la generación se dispara desde el layout raíz del servidor, antes de renderizar cualquier página, y revalida las rutas afectadas.

## Diseño

### 1. Esquema y datos

- Agregar `monto_cuota` a `cursos` como numérico opcional, editable desde Configuración.
- Agregar `es_generada` a `pagos`, booleano con valor por defecto `false`.
- Agregar un índice único parcial sobre `pagos (alumno_id, anio_cuota, mes_cuota)` donde `es_generada = true`. Esto evita duplicados sin afectar pagos manuales ni filas con fechas de cuota nulas.
- No agregar clave de configuración de último mes generado: el estado se deriva de las propias filas generadas, por lo que cargar un monto nuevo permite backfill y no hay que migrar un marcador.
- Agregar el concepto de pago `Inscripción` a los catálogos.

### 2. Generación automática

Implementar un helper de servidor, por ejemplo `asegurarCuotasDelPeriodo()`, que:

1. Obtiene el mes y año actuales.
2. Si el mes es 1 o 2, termina sin hacer nada.
3. Recorre los meses `3..mes actual` del año corriente.
4. Para cada mes, obtiene el id del concepto `Cuota`; si no existe, termina.
5. Para cada alumno activo con curso y `monto_cuota` cargado, verifica si ya existe una cuota generada para ese alumno/año/mes; si no, la inserta con estado `pendiente`, `fecha` al inicio del mes, `monto` del curso y `es_generada = true`.
6. Usa `onConflictDoNothing()` sobre el índice único parcial para soportar ejecuciones concurrentes.

El layout raíz pasa a ser asíncrono y llama al helper una vez por request. No se llama desde route handlers.

### 3. Pago de cuotas generadas

`guardarPago()` busca una fila generada y pendiente para la combinación alumno/año/mes/concepto. Si existe, actualiza `fecha`, `monto` y `estado = pagado`; si no, inserta una fila generada. La lógica de aviso de pago duplicado sigue vigente para pagos manuales. `ListaPagos` y la ficha del alumno omiten `Anular pago` cuando `es_generada` es verdadero.

### 4. Listado de deuda en el dashboard

- Nueva función de dominio que, dado `pagos`, `alumnos`, el id del concepto `Cuota`, año y mes, devuelve un item por alumno activo con cuotas generadas pendientes en `[mes anterior, mes actual]`, incluyendo el cruce de año (en enero, diciembre del año anterior y enero del corriente).
- Cada item contiene `alumnoId`, `nombreCompleto`, `cursoNombre`, `cuotas` con mes/año/monto y `total`.
- El indicador `Cuotas pendientes` usa esta misma función para mostrar la suma de los totales.
- El dashboard agrega una sección después de `Ingresos vs gastos`, con el título `Cuotas pendientes`, tabla con columnas `Alumno`, `Curso`, `Meses`, `Total`, y enlace a la ficha del alumno.
- Estado vacío: `Ningún alumno debe cuotas de este período.`

### 5. Seed mejorado

- PRNG con semilla fija y UUIDs derivados de claves estables, para que dos ejecuciones produzcan los mismos datos.
- Catálogos sin duplicados: `Cuota`, `Inscripción`, `Examen`, `Materiales`, `Otro`; categorías de gasto `Alquiler`, `Sueldos`, `Insumos`, `Servicios`, `Varios`.
- Renombrar valores heredados `Materiales` y `Otros` de categorías de gasto solo si el destino no existe, preservando los IDs ya referenciados.
- Datos de ejemplo: alumnos con nombres y DNIs únicos, cursos variados con montos de ejemplo, cuotas generadas de marzo al mes actual con estados mezclados, pagos de inscripción manuales, gastos y notas.
- Inserciones con `onConflictDoNothing()` por clave primaria/única para que el seed sea seguro sobre una base existente.

### 6. Migración y verificación

- Generar y aplicar una migración nueva para `monto_cuota`, `es_generada`, el índice parcial y `Inscripción` en el catálogo.
- Unitarios: rango marzo-diciembre, cruce de año, agrupación por alumno, idempotencia y actualización de cuota pagada.
- E2E: el dashboard muestra un alumno con deuda de cuota en la ventana y deja de mostrarlo después de pagarla.
- Correr `npm test`, `npm run build` y `npm run test:e2e` con `DATABASE_URL` cargada.

## Lo que queda a criterio del builder

- Cantidad exacta de alumnos y registros de ejemplo del seed.
- Nombres concretos y montos iniciales por curso, mientras sean únicos y editables.
- Formato visible de los meses en la tabla (`10/2026`, `Octubre 2026`, etc.).
- Texto exacto de encabezados y estados vacíos, siempre en español simple.
