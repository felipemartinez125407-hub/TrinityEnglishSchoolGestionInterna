import { expect, test } from '@playwright/test';

test('dashboard muestra los indicadores principales', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await expect(page.getByText('Alumnos activos:')).toBeVisible();
  await expect(page.getByText('Ingresos del mes:')).toBeVisible();
  await expect(page.getByText('Gastos del mes:')).toBeVisible();
  await expect(page.getByText('Cuotas pendientes:')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Ingresos vs gastos' })).toBeVisible();
});
