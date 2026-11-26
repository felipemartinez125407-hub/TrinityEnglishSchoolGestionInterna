import { expect, test } from '@playwright/test';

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

  await page.getByLabel('Mes', { exact: true }).selectOption('5');
  await page.getByLabel('Año', { exact: true }).fill('2026');
  const total = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Ingresos del mes' }) });
  await expect(total.getByText('$ 100', { exact: true })).toBeVisible();
});
