import { getDb } from './db';
import { categoriasGasto, conceptosPago, configuracion, cursos, tiposExamen } from './schema';

async function main() {
  const db = getDb();

  await db.insert(cursos).values([
    { nombre: 'Kids 1' },
    { nombre: 'Kids 2' },
    { nombre: 'Teens 1' },
    { nombre: 'Teens 2' },
    { nombre: 'Adults' },
    { nombre: 'Cambridge' },
  ]).onConflictDoNothing();

  await db.insert(conceptosPago).values([
    { nombre: 'Cuota' },
    { nombre: 'Examen' },
    { nombre: 'Materiales' },
    { nombre: 'Otro' },
  ]).onConflictDoNothing();

  await db.insert(categoriasGasto).values([
    { nombre: 'Alquiler' },
    { nombre: 'Sueldos' },
    { nombre: 'Materiales' },
    { nombre: 'Servicios' },
    { nombre: 'Otros' },
  ]).onConflictDoNothing();

  await db.insert(tiposExamen).values([
    { nombre: 'Parcial 1', categoria: 'parcial' },
    { nombre: 'Parcial 2', categoria: 'parcial' },
    { nombre: 'Parcial 3', categoria: 'parcial' },
    { nombre: 'Mitad de año', categoria: 'final' },
    { nombre: 'Final', categoria: 'final' },
  ]).onConflictDoNothing();

  await db.insert(configuracion).values([
    { clave: 'umbral_notas_bajas', valor: '6' },
    { clave: 'anioLectivoVigente', valor: String(new Date().getFullYear()) },
  ]).onConflictDoNothing();
}

main().then(() => console.log('Semillas cargadas'));
