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
  await page.getByLabel('Curso', { exact: true }).selectOption({ label: 'Kids 1' });
  await expect(page.getByRole('link', { name: 'Ana Pérez' }).first()).toBeVisible();
  await page.getByLabel('Curso', { exact: true }).selectOption({ label: 'Adults' });
  await expect(page.getByRole('link', { name: 'Ana Pérez' })).toHaveCount(0);
});

test('inactivar mantiene la deuda y permite reactivar o eliminar', async ({ page }) => {
  const dni = String(Date.now() + Math.floor(Math.random() * 1000)).slice(-8);
  const nombre = `Carlos${Date.now()}`;
  const nombreCompleto = `${nombre} López`;

  await page.goto('/alumnos/nuevo');
  await page.getByLabel('Nombre').fill(nombre);
  await page.getByLabel('Apellido').fill('López');
  await page.getByLabel('DNI').fill(dni);
  await page.getByLabel('Teléfono').fill('3435554444');
  await page.getByLabel('Curso').selectOption({ label: 'Kids 1' });
  await page.getByRole('button', { name: 'Guardar alumno' }).click();
  await expect(page.getByText('Alumno guardado')).toBeVisible();
  await page.goto('/alumnos');
  await page.getByRole('link', { name: nombreCompleto }).click();
  await expect(page).toHaveURL(/\/alumnos\/[^/]+/);
  const ficha = page.url();

  await page.goto('/alumnos');
  const fila = page.locator('tr', { hasText: nombreCompleto });
  await expect(fila).toHaveCount(1);

  await fila.getByRole('button', { name: /Inactivar/ }).click();
  await page.getByRole('button', { name: 'Confirmar' }).click();
  await expect(fila).toContainText('Inactivo');

  const seccionDeuda = page.locator('section', { has: page.getByRole('heading', { name: 'Cuotas pendientes' }) });
  await page.goto('/');
  await expect(seccionDeuda.locator('tr', { hasText: nombreCompleto })).toHaveCount(1);

  await page.goto('/alumnos');
  await fila.getByRole('button', { name: 'Activar nuevamente' }).click();
  await expect(fila).toContainText('Activo');
  await expect(fila.getByRole('button', { name: /Inactivar/ })).toBeVisible();

  await fila.getByRole('button', { name: /Inactivar/ }).click();
  await page.getByRole('button', { name: 'Confirmar' }).click();
  await fila.getByRole('button', { name: 'Eliminar' }).click();
  await page.getByRole('button', { name: 'Confirmar' }).click();
  await expect(fila).toHaveCount(0);

  await page.goto('/');
  await expect(seccionDeuda.locator('tr', { hasText: nombreCompleto })).toHaveCount(0);
  await page.goto(ficha);
  await expect(page.getByRole('heading', { name: nombreCompleto })).toHaveCount(0);
});
