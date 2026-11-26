import { expect, test } from '@playwright/test';

test('registrar gasto y verlo en el registro', async ({ page }) => {
  await page.goto('/gastos');
  await page.getByRole('button', { name: 'Registrar gasto' }).click();
  await page.getByLabel('Fecha').fill('2026-05-02');
  await page.getByLabel('Concepto').fill('Alquiler de mayo');
  await page.getByLabel('Monto').fill('500');
  await page.getByLabel('Categoría').selectOption({ label: 'Alquiler' });
  await page.getByRole('button', { name: 'Guardar gasto' }).click();
  await expect(page.getByText('Gasto guardado')).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: 'Alquiler de mayo' })).toContainText('$ 500');
});
