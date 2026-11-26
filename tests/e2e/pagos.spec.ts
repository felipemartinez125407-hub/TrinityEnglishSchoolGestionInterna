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
  await page.getByLabel('Mes de la cuota').selectOption('5');
  await page.getByLabel('Año de la cuota').fill('2026');
  await expect(page.getByLabel('Precio del curso')).toHaveValue('200');
  await page.getByLabel('Descuento familiar').selectOption({ label: 'Descuento familiar 20%' });
  await expect(page.getByLabel('Total a pagar')).toHaveValue('160');
  await page.getByRole('button', { name: 'Guardar pago' }).click();
  await expect(page.getByText('Pago guardado')).toBeVisible();

  await page.getByLabel('Mes', { exact: true }).selectOption('5');
  await page.getByLabel('Año', { exact: true }).fill('2026');
  const registro = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Registro de pagos' }) });
  await expect(registro.getByRole('row').filter({ hasText: `${nombre} Pérez` })).toContainText('$ 160');
  await expect(registro.getByRole('row').filter({ hasText: `${nombre} Pérez` })).toContainText('Familiar 20%');
});
