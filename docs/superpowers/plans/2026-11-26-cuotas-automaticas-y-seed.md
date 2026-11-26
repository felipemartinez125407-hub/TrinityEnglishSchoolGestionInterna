# Cuotas automáticas, deuda visible y seed repetible Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Generar automáticamente cuotas de marzo a diciembre, mostrar la deuda pendiente en el dashboard y reemplazar el seed por datos aleatorios repetibles.

**Architecture:** La lógica de fechas y agrupación vive en `src/domain/calculos.ts` y es pura. Un helper de servidor en `src/data/repositorio.ts` la usa para insertar cuotas faltantes de forma idempotente, con unicidad en base de datos. El layout raíz dispara la generación en el primer acceso de cada mes; el dashboard consume la misma función de dominio para el indicador y la tabla.

**Tech Stack:** Next.js 16.4.6, TypeScript 7.0.2, Drizzle ORM 0.45.4, Zod 4.6.7, Vitest 5.1.2, Playwright 1.65.1, Postgres/Neon, Vercel Hobby.

**Spec:** `docs/superpowers/specs/2026-11-26-cuotas-automaticas-y-seed-design.md`

## Global Constraints

- No login, roles ni aprobaciones.
- Interfaz en español simple, sin jerga técnica.
- Hosting gratuito: Vercel Hobby + Neon; no cron de pago ni infraestructura adicional.
- El estado canónico es `pagado`; nunca usar `pagada` en código.
- Los conceptos funcionales se identifican por nombre exacto: `Cuota` e `Inscripción`.
- Período de cuotas: marzo a diciembre del año corriente; enero y febrero no generan cuotas.
- `drizzle-kit` no carga `.env.local`: inyectar `DATABASE_URL` manualmente en cada comando de base.
- El seed debe ser repetible con PRNG fijo e IDs estables; dos ejecuciones producen los mismos datos.
- Toda cuota generada tiene `es_generada = true`; `Anular pago` no se muestra ni se permite para esas filas.

## Review Focus

- Enero/febrero y cruce de año: no se generan cuotas en 1/2, pero la deuda de enero incluye diciembre del año anterior → test en Task 1, `mesesGeneracion` y `mesesDeuda`.
- Curso sin monto: no genera cuotas, pero al cargar el monto después se generan los meses pasados porque no hay marcador de último mes → test en Task 1, `cuotasFaltantes`.
- Duplicados por ejecuciones concurrentes: el índice parcial y `onConflictDoNothing` impiden dos cuotas del mismo alumno/año/mes → test de `cuotasFaltantes` en Task 3, índice en Task 2 y verificación en Task 3.
- Pagar una cuota generada: actualiza la misma fila y la saca de la deuda, sin crear otra → test e2e en Task 5.
- Seed sobre base existente: ejecutarlo dos veces no agrega alumnos, cuotas ni conceptos duplicados → verificación en Task 6.

## File Structure

- `src/domain/calculos.ts`: funciones puras de períodos, cuotas faltantes y deuda agrupada.
- `src/domain/tipos.ts`: `Pago.esGenerada` e `ItemLista.montoCuota`.
- `src/data/schema.ts`: columnas `cursos.monto_cuota` y `pagos.es_generada`, índice parcial.
- `src/data/migrations/0001_*.sql`: migración generada con Drizzle.
- `src/data/repositorio.ts`: generación idempotente, búsqueda de conceptos, pago de cuotas y montos de cursos.
- `src/app/layout.tsx`: disparo de la generación por request.
- `src/app/actions.ts`: `montoCuota` en guardado de listas y revalidación.
- `src/components/ListaEditable.tsx` y `src/components/GestionConfiguracion.tsx`: edición del monto por curso.
- `src/app/page.tsx`: indicador y tabla de deuda.
- `src/data/semillas.ts`: seed aleatorio repetible.
- `tests/domain/calculos.test.ts`: unitarios de dominio.
- `tests/e2e/configuracion.spec.ts` y `tests/e2e/cuotas.spec.ts`: cobertura end-to-end.

---

### Task 1: Dominio de períodos y deuda

**Files:**
- Modify: `src/domain/calculos.ts`
- Modify: `src/domain/tipos.ts`
- Test: `tests/domain/calculos.test.ts`

**Interfaces:**
- Consumes: `Alumno`, `AlumnoConCurso`, `Pago`.
- Produces:
  - `mesesGeneracion(anio: number, mes: number): Array<{ anio: number; mes: number }>`
  - `mesesDeuda(anio: number, mes: number): Array<{ anio: number; mes: number }>`
  - `cuotasFaltantes(alumnos: Alumno[], pagosGenerados: Pago[], meses: Array<{ anio: number; mes: number }>, montosPorCurso: Record<string, number>): Array<{ alumnoId: string; anioCuota: number; mesCuota: number; monto: number; fecha: string }>`
  - `alumnosConDeudaCuotas(pagos: Pago[], alumnos: AlumnoConCurso[], conceptoCuotaId: string, anio: number, mes: number): DeudaCuota[]`
  - `DeudaCuota = { alumnoId: string; nombreCompleto: string; cursoNombre: string | null; cuotas: Array<{ anio: number; mes: number; monto: number }>; total: number }`
  - `Pago.esGenerada: boolean` (agregar al tipo y a todos los fixtures de tests).

- [ ] **Step 1: Agregar tests fallantes en `tests/domain/calculos.test.ts`**

```ts
import type { Alumno, AlumnoConCurso, Pago } from '@/domain/tipos';

describe('mesesGeneracion', () => {
  it('no genera nada en enero ni febrero', () => {
    expect(mesesGeneracion(2026, 1)).toEqual([]);
    expect(mesesGeneracion(2026, 2)).toEqual([]);
  });

  it('genera desde marzo hasta el mes actual', () => {
    expect(mesesGeneracion(2026, 5)).toEqual([
      { anio: 2026, mes: 3 }, { anio: 2026, mes: 4 }, { anio: 2026, mes: 5 },
    ]);
  });
});

describe('mesesDeuda', () => {
  it('en enero incluye diciembre del año anterior', () => {
    expect(mesesDeuda(2026, 1)).toEqual([
      { anio: 2025, mes: 12 }, { anio: 2026, mes: 1 },
    ]);
  });
});

describe('cuotasFaltantes', () => {
  it('ignora alumnos inactivos, sin curso o sin monto, y respeta las ya generadas', () => {
    const alumno = (id: string, activo: boolean, cursoId: string | null): Alumno => ({
      id, nombre: 'Ana', apellido: 'Pérez', dni: id, telefono: '3431234567',
      esMenor: false, tutorNombre: null, tutorDni: null, tutorTelefono: null,
      cursoId, anioLectivo: 2026, fechaInscripcion: '2026-03-01', activo, observaciones: null,
    });
    const pagos: Pago[] = [{
      alumnoId: 'a1', fecha: '2026-03-01', mesCuota: 3, anioCuota: 2026,
      conceptoId: 'cuota', monto: 100, estado: 'pendiente', esGenerada: true,
    }];

    expect(cuotasFaltantes(
      [alumno('a1', true, 'c1'), alumno('a2', false, 'c1'), alumno('a3', true, null), alumno('a4', true, 'c2')],
      pagos,
      [{ anio: 2026, mes: 3 }, { anio: 2026, mes: 4 }],
      { c1: 100 },
    )).toEqual([
      { alumnoId: 'a1', anioCuota: 2026, mesCuota: 4, monto: 100, fecha: '2026-04-01' },
    ]);
  });
});

describe('alumnosConDeudaCuotas', () => {
  it('agrupa solo cuotas generadas pendientes del mes anterior y actual', () => {
    const alumno: AlumnoConCurso = {
      id: 'a1', nombre: 'Ana', apellido: 'Pérez', dni: '30123456', telefono: '3431234567',
      esMenor: false, tutorNombre: null, tutorDni: null, tutorTelefono: null,
      cursoId: 'c1', anioLectivo: 2026, fechaInscripcion: '2026-03-01', activo: true, observaciones: null,
      cursoNombre: 'Kids 1',
    };
    const pagos: Pago[] = [
      { alumnoId: 'a1', fecha: '2026-10-01', mesCuota: 10, anioCuota: 2026, conceptoId: 'cuota', monto: 100, estado: 'pendiente', esGenerada: true },
      { alumnoId: 'a1', fecha: '2026-11-01', mesCuota: 11, anioCuota: 2026, conceptoId: 'cuota', monto: 100, estado: 'pagado', esGenerada: true },
      { alumnoId: 'a1', fecha: '2026-09-01', mesCuota: 9, anioCuota: 2026, conceptoId: 'cuota', monto: 100, estado: 'pendiente', esGenerada: true },
      { alumnoId: 'a1', fecha: '2026-11-02', mesCuota: 11, anioCuota: 2026, conceptoId: 'manual', monto: 50, estado: 'pendiente', esGenerada: false },
    ];

    expect(alumnosConDeudaCuotas(pagos, [alumno], 'cuota', 2026, 11)).toEqual([{
      alumnoId: 'a1', nombreCompleto: 'Ana Pérez', cursoNombre: 'Kids 1',
      cuotas: [{ anio: 2026, mes: 10, monto: 100 }], total: 100,
    }]);
  });
});

describe('esPagoDuplicado', () => {
  it('no bloquea pagar una cuota generada pendiente', () => {
    const generada: Pago = {
      alumnoId: 'a1', fecha: '2026-03-01', mesCuota: 3, anioCuota: 2026,
      conceptoId: 'cuota', monto: 100, estado: 'pendiente', esGenerada: true,
    };
    const manual: Pago = { ...generada, esGenerada: false, estado: 'pagado' };

    expect(esPagoDuplicado([generada], { alumnoId: 'a1', anioCuota: 2026, mesCuota: 3, conceptoId: 'cuota' })).toBe(false);
    expect(esPagoDuplicado([manual], { alumnoId: 'a1', anioCuota: 2026, mesCuota: 3, conceptoId: 'cuota' })).toBe(true);
  });
});
```

- [ ] **Step 2: Correr tests y verificar que fallan**

Run: `npm test`
Expected: FAIL por funciones no definidas y por `esGenerada` ausente en los fixtures.

- [ ] **Step 3: Implementar las cuatro funciones y el campo `esGenerada`**

En `src/domain/tipos.ts`, agregar `esGenerada: boolean` a `Pago`. En `src/domain/calculos.ts`, implementar las firmas indicadas. `mesesGeneracion` devuelve `[]` si `mes < 3`; si no, devuelve 3..mes. `mesesDeuda` devuelve `[mes-1, mes]` o `[12 del año anterior, 1]` si `mes === 1`. `cuotasFaltantes` filtra `activo`, `cursoId`, `monto > 0` y existencia previa por alumno/año/mes. `alumnosConDeudaCuotas` filtra `esGenerada`, `estado === 'pendiente'`, `conceptoId` y ventana de meses, agrupa por alumno y ordena por apellido/nombre. `esPagoDuplicado` ignora filas con `esGenerada = true` para no bloquear el pago de la cuota existente.

- [ ] **Step 4: Actualizar fixtures existentes y correr tests**

Run: `npm test`
Expected: PASS con los nuevos tests y los 23 existentes.

- [ ] **Step 5: Commit**

```bash
git add src/domain/calculos.ts src/domain/tipos.ts tests/domain/calculos.test.ts
git commit -m "feat: dominio de cuotas automaticas y deuda"
```

### Task 2: Esquema y migración

**Files:**
- Modify: `src/data/schema.ts`
- Create: `src/data/migrations/0001_*.sql` (generado por Drizzle)
- Test: migración aplicada contra Neon

**Interfaces:**
- Consumes: esquema actual de Drizzle.
- Produces: `cursos.montoCuota: number | null`, `pagos.esGenerada: boolean`, índice único parcial `pagos_alumno_anio_mes_generada_idx` sobre `(alumno_id, anio_cuota, mes_cuota)` donde `es_generada = true`.

- [ ] **Step 1: Modificar `src/data/schema.ts`**

Importar `sql` desde `drizzle-orm` en `src/data/schema.ts`. Agregar a `cursos`: `montoCuota: numeric('monto_cuota', { precision: 12, scale: 2, mode: 'number' })`.
Agregar a `pagos`: `esGenerada: boolean('es_generada').default(false).notNull()`.
Agregar al tercer argumento de `pgTable('pagos', ...)` un `uniqueIndex('pagos_alumno_anio_mes_generada_idx').on(t.alumnoId, t.anioCuota, t.mesCuota).where(sql\`${t.esGenerada}\`)`.

- [ ] **Step 2: Generar la migración**

Run: `$env:DATABASE_URL = (Get-Content -LiteralPath '.env.local' | Where-Object { $_ -match '^DATABASE_URL=(.*)$' } | ForEach-Object { $Matches[1] }); npm run db:generate`
Expected: se crea `src/data/migrations/0001_*.sql` con `ALTER TABLE ... ADD COLUMN` y `CREATE UNIQUE INDEX ... WHERE es_generada = true`.

- [ ] **Step 3: Aplicar la migración**

Run: `$env:DATABASE_URL = (Get-Content -LiteralPath '.env.local' | Where-Object { $_ -match '^DATABASE_URL=(.*)$' } | ForEach-Object { $Matches[1] }); npm run db:migrate`
Expected: `migrations applied successfully!`

- [ ] **Step 4: Verificar que no hay duplicados que bloqueen el índice**

Run: `$env:DATABASE_URL = (Get-Content -LiteralPath '.env.local' | Where-Object { $_ -match '^DATABASE_URL=(.*) npx tsx -e "import { getDb } from './src/data/db'; import { pagos } from './src/data/schema'; const filas = await getDb().select().from(pagos); console.log(filas.length)"`
Expected: imprime un número; si la migración falla por duplicados, revisar con `SELECT` antes de continuar.

- [ ] **Step 5: Commit**

```bash
git add src/data/schema.ts src/data/migrations
git commit -m "feat: esquema de cuotas generadas y monto por curso"
```

### Task 3: Generación idempotente y pago de cuotas

**Files:**
- Modify: `src/data/repositorio.ts`
- Modify: `src/app/layout.tsx`
- Modify: `src/app/actions.ts`
- Modify: `src/components/ListaPagos.tsx`
- Test: `tests/domain/calculos.test.ts` ya cubre la lógica pura; verificación integrada en Task 5.

**Interfaces:**
- Consumes: `mesesGeneracion`, `cuotasFaltantes`, `obtenerConfiguracion`.
- Produces:
  - `obtenerConceptoIdPorNombre(nombre: string): Promise<string | null>`
  - `listarCursosConMonto(): Promise<Array<{ id: string; nombre: string; montoCuota: number | null }>>`
  - `asegurarCuotasDelPeriodo(): Promise<void>`
  - `guardarPago(input: PagoForm): Promise<string>` actualizado
  - `anularPago(id: string): Promise<void>` actualizado
  - `listarPagos(...)` devuelve `Pago[]` con `esGenerada`.

- [ ] **Step 1: Escribir test de integración fallante**

Agregar a `tests/domain/calculos.test.ts`:

```ts
it('cuotasFaltantes no se duplica si se llama dos veces con las cuotas ya insertadas', () => {
  const alumno: Alumno = {
    id: 'a1', nombre: 'Ana', apellido: 'Pérez', dni: '30123456', telefono: '3431234567',
    esMenor: false, tutorNombre: null, tutorDni: null, tutorTelefono: null,
    cursoId: 'c1', anioLectivo: 2026, fechaInscripcion: '2026-03-01', activo: true, observaciones: null,
  };
  const meses = [{ anio: 2026, mes: 3 }];
  const primeras = cuotasFaltantes([alumno], [], meses, { c1: 100 });
  const yaGeneradas: Pago[] = primeras.map((cuota) => ({
    alumnoId: cuota.alumnoId, fecha: cuota.fecha, mesCuota: cuota.mesCuota,
    anioCuota: cuota.anioCuota, conceptoId: 'cuota', monto: cuota.monto,
    estado: 'pendiente', esGenerada: true,
  }));

  expect(segundas(alumno, yaGeneradas, meses)).toEqual([]);
});

function segundas(alumno: Alumno, pagos: Pago[], meses: Array<{ anio: number; mes: number }>) {
  return cuotasFaltantes([alumno], pagos, meses, { c1: 100 });
}
```

- [ ] **Step 2: Correr tests y verificar que pasan**

Run: `npm test`
Expected: PASS. Si falla, `cuotasFaltantes` no está filtrando cuotas existentes.

- [ ] **Step 3: Implementar `obtenerConceptoIdPorNombre`, `listarCursosConMonto` y `asegurarCuotasDelPeriodo` en `src/data/repositorio.ts`**

`listarCursosConMonto()` selecciona `id`, `nombre` y `montoCuota` de cursos activos. `asegurarCuotasDelPeriodo()` obtiene año/mes actual, llama a `mesesGeneracion`, lee el concepto con `obtenerConceptoIdPorNombre('Cuota')`, arma `montosPorCurso` desde `listarCursosConMonto()` con los cursos cuyo `montoCuota` sea mayor que cero, y lee `listarAlumnos({ soloActivos: true })` y `listarPagos()` filtrando `esGenerada = true`. Calcula `cuotasFaltantes` e inserta con `esGenerada: true`, `estado: 'pendiente'` y `onConflictDoNothing()`. Si el concepto `Cuota` no existe, termina sin insertar.

- [ ] **Step 4: Actualizar `guardarPago` y `anularPago`**

En `guardarPago`, si `input.conceptoId === obtenerConceptoIdPorNombre('Cuota')` y existe una fila `esGenerada = true`, `estado = 'pendiente'`, mismo alumno/año/mes, actualizar `fecha`, `monto` y `estado = input.estado` y devolver su id; si no existe, insertar con `esGenerada: true`. En `anularPago`, lanzar error si la fila tiene `esGenerada = true`.

- [ ] **Step 5: Hacer async el layout y llamar al generador**

En `src/app/layout.tsx`, importar `asegurarCuotasDelPeriodo`, marcar `RootLayout` como `async` y ejecutar `await asegurarCuotasDelPeriodo()` antes del return. En `src/components/ListaPagos.tsx`, mostrar `Anular pago` solo cuando `pago.estado !== 'anulado' && !pago.esGenerada`.

- [ ] **Step 6: Revalidar rutas en `src/app/actions.ts`**

En `guardarPagoAction`, agregar `revalidatePath('/')`. En `anularPagoAction`, dejar que el error del repositorio actúe como guardarraíl del servidor; la UI oculta el botón para cuotas generadas en Task 5, sin cambiar la firma pública.

- [ ] **Step 7: Verificar**

Run: `npm test && npm run build`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add src/data/repositorio.ts src/app/layout.tsx src/app/actions.ts src/components/ListaPagos.tsx tests/domain/calculos.test.ts
git commit -m "feat: generar cuotas automaticamente y pagar cuotas existentes"
```

### Task 4: Monto de cuota por curso en Configuración

**Files:**
- Modify: `src/domain/tipos.ts`
- Modify: `src/data/repositorio.ts`
- Modify: `src/data/validaciones.ts`
- Modify: `src/app/actions.ts`
- Modify: `src/components/ListaEditable.tsx`
- Modify: `src/components/GestionConfiguracion.tsx`
- Test: `tests/e2e/configuracion.spec.ts`
- Test: `tests/domain/validaciones.test.ts`

**Interfaces:**
- Consumes: `TipoLista`, `guardarItemListaAction`.
- Produces: `ItemLista.montoCuota?: number | null`; `validarMontoCuota(valor: string | number | null | undefined): Record<string, string>`; `guardarItemLista(tipo, nombre, categoria?, id?, montoCuota?)`; `ListaEditable` acepta `conMontoCuota?: boolean`.

- [ ] **Step 1: Escribir tests fallantes**

Agregar a `tests/domain/validaciones.test.ts`:

```ts
import { validarMontoCuota } from '@/domain/validaciones';

it('valida el monto de cuota por curso', () => {
  expect(validarMontoCuota('')).toEqual({});
  expect(validarMontoCuota('123.50')).toEqual({});
  expect(validarMontoCuota('0')).toEqual({});
  expect(validarMontoCuota('-1')).toEqual({ montoCuota: 'Ingresá un monto válido.' });
  expect(validarMontoCuota('abc')).toEqual({ montoCuota: 'Ingresá un monto válido.' });
});
```

Agregar al final de `tests/e2e/configuracion.spec.ts`:

```ts
await page.getByLabel('Cuota mensual de Kids 1').fill('123');
await page.getByRole('button', { name: 'Guardar Kids 1' }).click();
await expect(cursos.getByText('Guardado')).toBeVisible();
await page.reload();
await expect(page.getByLabel('Cuota mensual de Kids 1')).toHaveValue('123');
```

- [ ] **Step 2: Correr e2e y verificar que falla**

Run: `$env:DATABASE_URL = ...; npm run test:e2e -- tests/e2e/configuracion.spec.ts`
Expected: FAIL porque el campo no existe.

- [ ] **Step 3: Implementar tipo, repositorio, validación y acción**

Agregar `montoCuota?: number | null` a `ItemLista`. Implementar `validarMontoCuota` en `src/domain/validaciones.ts`: devolver `{}` para `''`, `null`, `undefined` o número finito >= 0; si no, devolver `{ montoCuota: 'Ingresá un monto válido.' }`. En `listarItemsLista('cursos')`, devolver `montoCuota`. En `guardarItemLista`, aceptar quinto parámetro `montoCuota: string | number | null | undefined`, combinar sus errores con los de `validarItemLista`, lanzar `JSON.stringify(errores)` si los hay, persistir `montoCuota === '' || montoCuota == null ? null : Number(montoCuota)` solo para `cursos`, y dejar los demás tipos sin cambios. En `guardarItemListaAction`, leer `String(formData.get('montoCuota') ?? '')` y pasarlo como quinto parámetro sin convertirlo.

- [ ] **Step 4: Implementar UI**

En `ListaEditable`, agregar prop `conMontoCuota = false`; cuando sea true, mostrar columna `Cuota mensual`, input con `id`/`label` `Cuota mensual de ${item.nombre}` y botón `Guardar ${item.nombre}` por fila, usando la misma acción con `id` y `montoCuota`. En `GestionConfiguracion`, pasar `conMontoCuota` solo a la lista `cursos`.

- [ ] **Step 5: Correr e2e y unitarios**

Run: `$env:DATABASE_URL = ...; npm test && npm run test:e2e -- tests/e2e/configuracion.spec.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/domain/tipos.ts src/data/repositorio.ts src/data/validaciones.ts src/app/actions.ts src/components/ListaEditable.tsx src/components/GestionConfiguracion.tsx tests/e2e/configuracion.spec.ts tests/domain/validaciones.test.ts
git commit -m "feat: editar monto de cuota por curso"
```

### Task 5: Indicador y tabla de deuda en el dashboard

**Files:**
- Modify: `src/app/page.tsx`
- Create: `tests/e2e/cuotas.spec.ts`

**Interfaces:**
- Consumes: `alumnosConDeudaCuotas`, `obtenerConceptoIdPorNombre`, `listarAlumnos`, `listarPagos`.
- Produces: sección `Cuotas pendientes` en `/`, con tabla y estado vacío.

- [ ] **Step 1: Crear e2e fallante**

```ts
import { expect, test } from '@playwright/test';

test('muestra la deuda de cuotas y la quita al pagar', async ({ page }) => {
  const dni = String(Date.now() + Math.floor(Math.random() * 1000)).slice(-8);
  const nombre = `Deuda${Date.now()}`;

  await page.goto('/configuracion');
  await page.getByLabel('Cuota mensual de Kids 1').fill('100');
  await page.getByRole('button', { name: 'Guardar Kids 1' }).click();

  await page.goto('/alumnos/nuevo');
  await page.getByLabel('Nombre').fill(nombre);
  await page.getByLabel('Apellido').fill('Alumno');
  await page.getByLabel('DNI').fill(dni);
  await page.getByLabel('Teléfono').fill('3431234567');
  await page.getByLabel('Curso').selectOption({ label: 'Kids 1' });
  await page.getByRole('button', { name: 'Guardar alumno' }).click();
  await expect(page.getByText('Alumno guardado')).toBeVisible();

  await page.goto('/');
  const deuda = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Cuotas pendientes' }) });
  await expect(deuda.getByRole('link', { name: new RegExp(nombre) })).toBeVisible();

  await page.goto('/pagos');
  await page.getByRole('button', { name: 'Registrar pago' }).click();
  await page.getByLabel('Alumno').selectOption({ label: `${nombre} Alumno` });
  await page.getByLabel('Concepto').selectOption({ label: 'Cuota' });
  await page.getByLabel('Mes de la cuota').selectOption(String(new Date().getMonth() + 1));
  await page.getByLabel('Año de la cuota').fill(String(new Date().getFullYear()));
  await page.getByLabel('Monto').fill('100');
  await page.getByRole('button', { name: 'Guardar pago' }).click();
  await expect(page.getByText('Pago guardado')).toBeVisible();

  await page.goto('/');
  await expect(deuda.getByRole('link', { name: new RegExp(nombre) })).toHaveCount(0);
});
```

- [ ] **Step 2: Correr e2e y verificar que falla**

Run: `$env:DATABASE_URL = ...; npm run test:e2e -- tests/e2e/cuotas.spec.ts`
Expected: FAIL por falta de sección `Cuotas pendientes`.

- [ ] **Step 3: Implementar dashboard**

En `src/app/page.tsx`, obtener `conceptoCuotaId`, pasar `alumnos`, `pagos`, año y mes a `alumnosConDeudaCuotas`. El indicador usa la suma de `total` de ese resultado. Agregar sección después de `Ingresos vs gastos` con tabla `Alumno | Curso | Meses | Total` y estado vacío `Ningún alumno debe cuotas de este período.`

- [ ] **Step 4: Correr e2e completo**

Run: `$env:DATABASE_URL = ...; npm run test:e2e`
Expected: PASS con los 7 tests anteriores más el nuevo.

- [ ] **Step 5: Commit**

```bash
git add src/app/page.tsx tests/e2e/cuotas.spec.ts
git commit -m "feat: listar cuotas pendientes en el dashboard"
```

### Task 6: Seed aleatorio repetible

**Files:**
- Modify: `src/data/semillas.ts`
- Test: doble ejecución del seed

**Interfaces:**
- Consumes: `pagos`, `cursos`, `alumnos`, `conceptosPago`, `categoriasGasto`, `gastos`, `notas`, `configuracion`.
- Produces: seed idempotente con datos de ejemplo estables.

- [ ] **Step 1: Verificar conteo inicial**

Run: `$env:DATABASE_URL = ...; npx tsx -e "import { getDb } from './src/data/db'; import { alumnos } from './src/data/schema'; console.log((await getDb().select().from(alumnos)).length)"`
Expected: imprime el conteo actual.

- [ ] **Step 2: Reescribir `src/data/semillas.ts`**

Usar `createHash` de `node:crypto` para derivar UUIDs estables desde claves como `curso:Kids 1`, `alumno:0`, `cuota:0:3`. Implementar PRNG `mulberry32` con semilla fija. Conceptos de pago: `Cuota`, `Inscripción`, `Examen`, `Materiales`, `Otro`. Categorías de gasto: `Alquiler`, `Sueldos`, `Insumos`, `Servicios`, `Varios`; renombrar valores heredados `Materiales`→`Insumos` y `Otros`→`Varios` solo si el destino no existe. Insertar catálogos con IDs estables y `onConflictDoNothing`. Insertar alumnos con nombres y DNIs únicos, cuotas generadas entre marzo y el mes actual con estados mezclados, pagos de inscripción manuales, gastos y notas, todo con IDs estables y `onConflictDoNothing`.

- [ ] **Step 3: Ejecutar seed dos veces**

Run: `$env:DATABASE_URL = ...; npm run db:seed && npm run db:seed`
Expected: `Semillas cargadas` dos veces, sin errores de duplicado.

- [ ] **Step 4: Verificar que no cambió el conteo**

Repetir Step 1. Expected: mismo número que antes de los dos seed.

- [ ] **Step 5: Commit**

```bash
git add src/data/semillas.ts
git commit -m "feat: seed aleatorio repetible y sin duplicados"
```

### Task 7: Verificación final y deploy

**Files:**
- Ninguno.

**Interfaces:**
- Consumes: todas las tareas anteriores.
- Produces: rama `main` lista y deployment automático.

- [ ] **Step 1: Correr verificaciones completas**

Run: `$env:DATABASE_URL = ...; npm test && npm run build && npm run test:e2e`
Expected: PASS, con 8 e2e tests.

- [ ] **Step 2: Revisar estado**

Run: `git status --short && git log --oneline -10`
Expected: working tree limpio y los 6 commits nuevos.

- [ ] **Step 3: Pushear**

Run: `git push origin main`
Expected: Vercel dispara deployment de producción.

- [ ] **Step 4: Confirmar deployment**

Run: `npx --yes vercel@latest inspect <la-url-que-imprimio-step-3> --scope felipe-projects5`
Expected: `status: Ready`.
 } | ForEach-Object { $Matches[1] }); npx tsx -e "import { getDb } from './src/data/db'; import { pagos } from './src/data/schema'; const filas = await getDb().select().from(pagos); console.log(filas.length)"`
Expected: imprime un número; si la migración falla por duplicados, revisar con `SELECT` antes de continuar.

- [ ] **Step 5: Commit**

```bash
git add src/data/schema.ts src/data/migrations
git commit -m "feat: esquema de cuotas generadas y monto por curso"
```

### Task 3: Generación idempotente y pago de cuotas

**Files:**
- Modify: `src/data/repositorio.ts`
- Modify: `src/app/layout.tsx`
- Modify: `src/app/actions.ts`
- Modify: `src/components/ListaPagos.tsx`
- Test: `tests/domain/calculos.test.ts` ya cubre la lógica pura; verificación integrada en Task 5.

**Interfaces:**
- Consumes: `mesesGeneracion`, `cuotasFaltantes`, `obtenerConfiguracion`.
- Produces:
  - `obtenerConceptoIdPorNombre(nombre: string): Promise<string | null>`
  - `listarCursosConMonto(): Promise<Array<{ id: string; nombre: string; montoCuota: number | null }>>`
  - `asegurarCuotasDelPeriodo(): Promise<void>`
  - `guardarPago(input: PagoForm): Promise<string>` actualizado
  - `anularPago(id: string): Promise<void>` actualizado
  - `listarPagos(...)` devuelve `Pago[]` con `esGenerada`.

- [ ] **Step 1: Escribir test de integración fallante**

Agregar a `tests/domain/calculos.test.ts`:

```ts
it('cuotasFaltantes no se duplica si se llama dos veces con las cuotas ya insertadas', () => {
  const alumno: Alumno = {
    id: 'a1', nombre: 'Ana', apellido: 'Pérez', dni: '30123456', telefono: '3431234567',
    esMenor: false, tutorNombre: null, tutorDni: null, tutorTelefono: null,
    cursoId: 'c1', anioLectivo: 2026, fechaInscripcion: '2026-03-01', activo: true, observaciones: null,
  };
  const meses = [{ anio: 2026, mes: 3 }];
  const primeras = cuotasFaltantes([alumno], [], meses, { c1: 100 });
  const yaGeneradas: Pago[] = primeras.map((cuota) => ({
    alumnoId: cuota.alumnoId, fecha: cuota.fecha, mesCuota: cuota.mesCuota,
    anioCuota: cuota.anioCuota, conceptoId: 'cuota', monto: cuota.monto,
    estado: 'pendiente', esGenerada: true,
  }));

  expect(segundas(alumno, yaGeneradas, meses)).toEqual([]);
});

function segundas(alumno: Alumno, pagos: Pago[], meses: Array<{ anio: number; mes: number }>) {
  return cuotasFaltantes([alumno], pagos, meses, { c1: 100 });
}
```

- [ ] **Step 2: Correr tests y verificar que pasan**

Run: `npm test`
Expected: PASS. Si falla, `cuotasFaltantes` no está filtrando cuotas existentes.

- [ ] **Step 3: Implementar `obtenerConceptoIdPorNombre`, `listarCursosConMonto` y `asegurarCuotasDelPeriodo` en `src/data/repositorio.ts`**

`listarCursosConMonto()` selecciona `id`, `nombre` y `montoCuota` de cursos activos. `asegurarCuotasDelPeriodo()` obtiene año/mes actual, llama a `mesesGeneracion`, lee el concepto con `obtenerConceptoIdPorNombre('Cuota')`, arma `montosPorCurso` desde `listarCursosConMonto()` con los cursos cuyo `montoCuota` sea mayor que cero, y lee `listarAlumnos({ soloActivos: true })` y `listarPagos()` filtrando `esGenerada = true`. Calcula `cuotasFaltantes` e inserta con `esGenerada: true`, `estado: 'pendiente'` y `onConflictDoNothing()`. Si el concepto `Cuota` no existe, termina sin insertar.

- [ ] **Step 4: Actualizar `guardarPago` y `anularPago`**

En `guardarPago`, si `input.conceptoId === obtenerConceptoIdPorNombre('Cuota')` y existe una fila `esGenerada = true`, `estado = 'pendiente'`, mismo alumno/año/mes, actualizar `fecha`, `monto` y `estado = input.estado` y devolver su id; si no existe, insertar con `esGenerada: true`. En `anularPago`, lanzar error si la fila tiene `esGenerada = true`.

- [ ] **Step 5: Hacer async el layout y llamar al generador**

En `src/app/layout.tsx`, importar `asegurarCuotasDelPeriodo`, marcar `RootLayout` como `async` y ejecutar `await asegurarCuotasDelPeriodo()` antes del return. En `src/components/ListaPagos.tsx`, mostrar `Anular pago` solo cuando `pago.estado !== 'anulado' && !pago.esGenerada`.

- [ ] **Step 6: Revalidar rutas en `src/app/actions.ts`**

En `guardarPagoAction`, agregar `revalidatePath('/')`. En `anularPagoAction`, dejar que el error del repositorio actúe como guardarraíl del servidor; la UI oculta el botón para cuotas generadas en Task 5, sin cambiar la firma pública.

- [ ] **Step 7: Verificar**

Run: `npm test && npm run build`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add src/data/repositorio.ts src/app/layout.tsx src/app/actions.ts src/components/ListaPagos.tsx tests/domain/calculos.test.ts
git commit -m "feat: generar cuotas automaticamente y pagar cuotas existentes"
```

### Task 4: Monto de cuota por curso en Configuración

**Files:**
- Modify: `src/domain/tipos.ts`
- Modify: `src/data/repositorio.ts`
- Modify: `src/data/validaciones.ts`
- Modify: `src/app/actions.ts`
- Modify: `src/components/ListaEditable.tsx`
- Modify: `src/components/GestionConfiguracion.tsx`
- Test: `tests/e2e/configuracion.spec.ts`
- Test: `tests/domain/validaciones.test.ts`

**Interfaces:**
- Consumes: `TipoLista`, `guardarItemListaAction`.
- Produces: `ItemLista.montoCuota?: number | null`; `validarMontoCuota(valor: string | number | null | undefined): Record<string, string>`; `guardarItemLista(tipo, nombre, categoria?, id?, montoCuota?)`; `ListaEditable` acepta `conMontoCuota?: boolean`.

- [ ] **Step 1: Escribir tests fallantes**

Agregar a `tests/domain/validaciones.test.ts`:

```ts
import { validarMontoCuota } from '@/domain/validaciones';

it('valida el monto de cuota por curso', () => {
  expect(validarMontoCuota('')).toEqual({});
  expect(validarMontoCuota('123.50')).toEqual({});
  expect(validarMontoCuota('0')).toEqual({});
  expect(validarMontoCuota('-1')).toEqual({ montoCuota: 'Ingresá un monto válido.' });
  expect(validarMontoCuota('abc')).toEqual({ montoCuota: 'Ingresá un monto válido.' });
});
```

Agregar al final de `tests/e2e/configuracion.spec.ts`:

```ts
await page.getByLabel('Cuota mensual de Kids 1').fill('123');
await page.getByRole('button', { name: 'Guardar Kids 1' }).click();
await expect(cursos.getByText('Guardado')).toBeVisible();
await page.reload();
await expect(page.getByLabel('Cuota mensual de Kids 1')).toHaveValue('123');
```

- [ ] **Step 2: Correr e2e y verificar que falla**

Run: `$env:DATABASE_URL = (Get-Content -LiteralPath '.env.local' | Where-Object { $_ -match '^DATABASE_URL=(.*) npm run test:e2e -- tests/e2e/configuracion.spec.ts`
Expected: FAIL porque el campo no existe.

- [ ] **Step 3: Implementar tipo, repositorio, validación y acción**

Agregar `montoCuota?: number | null` a `ItemLista`. Implementar `validarMontoCuota` en `src/domain/validaciones.ts`: devolver `{}` para `''`, `null`, `undefined` o número finito >= 0; si no, devolver `{ montoCuota: 'Ingresá un monto válido.' }`. En `listarItemsLista('cursos')`, devolver `montoCuota`. En `guardarItemLista`, aceptar quinto parámetro `montoCuota: string | number | null | undefined`, combinar sus errores con los de `validarItemLista`, lanzar `JSON.stringify(errores)` si los hay, persistir `montoCuota === '' || montoCuota == null ? null : Number(montoCuota)` solo para `cursos`, y dejar los demás tipos sin cambios. En `guardarItemListaAction`, leer `String(formData.get('montoCuota') ?? '')` y pasarlo como quinto parámetro sin convertirlo.

- [ ] **Step 4: Implementar UI**

En `ListaEditable`, agregar prop `conMontoCuota = false`; cuando sea true, mostrar columna `Cuota mensual`, input con `id`/`label` `Cuota mensual de ${item.nombre}` y botón `Guardar ${item.nombre}` por fila, usando la misma acción con `id` y `montoCuota`. En `GestionConfiguracion`, pasar `conMontoCuota` solo a la lista `cursos`.

- [ ] **Step 5: Correr e2e y unitarios**

Run: `$env:DATABASE_URL = ...; npm test && npm run test:e2e -- tests/e2e/configuracion.spec.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/domain/tipos.ts src/data/repositorio.ts src/data/validaciones.ts src/app/actions.ts src/components/ListaEditable.tsx src/components/GestionConfiguracion.tsx tests/e2e/configuracion.spec.ts tests/domain/validaciones.test.ts
git commit -m "feat: editar monto de cuota por curso"
```

### Task 5: Indicador y tabla de deuda en el dashboard

**Files:**
- Modify: `src/app/page.tsx`
- Create: `tests/e2e/cuotas.spec.ts`

**Interfaces:**
- Consumes: `alumnosConDeudaCuotas`, `obtenerConceptoIdPorNombre`, `listarAlumnos`, `listarPagos`.
- Produces: sección `Cuotas pendientes` en `/`, con tabla y estado vacío.

- [ ] **Step 1: Crear e2e fallante**

```ts
import { expect, test } from '@playwright/test';

test('muestra la deuda de cuotas y la quita al pagar', async ({ page }) => {
  const dni = String(Date.now() + Math.floor(Math.random() * 1000)).slice(-8);
  const nombre = `Deuda${Date.now()}`;

  await page.goto('/configuracion');
  await page.getByLabel('Cuota mensual de Kids 1').fill('100');
  await page.getByRole('button', { name: 'Guardar Kids 1' }).click();

  await page.goto('/alumnos/nuevo');
  await page.getByLabel('Nombre').fill(nombre);
  await page.getByLabel('Apellido').fill('Alumno');
  await page.getByLabel('DNI').fill(dni);
  await page.getByLabel('Teléfono').fill('3431234567');
  await page.getByLabel('Curso').selectOption({ label: 'Kids 1' });
  await page.getByRole('button', { name: 'Guardar alumno' }).click();
  await expect(page.getByText('Alumno guardado')).toBeVisible();

  await page.goto('/');
  const deuda = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Cuotas pendientes' }) });
  await expect(deuda.getByRole('link', { name: new RegExp(nombre) })).toBeVisible();

  await page.goto('/pagos');
  await page.getByRole('button', { name: 'Registrar pago' }).click();
  await page.getByLabel('Alumno').selectOption({ label: `${nombre} Alumno` });
  await page.getByLabel('Concepto').selectOption({ label: 'Cuota' });
  await page.getByLabel('Mes de la cuota').selectOption(String(new Date().getMonth() + 1));
  await page.getByLabel('Año de la cuota').fill(String(new Date().getFullYear()));
  await page.getByLabel('Monto').fill('100');
  await page.getByRole('button', { name: 'Guardar pago' }).click();
  await expect(page.getByText('Pago guardado')).toBeVisible();

  await page.goto('/');
  await expect(deuda.getByRole('link', { name: new RegExp(nombre) })).toHaveCount(0);
});
```

- [ ] **Step 2: Correr e2e y verificar que falla**

Run: `$env:DATABASE_URL = ...; npm run test:e2e -- tests/e2e/cuotas.spec.ts`
Expected: FAIL por falta de sección `Cuotas pendientes`.

- [ ] **Step 3: Implementar dashboard**

En `src/app/page.tsx`, obtener `conceptoCuotaId`, pasar `alumnos`, `pagos`, año y mes a `alumnosConDeudaCuotas`. El indicador usa la suma de `total` de ese resultado. Agregar sección después de `Ingresos vs gastos` con tabla `Alumno | Curso | Meses | Total` y estado vacío `Ningún alumno debe cuotas de este período.`

- [ ] **Step 4: Correr e2e completo**

Run: `$env:DATABASE_URL = ...; npm run test:e2e`
Expected: PASS con los 7 tests anteriores más el nuevo.

- [ ] **Step 5: Commit**

```bash
git add src/app/page.tsx tests/e2e/cuotas.spec.ts
git commit -m "feat: listar cuotas pendientes en el dashboard"
```

### Task 6: Seed aleatorio repetible

**Files:**
- Modify: `src/data/semillas.ts`
- Test: doble ejecución del seed

**Interfaces:**
- Consumes: `pagos`, `cursos`, `alumnos`, `conceptosPago`, `categoriasGasto`, `gastos`, `notas`, `configuracion`.
- Produces: seed idempotente con datos de ejemplo estables.

- [ ] **Step 1: Verificar conteo inicial**

Run: `$env:DATABASE_URL = ...; npx tsx -e "import { getDb } from './src/data/db'; import { alumnos } from './src/data/schema'; console.log((await getDb().select().from(alumnos)).length)"`
Expected: imprime el conteo actual.

- [ ] **Step 2: Reescribir `src/data/semillas.ts`**

Usar `createHash` de `node:crypto` para derivar UUIDs estables desde claves como `curso:Kids 1`, `alumno:0`, `cuota:0:3`. Implementar PRNG `mulberry32` con semilla fija. Conceptos de pago: `Cuota`, `Inscripción`, `Examen`, `Materiales`, `Otro`. Categorías de gasto: `Alquiler`, `Sueldos`, `Insumos`, `Servicios`, `Varios`; renombrar valores heredados `Materiales`→`Insumos` y `Otros`→`Varios` solo si el destino no existe. Insertar catálogos con IDs estables y `onConflictDoNothing`. Insertar alumnos con nombres y DNIs únicos, cuotas generadas entre marzo y el mes actual con estados mezclados, pagos de inscripción manuales, gastos y notas, todo con IDs estables y `onConflictDoNothing`.

- [ ] **Step 3: Ejecutar seed dos veces**

Run: `$env:DATABASE_URL = ...; npm run db:seed && npm run db:seed`
Expected: `Semillas cargadas` dos veces, sin errores de duplicado.

- [ ] **Step 4: Verificar que no cambió el conteo**

Repetir Step 1. Expected: mismo número que antes de los dos seed.

- [ ] **Step 5: Commit**

```bash
git add src/data/semillas.ts
git commit -m "feat: seed aleatorio repetible y sin duplicados"
```

### Task 7: Verificación final y deploy

**Files:**
- Ninguno.

**Interfaces:**
- Consumes: todas las tareas anteriores.
- Produces: rama `main` lista y deployment automático.

- [ ] **Step 1: Correr verificaciones completas**

Run: `$env:DATABASE_URL = ...; npm test && npm run build && npm run test:e2e`
Expected: PASS, con 8 e2e tests.

- [ ] **Step 2: Revisar estado**

Run: `git status --short && git log --oneline -10`
Expected: working tree limpio y los 6 commits nuevos.

- [ ] **Step 3: Pushear**

Run: `git push origin main`
Expected: Vercel dispara deployment de producción.

- [ ] **Step 4: Confirmar deployment**

Run: `npx --yes vercel@latest inspect <la-url-que-imprimio-step-3> --scope felipe-projects5`
Expected: `status: Ready`.
 } | ForEach-Object { $Matches[1] }); npm run test:e2e -- tests/e2e/configuracion.spec.ts`
Expected: FAIL porque el campo no existe.

- [ ] **Step 3: Implementar tipo, repositorio, validación y acción**

Agregar `montoCuota?: number | null` a `ItemLista`. Implementar `validarMontoCuota` en `src/domain/validaciones.ts`: devolver `{}` para `''`, `null`, `undefined` o número finito >= 0; si no, devolver `{ montoCuota: 'Ingresá un monto válido.' }`. En `listarItemsLista('cursos')`, devolver `montoCuota`. En `guardarItemLista`, aceptar quinto parámetro `montoCuota: string | number | null | undefined`, combinar sus errores con los de `validarItemLista`, lanzar `JSON.stringify(errores)` si los hay, persistir `montoCuota === '' || montoCuota == null ? null : Number(montoCuota)` solo para `cursos`, y dejar los demás tipos sin cambios. En `guardarItemListaAction`, leer `String(formData.get('montoCuota') ?? '')` y pasarlo como quinto parámetro sin convertirlo.

- [ ] **Step 4: Implementar UI**

En `ListaEditable`, agregar prop `conMontoCuota = false`; cuando sea true, mostrar columna `Cuota mensual`, input con `id`/`label` `Cuota mensual de ${item.nombre}` y botón `Guardar ${item.nombre}` por fila, usando la misma acción con `id` y `montoCuota`. En `GestionConfiguracion`, pasar `conMontoCuota` solo a la lista `cursos`.

- [ ] **Step 5: Correr e2e y unitarios**

Run: `$env:DATABASE_URL = (Get-Content -LiteralPath '.env.local' | Where-Object { $_ -match '^DATABASE_URL=(.*) npm test && npm run test:e2e -- tests/e2e/configuracion.spec.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/domain/tipos.ts src/data/repositorio.ts src/data/validaciones.ts src/app/actions.ts src/components/ListaEditable.tsx src/components/GestionConfiguracion.tsx tests/e2e/configuracion.spec.ts tests/domain/validaciones.test.ts
git commit -m "feat: editar monto de cuota por curso"
```

### Task 5: Indicador y tabla de deuda en el dashboard

**Files:**
- Modify: `src/app/page.tsx`
- Create: `tests/e2e/cuotas.spec.ts`

**Interfaces:**
- Consumes: `alumnosConDeudaCuotas`, `obtenerConceptoIdPorNombre`, `listarAlumnos`, `listarPagos`.
- Produces: sección `Cuotas pendientes` en `/`, con tabla y estado vacío.

- [ ] **Step 1: Crear e2e fallante**

```ts
import { expect, test } from '@playwright/test';

test('muestra la deuda de cuotas y la quita al pagar', async ({ page }) => {
  const dni = String(Date.now() + Math.floor(Math.random() * 1000)).slice(-8);
  const nombre = `Deuda${Date.now()}`;

  await page.goto('/configuracion');
  await page.getByLabel('Cuota mensual de Kids 1').fill('100');
  await page.getByRole('button', { name: 'Guardar Kids 1' }).click();

  await page.goto('/alumnos/nuevo');
  await page.getByLabel('Nombre').fill(nombre);
  await page.getByLabel('Apellido').fill('Alumno');
  await page.getByLabel('DNI').fill(dni);
  await page.getByLabel('Teléfono').fill('3431234567');
  await page.getByLabel('Curso').selectOption({ label: 'Kids 1' });
  await page.getByRole('button', { name: 'Guardar alumno' }).click();
  await expect(page.getByText('Alumno guardado')).toBeVisible();

  await page.goto('/');
  const deuda = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Cuotas pendientes' }) });
  await expect(deuda.getByRole('link', { name: new RegExp(nombre) })).toBeVisible();

  await page.goto('/pagos');
  await page.getByRole('button', { name: 'Registrar pago' }).click();
  await page.getByLabel('Alumno').selectOption({ label: `${nombre} Alumno` });
  await page.getByLabel('Concepto').selectOption({ label: 'Cuota' });
  await page.getByLabel('Mes de la cuota').selectOption(String(new Date().getMonth() + 1));
  await page.getByLabel('Año de la cuota').fill(String(new Date().getFullYear()));
  await page.getByLabel('Monto').fill('100');
  await page.getByRole('button', { name: 'Guardar pago' }).click();
  await expect(page.getByText('Pago guardado')).toBeVisible();

  await page.goto('/');
  await expect(deuda.getByRole('link', { name: new RegExp(nombre) })).toHaveCount(0);
});
```

- [ ] **Step 2: Correr e2e y verificar que falla**

Run: `$env:DATABASE_URL = ...; npm run test:e2e -- tests/e2e/cuotas.spec.ts`
Expected: FAIL por falta de sección `Cuotas pendientes`.

- [ ] **Step 3: Implementar dashboard**

En `src/app/page.tsx`, obtener `conceptoCuotaId`, pasar `alumnos`, `pagos`, año y mes a `alumnosConDeudaCuotas`. El indicador usa la suma de `total` de ese resultado. Agregar sección después de `Ingresos vs gastos` con tabla `Alumno | Curso | Meses | Total` y estado vacío `Ningún alumno debe cuotas de este período.`

- [ ] **Step 4: Correr e2e completo**

Run: `$env:DATABASE_URL = ...; npm run test:e2e`
Expected: PASS con los 7 tests anteriores más el nuevo.

- [ ] **Step 5: Commit**

```bash
git add src/app/page.tsx tests/e2e/cuotas.spec.ts
git commit -m "feat: listar cuotas pendientes en el dashboard"
```

### Task 6: Seed aleatorio repetible

**Files:**
- Modify: `src/data/semillas.ts`
- Test: doble ejecución del seed

**Interfaces:**
- Consumes: `pagos`, `cursos`, `alumnos`, `conceptosPago`, `categoriasGasto`, `gastos`, `notas`, `configuracion`.
- Produces: seed idempotente con datos de ejemplo estables.

- [ ] **Step 1: Verificar conteo inicial**

Run: `$env:DATABASE_URL = ...; npx tsx -e "import { getDb } from './src/data/db'; import { alumnos } from './src/data/schema'; console.log((await getDb().select().from(alumnos)).length)"`
Expected: imprime el conteo actual.

- [ ] **Step 2: Reescribir `src/data/semillas.ts`**

Usar `createHash` de `node:crypto` para derivar UUIDs estables desde claves como `curso:Kids 1`, `alumno:0`, `cuota:0:3`. Implementar PRNG `mulberry32` con semilla fija. Conceptos de pago: `Cuota`, `Inscripción`, `Examen`, `Materiales`, `Otro`. Categorías de gasto: `Alquiler`, `Sueldos`, `Insumos`, `Servicios`, `Varios`; renombrar valores heredados `Materiales`→`Insumos` y `Otros`→`Varios` solo si el destino no existe. Insertar catálogos con IDs estables y `onConflictDoNothing`. Insertar alumnos con nombres y DNIs únicos, cuotas generadas entre marzo y el mes actual con estados mezclados, pagos de inscripción manuales, gastos y notas, todo con IDs estables y `onConflictDoNothing`.

- [ ] **Step 3: Ejecutar seed dos veces**

Run: `$env:DATABASE_URL = ...; npm run db:seed && npm run db:seed`
Expected: `Semillas cargadas` dos veces, sin errores de duplicado.

- [ ] **Step 4: Verificar que no cambió el conteo**

Repetir Step 1. Expected: mismo número que antes de los dos seed.

- [ ] **Step 5: Commit**

```bash
git add src/data/semillas.ts
git commit -m "feat: seed aleatorio repetible y sin duplicados"
```

### Task 7: Verificación final y deploy

**Files:**
- Ninguno.

**Interfaces:**
- Consumes: todas las tareas anteriores.
- Produces: rama `main` lista y deployment automático.

- [ ] **Step 1: Correr verificaciones completas**

Run: `$env:DATABASE_URL = ...; npm test && npm run build && npm run test:e2e`
Expected: PASS, con 8 e2e tests.

- [ ] **Step 2: Revisar estado**

Run: `git status --short && git log --oneline -10`
Expected: working tree limpio y los 6 commits nuevos.

- [ ] **Step 3: Pushear**

Run: `git push origin main`
Expected: Vercel dispara deployment de producción.

- [ ] **Step 4: Confirmar deployment**

Run: `npx --yes vercel@latest inspect <la-url-que-imprimio-step-3> --scope felipe-projects5`
Expected: `status: Ready`.
 } | ForEach-Object { $Matches[1] }); npm test && npm run test:e2e -- tests/e2e/configuracion.spec.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/domain/tipos.ts src/data/repositorio.ts src/data/validaciones.ts src/app/actions.ts src/components/ListaEditable.tsx src/components/GestionConfiguracion.tsx tests/e2e/configuracion.spec.ts tests/domain/validaciones.test.ts
git commit -m "feat: editar monto de cuota por curso"
```

### Task 5: Indicador y tabla de deuda en el dashboard

**Files:**
- Modify: `src/app/page.tsx`
- Create: `tests/e2e/cuotas.spec.ts`

**Interfaces:**
- Consumes: `alumnosConDeudaCuotas`, `obtenerConceptoIdPorNombre`, `listarAlumnos`, `listarPagos`.
- Produces: sección `Cuotas pendientes` en `/`, con tabla y estado vacío.

- [ ] **Step 1: Crear e2e fallante**

```ts
import { expect, test } from '@playwright/test';

test('muestra la deuda de cuotas y la quita al pagar', async ({ page }) => {
  const dni = String(Date.now() + Math.floor(Math.random() * 1000)).slice(-8);
  const nombre = `Deuda${Date.now()}`;

  await page.goto('/configuracion');
  await page.getByLabel('Cuota mensual de Kids 1').fill('100');
  await page.getByRole('button', { name: 'Guardar Kids 1' }).click();

  await page.goto('/alumnos/nuevo');
  await page.getByLabel('Nombre').fill(nombre);
  await page.getByLabel('Apellido').fill('Alumno');
  await page.getByLabel('DNI').fill(dni);
  await page.getByLabel('Teléfono').fill('3431234567');
  await page.getByLabel('Curso').selectOption({ label: 'Kids 1' });
  await page.getByRole('button', { name: 'Guardar alumno' }).click();
  await expect(page.getByText('Alumno guardado')).toBeVisible();

  await page.goto('/');
  const deuda = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Cuotas pendientes' }) });
  await expect(deuda.getByRole('link', { name: new RegExp(nombre) })).toBeVisible();

  await page.goto('/pagos');
  await page.getByRole('button', { name: 'Registrar pago' }).click();
  await page.getByLabel('Alumno').selectOption({ label: `${nombre} Alumno` });
  await page.getByLabel('Concepto').selectOption({ label: 'Cuota' });
  await page.getByLabel('Mes de la cuota').selectOption(String(new Date().getMonth() + 1));
  await page.getByLabel('Año de la cuota').fill(String(new Date().getFullYear()));
  await page.getByLabel('Monto').fill('100');
  await page.getByRole('button', { name: 'Guardar pago' }).click();
  await expect(page.getByText('Pago guardado')).toBeVisible();

  await page.goto('/');
  await expect(deuda.getByRole('link', { name: new RegExp(nombre) })).toHaveCount(0);
});
```

- [ ] **Step 2: Correr e2e y verificar que falla**

Run: `$env:DATABASE_URL = (Get-Content -LiteralPath '.env.local' | Where-Object { $_ -match '^DATABASE_URL=(.*) npm run test:e2e -- tests/e2e/cuotas.spec.ts`
Expected: FAIL por falta de sección `Cuotas pendientes`.

- [ ] **Step 3: Implementar dashboard**

En `src/app/page.tsx`, obtener `conceptoCuotaId`, pasar `alumnos`, `pagos`, año y mes a `alumnosConDeudaCuotas`. El indicador usa la suma de `total` de ese resultado. Agregar sección después de `Ingresos vs gastos` con tabla `Alumno | Curso | Meses | Total` y estado vacío `Ningún alumno debe cuotas de este período.`

- [ ] **Step 4: Correr e2e completo**

Run: `$env:DATABASE_URL = ...; npm run test:e2e`
Expected: PASS con los 7 tests anteriores más el nuevo.

- [ ] **Step 5: Commit**

```bash
git add src/app/page.tsx tests/e2e/cuotas.spec.ts
git commit -m "feat: listar cuotas pendientes en el dashboard"
```

### Task 6: Seed aleatorio repetible

**Files:**
- Modify: `src/data/semillas.ts`
- Test: doble ejecución del seed

**Interfaces:**
- Consumes: `pagos`, `cursos`, `alumnos`, `conceptosPago`, `categoriasGasto`, `gastos`, `notas`, `configuracion`.
- Produces: seed idempotente con datos de ejemplo estables.

- [ ] **Step 1: Verificar conteo inicial**

Run: `$env:DATABASE_URL = ...; npx tsx -e "import { getDb } from './src/data/db'; import { alumnos } from './src/data/schema'; console.log((await getDb().select().from(alumnos)).length)"`
Expected: imprime el conteo actual.

- [ ] **Step 2: Reescribir `src/data/semillas.ts`**

Usar `createHash` de `node:crypto` para derivar UUIDs estables desde claves como `curso:Kids 1`, `alumno:0`, `cuota:0:3`. Implementar PRNG `mulberry32` con semilla fija. Conceptos de pago: `Cuota`, `Inscripción`, `Examen`, `Materiales`, `Otro`. Categorías de gasto: `Alquiler`, `Sueldos`, `Insumos`, `Servicios`, `Varios`; renombrar valores heredados `Materiales`→`Insumos` y `Otros`→`Varios` solo si el destino no existe. Insertar catálogos con IDs estables y `onConflictDoNothing`. Insertar alumnos con nombres y DNIs únicos, cuotas generadas entre marzo y el mes actual con estados mezclados, pagos de inscripción manuales, gastos y notas, todo con IDs estables y `onConflictDoNothing`.

- [ ] **Step 3: Ejecutar seed dos veces**

Run: `$env:DATABASE_URL = ...; npm run db:seed && npm run db:seed`
Expected: `Semillas cargadas` dos veces, sin errores de duplicado.

- [ ] **Step 4: Verificar que no cambió el conteo**

Repetir Step 1. Expected: mismo número que antes de los dos seed.

- [ ] **Step 5: Commit**

```bash
git add src/data/semillas.ts
git commit -m "feat: seed aleatorio repetible y sin duplicados"
```

### Task 7: Verificación final y deploy

**Files:**
- Ninguno.

**Interfaces:**
- Consumes: todas las tareas anteriores.
- Produces: rama `main` lista y deployment automático.

- [ ] **Step 1: Correr verificaciones completas**

Run: `$env:DATABASE_URL = ...; npm test && npm run build && npm run test:e2e`
Expected: PASS, con 8 e2e tests.

- [ ] **Step 2: Revisar estado**

Run: `git status --short && git log --oneline -10`
Expected: working tree limpio y los 6 commits nuevos.

- [ ] **Step 3: Pushear**

Run: `git push origin main`
Expected: Vercel dispara deployment de producción.

- [ ] **Step 4: Confirmar deployment**

Run: `npx --yes vercel@latest inspect <la-url-que-imprimio-step-3> --scope felipe-projects5`
Expected: `status: Ready`.
 } | ForEach-Object { $Matches[1] }); npm run test:e2e -- tests/e2e/cuotas.spec.ts`
Expected: FAIL por falta de sección `Cuotas pendientes`.

- [ ] **Step 3: Implementar dashboard**

En `src/app/page.tsx`, obtener `conceptoCuotaId`, pasar `alumnos`, `pagos`, año y mes a `alumnosConDeudaCuotas`. El indicador usa la suma de `total` de ese resultado. Agregar sección después de `Ingresos vs gastos` con tabla `Alumno | Curso | Meses | Total` y estado vacío `Ningún alumno debe cuotas de este período.`

- [ ] **Step 4: Correr e2e completo**

Run: `$env:DATABASE_URL = (Get-Content -LiteralPath '.env.local' | Where-Object { $_ -match '^DATABASE_URL=(.*) npm run test:e2e`
Expected: PASS con los 7 tests anteriores más el nuevo.

- [ ] **Step 5: Commit**

```bash
git add src/app/page.tsx tests/e2e/cuotas.spec.ts
git commit -m "feat: listar cuotas pendientes en el dashboard"
```

### Task 6: Seed aleatorio repetible

**Files:**
- Modify: `src/data/semillas.ts`
- Test: doble ejecución del seed

**Interfaces:**
- Consumes: `pagos`, `cursos`, `alumnos`, `conceptosPago`, `categoriasGasto`, `gastos`, `notas`, `configuracion`.
- Produces: seed idempotente con datos de ejemplo estables.

- [ ] **Step 1: Verificar conteo inicial**

Run: `$env:DATABASE_URL = ...; npx tsx -e "import { getDb } from './src/data/db'; import { alumnos } from './src/data/schema'; console.log((await getDb().select().from(alumnos)).length)"`
Expected: imprime el conteo actual.

- [ ] **Step 2: Reescribir `src/data/semillas.ts`**

Usar `createHash` de `node:crypto` para derivar UUIDs estables desde claves como `curso:Kids 1`, `alumno:0`, `cuota:0:3`. Implementar PRNG `mulberry32` con semilla fija. Conceptos de pago: `Cuota`, `Inscripción`, `Examen`, `Materiales`, `Otro`. Categorías de gasto: `Alquiler`, `Sueldos`, `Insumos`, `Servicios`, `Varios`; renombrar valores heredados `Materiales`→`Insumos` y `Otros`→`Varios` solo si el destino no existe. Insertar catálogos con IDs estables y `onConflictDoNothing`. Insertar alumnos con nombres y DNIs únicos, cuotas generadas entre marzo y el mes actual con estados mezclados, pagos de inscripción manuales, gastos y notas, todo con IDs estables y `onConflictDoNothing`.

- [ ] **Step 3: Ejecutar seed dos veces**

Run: `$env:DATABASE_URL = ...; npm run db:seed && npm run db:seed`
Expected: `Semillas cargadas` dos veces, sin errores de duplicado.

- [ ] **Step 4: Verificar que no cambió el conteo**

Repetir Step 1. Expected: mismo número que antes de los dos seed.

- [ ] **Step 5: Commit**

```bash
git add src/data/semillas.ts
git commit -m "feat: seed aleatorio repetible y sin duplicados"
```

### Task 7: Verificación final y deploy

**Files:**
- Ninguno.

**Interfaces:**
- Consumes: todas las tareas anteriores.
- Produces: rama `main` lista y deployment automático.

- [ ] **Step 1: Correr verificaciones completas**

Run: `$env:DATABASE_URL = ...; npm test && npm run build && npm run test:e2e`
Expected: PASS, con 8 e2e tests.

- [ ] **Step 2: Revisar estado**

Run: `git status --short && git log --oneline -10`
Expected: working tree limpio y los 6 commits nuevos.

- [ ] **Step 3: Pushear**

Run: `git push origin main`
Expected: Vercel dispara deployment de producción.

- [ ] **Step 4: Confirmar deployment**

Run: `npx --yes vercel@latest inspect <la-url-que-imprimio-step-3> --scope felipe-projects5`
Expected: `status: Ready`.
 } | ForEach-Object { $Matches[1] }); npm run test:e2e`
Expected: PASS con los 7 tests anteriores más el nuevo.

- [ ] **Step 5: Commit**

```bash
git add src/app/page.tsx tests/e2e/cuotas.spec.ts
git commit -m "feat: listar cuotas pendientes en el dashboard"
```

### Task 6: Seed aleatorio repetible

**Files:**
- Modify: `src/data/semillas.ts`
- Test: doble ejecución del seed

**Interfaces:**
- Consumes: `pagos`, `cursos`, `alumnos`, `conceptosPago`, `categoriasGasto`, `gastos`, `notas`, `configuracion`.
- Produces: seed idempotente con datos de ejemplo estables.

- [ ] **Step 1: Verificar conteo inicial**

Run: `$env:DATABASE_URL = (Get-Content -LiteralPath '.env.local' | Where-Object { $_ -match '^DATABASE_URL=(.*) npx tsx -e "import { getDb } from './src/data/db'; import { alumnos } from './src/data/schema'; console.log((await getDb().select().from(alumnos)).length)"`
Expected: imprime el conteo actual.

- [ ] **Step 2: Reescribir `src/data/semillas.ts`**

Usar `createHash` de `node:crypto` para derivar UUIDs estables desde claves como `curso:Kids 1`, `alumno:0`, `cuota:0:3`. Implementar PRNG `mulberry32` con semilla fija. Conceptos de pago: `Cuota`, `Inscripción`, `Examen`, `Materiales`, `Otro`. Categorías de gasto: `Alquiler`, `Sueldos`, `Insumos`, `Servicios`, `Varios`; renombrar valores heredados `Materiales`→`Insumos` y `Otros`→`Varios` solo si el destino no existe. Insertar catálogos con IDs estables y `onConflictDoNothing`. Insertar alumnos con nombres y DNIs únicos, cuotas generadas entre marzo y el mes actual con estados mezclados, pagos de inscripción manuales, gastos y notas, todo con IDs estables y `onConflictDoNothing`.

- [ ] **Step 3: Ejecutar seed dos veces**

Run: `$env:DATABASE_URL = ...; npm run db:seed && npm run db:seed`
Expected: `Semillas cargadas` dos veces, sin errores de duplicado.

- [ ] **Step 4: Verificar que no cambió el conteo**

Repetir Step 1. Expected: mismo número que antes de los dos seed.

- [ ] **Step 5: Commit**

```bash
git add src/data/semillas.ts
git commit -m "feat: seed aleatorio repetible y sin duplicados"
```

### Task 7: Verificación final y deploy

**Files:**
- Ninguno.

**Interfaces:**
- Consumes: todas las tareas anteriores.
- Produces: rama `main` lista y deployment automático.

- [ ] **Step 1: Correr verificaciones completas**

Run: `$env:DATABASE_URL = ...; npm test && npm run build && npm run test:e2e`
Expected: PASS, con 8 e2e tests.

- [ ] **Step 2: Revisar estado**

Run: `git status --short && git log --oneline -10`
Expected: working tree limpio y los 6 commits nuevos.

- [ ] **Step 3: Pushear**

Run: `git push origin main`
Expected: Vercel dispara deployment de producción.

- [ ] **Step 4: Confirmar deployment**

Run: `npx --yes vercel@latest inspect <la-url-que-imprimio-step-3> --scope felipe-projects5`
Expected: `status: Ready`.
 } | ForEach-Object { $Matches[1] }); npx tsx -e "import { getDb } from './src/data/db'; import { alumnos } from './src/data/schema'; console.log((await getDb().select().from(alumnos)).length)"`
Expected: imprime el conteo actual.

- [ ] **Step 2: Reescribir `src/data/semillas.ts`**

Usar `createHash` de `node:crypto` para derivar UUIDs estables desde claves como `curso:Kids 1`, `alumno:0`, `cuota:0:3`. Implementar PRNG `mulberry32` con semilla fija. Conceptos de pago: `Cuota`, `Inscripción`, `Examen`, `Materiales`, `Otro`. Categorías de gasto: `Alquiler`, `Sueldos`, `Insumos`, `Servicios`, `Varios`; renombrar valores heredados `Materiales`→`Insumos` y `Otros`→`Varios` solo si el destino no existe. Insertar catálogos con IDs estables y `onConflictDoNothing`. Insertar alumnos con nombres y DNIs únicos, cuotas generadas entre marzo y el mes actual con estados mezclados, pagos de inscripción manuales, gastos y notas, todo con IDs estables y `onConflictDoNothing`.

- [ ] **Step 3: Ejecutar seed dos veces**

Run: `$env:DATABASE_URL = (Get-Content -LiteralPath '.env.local' | Where-Object { $_ -match '^DATABASE_URL=(.*) npm run db:seed && npm run db:seed`
Expected: `Semillas cargadas` dos veces, sin errores de duplicado.

- [ ] **Step 4: Verificar que no cambió el conteo**

Repetir Step 1. Expected: mismo número que antes de los dos seed.

- [ ] **Step 5: Commit**

```bash
git add src/data/semillas.ts
git commit -m "feat: seed aleatorio repetible y sin duplicados"
```

### Task 7: Verificación final y deploy

**Files:**
- Ninguno.

**Interfaces:**
- Consumes: todas las tareas anteriores.
- Produces: rama `main` lista y deployment automático.

- [ ] **Step 1: Correr verificaciones completas**

Run: `$env:DATABASE_URL = ...; npm test && npm run build && npm run test:e2e`
Expected: PASS, con 8 e2e tests.

- [ ] **Step 2: Revisar estado**

Run: `git status --short && git log --oneline -10`
Expected: working tree limpio y los 6 commits nuevos.

- [ ] **Step 3: Pushear**

Run: `git push origin main`
Expected: Vercel dispara deployment de producción.

- [ ] **Step 4: Confirmar deployment**

Run: `npx --yes vercel@latest inspect <la-url-que-imprimio-step-3> --scope felipe-projects5`
Expected: `status: Ready`.
 } | ForEach-Object { $Matches[1] }); npm run db:seed && npm run db:seed`
Expected: `Semillas cargadas` dos veces, sin errores de duplicado.

- [ ] **Step 4: Verificar que no cambió el conteo**

Repetir Step 1. Expected: mismo número que antes de los dos seed.

- [ ] **Step 5: Commit**

```bash
git add src/data/semillas.ts
git commit -m "feat: seed aleatorio repetible y sin duplicados"
```

### Task 7: Verificación final y deploy

**Files:**
- Ninguno.

**Interfaces:**
- Consumes: todas las tareas anteriores.
- Produces: rama `main` lista y deployment automático.

- [ ] **Step 1: Correr verificaciones completas**

Run: `$env:DATABASE_URL = (Get-Content -LiteralPath '.env.local' | Where-Object { $_ -match '^DATABASE_URL=(.*) npm test && npm run build && npm run test:e2e`
Expected: PASS, con 8 e2e tests.

- [ ] **Step 2: Revisar estado**

Run: `git status --short && git log --oneline -10`
Expected: working tree limpio y los 6 commits nuevos.

- [ ] **Step 3: Pushear**

Run: `git push origin main`
Expected: Vercel dispara deployment de producción.

- [ ] **Step 4: Confirmar deployment**

Run: `npx --yes vercel@latest inspect <la-url-que-imprimio-step-3> --scope felipe-projects5`
Expected: `status: Ready`.
 } | ForEach-Object { $Matches[1] }); npm test && npm run build && npm run test:e2e`
Expected: PASS, con 8 e2e tests.

- [ ] **Step 2: Revisar estado**

Run: `git status --short && git log --oneline -10`
Expected: working tree limpio y los 6 commits nuevos.

- [ ] **Step 3: Pushear**

Run: `git push origin main`
Expected: Vercel dispara deployment de producción.

- [ ] **Step 4: Confirmar deployment**

Run: `npx --yes vercel@latest inspect <la-url-que-imprimio-step-3> --scope felipe-projects5`
Expected: `status: Ready`.
