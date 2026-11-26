import { createHash } from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import { validarCuotasRepetidas } from '@/domain/validaciones';
import { getDb } from './db';
import {
  alumnos,
  categoriasGasto,
  conceptosPago,
  configuracion,
  cursos,
  gastos,
  notas,
  pagos,
  tiposExamen,
} from './schema';

function idDesde(clave: string): string {
  const hexadecimal = createHash('sha256').update(clave).digest('hex').slice(0, 32);
  return [
    hexadecimal.slice(0, 8),
    hexadecimal.slice(8, 12),
    hexadecimal.slice(12, 16),
    hexadecimal.slice(16, 20),
    hexadecimal.slice(20),
  ].join('-');
}

function mulberry32(semilla: number): () => number {
  let estado = semilla;
  return () => {
    estado = (estado + 0x6d2b79f5) | 0;
    let valor = Math.imul(estado ^ (estado >>> 15), 1 | estado);
    valor = (valor + Math.imul(valor ^ (valor >>> 7), 61 | valor)) ^ valor;
    return ((valor ^ (valor >>> 14)) >>> 0) / 4294967296;
  };
}

async function main() {
  const db = getDb();
  const azar = mulberry32(20261126);
  const anio = new Date().getFullYear();
  const mesActual = new Date().getMonth() + 1;

  const categoriasActuales = await db.select({ nombre: categoriasGasto.nombre }).from(categoriasGasto);
  if (!categoriasActuales.some((categoria) => categoria.nombre === 'Insumos')) {
    await db.update(categoriasGasto).set({ nombre: 'Insumos' }).where(eq(categoriasGasto.nombre, 'Materiales'));
  }
  if (!categoriasActuales.some((categoria) => categoria.nombre === 'Varios')) {
    await db.update(categoriasGasto).set({ nombre: 'Varios' }).where(eq(categoriasGasto.nombre, 'Otros'));
  }

  const cursosSemilla = [
    { nombre: 'Kids 1', montoCuota: 120 },
    { nombre: 'Kids 2', montoCuota: 140 },
    { nombre: 'Teens 1', montoCuota: 160 },
    { nombre: 'Teens 2', montoCuota: 180 },
    { nombre: 'Adults', montoCuota: 200 },
    { nombre: 'Cambridge', montoCuota: 220 },
  ].map((curso) => ({ id: idDesde(`curso:${curso.nombre}`), ...curso }));

  const conceptosSemilla = ['Cuota', 'Inscripción', 'Examen', 'Materiales', 'Otro'].map((nombre) => ({
    id: idDesde(`concepto:${nombre}`),
    nombre,
  }));
  const idsConceptos: Record<string, string> = Object.fromEntries(
    conceptosSemilla.map((concepto) => [concepto.nombre, concepto.id]),
  );

  const categoriasSemilla = ['Alquiler', 'Sueldos', 'Insumos', 'Servicios', 'Varios'].map((nombre) => ({
    id: idDesde(`categoria:${nombre}`),
    nombre,
  }));
  const idsCategorias: Record<string, string> = Object.fromEntries(
    categoriasSemilla.map((categoria) => [categoria.nombre, categoria.id]),
  );

  const examenesSemilla = [
    { nombre: 'Parcial 1', categoria: 'parcial' },
    { nombre: 'Parcial 2', categoria: 'parcial' },
    { nombre: 'Parcial 3', categoria: 'parcial' },
    { nombre: 'Mitad de año', categoria: 'final' },
    { nombre: 'Final', categoria: 'final' },
  ].map((examen) => ({ id: idDesde(`examen:${examen.nombre}`), ...examen }));

  await db.insert(cursos).values(cursosSemilla).onConflictDoUpdate({
    target: cursos.nombre,
    set: { montoCuota: sql`coalesce(${cursos.montoCuota}, excluded.monto_cuota)` },
  });
  await db.insert(conceptosPago).values(conceptosSemilla).onConflictDoNothing();
  await db.insert(categoriasGasto).values(categoriasSemilla).onConflictDoNothing();
  await db.insert(tiposExamen).values(examenesSemilla).onConflictDoNothing();
  await db.insert(configuracion).values([
    { clave: 'umbral_notas_bajas', valor: '6' },
    { clave: 'anioLectivoVigente', valor: String(anio) },
  ]).onConflictDoNothing();

  const cursosGuardados = await db.select({ id: cursos.id, nombre: cursos.nombre }).from(cursos);
  const conceptosGuardados = await db.select({ id: conceptosPago.id, nombre: conceptosPago.nombre }).from(conceptosPago);
  const categoriasGuardadas = await db.select({ id: categoriasGasto.id, nombre: categoriasGasto.nombre }).from(categoriasGasto);
  const examenesGuardados = await db.select({ id: tiposExamen.id, nombre: tiposExamen.nombre }).from(tiposExamen);
  const idsCursos = new Map(cursosGuardados.map((curso) => [curso.nombre, curso.id]));
  const idsConceptosReales = new Map(conceptosGuardados.map((concepto) => [concepto.nombre, concepto.id]));
  const idsCategoriasReales = new Map(categoriasGuardadas.map((categoria) => [categoria.nombre, categoria.id]));
  const idsExamenesReales = new Map(examenesGuardados.map((examen) => [examen.nombre, examen.id]));

  const personas = [
    ['Ana', 'Pérez', '40123456'],
    ['Bruno', 'Gómez', '40234567'],
    ['Camila', 'Rodríguez', '40345678'],
    ['Diego', 'Fernández', '40456789'],
    ['Emma', 'López', '40567890'],
    ['Facundo', 'Martínez', '40678901'],
    ['Giuliana', 'Sánchez', '40789012'],
    ['Hugo', 'Díaz', '40890123'],
    ['Iara', 'Torres', '40901234'],
    ['Juan', 'Vargas', '41012345'],
  ];

  const alumnosSemilla = personas.map(([nombre, apellido, dni], indice) => {
    const curso = cursosSemilla[Math.floor(azar() * cursosSemilla.length)];
    const esMenor = indice < 7;
    return {
      id: idDesde(`alumno:${indice}`),
      nombre,
      apellido,
      dni,
      telefono: `3434${String(100000 + indice * 137).slice(0, 6)}`,
      esMenor,
      tutorNombre: esMenor ? `${nombre} ${apellido}` : null,
      tutorDni: esMenor ? `50${String(100000 + indice)}` : null,
      tutorTelefono: esMenor ? '3434000000' : null,
      cursoId: idsCursos.get(curso.nombre) ?? curso.id,
      anioLectivo: anio,
      fechaInscripcion: `${anio}-03-01`,
      activo: true,
      observaciones: null,
    };
  });

  await db.insert(alumnos).values(alumnosSemilla).onConflictDoNothing();

  const montosPorCurso: Record<string, number> = Object.fromEntries(
    cursosSemilla.map((curso) => [curso.nombre, curso.montoCuota]),
  );
  const montosPorCursoReal = new Map(
    cursosGuardados.map((curso) => [curso.id, montosPorCurso[curso.nombre] ?? 0]),
  );
  const pagosSemilla: (typeof pagos.$inferInsert)[] = [];
  const meses = mesActual < 3 ? 0 : mesActual - 2;

  alumnosSemilla.forEach((alumno, indiceAlumno) => {
    for (let indiceMes = 0; indiceMes < meses; indiceMes += 1) {
      const mes = indiceMes + 3;
      const montoCuota = montosPorCursoReal.get(alumno.cursoId ?? '') ?? 0;
      pagosSemilla.push({
        id: idDesde(`cuota:${indiceAlumno}:${mes}`),
        alumnoId: alumno.id,
        fecha: `${anio}-${String(mes).padStart(2, '0')}-01`,
        mesCuota: mes,
        anioCuota: anio,
        conceptoId: idsConceptosReales.get('Cuota') ?? idsConceptos.Cuota,
        monto: montoCuota,
        montoBase: montoCuota,
        descuentoPorcentaje: null,
        estado: azar() < 0.65 ? 'pagado' : 'pendiente',
        esGenerada: true,
      });
    }
    pagosSemilla.push({
      id: idDesde(`inscripcion:${indiceAlumno}`),
      alumnoId: alumno.id,
      fecha: `${anio}-03-02`,
      mesCuota: null,
      anioCuota: null,
      conceptoId: idsConceptosReales.get('Inscripción') ?? idsConceptos.Inscripción,
      monto: 60,
      estado: 'pagado',
      esGenerada: false,
    });
  });

  const cuotasSemilla = pagosSemilla.flatMap((pago) =>
    pago.esGenerada && pago.anioCuota != null && pago.mesCuota != null
      ? [{ alumnoId: pago.alumnoId, anioCuota: pago.anioCuota, mesCuota: pago.mesCuota }]
      : [],
  );
  const erroresCuotas = validarCuotasRepetidas(cuotasSemilla);
  if (Object.keys(erroresCuotas).length > 0) throw new Error(JSON.stringify(erroresCuotas));

  await db.insert(pagos).values(pagosSemilla).onConflictDoNothing();

  const gastosSemilla = [
    { concepto: 'Alquiler del local', categoria: 'Alquiler', monto: 850 },
    { concepto: 'Sueldos', categoria: 'Sueldos', monto: 1200 },
    { concepto: 'Cuadernos y lápices', categoria: 'Insumos', monto: 180 },
    { concepto: 'Luz e internet', categoria: 'Servicios', monto: 210 },
    { concepto: 'Mantenimiento', categoria: 'Varios', monto: 95 },
  ].map((gasto, indice) => ({
    id: idDesde(`gasto:${indice}`),
    fecha: `${anio}-${String(Math.min(mesActual, indice + 3)).padStart(2, '0')}-05`,
    concepto: gasto.concepto,
    monto: gasto.monto,
    categoriaId: idsCategoriasReales.get(gasto.categoria) ?? idsCategorias[gasto.categoria],
    nota: null,
    anulado: azar() < 0.1,
  }));

  await db.insert(gastos).values(gastosSemilla).onConflictDoNothing();

  const notasSemilla = alumnosSemilla.flatMap((alumno, indiceAlumno) =>
    examenesSemilla.map((examen, indiceExamen) => {
      const pendiente = azar() < 0.1;
      return {
        id: idDesde(`nota:${indiceAlumno}:${indiceExamen}`),
        alumnoId: alumno.id,
        anioLectivo: anio,
        tipoId: idsExamenesReales.get(examen.nombre) ?? examen.id,
        fecha: `${anio}-${String(indiceExamen + 4).padStart(2, '0')}-15`,
        nota: pendiente ? null : 4 + Math.floor(azar() * 7),
        pendiente,
      };
    }),
  );

  await db.insert(notas).values(notasSemilla).onConflictDoNothing();
}

main()
  .then(() => console.log('Semillas cargadas'))
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
