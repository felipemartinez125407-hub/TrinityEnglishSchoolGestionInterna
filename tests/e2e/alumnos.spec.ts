import { expect, test } from '@playwright/test';

test('cargar alumno menor y encontrarlo por nombre', async ({ page }) => {
  const dni = String(Date.now() + Math.floor(Math.random() * 1000)).slice(-8);

  await page.goto('/alumnos/nuevo');
  await page.getByLabel('Nombre').fill('Ana');
  await page.getByLabel('Apellido').fill('Pérez');
  await page.getByLabel('DNI').fill(dni);
  await page.getByLabel('Teléfono').fill('3431234567');
  await page.getByLabel('Menor de edad').check();
  await page.getByLabel('Nombre del tutor').fill('Laura Pérez');
  await page.getByLabel('DNI del tutor').fill('20111222');
  await page.getByLabel('Teléfono del tutor').fill('3439998888');
  await page.getByLabel('Curso').selectOption({ label: 'Kids 1' });
  await page.getByRole('button', { name: 'Guardar alumno' }).click();
  await expect(page.getByText('Alumno guardado')).toBeVisible();
  await page.goto('/alumnos');
  await page.getByLabel('Buscar alumno').fill('Ana');
  await expect(page.getByRole('link', { name: 'Ana Pérez' }).first()).toBeVisible();
});

test('inactivar alumno lo quita del listado sin borrar su ficha', async ({ page }) => {
  const dni = String(Date.now() + Math.floor(Math.random() * 1000)).slice(-8);

  await page.goto('/alumnos/nuevo');
  await page.getByLabel('Nombre').fill('Carlos');
  await page.getByLabel('Apellido').fill('López');
  await page.getByLabel('DNI').fill(dni);
  await page.getByLabel('Teléfono').fill('3435554444');
  await page.getByLabel('Curso').selectOption({ label: 'Kids 1' });
  await page.getByRole('button', { name: 'Guardar alumno' }).click();
  await page.goto('/alumnos');
  await page.getByRole('link', { name: 'Carlos López' }).click();
  await expect(page).toHaveURL(/\/alumnos\/[^/]+/);
  const ficha = page.url();
  await page.goto('/alumnos');
  await page.getByRole('button', { name: 'Inactivar Carlos López' }).click();
  await page.getByRole('button', { name: 'Confirmar' }).click();
  await expect(page.getByText('Carlos López')).toHaveCount(0);
  await page.goto(ficha);
  await expect(page.getByText('Carlos López')).toBeVisible();
});
