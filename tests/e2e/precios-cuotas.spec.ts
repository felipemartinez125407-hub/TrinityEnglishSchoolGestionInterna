import { expect, test, type Page } from '@playwright/test';

async function crearCursoYAlumno(page: Page, montoInicial: string) {
  const sufijo = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const curso = `Curso Precio ${sufijo}`;
  const nombre = `Ana${sufijo}`;
  const cursos = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Cursos' }) });

  await page.goto('/configuracion');
  await cursos.getByLabel('Nombre', { exact: true }).fill(curso);
  await cursos.getByLabel('Cuota mensual', { exact: true }).fill(montoInicial);
  await cursos.getByRole('button', { name: 'Agregar' }).click();
  await expect(cursos.getByRole('row').filter({ hasText: curso })).toBeVisible();

  await page.goto('/alumnos/nuevo');
  await page.getByLabel('Nombre').fill(nombre);
  await page.getByLabel('Apellido').fill('Pérez');
  await page.getByLabel('DNI').fill(sufijo.slice(-8));
  await page.getByLabel('Teléfono').fill('3431234567');
  await page.getByLabel('Curso').selectOption({ label: curso });
  await page.getByRole('button', { name: 'Guardar alumno' }).click();
  await expect(page.getByText('Alumno guardado')).toBeVisible();

  await page.goto('/pagos');
  await expect(page.getByRole('heading', { name: 'Pagos e ingresos' })).toBeVisible();
  return { curso, nombre };
}

async function cambiarPrecio(page: Page, curso: string, montoNuevo: string) {
  const cursos = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Cursos' }) });
  await page.goto('/configuracion');
  await cursos.getByLabel(`Cuota mensual de ${curso}`, { exact: true }).fill(montoNuevo);
  await cursos.getByRole('button', { name: `Guardar ${curso}`, exact: true }).click();
  await expect(cursos.getByText('Guardado')).toBeVisible();
  await page.goto('/pagos');
  await expect(page.getByRole('heading', { name: 'Pagos e ingresos' })).toBeVisible();
}

test('el cambio de precio no revalora una cuota generada en un mes anterior', async ({ page }) => {
  const anio = new Date().getFullYear();
  const { curso, nombre } = await crearCursoYAlumno(page, '100');
  await cambiarPrecio(page, curso, '200');

  await page.getByRole('button', { name: 'Registrar pago' }).click();
  await page.getByLabel('Alumno').selectOption({ label: `${nombre} Pérez` });
  await page.getByLabel('Fecha').fill(`${anio}-05-02`);
  await page.getByLabel('Concepto').selectOption({ label: 'Cuota' });
  await page.getByLabel('Cuota a pagar').selectOption({ label: `Mayo ${anio}` });
  await expect(page.getByLabel('Total a pagar')).toHaveValue('100');
});

test('el cambio de precio aplica a la cuota pendiente del mes actual', async ({ page }) => {
  const ahora = new Date();
  const anio = ahora.getFullYear();
  const mes = ahora.getMonth() + 1;
  const { curso, nombre } = await crearCursoYAlumno(page, '100');
  await cambiarPrecio(page, curso, '200');

  await page.getByLabel('Mes', { exact: true }).selectOption(String(mes));
  await page.getByLabel('Año', { exact: true }).fill(String(anio));
  const registro = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Registro de pagos' }) });
  const fila = registro.getByRole('row').filter({ hasText: `${nombre} Pérez` });
  await expect(fila).toContainText('$ 200');
});
