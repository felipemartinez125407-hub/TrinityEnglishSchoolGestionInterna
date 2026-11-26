import { expect, test } from '@playwright/test';

test('muestra la deuda de cuotas y la quita al pagar', async ({ page }) => {
  const dni = String(Date.now() + Math.floor(Math.random() * 1000)).slice(-8);
  const nombre = `Deuda${Date.now()}`;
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
    await page.getByLabel('Mes de la cuota').selectOption(String(mes));
    await page.getByLabel('Año de la cuota').fill(String(anio));
    await page.getByLabel('Monto').fill('100');
    await page.getByRole('button', { name: 'Guardar pago' }).click();
    await expect(page.getByText('Pago guardado')).toBeVisible();
  };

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
  const fila = deuda.getByRole('row').filter({ has: page.getByRole('link', { name: new RegExp(nombre) }) });
  await expect(fila).toBeVisible();
  await expect(fila).toContainText(String(mesActual).padStart(2, '0'));
  await expect(fila).toContainText(String(mesAnterior).padStart(2, '0'));

  await pagarCuota(mesActual, anioActual);
  await pagarCuota(mesAnterior, anioAnterior);

  await page.goto('/');
  await expect(deuda.getByRole('link', { name: new RegExp(nombre) })).toHaveCount(0);
});
