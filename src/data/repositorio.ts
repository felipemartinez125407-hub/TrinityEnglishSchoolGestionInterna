import { and, eq, getTableColumns, ilike, like, or } from 'drizzle-orm';
import type { AlumnoConCurso, Gasto, Nota, Pago } from '@/domain/tipos';
import {
  validarAlumno,
  validarGasto,
  validarNota,
  validarPago,
  type AlumnoForm,
  type GastoForm,
  type NotaForm,
  type PagoForm,
} from '@/domain/validaciones';
import { getDb } from './db';
import { alumnos, categoriasGasto, conceptosPago, configuracion, cursos, gastos, notas, pagos, tiposExamen } from './schema';

function errorDeDuplicado(error: unknown): string | null {
  const mensaje = error instanceof Error ? error.message : String(error);
  if (mensaje.includes('alumnos_dni_idx') || mensaje.includes('duplicate key')) {
    return JSON.stringify({ dni: 'Ya existe un alumno con ese DNI.' });
  }
  return null;
}

export async function listarAlumnos(
  opciones: { busqueda?: string; soloActivos?: boolean } = {},
): Promise<AlumnoConCurso[]> {
  const db = getDb();
  const condiciones = [];

  if (opciones.soloActivos) condiciones.push(eq(alumnos.activo, true));
  if (opciones.busqueda?.trim()) {
    const patron = `%${opciones.busqueda.trim()}%`;
    condiciones.push(or(ilike(alumnos.nombre, patron), ilike(alumnos.apellido, patron))!);
  }

  const filas = await db
    .select({ ...getTableColumns(alumnos), cursoNombre: cursos.nombre })
    .from(alumnos)
    .leftJoin(cursos, eq(alumnos.cursoId, cursos.id))
    .where(condiciones.length ? and(...condiciones) : undefined)
    .orderBy(alumnos.apellido, alumnos.nombre);

  return filas as unknown as AlumnoConCurso[];
}

export async function obtenerAlumno(id: string): Promise<AlumnoConCurso | null> {
  const db = getDb();
  const filas = await db
    .select({ ...getTableColumns(alumnos), cursoNombre: cursos.nombre })
    .from(alumnos)
    .leftJoin(cursos, eq(alumnos.cursoId, cursos.id))
    .where(eq(alumnos.id, id))
    .limit(1);
  return (filas[0] as unknown as AlumnoConCurso | undefined) ?? null;
}

export async function guardarAlumno(input: AlumnoForm, id?: string): Promise<string> {
  const errores = validarAlumno(input);
  if (Object.keys(errores).length > 0) throw new Error(JSON.stringify(errores));

  const valores = {
    nombre: input.nombre.trim(),
    apellido: input.apellido.trim(),
    dni: input.dni.trim(),
    telefono: input.telefono.trim(),
    esMenor: input.esMenor,
    tutorNombre: input.esMenor ? input.tutorNombre.trim() : null,
    tutorDni: input.esMenor ? input.tutorDni.trim() : null,
    tutorTelefono: input.esMenor ? input.tutorTelefono.trim() : null,
    cursoId: input.cursoId || null,
    anioLectivo: input.anioLectivo,
    fechaInscripcion: input.fechaInscripcion,
    observaciones: input.observaciones.trim() || null,
  };

  const db = getDb();
  try {
    if (id) {
      await db.update(alumnos).set(valores).where(eq(alumnos.id, id));
      return id;
    }
    const [fila] = await db.insert(alumnos).values(valores).returning({ id: alumnos.id });
    return fila.id;
  } catch (error) {
    const mensaje = errorDeDuplicado(error);
    if (mensaje) throw new Error(mensaje);
    throw error;
  }
}

export async function inactivarAlumno(id: string): Promise<void> {
  await getDb().update(alumnos).set({ activo: false }).where(eq(alumnos.id, id));
}

export async function listarCursos(): Promise<Array<{ id: string; nombre: string }>> {
  return getDb()
    .select({ id: cursos.id, nombre: cursos.nombre })
    .from(cursos)
    .where(eq(cursos.activo, true))
    .orderBy(cursos.nombre);
}

export async function listarConceptosPago(): Promise<Array<{ id: string; nombre: string }>> {
  return getDb()
    .select({ id: conceptosPago.id, nombre: conceptosPago.nombre })
    .from(conceptosPago)
    .where(eq(conceptosPago.activo, true))
    .orderBy(conceptosPago.nombre);
}

export async function listarPagos(
  filtro: { alumnoId?: string; anio?: number; mes?: number } = {},
): Promise<Pago[]> {
  const condiciones = [];
  if (filtro.alumnoId) condiciones.push(eq(pagos.alumnoId, filtro.alumnoId));
  if (filtro.anio && filtro.mes) {
    condiciones.push(like(pagos.fecha, `${filtro.anio}-${String(filtro.mes).padStart(2, '0')}-%`));
  } else if (filtro.anio) {
    condiciones.push(like(pagos.fecha, `${filtro.anio}-%`));
  }

  const filas = await getDb()
    .select({ ...getTableColumns(pagos) })
    .from(pagos)
    .where(condiciones.length ? and(...condiciones) : undefined)
    .orderBy(pagos.fecha);
  return filas as unknown as Pago[];
}

export async function guardarPago(input: PagoForm): Promise<string> {
  const errores = validarPago(input);
  if (Object.keys(errores).length > 0) throw new Error(JSON.stringify(errores));

  const [fila] = await getDb().insert(pagos).values({
    alumnoId: input.alumnoId,
    fecha: input.fecha,
    mesCuota: input.esCuota || input.conceptoId === 'cuota' ? input.mesCuota : null,
    anioCuota: input.esCuota || input.conceptoId === 'cuota' ? input.anioCuota : null,
    conceptoId: input.conceptoId,
    monto: input.monto,
    estado: input.estado,
  }).returning({ id: pagos.id });
  return fila.id;
}

export async function anularPago(id: string): Promise<void> {
  await getDb().update(pagos).set({ estado: 'anulado' }).where(eq(pagos.id, id));
}

export async function listarCategoriasGasto(): Promise<Array<{ id: string; nombre: string }>> {
  return getDb()
    .select({ id: categoriasGasto.id, nombre: categoriasGasto.nombre })
    .from(categoriasGasto)
    .where(eq(categoriasGasto.activo, true))
    .orderBy(categoriasGasto.nombre);
}

export async function listarGastos(
  filtro: { anio?: number; mes?: number } = {},
): Promise<Gasto[]> {
  const condiciones = [];
  if (filtro.anio && filtro.mes) {
    condiciones.push(like(gastos.fecha, `${filtro.anio}-${String(filtro.mes).padStart(2, '0')}-%`));
  } else if (filtro.anio) {
    condiciones.push(like(gastos.fecha, `${filtro.anio}-%`));
  }

  const filas = await getDb()
    .select({ ...getTableColumns(gastos) })
    .from(gastos)
    .where(condiciones.length ? and(...condiciones) : undefined)
    .orderBy(gastos.fecha);
  return filas as unknown as Gasto[];
}

export async function guardarGasto(input: GastoForm): Promise<string> {
  const errores = validarGasto(input);
  if (Object.keys(errores).length > 0) throw new Error(JSON.stringify(errores));

  const [fila] = await getDb().insert(gastos).values({
    fecha: input.fecha,
    concepto: input.concepto.trim(),
    monto: input.monto,
    categoriaId: input.categoriaId,
    nota: input.nota.trim() || null,
    anulado: false,
  }).returning({ id: gastos.id });
  return fila.id;
}

export async function anularGasto(id: string): Promise<void> {
  await getDb().update(gastos).set({ anulado: true }).where(eq(gastos.id, id));
}

export async function listarTiposExamen(): Promise<Array<{ id: string; nombre: string; categoria: string }>> {
  return getDb()
    .select({ id: tiposExamen.id, nombre: tiposExamen.nombre, categoria: tiposExamen.categoria })
    .from(tiposExamen)
    .where(eq(tiposExamen.activo, true))
    .orderBy(tiposExamen.nombre);
}

export async function listarNotas(filtro: { alumnoId?: string; anioLectivo?: number } = {}): Promise<Nota[]> {
  const condiciones = [];
  if (filtro.alumnoId) condiciones.push(eq(notas.alumnoId, filtro.alumnoId));
  if (filtro.anioLectivo) condiciones.push(eq(notas.anioLectivo, filtro.anioLectivo));

  const filas = await getDb()
    .select({ ...getTableColumns(notas), categoria: tiposExamen.categoria })
    .from(notas)
    .leftJoin(tiposExamen, eq(notas.tipoId, tiposExamen.id))
    .where(condiciones.length ? and(...condiciones) : undefined)
    .orderBy(notas.fecha);

  return filas.map((fila) => ({
    id: fila.id,
    alumnoId: fila.alumnoId,
    anioLectivo: fila.anioLectivo,
    tipoId: fila.tipoId,
    categoria: fila.categoria as Nota['categoria'],
    fecha: fila.fecha,
    nota: fila.nota,
    pendiente: fila.pendiente,
  }));
}

export async function guardarNota(input: NotaForm): Promise<string> {
  const errores = validarNota(input);
  if (Object.keys(errores).length > 0) throw new Error(JSON.stringify(errores));

  const [fila] = await getDb()
    .insert(notas)
    .values({
      alumnoId: input.alumnoId,
      anioLectivo: input.anioLectivo,
      tipoId: input.tipoId,
      fecha: input.fecha,
      nota: input.pendiente ? null : input.nota,
      pendiente: input.pendiente,
    })
    .onConflictDoUpdate({
      target: [notas.alumnoId, notas.anioLectivo, notas.tipoId],
      set: {
        fecha: input.fecha,
        nota: input.pendiente ? null : input.nota,
        pendiente: input.pendiente,
      },
    })
    .returning({ id: notas.id });
  return fila.id;
}

export async function anularNota(id: string): Promise<void> {
  await getDb().update(notas).set({ nota: null, pendiente: true }).where(eq(notas.id, id));
}

export async function obtenerConfiguracion(clave: string, valorPorDefecto: string): Promise<string> {
  const [fila] = await getDb()
    .select({ valor: configuracion.valor })
    .from(configuracion)
    .where(eq(configuracion.clave, clave))
    .limit(1);
  return fila?.valor ?? valorPorDefecto;
}

export async function guardarConfiguracion(clave: string, valor: string): Promise<void> {
  await getDb()
    .insert(configuracion)
    .values({ clave, valor })
    .onConflictDoUpdate({ target: configuracion.clave, set: { valor } });
}
