import { expect, test } from '@playwright/test';

test('registrar gasto y verlo en el registro', async ({ page }) => {
  const concepto = `Alquiler de mayo ${Date.now()}`;

  await page.goto('/gastos');
  await page.getByRole('button', { name: 'Registrar gasto' }).click();
  await page.getByLabel('Fecha').fill('2026-05-02');
  await page.getByLabel('Concepto').fill(concepto);
  await page.getByLabel('Monto').fill('500');
  await page.getByLabel('Categoría', { exact: true }).selectOption({ label: 'Alquiler' });
  await page.getByRole('button', { name: 'Guardar gasto' }).click();
  await expect(page.getByRole('button', { name: 'Guardar gasto' })).toHaveCount(0);
  await page.getByLabel('Mes', { exact: true }).selectOption('5');
  await page.getByLabel('Año', { exact: true }).fill('2026');
  const fila = page.getByRole('row').filter({ hasText: concepto });
  await expect(fila).toContainText('$ 500');
  await page.getByLabel('Filtrar por categoría').selectOption({ label: 'Alquiler' });
  await expect(fila).toBeVisible();
  await page.getByLabel('Filtrar por categoría').selectOption({ label: 'Servicios' });
  await expect(fila).toHaveCount(0);
});
