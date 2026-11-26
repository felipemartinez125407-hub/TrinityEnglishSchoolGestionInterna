import { expect, test } from '@playwright/test';

test('registrar nota y ver el promedio de parciales', async ({ page }) => {
  const dni = String(Date.now()).slice(-8);
  const nombre = `Luis${Date.now()}`;

  await page.goto('/alumnos/nuevo');
  await page.getByLabel('Nombre').fill(nombre);
  await page.getByLabel('Apellido').fill('Gómez');
  await page.getByLabel('DNI').fill(dni);
  await page.getByLabel('Teléfono').fill('3431234567');
  await page.getByLabel('Curso').selectOption({ label: 'Kids 1' });
  await page.getByRole('button', { name: 'Guardar alumno' }).click();
  await expect(page.getByText('Alumno guardado')).toBeVisible();

  await page.goto('/alumnos');
  await page.getByRole('link', { name: new RegExp(nombre) }).click();
  await page.getByRole('button', { name: 'Registrar nota' }).click();
  await page.getByLabel('Tipo de examen').selectOption({ label: 'Parcial 1' });
  await page.getByLabel('Nota (1 a 10)').fill('8');
  await page.getByRole('button', { name: 'Guardar nota' }).click();

  await expect(page.getByText('Nota guardada')).toBeVisible();
  await expect(page.getByText('Promedio de parciales: 8')).toBeVisible();
});
