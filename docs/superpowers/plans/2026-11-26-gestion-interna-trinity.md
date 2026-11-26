# Sistema de gestión interna Trinity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir una aplicación web simple, en español y con hosting gratuito, para registrar alumnos, cobros, gastos y notas de exámenes de Trinity English School, con un dashboard de consulta rápida.

**Architecture:** Aplicación Next.js App Router con TypeScript. La lógica de cálculo (promedios, ingresos, notas bajas) vive en `src/domain/` como funciones puras y se prueba con Vitest. El acceso a datos usa Drizzle ORM sobre Postgres (Neon, capa gratuita) y las mutaciones se hacen con server actions; las pantallas son server components. Los gráficos del dashboard se dibujan con Recharts. La tecnología concreta es una propuesta nuestra, sujeta a aprobación en la revisión de este plan.

**Tech Stack:** Next.js (App Router) + TypeScript + React, Drizzle ORM + Neon Postgres, Zod, Recharts, Vitest, Playwright, CSS con tokens propios (sin Tailwind).

**Spec:** `docs/superpowers/specs/2026-11-26-gestion-interna-trinity-design.md`

## Global Constraints

- Usuarios no expertos: interfaz simple, palabras del negocio (alumno, cuota, nota), sin jerga técnica.
- Hosting gratuito; volumen chico (una escuela de barrio).
- Un solo acceso: sin login, sin usuarios, sin roles ni permisos en la primera versión.
- Español de Argentina; montos en ARS visibles como `$ 100` (sin decimales si son enteros); fechas visibles en `dd/mm/aaaa`.
- Año lectivo = año calendario para cuotas, notas y filtros.
- Escala de notas numérica de 1 a 10, con estado `pendiente` para exámenes aún no rendidos.
- Dos promedios separados por alumno y año: parciales y finales (mitad de año + final).
- Umbral de "notas bajas" = promedio de 6 o menos en cualquiera de los dos promedios; configurable en Configuración con valor inicial 6.
- Ingresos del mes = pagos en estado `pagado` por fecha de cobro; nunca incluye pendientes.
- Cuotas pendientes del dashboard = monto (no cantidad) de pagos en estado `pendiente`.
- No hay borrado físico: alumnos se inactivan; pagos, notas y gastos se anulan con confirmación.
- Como máximo una nota por alumno, año y tipo de examen.
- Exportar respaldo genera un archivo legible (JSON); no se implementa importar/restaurar.
- Mensajes de confirmación exactos: "Alumno guardado", "Pago guardado", "Gasto guardado", "Nota guardada", "Umbral guardado".
- En el listado de alumnos, el botón de inactivación se llama "Inactivar <Nombre y apellido>" y pide confirmación con un botón "Confirmar".
- Los tests e2e crean sus propios datos de prueba mediante la UI; no asumen datos previos salvo las listas semilla.
- Listas configurables (cursos, conceptos de pago, categorías de gasto, tipos de examen) se editan en una sola pantalla; los valores usados se inactivan, no se eliminan.

## Review Focus

- DNI repetido o vacío al cargar un alumno: no debe guardar y debe mostrar el error en el campo (Task 3, `validarAlumno`).
- Alumno marcado como menor sin datos del tutor: no debe guardar y debe pedir nombre, DNI y teléfono del tutor (Task 3, `validarAlumno`).
- Pago con monto menor o igual a cero, o nota fuera de 1..10: no debe guardar y debe mostrar el error (Task 4 `validarPago`, Task 6 `validarNota`).
- Dashboard sin datos cargados: debe mostrar ceros y listas vacías, nunca `NaN`, `Infinity` ni una torta rota (Task 7, `resumenDashboard`).
- Inactivar un alumno con historial: el alumno desaparece del listado activo pero sus pagos y notas siguen existiendo (Task 3, test e2e de inactivación; la sola actualización de `activo` no hace deletes).

---

## File Structure

```text
package.json
tsconfig.json
next.config.ts
drizzle.config.ts
.env.example
playwright.config.ts
vitest.config.ts
src/
  app/
    layout.tsx
    page.tsx                         # dashboard
    alumnos/page.tsx                 # listado + búsqueda
    alumnos/nuevo/page.tsx           # alta
    alumnos/[id]/page.tsx            # ficha: datos, pagos y notas
    alumnos/[id]/editar/page.tsx
    pagos/page.tsx                   # ingresos + carga de pagos
    gastos/page.tsx
    examenes/page.tsx                # búsqueda por alumno + notas
    configuracion/page.tsx           # listas, umbral, exportar
    actions.ts                       # server actions de mutación
  components/
    Navegacion.tsx
    FormularioAlumno.tsx
    FormularioPago.tsx
    FormularioGasto.tsx
    FormularioNota.tsx
    ListaAlumnos.tsx
    ListaPagos.tsx
    ListaGastos.tsx
    ListaNotas.tsx
    ResumenDashboard.tsx
    GraficoIngresosGastos.tsx
    AlertaDuplicado.tsx
  domain/
    tipos.ts
    validaciones.ts
    calculos.ts
    dashboard.ts
  data/
    db.ts
    schema.ts
    repositorio.ts
    semillas.ts
    exportar.ts
    migrations/
  styles/
    global.css
tests/
  domain/calculos.test.ts
  domain/validaciones.test.ts
  domain/dashboard.test.ts
  e2e/alumnos.spec.ts
  e2e/pagos.spec.ts
  e2e/examenes.spec.ts
  e2e/dashboard.spec.ts
```

---

### Task 1: Bootstrap del proyecto, base de datos y listas iniciales

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `drizzle.config.ts`, `.env.example`, `.gitignore`, `vitest.config.ts`, `playwright.config.ts`
- Create: `src/app/layout.tsx`, `src/app/page.tsx` (placeholder temporal), `src/styles/global.css`
- Create: `src/data/db.ts`, `src/data/schema.ts`, `src/data/semillas.ts`
- Create: `src/data/migrations/0000_inicial.sql`
- Test: `tests/domain/calculos.test.ts` (archivo con el primer caso de la Task 2)

**Interfaces:**
- Consumes: nada.
- Produces: `npm run dev`, `npm run build`, `npm test`, `npm run test:e2e`; esquema `alumnos`, `cursos`, `pagos`, `gastos`, `notas`, `conceptosPago`, `categoriasGasto`, `tiposExamen`, `configuracion`; variable `DATABASE_URL`.

- [ ] **Step 1: Inicializar el repositorio y el proyecto**

```bash
git init
npm init -y
npm install next react react-dom drizzle-orm @neondatabase/serverless zod recharts
npm install -D typescript @types/node @types/react @types/react-dom drizzle-kit vitest @playwright/test
```

Expected: `package.json` con dependencias instaladas y directorio `.git/` creado.

- [ ] **Step 2: Configurar scripts y TypeScript**

En `package.json` dejar:

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "test": "vitest run",
    "test:e2e": "playwright test",
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "db:seed": "tsx src/data/semillas.ts"
  }
}
```

Instalar `tsx` como dependencia de desarrollo y ejecutar `npx playwright install chromium`. `tsconfig.json` con `strict: true`, `moduleResolution: "bundler"`, `jsx: "preserve"`, `paths: { "@/*": ["./src/*"] }`. `.gitignore` debe excluir `.env`, `node_modules`, `.next` y `playwright-report`.

- [ ] **Step 3: Crear `.env.example` con `DATABASE_URL=` vacío y documentar que el usuario debe completarlo con la URL de Neon antes de migrar**

Expected: archivo creado, sin valores reales.

- [ ] **Step 4: Definir el esquema en `src/data/schema.ts`**

Tablas y columnas exactas:

- `cursos`: `id uuid pk`, `nombre text not null`, `activo boolean default true`.
- `alumnos`: `id uuid pk`, `nombre text not null`, `apellido text not null`, `dni text not null unique`, `telefono text not null`, `esMenor boolean default false`, `tutorNombre text`, `tutorDni text`, `tutorTelefono text`, `cursoId uuid references cursos(id)`, `anioLectivo integer not null`, `fechaInscripcion date not null`, `activo boolean default true`, `observaciones text`.
- `conceptosPago`: `id uuid pk`, `nombre text not null`, `activo boolean default true`.
- `pagos`: `id uuid pk`, `alumnoId uuid references alumnos(id)`, `fecha date not null`, `mesCuota integer`, `anioCuota integer`, `conceptoId uuid references conceptosPago(id)`, `monto numeric not null`, `estado text not null` (`pagado|pendiente|anulado`).
- `categoriasGasto`: `id uuid pk`, `nombre text not null`, `activo boolean default true`.
- `gastos`: `id uuid pk`, `fecha date not null`, `concepto text not null`, `monto numeric not null`, `categoriaId uuid references categoriasGasto(id)`, `nota text`, `anulado boolean default false`.
- `tiposExamen`: `id uuid pk`, `nombre text not null`, `categoria text not null` (`parcial|final`), `activo boolean default true`.
- `notas`: `id uuid pk`, `alumnoId uuid references alumnos(id)`, `anioLectivo integer not null`, `tipoId uuid references tiposExamen(id)`, `fecha date not null`, `nota integer`, `pendiente boolean default false`, con constraint única `(alumnoId, anioLectivo, tipoId)`.
- `configuracion`: `clave text pk`, `valor text not null`.

Expected: `npm run db:generate` produce `src/data/migrations/0000_inicial.sql` sin errores.

- [ ] **Step 5: Escribir `src/data/semillas.ts` con los valores iniciales propuestos**

Cursos: `Kids 1`, `Kids 2`, `Teens 1`, `Teens 2`, `Adults`, `Cambridge`.
Conceptos de pago: `Cuota`, `Examen`, `Materiales`, `Otro`.
Categorías de gasto: `Alquiler`, `Sueldos`, `Materiales`, `Servicios`, `Otros`.
Tipos de examen: `Parcial 1`, `Parcial 2`, `Parcial 3` (categoría `parcial`); `Mitad de año`, `Final` (categoría `final`).
Configuración: `umbralNotasBajas = 6`, `anioLectivoVigente = año actual`.

Expected: `npm run db:seed` inserta las filas una sola vez (usa `onConflictDoNothing`) y es idempotente.

- [ ] **Step 6: Crear `src/app/layout.tsx` con `Navegacion` y `src/styles/global.css` con tokens de color, tipografía y espaciado**

Menú con las opciones: Inicio, Alumnos, Pagos, Gastos, Exámenes, Configuración. Etiquetas en español, sin iconos sueltos sin texto. `src/app/page.tsx` es un placeholder temporal que muestra "Dashboard en construcción" y se reemplaza en la Task 7.

- [ ] **Step 7: Verificar que el proyecto compila y hacer el primer commit**

```bash
npm run build
git add . && git commit -m "chore: bootstrap proyecto gestion interna"
```

Expected: build OK. No incluir `.env`, `node_modules` ni `.next` (agregar `.gitignore`).

---

### Task 2: Funciones de cálculo del negocio

**Files:**
- Create: `src/domain/tipos.ts`, `src/domain/calculos.ts`
- Test: `tests/domain/calculos.test.ts`

**Interfaces:**
- Consumes: nada (tipos propios, sin Drizzle).
- Produces:

```ts
type EstadoPago = 'pagado' | 'pendiente' | 'anulado';
type CategoriaExamen = 'parcial' | 'final';
interface Pago { alumnoId: string; fecha: string; mesCuota: number | null; anioCuota: number | null; conceptoId: string; monto: number; estado: EstadoPago; }
interface Nota { alumnoId: string; anioLectivo: number; tipoId: string; categoria: CategoriaExamen; fecha: string; nota: number | null; pendiente: boolean; }
interface Alumno { id: string; nombre: string; apellido: string; activo: boolean; }

promedio(notas: number[]): number | null
promediosPorAlumno(notas: Nota[], alumnoId: string, anioLectivo: number): { parciales: number | null; finales: number | null }
ingresosDelMes(pagos: Pago[], anio: number, mes: number): number
montoCuotasPendientes(pagos: Pago[], anio: number): number
esPagoDuplicado(pagos: Pago[], candidato: Pick<Pago, 'alumnoId' | 'anioCuota' | 'mesCuota' | 'conceptoId'>): boolean
```

- [ ] **Step 1: Escribir los tests fallantes en `tests/domain/calculos.test.ts`**

```ts
describe('promedio', () => {
  it('devuelve null si no hay notas', () => expect(promedio([])).toBeNull());
  it('promedia 7 y 9 en 8', () => expect(promedio([7, 9])).toBe(8));
});
describe('promediosPorAlumno', () => {
  it('separa parciales de finales e ignora pendientes', () => {
    const notas: Nota[] = [
      { alumnoId: 'a1', anioLectivo: 2026, tipoId: 'p1', categoria: 'parcial', fecha: '2026-04-10', nota: 8, pendiente: false },
      { alumnoId: 'a1', anioLectivo: 2026, tipoId: 'f1', categoria: 'final', fecha: '2026-07-10', nota: 6, pendiente: false },
      { alumnoId: 'a1', anioLectivo: 2026, tipoId: 'p2', categoria: 'parcial', fecha: '2026-06-10', nota: null, pendiente: true },
      { alumnoId: 'a1', anioLectivo: 2025, tipoId: 'p1', categoria: 'parcial', fecha: '2025-04-10', nota: 2, pendiente: false },
    ];
    expect(promediosPorAlumno(notas, 'a1', 2026)).toEqual({ parciales: 8, finales: 6 });
  });
});
describe('ingresosDelMes', () => {
  it('suma solo pagados por fecha de cobro', () => {
    const pagos: Pago[] = [
      { alumnoId: 'a1', fecha: '2026-05-02', mesCuota: 5, anioCuota: 2026, conceptoId: 'cuota', monto: 100, estado: 'pagado' },
      { alumnoId: 'a2', fecha: '2026-05-03', mesCuota: 5, anioCuota: 2026, conceptoId: 'cuota', monto: 50, estado: 'pendiente' },
      { alumnoId: 'a3', fecha: '2026-06-02', mesCuota: 5, anioCuota: 2026, conceptoId: 'cuota', monto: 200, estado: 'pagado' },
      { alumnoId: 'a4', fecha: '2026-05-04', mesCuota: 5, anioCuota: 2026, conceptoId: 'cuota', monto: 80, estado: 'anulado' },
    ];
    expect(ingresosDelMes(pagos, 2026, 5)).toBe(100);
  });
});
describe('montoCuotasPendientes', () => {
  it('suma pendientes del año', () => {
    const pagos: Pago[] = [
      { alumnoId: 'a1', fecha: '2026-05-02', mesCuota: 5, anioCuota: 2026, conceptoId: 'cuota', monto: 100, estado: 'pendiente' },
      { alumnoId: 'a2', fecha: '2025-05-02', mesCuota: 5, anioCuota: 2025, conceptoId: 'cuota', monto: 300, estado: 'pendiente' },
    ];
    expect(montoCuotasPendientes(pagos, 2026)).toBe(100);
  });
});
describe('esPagoDuplicado', () => {
  it('detecta mismo alumno, año, mes y concepto', () => {
    const pagos: Pago[] = [{ alumnoId: 'a1', fecha: '2026-05-02', mesCuota: 5, anioCuota: 2026, conceptoId: 'cuota', monto: 100, estado: 'pagado' }];
    expect(esPagoDuplicado(pagos, { alumnoId: 'a1', anioCuota: 2026, mesCuota: 5, conceptoId: 'cuota' })).toBe(true);
    expect(esPagoDuplicado(pagos, { alumnoId: 'a2', anioCuota: 2026, mesCuota: 5, conceptoId: 'cuota' })).toBe(false);
  });
});
```

- [ ] **Step 2: Ejecutar y confirmar que falla**

```bash
npm test -- tests/domain/calculos.test.ts
```

Expected: FAIL, funciones no definidas.

- [ ] **Step 3: Implementar las cinco funciones en `src/domain/calculos.ts` con los tipos de `src/domain/tipos.ts`**

`promedio` redondea a dos decimales; `null` si el array está vacío. `ingresosDelMes` compara `fecha.slice(0, 7)` con `AAAA-MM` y filtra `estado === 'pagado'`. `montoCuotasPendientes` filtra `estado === 'pendiente'` y `anioCuota === anio`. `esPagoDuplicado` ignora filas `anuladas`.

- [ ] **Step 4: Ejecutar y confirmar que pasa**

```bash
npm test -- tests/domain/calculos.test.ts
```

Expected: PASS, 6 tests.

- [ ] **Step 5: Commit**

```bash
git add src/domain tests/domain && git commit -m "feat: calculos de promedios e ingresos"
```

---

### Task 3: Alumnado — alta, búsqueda, ficha e inactivación

**Files:**
- Create: `src/domain/validaciones.ts`, `src/data/repositorio.ts`
- Create: `src/app/alumnos/page.tsx`, `src/app/alumnos/nuevo/page.tsx`, `src/app/alumnos/[id]/page.tsx`, `src/app/alumnos/[id]/editar/page.tsx`
- Create: `src/components/FormularioAlumno.tsx`, `src/components/ListaAlumnos.tsx`, `src/app/actions.ts`
- Test: `tests/domain/validaciones.test.ts`, `tests/e2e/alumnos.spec.ts`

**Interfaces:**
- Consumes: `Alumno` (Task 2), esquema (Task 1).
- Produces:

```ts
validarAlumno(input: AlumnoForm): Record<string, string>   // {} significa válido
interface AlumnoForm { nombre: string; apellido: string; dni: string; telefono: string; esMenor: boolean; tutorNombre: string; tutorDni: string; tutorTelefono: string; cursoId: string; anioLectivo: number; fechaInscripcion: string; observaciones: string }
listarAlumnos(opciones: { busqueda?: string; soloActivos?: boolean }): Promise<Alumno[]>
obtenerAlumno(id: string): Promise<Alumno | null>
guardarAlumno(input: AlumnoForm, id?: string): Promise<string>   // lanza Error con los mensajes de validarAlumno
inactivarAlumno(id: string): Promise<void>
```

- [ ] **Step 1: Escribir los tests fallantes de validación**

```ts
describe('validarAlumno', () => {
  it('rechaza DNI vacío', () => expect(validarAlumno(base({ dni: '' })).dni).toBeDefined());
  it('rechaza menor sin tutor', () => {
    const errores = validarAlumno(base({ esMenor: true, tutorNombre: '', tutorDni: '', tutorTelefono: '' }));
    expect(errores.tutorNombre).toBeDefined();
    expect(errores.tutorDni).toBeDefined();
    expect(errores.tutorTelefono).toBeDefined();
  });
  it('acepta adulto con datos mínimos', () => expect(validarAlumno(base({ esMenor: false }))).toEqual({}));
});
```

`base()` construye un `AlumnoForm` válido con nombre, apellido, DNI `30123456`, teléfono, cursoId `curso-1`, año 2026 y fecha `2026-03-01`.

- [ ] **Step 2: Ejecutar y confirmar que falla**

```bash
npm test -- tests/domain/validaciones.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Implementar `validarAlumno` en `src/domain/validaciones.ts`**

Reglas: nombre y apellido no vacíos; DNI no vacío y solo dígitos; teléfono no vacío; si `esMenor`, los tres campos del tutor son obligatorios; cursoId no vacío; fecha con formato `AAAA-MM-DD`.

- [ ] **Step 4: Implementar `src/data/repositorio.ts` con las cuatro funciones de alumnos y la server action `guardarAlumnoAction` en `src/app/actions.ts`**

`listarAlumnos` aplica búsqueda case-insensitive sobre nombre y apellido y filtra `activo` cuando `soloActivos` es true. `guardarAlumno` valida antes de insertar/actualizar y lanza `Error` con los mensajes. La action llama al repositorio y ejecuta `revalidatePath('/alumnos')`.

- [ ] **Step 5: Implementar las pantallas y el formulario**

`ListaAlumnos` muestra nombre, curso, DNI y un enlace a la ficha, con campo de búsqueda. El formulario muestra los campos del tutor solo cuando `esMenor` está marcado. La ficha muestra los datos y dos pestañas: Pagos y Notas (los componentes se crean en Tasks 4 y 6; hasta entonces renderizar el texto "Sin registros"). El botón "Inactivar" pide confirmación y llama a `inactivarAlumno`.

- [ ] **Step 6: Escribir y ejecutar el test end-to-end**

```ts
test('cargar alumno menor y encontrarlo por nombre', async ({ page }) => {
  await page.goto('/alumnos/nuevo');
  await page.getByLabel('Nombre').fill('Ana');
  await page.getByLabel('Apellido').fill('Pérez');
  await page.getByLabel('DNI').fill('30123456');
  await page.getByLabel('Teléfono').fill('3431234567');
  await page.getByLabel('Menor de edad').check();
  await page.getByLabel('Nombre del tutor').fill('Laura Pérez');
  await page.getByLabel('DNI del tutor').fill('20111222');
  await page.getByLabel('Teléfono del tutor').fill('3439998888');
  await page.getByRole('button', { name: 'Guardar alumno' }).click();
  await expect(page.getByText('Alumno guardado')).toBeVisible();
  await page.goto('/alumnos');
  await page.getByLabel('Buscar alumno').fill('Ana');
  await expect(page.getByText('Ana Pérez')).toBeVisible();
});

test('inactivar alumno lo quita del listado sin borrar su ficha', async ({ page }) => {
  await page.goto('/alumnos/nuevo');
  await page.getByLabel('Nombre').fill('Carlos');
  await page.getByLabel('Apellido').fill('López');
  await page.getByLabel('DNI').fill('33444555');
  await page.getByLabel('Teléfono').fill('3435554444');
  await page.getByRole('button', { name: 'Guardar alumno' }).click();
  await page.goto('/alumnos');
  await page.getByRole('link', { name: 'Carlos López' }).click();
  const ficha = page.url();
  await page.goto('/alumnos');
  await page.getByRole('button', { name: 'Inactivar Carlos López' }).click();
  await page.getByRole('button', { name: 'Confirmar' }).click();
  await expect(page.getByText('Carlos López')).toHaveCount(0);
  await page.goto(ficha);
  await expect(page.getByText('Carlos López')).toBeVisible();
});
```

```bash
npm run test:e2e -- tests/e2e/alumnos.spec.ts
```

Expected: PASS.

- [ ] **Step 7: Verificar y commitear**

```bash
npm run build && npm test
git add src tests && git commit -m "feat: alta y busqueda de alumnos"
```

Expected: build y tests OK.

---

### Task 4: Pagos e Ingresos

**Files:**
- Create: `src/components/FormularioPago.tsx`, `src/components/ListaPagos.tsx`, `src/components/AlertaDuplicado.tsx`
- Modify: `src/app/pagos/page.tsx`, `src/app/alumnos/[id]/page.tsx`, `src/app/actions.ts`, `src/data/repositorio.ts`
- Test: `tests/domain/validaciones.test.ts`, `tests/e2e/pagos.spec.ts`

**Interfaces:**
- Consumes: `Pago`, `ingresosDelMes`, `esPagoDuplicado` (Task 2).
- Produces:

```ts
validarPago(input: PagoForm): Record<string, string>
interface PagoForm { alumnoId: string; fecha: string; mesCuota: number | null; anioCuota: number | null; conceptoId: string; monto: number; estado: 'pagado' | 'pendiente' }
listarPagos(filtro: { alumnoId?: string; anio?: number; mes?: number }): Promise<Pago[]>
guardarPago(input: PagoForm): Promise<string>
anularPago(id: string): Promise<void>
```

- [ ] **Step 1: Escribir tests fallantes de `validarPago`**

```ts
describe('validarPago', () => {
  it('rechaza monto 0', () => expect(validarPago(base({ monto: 0 })).monto).toBeDefined());
  it('rechaza monto negativo', () => expect(validarPago(base({ monto: -1 })).monto).toBeDefined());
  it('exige mes y año solo para el concepto Cuota', () => {
    expect(validarPago(base({ conceptoId: 'cuota', mesCuota: null, anioCuota: null })).mesCuota).toBeDefined();
    expect(validarPago(base({ conceptoId: 'examen', mesCuota: null, anioCuota: null }))).toEqual({});
  });
});
```

`base()` usa alumnoId `a1`, fecha `2026-05-02`, mes 5, año 2026, conceptoId `cuota`, monto 100, estado `pagado`.

- [ ] **Step 2: Ejecutar y confirmar que falla**

```bash
npm test -- tests/domain/validaciones.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Implementar `validarPago` y las cuatro funciones de pagos en el repositorio**

`guardarPago` valida, llama a `esPagoDuplicado` con los pagos vigentes del alumno y devuelve una advertencia (no bloquea). `anularPago` cambia el estado a `anulado`; nunca hace delete.

- [ ] **Step 4: Implementar la pantalla de Ingresos y el formulario**

`/pagos` muestra el total de `ingresosDelMes` para el mes/año seleccionados, filtros por mes/año y concepto, la lista de pagos y el botón "Registrar pago". La ficha del alumno usa `ListaPagos` con `alumnoId` y el mismo formulario. `AlertaDuplicado` aparece antes de guardar cuando corresponde y permite confirmar igual.

- [ ] **Step 5: Escribir y ejecutar el test end-to-end**

```ts
test('registrar pago y verlo en ingresos', async ({ page }) => {
  await page.goto('/alumnos/nuevo');
  await page.getByLabel('Nombre').fill('Ana');
  await page.getByLabel('Apellido').fill('Pérez');
  await page.getByLabel('DNI').fill('30123456');
  await page.getByLabel('Teléfono').fill('3431234567');
  await page.getByRole('button', { name: 'Guardar alumno' }).click();
  await page.goto('/pagos');
  await page.getByRole('button', { name: 'Registrar pago' }).click();
  await page.getByLabel('Alumno').selectOption({ label: 'Ana Pérez' });
  await page.getByLabel('Fecha').fill('2026-05-02');
  await page.getByLabel('Concepto').selectOption({ label: 'Cuota' });
  await page.getByLabel('Monto').fill('100');
  await page.getByRole('button', { name: 'Guardar pago' }).click();
  await expect(page.getByText('Pago guardado')).toBeVisible();
  await expect(page.getByText('$ 100')).toBeVisible();
});
```

```bash
npm run test:e2e -- tests/e2e/pagos.spec.ts
```

Expected: PASS.

- [ ] **Step 6: Verificar y commitear**

```bash
npm run build && npm test
git add src tests && git commit -m "feat: registro de pagos e ingresos"
```

Expected: build y tests OK.

---

### Task 5: Gastos

**Files:**
- Create: `src/components/FormularioGasto.tsx`, `src/components/ListaGastos.tsx`
- Create: `src/app/gastos/page.tsx`
- Modify: `src/app/actions.ts`, `src/data/repositorio.ts`, `src/domain/validaciones.ts`
- Test: `tests/domain/validaciones.test.ts`, `tests/e2e/gastos.spec.ts`

**Interfaces:**
- Consumes: `Gasto` (definido en Task 2 como tipo local; agregar `interface Gasto { id: string; fecha: string; concepto: string; monto: number; categoriaId: string; nota: string | null; anulado: boolean }` a `src/domain/tipos.ts`).
- Produces:

```ts
validarGasto(input: GastoForm): Record<string, string>
interface GastoForm { fecha: string; concepto: string; monto: number; categoriaId: string; nota: string }
gastosDelMes(gastos: Gasto[], anio: number, mes: number): number
listarGastos(filtro: { anio?: number; mes?: number }): Promise<Gasto[]>
guardarGasto(input: GastoForm): Promise<string>
anularGasto(id: string): Promise<void>
```

- [ ] **Step 1: Escribir tests fallantes**

```ts
describe('validarGasto', () => {
  it('rechaza concepto vacío', () => expect(validarGasto(base({ concepto: '' })).concepto).toBeDefined());
  it('rechaza monto negativo', () => expect(validarGasto(base({ monto: -5 })).monto).toBeDefined());
});
describe('gastosDelMes', () => {
  it('excluye anulados', () => {
    const gastos: Gasto[] = [
      { id: 'g1', fecha: '2026-05-02', concepto: 'Alquiler', monto: 500, categoriaId: 'alquiler', nota: null, anulado: false },
      { id: 'g2', fecha: '2026-05-03', concepto: 'Luz', monto: 100, categoriaId: 'servicios', nota: null, anulado: true },
    ];
    expect(gastosDelMes(gastos, 2026, 5)).toBe(500);
  });
});
```

- [ ] **Step 2: Ejecutar y confirmar que falla**

```bash
npm test -- tests/domain/validaciones.test.ts tests/domain/calculos.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Implementar `validarGasto`, `gastosDelMes` y las funciones de gastos del repositorio**

`anularGasto` marca `anulado = true` con confirmación previa en la interfaz; sin borrado físico.

- [ ] **Step 4: Implementar la pantalla `/gastos` con filtros por mes/año, total del mes, lista y formulario**

- [ ] **Step 5: Escribir y ejecutar el test end-to-end de carga de gasto y verificación del total**

```bash
npm run test:e2e -- tests/e2e/gastos.spec.ts
```

Expected: PASS.

- [ ] **Step 6: Verificar y commitear**

```bash
npm run build && npm test
git add src tests && git commit -m "feat: registro de gastos"
```

Expected: build y tests OK.

---

### Task 6: Notas de exámenes y dos promedios

**Files:**
- Create: `src/components/FormularioNota.tsx`, `src/components/ListaNotas.tsx`
- Create: `src/app/examenes/page.tsx`
- Modify: `src/app/alumnos/[id]/page.tsx`, `src/app/actions.ts`, `src/data/repositorio.ts`, `src/domain/validaciones.ts`
- Test: `tests/domain/validaciones.test.ts`, `tests/e2e/examenes.spec.ts`

**Interfaces:**
- Consumes: `Nota`, `promediosPorAlumno` (Task 2), `Alumno` (Task 3).
- Produces:

```ts
validarNota(input: NotaForm): Record<string, string>
interface NotaForm { alumnoId: string; anioLectivo: number; tipoId: string; fecha: string; nota: number | null; pendiente: boolean }
listarNotas(filtro: { alumnoId?: string; anioLectivo?: number }): Promise<Nota[]>
guardarNota(input: NotaForm): Promise<string>
anularNota(id: string): Promise<void>
```

- [ ] **Step 1: Escribir tests fallantes**

```ts
describe('validarNota', () => {
  it('rechaza nota 11', () => expect(validarNota(base({ nota: 11, pendiente: false })).nota).toBeDefined());
  it('rechaza nota 0', () => expect(validarNota(base({ nota: 0, pendiente: false })).nota).toBeDefined());
  it('exige nota si no está pendiente', () => expect(validarNota(base({ nota: null, pendiente: false })).nota).toBeDefined());
  it('acepta pendiente sin nota', () => expect(validarNota(base({ nota: null, pendiente: true }))).toEqual({}));
});
```

`base()` usa alumnoId `a1`, año 2026, tipoId `parcial-1`, fecha `2026-04-10`, nota 8, pendiente false.

- [ ] **Step 2: Ejecutar y confirmar que falla**

```bash
npm test -- tests/domain/validaciones.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Implementar `validarNota` y las funciones de notas del repositorio**

`guardarNota` respeta la constraint única `(alumnoId, anioLectivo, tipoId)`: si existe, actualiza esa fila en vez de insertar otra. La cataloga como `parcial` o `final` según `tiposExamen.categoria` al leer.

- [ ] **Step 4: Implementar las dos vistas**

`/examenes` tiene un buscador por nombre de alumno y muestra la lista de notas del alumno elegido con sus dos promedios del año vigente, con las etiquetas exactas "Promedio parciales: X" y "Promedio finales: X". La ficha del alumno muestra lo mismo en la pestaña Notas. Cada nota muestra tipo, fecha, nota o "Pendiente". Si no hay notas de un tipo, el promedio se muestra como "Sin notas".

- [ ] **Step 5: Escribir y ejecutar el test end-to-end**

```ts
test('cargar nota y ver promedios separados', async ({ page }) => {
  await page.goto('/alumnos/nuevo');
  await page.getByLabel('Nombre').fill('Ana');
  await page.getByLabel('Apellido').fill('Pérez');
  await page.getByLabel('DNI').fill('30123456');
  await page.getByLabel('Teléfono').fill('3431234567');
  await page.getByRole('button', { name: 'Guardar alumno' }).click();
  await page.goto('/examenes');
  await page.getByLabel('Buscar alumno').fill('Ana');
  await page.getByRole('button', { name: 'Ana Pérez' }).click();
  await page.getByRole('button', { name: 'Registrar nota' }).click();
  await page.getByLabel('Tipo de examen').selectOption({ label: 'Parcial 1' });
  await page.getByLabel('Nota').fill('8');
  await page.getByRole('button', { name: 'Guardar nota' }).click();
  await expect(page.getByText('Promedio parciales: 8')).toBeVisible();
  await expect(page.getByText('Promedio finales: Sin notas')).toBeVisible();
});
```

```bash
npm run test:e2e -- tests/e2e/examenes.spec.ts
```

Expected: PASS.

- [ ] **Step 6: Verificar y commitear**

```bash
npm run build && npm test
git add src tests && git commit -m "feat: notas de examenes con promedios separados"
```

Expected: build y tests OK.

---

### Task 7: Dashboard con números, torta y alumnos con notas bajas

**Files:**
- Create: `src/domain/dashboard.ts`, `src/components/ResumenDashboard.tsx`, `src/components/GraficoIngresosGastos.tsx`
- Modify: `src/app/page.tsx`
- Test: `tests/domain/dashboard.test.ts`, `tests/e2e/dashboard.spec.ts`

**Interfaces:**
- Consumes: `ingresosDelMes`, `gastosDelMes`, `montoCuotasPendientes`, `promediosPorAlumno`, `gastosDelMes` (Tasks 2 y 5).
- Produces:

```ts
interface DashboardInput {
  alumnos: Array<{ id: string; nombre: string; apellido: string; activo: boolean }>;
  pagos: Pago[];
  gastos: Gasto[];
  notas: Nota[];
  anio: number;
  mes: number;
  umbralNotasBajas: number;
}
interface DashboardResumen {
  alumnosActivos: number;
  ingresosMes: number;
  gastosMes: number;
  cuotasPendientes: number;
  alumnosConNotasBajas: Array<{ id: string; nombreCompleto: string; promedioParciales: number | null; promedioFinales: number | null }>;
}
resumenDashboard(input: DashboardInput): DashboardResumen
```

- [ ] **Step 1: Escribir tests fallantes**

```ts
describe('resumenDashboard', () => {
  it('devuelve ceros y listas vacías sin datos', () => {
    expect(resumenDashboard({ alumnos: [], pagos: [], gastos: [], notas: [], anio: 2026, mes: 5, umbralNotasBajas: 6 })).toEqual({
      alumnosActivos: 0, ingresosMes: 0, gastosMes: 0, cuotasPendientes: 0, alumnosConNotasBajas: [],
    });
  });
  it('incluye alumno con promedio 6 y excluye inactivos', () => {
    const resultado = resumenDashboard({
      alumnos: [
        { id: 'a1', nombre: 'Ana', apellido: 'Pérez', activo: true },
        { id: 'a2', nombre: 'Luis', apellido: 'Gómez', activo: false },
      ],
      pagos: [], gastos: [],
      notas: [
        { alumnoId: 'a1', anioLectivo: 2026, tipoId: 'p1', categoria: 'parcial', fecha: '2026-04-10', nota: 6, pendiente: false },
        { alumnoId: 'a2', anioLectivo: 2026, tipoId: 'p1', categoria: 'parcial', fecha: '2026-04-10', nota: 4, pendiente: false },
      ],
      anio: 2026, mes: 5, umbralNotasBajas: 6,
    });
    expect(resultado.alumnosActivos).toBe(1);
    expect(resultado.alumnosConNotasBajas).toHaveLength(1);
    expect(resultado.alumnosConNotasBajas[0].nombreCompleto).toBe('Ana Pérez');
  });
});
```

- [ ] **Step 2: Ejecutar y confirmar que falla**

```bash
npm test -- tests/domain/dashboard.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Implementar `resumenDashboard` en `src/domain/dashboard.ts`**

`alumnosConNotasBajas` incluye alumnos activos con `promedioParciales !== null && <= umbral` o `promedioFinales !== null && <= umbral`, del año indicado, ordenados por promedio ascendente.

- [ ] **Step 4: Implementar la pantalla `/`**

Muestra los cuatro números con etiquetas en español ("Alumnos activos", "Ingresos del mes", "Gastos del mes", "Cuotas pendientes"), la torta de ingresos vs gastos del mes con `Recharts` (`PieChart`, dos sectores, leyenda con montos) y la lista de alumnos con notas bajas con enlace a cada ficha. Si no hay alumnos en esa lista, mostrar el texto exacto "Sin registros".

- [ ] **Step 5: Escribir y ejecutar el test end-to-end**

```ts
test('dashboard muestra numeros y torta sin datos', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Alumnos activos')).toBeVisible();
  await expect(page.getByText('Ingresos del mes')).toBeVisible();
  await expect(page.getByText('Gastos del mes')).toBeVisible();
  await expect(page.getByText('Cuotas pendientes')).toBeVisible();
  await expect(page.getByText('Sin registros')).toBeVisible();
});
```

```bash
npm run test:e2e -- tests/e2e/dashboard.spec.ts
```

Expected: PASS, sin `NaN` en el DOM.

- [ ] **Step 6: Verificar y commitear**

```bash
npm run build && npm test
git add src tests && git commit -m "feat: dashboard con grafico y notas bajas"
```

Expected: build y tests OK.

---

### Task 8: Configuración, listas y exportar respaldo

**Files:**
- Create: `src/app/configuracion/page.tsx`, `src/data/exportar.ts`
- Modify: `src/data/repositorio.ts`, `src/app/actions.ts`, `src/components/Navegacion.tsx`
- Test: `tests/e2e/configuracion.spec.ts`

**Interfaces:**
- Consumes: esquema (Task 1).
- Produces:

```ts
listarConfiguracion(): Promise<{ umbralNotasBajas: number; anioLectivoVigente: number }>
actualizarUmbral(valor: number): Promise<void>
listarValores(tabla: 'cursos' | 'conceptosPago' | 'categoriasGasto' | 'tiposExamen'): Promise<Array<{ id: string; nombre: string; activo: boolean }>>
guardarValor(tabla: ParametroLista, nombre: string): Promise<void>
inactivarValor(tabla: ParametroLista, id: string): Promise<void>
exportarRespaldo(): Promise<string>   // JSON con todas las tablas
```

- [ ] **Step 1: Implementar la pantalla `/configuracion`**

Una sola pantalla con cuatro bloques (Cursos, Conceptos de pago, Categorías de gasto, Tipos de examen), cada uno con alta, edición de nombre y botón "Inactivar" con confirmación. Los valores inactivos se muestran tachados pero se pueden reactivar. Campo numérico "Umbral de notas bajas" con valor inicial 6, guardado en `configuracion`.

- [ ] **Step 2: Implementar `exportarRespaldo` y el botón "Descargar respaldo"**

 Genera un JSON con cursos, alumnos, pagos, gastos, notas, conceptos, categorías, tipos y configuración. La descarga se llama `trinity-respaldo-AAAA-MM-DD.json`. Sin opción de importar.

- [ ] **Step 3: Escribir y ejecutar el test end-to-end**

```ts
test('cambiar umbral y descargar respaldo', async ({ page }) => {
  await page.goto('/configuracion');
  await page.getByLabel('Umbral de notas bajas').fill('7');
  await page.getByRole('button', { name: 'Guardar umbral' }).click();
  await expect(page.getByText('Umbral guardado')).toBeVisible();
  const descarga = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar respaldo' }).click();
  expect((await descarga).suggestedFilename()).toMatch(/^trinity-respaldo-\d{4}-\d{2}-\d{2}\.json$/);
});
```

```bash
npm run test:e2e -- tests/e2e/configuracion.spec.ts
```

Expected: PASS.

- [ ] **Step 4: Verificar y commitear**

```bash
npm run build && npm test && npm run test:e2e
git add src tests && git commit -m "feat: configuracion y exportar respaldo"
```

Expected: todo OK.

---

### Task 9: Verificación final y deploy en hosting gratuito

**Files:**
- Modify: `README.md` (creado en esta tarea), `.env.example`
- Test: `tests/e2e/` completo

**Interfaces:**
- Consumes: todas las tareas anteriores.
- Produces: app desplegada en Vercel con `DATABASE_URL` configurada.

- [ ] **Step 1: Ejecutar la suite completa en local con la base de datos de prueba**

```bash
npm run db:migrate && npm run db:seed && npm test && npm run test:e2e && npm run build
```

Expected: todo PASS.

- [ ] **Step 2: Escribir un `README.md` corto en español con el paso a paso para el usuario**

Incluir: cómo abrir la app, cómo cargar un alumno, un pago, una nota y un gasto, cómo leer el dashboard y cómo descargar un respaldo. Sin comandos técnicos excepto los de desarrollo en una sección al final.

- [ ] **Step 3: Desplegar en Vercel con el plan gratuito**

Configurar Root Directory `./`, Build Command `npm run build`, Output Directory por defecto de Next.js, y la variable de entorno `DATABASE_URL` con la cadena de Neon. No subir `.env`, `node_modules` ni `.next`.

Expected: la URL pública abre el dashboard y permite cargar un alumno de prueba.

- [ ] **Step 4: Commit final**

```bash
git add . && git commit -m "docs: readme y configuracion de deploy"
```

Expected: commit creado.
