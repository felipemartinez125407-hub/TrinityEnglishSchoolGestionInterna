import { expect, test } from '@playwright/test';

const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

test('muestra la deuda de cuotas y la quita al pagar', async ({ page }) => {
  const dni = String(Date.now() + Math.floor(Math.random() * 1000)).slice(-8);
  const nombre = `Deuda${Date.now()}`;
  const curso = `Cuota ${Date.now()}`;
  const ahora = new Date();
  const mesActual = ahora.getMonth() + 1;
  const anioActual = ahora.getFullYear();
  const mesAnterior = mesActual === 1 ? 12 : mesActual - 1;
  const anioAnterior = mesActual === 1 ? anioActual - 1 : anioActual;

  const pagarCuota = async (mes: number, anio: number) => {
    await page.goto('/pagos');
    await page.getByRole('button', { name: 'Registrar pago' }).click();
    await page.getByLabel('Alumno').selectOption({ label: `${nombre} Alumno` });
    await page.getByLabel('Concepto').selectOption({ label: 'Cuota' });
    await page.getByLabel('Cuota a pagar').selectOption({ label: `${meses[mes - 1]} ${anio}` });
    await expect(page.getByLabel('Precio del curso')).toHaveValue('100');
    await expect(page.getByLabel('Total a pagar')).toHaveValue('100');
    await page.getByRole('button', { name: 'Guardar pago' }).click();
    await expect(page.getByRole('button', { name: 'Guardar pago' })).toHaveCount(0);
  };

  await page.goto('/configuracion');
  const cursos = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Cursos' }) });
  await cursos.getByLabel('Nombre').fill(curso);
  await cursos.getByLabel('Cuota mensual', { exact: true }).fill('100');
  await cursos.getByRole('button', { name: 'Agregar' }).click();
  await expect(cursos.getByRole('row').filter({ hasText: curso })).toBeVisible();

  await page.goto('/alumnos/nuevo');
  await page.getByLabel('Nombre').fill(nombre);
  await page.getByLabel('Apellido').fill('Alumno');
  await page.getByLabel('DNI').fill(dni);
  await page.getByLabel('Teléfono').fill('3431234567');
  await page.getByLabel('Curso').selectOption({ label: curso });
  await page.getByRole('button', { name: 'Guardar alumno' }).click();
  await expect(page.getByText('Alumno guardado')).toBeVisible();

  await page.goto('/');
  const deuda = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Cuotas pendientes' }) });
  const fila = deuda.getByRole('row').filter({ has: page.getByRole('link', { name: new RegExp(nombre) }) });
  await expect(fila).toBeVisible();
  await expect(fila).toContainText(String(mesActual).padStart(2, '0'));
  await expect(fila).toContainText(String(mesAnterior).padStart(2, '0'));

  await pagarCuota(mesActual, anioActual);
  await pagarCuota(mesAnterior, anioAnterior);

  await page.goto('/');
  await expect(deuda.getByRole('link', { name: new RegExp(nombre) })).toHaveCount(0);
});
