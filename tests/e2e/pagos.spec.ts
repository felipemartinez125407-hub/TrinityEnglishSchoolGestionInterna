import { expect, test } from '@playwright/test';

test('registrar pago y verlo en ingresos', async ({ page }) => {
  const dni = String(Date.now() + Math.floor(Math.random() * 1000)).slice(-8);
  const nombre = `Ana${Date.now()}`;

  await page.goto('/alumnos/nuevo');
  await page.getByLabel('Nombre').fill(nombre);
  await page.getByLabel('Apellido').fill('Pérez');
  await page.getByLabel('DNI').fill(dni);
  await page.getByLabel('Teléfono').fill('3431234567');
  await page.getByLabel('Curso').selectOption({ label: 'Adults' });
  await page.getByRole('button', { name: 'Guardar alumno' }).click();
  await expect(page.getByText('Alumno guardado')).toBeVisible();

  await page.goto('/pagos');
  await page.getByRole('button', { name: 'Registrar pago' }).click();
  await page.getByLabel('Alumno').selectOption({ label: `${nombre} Pérez` });
  await page.getByLabel('Fecha').fill('2026-05-02');
  await page.getByLabel('Concepto').selectOption({ label: 'Cuota' });
  await page.getByLabel('Cuota a pagar').selectOption({ label: 'Mayo 2026' });
  await page.locator('input[name="mesCuota"]').evaluate((input) => { (input as HTMLInputElement).value = '2'; });
  await page.getByRole('button', { name: 'Guardar pago' }).click();
  await expect(page.getByText('Elija una cuota generada pendiente.')).toBeVisible();
  await page.getByLabel('Fecha').fill('2026-05-02');
  await page.getByLabel('Cuota a pagar').selectOption({ label: 'Abril 2026' });
  await page.getByLabel('Cuota a pagar').selectOption({ label: 'Mayo 2026' });
  const precioCuota = Number(await page.getByLabel('Precio del curso').inputValue());
  const totalEsperado = Math.round(precioCuota * 0.8 * 100) / 100;
  await page.getByLabel('Descuento familiar').selectOption({ label: 'Descuento familiar 20%' });
  await expect(page.getByLabel('Total a pagar')).toHaveValue(String(totalEsperado));
  await page.getByRole('button', { name: 'Guardar pago' }).click();
  await expect(page.getByRole('button', { name: 'Guardar pago' })).toHaveCount(0);

  await page.getByLabel('Mes', { exact: true }).selectOption('5');
  await page.getByLabel('Año', { exact: true }).fill('2026');
  const registro = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Registro de pagos' }) });
  const fila = registro.getByRole('row').filter({ hasText: `${nombre} Pérez` });
  await expect(fila).toContainText(`$ ${totalEsperado.toFixed(2).replace(/\.00$/, '')}`);
  await expect(fila).toContainText('Familiar 20%');
  await page.getByLabel('Filtrar por categoría').selectOption({ label: 'Cuota' });
  await expect(fila).toBeVisible();
  await page.getByLabel('Filtrar por categoría').selectOption({ label: 'Inscripción' });
  await expect(fila).toHaveCount(0);
});

test('cancelar cuota generada registra monto 0', async ({ page }) => {
  const dni = String(Date.now() + Math.floor(Math.random() * 1000)).slice(-8);
  const nombre = `Cuota${Date.now()}`;
  const nombreCompleto = `${nombre} Cancelada`;

  await page.goto('/alumnos/nuevo');
  await page.getByLabel('Nombre').fill(nombre);
  await page.getByLabel('Apellido').fill('Cancelada');
  await page.getByLabel('DNI').fill(dni);
  await page.getByLabel('Teléfono').fill('3435554444');
  await page.getByLabel('Curso').selectOption({ label: 'Kids 1' });
  await page.getByRole('button', { name: 'Guardar alumno' }).click();
  await expect(page.getByText('Alumno guardado')).toBeVisible();

  const ahora = new Date();
  const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const etiquetaCuota = `${meses[ahora.getMonth()]} ${ahora.getFullYear()}`;

  await page.goto('/pagos');
  await page.getByRole('button', { name: 'Registrar pago' }).click();
  await page.getByLabel('Alumno').selectOption({ label: nombreCompleto });
  await page.getByLabel('Concepto').selectOption({ label: 'Cuota' });
  await expect(page.getByLabel('Cuota a pagar')).toBeEnabled();
  await page.getByLabel('Cuota a pagar').selectOption({ label: etiquetaCuota });
  await page.getByLabel('Estado').selectOption('cancelada');
  await expect(page.getByLabel('Total a pagar')).toHaveValue('0');
  await page.getByRole('button', { name: 'Guardar pago' }).click();
  await expect(page.getByRole('button', { name: 'Guardar pago' })).toHaveCount(0);

  await page.goto('/pagos');
  const cancelada = page.locator('tr', { hasText: nombreCompleto }).filter({ hasText: 'Cancelada' });
  await expect(cancelada).toHaveCount(1);
  await expect(cancelada).toContainText('$ 0');
});
