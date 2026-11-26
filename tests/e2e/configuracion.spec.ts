import { expect, test } from '@playwright/test';

test('configurar listas, umbral y descargar respaldo', async ({ page }) => {
  await page.goto('/configuracion');

  const nombreCurso = `Kids ${Date.now()}`;
  const cursos = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Cursos' }) });
  await cursos.getByLabel('Nombre').fill(nombreCurso);
  await cursos.getByLabel('Cuota mensual', { exact: true }).fill('90');
  await cursos.getByRole('button', { name: 'Agregar' }).click();
  await expect(cursos.getByRole('row').filter({ hasText: nombreCurso })).toBeVisible();

  await page.getByLabel('Avisar cuando el promedio sea menor o igual a').fill('5');
  await page.getByRole('button', { name: 'Guardar umbral' }).click();
  await expect(page.getByText('Umbral guardado')).toBeVisible();

  const descarga = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Descargar respaldo' }).click();
  expect((await descarga).suggestedFilename()).toMatch(/trinity-respaldo-\d{4}-\d{2}-\d{2}\.json/);

  await page.getByLabel('Cuota mensual de Kids 1', { exact: true }).fill('123');
  await page.getByRole('button', { name: 'Guardar Kids 1', exact: true }).click();
  await expect(cursos.getByText('Guardado')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Cuota mensual de Kids 1', { exact: true })).toHaveValue('123');
});
