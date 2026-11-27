import { and, eq, getTableColumns, ilike, inArray, like, or } from 'drizzle-orm';
import {
  cuotasFaltantes,
  cuotasParaReprecificar,
  cuotasPendientesParaPago,
  mesesGeneracion,
  montoBaseDeCuota,
  montoFinalConDescuento,
} from '@/domain/calculos';
import type { AlumnoConCurso, Gasto, ItemLista, Nota, Pago, TipoLista } from '@/domain/tipos';
import {
  validarAlumno,
  validarCurso,
  validarCuotasRepetidas,
  validarGasto,
  validarItemLista,
  validarMontoCuota,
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
  const condiciones = [eq(alumnos.eliminado, false)];

  if (opciones.soloActivos) condiciones.push(eq(alumnos.activo, true));
  if (opciones.busqueda?.trim()) {
    const patron = `%${opciones.busqueda.trim()}%`;
    condiciones.push(or(ilike(alumnos.nombre, patron), ilike(alumnos.apellido, patron))!);
  }

  const filas = await db
    .select({ ...getTableColumns(alumnos), cursoNombre: cursos.nombre, montoCuota: cursos.montoCuota })
    .from(alumnos)
    .leftJoin(cursos, eq(alumnos.cursoId, cursos.id))
    .where(condiciones.length ? and(...condiciones) : undefined)
    .orderBy(alumnos.apellido, alumnos.nombre);

  return filas as unknown as AlumnoConCurso[];
}

export async function obtenerAlumno(id: string): Promise<AlumnoConCurso | null> {
  const db = getDb();
  const filas = await db
    .select({ ...getTableColumns(alumnos), cursoNombre: cursos.nombre, montoCuota: cursos.montoCuota })
    .from(alumnos)
    .leftJoin(cursos, eq(alumnos.cursoId, cursos.id))
    .where(and(eq(alumnos.id, id), eq(alumnos.eliminado, false)))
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

export async function activarAlumno(id: string): Promise<void> {
  const ahora = new Date();
  await getDb()
    .update(alumnos)
    .set({
      activo: true,
      eliminado: false,
      anioActivacion: ahora.getFullYear(),
      mesActivacion: ahora.getMonth() + 1,
    })
    .where(and(eq(alumnos.id, id), eq(alumnos.eliminado, false)));
}

export async function eliminarAlumno(id: string): Promise<void> {
  await getDb()
    .update(alumnos)
    .set({ activo: false, eliminado: true })
    .where(eq(alumnos.id, id));
}

export async function listarCursos(): Promise<Array<{ id: string; nombre: string }>> {
  return getDb()
    .select({ id: cursos.id, nombre: cursos.nombre })
    .from(cursos)
    .where(eq(cursos.activo, true))
    .orderBy(cursos.nombre);
}

export async function listarCursosConMonto(): Promise<Array<{ id: string; nombre: string; montoCuota: number | null }>> {
  return getDb()
    .select({ id: cursos.id, nombre: cursos.nombre, montoCuota: cursos.montoCuota })
    .from(cursos)
    .where(eq(cursos.activo, true))
    .orderBy(cursos.nombre);
}

export async function obtenerConceptoIdPorNombre(nombre: string): Promise<string | null> {
  const filas = await getDb()
    .select({ id: conceptosPago.id })
    .from(conceptosPago)
    .where(eq(conceptosPago.nombre, nombre))
    .limit(1);
  return filas[0]?.id ?? null;
}

async function precioCuotaDelAlumno(alumnoId: string): Promise<number | null> {
  const filas = await getDb()
    .select({ montoCuota: cursos.montoCuota })
    .from(alumnos)
    .leftJoin(cursos, eq(alumnos.cursoId, cursos.id))
    .where(eq(alumnos.id, alumnoId))
    .limit(1);
  return filas[0]?.montoCuota ?? null;
}

export async function asegurarCuotasDelPeriodo(): Promise<void> {
  const ahora = new Date();
  const anio = ahora.getFullYear();
  const mes = ahora.getMonth() + 1;
  const meses = mesesGeneracion(anio, mes);
  if (meses.length === 0) return;

  const conceptoCuotaId = await obtenerConceptoIdPorNombre('Cuota');
  if (!conceptoCuotaId) return;

  const cursosConMonto = await listarCursosConMonto();
  const montosPorCurso: Record<string, number> = {};
  for (const curso of cursosConMonto) {
    if (curso.montoCuota !== null && curso.montoCuota > 0) {
      montosPorCurso[curso.id] = curso.montoCuota;
    }
  }
  if (Object.keys(montosPorCurso).length === 0) return;

  const alumnos = await listarAlumnos({ soloActivos: true });
  const generados = (await listarPagos()).filter((pago) => pago.esGenerada);
  const faltantes = cuotasFaltantes(alumnos, generados, meses, montosPorCurso);
  if (faltantes.length === 0) return;

  const erroresCuotas = validarCuotasRepetidas(faltantes);
  if (Object.keys(erroresCuotas).length > 0) throw new Error(JSON.stringify(erroresCuotas));

  await getDb().insert(pagos).values(faltantes.map((cuota) => ({
    alumnoId: cuota.alumnoId,
    fecha: cuota.fecha,
    mesCuota: cuota.mesCuota,
    anioCuota: cuota.anioCuota,
    conceptoId: conceptoCuotaId,
    monto: cuota.monto,
    montoBase: cuota.monto,
    estado: 'pendiente',
    esGenerada: true,
  }))).onConflictDoNothing();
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
  const condiciones = [eq(alumnos.eliminado, false)];
  if (filtro.alumnoId) condiciones.push(eq(pagos.alumnoId, filtro.alumnoId));
  if (filtro.anio && filtro.mes) {
    condiciones.push(like(pagos.fecha, `${filtro.anio}-${String(filtro.mes).padStart(2, '0')}-%`));
  } else if (filtro.anio) {
    condiciones.push(like(pagos.fecha, `${filtro.anio}-%`));
  }

  const filas = await getDb()
    .select({ ...getTableColumns(pagos) })
    .from(pagos)
    .innerJoin(alumnos, eq(pagos.alumnoId, alumnos.id))
    .where(and(...condiciones))
    .orderBy(pagos.fecha);
  return filas as unknown as Pago[];
}

export async function guardarPago(input: PagoForm): Promise<string> {
  const errores = validarPago(input);
  if (Object.keys(errores).length > 0) throw new Error(JSON.stringify(errores));

  const db = getDb();
  const conceptoCuotaId = await obtenerConceptoIdPorNombre('Cuota');
  const esCuota = Boolean(input.esCuota) || (conceptoCuotaId !== null && input.conceptoId === conceptoCuotaId);
  if (input.estado === 'cancelada' && !esCuota) {
    throw new Error(JSON.stringify({ estado: 'La cancelación solo aplica a cuotas.' }));
  }
  if (esCuota && input.mesCuota !== null && input.anioCuota !== null) {
    const pendientes = cuotasPendientesParaPago(
      await listarPagos({ alumnoId: input.alumnoId }),
      input.alumnoId,
      input.conceptoId,
    );
    if (!pendientes.some((cuota) => cuota.anio === input.anioCuota && cuota.mes === input.mesCuota)) {
      throw new Error(JSON.stringify({ mesCuota: 'Elija una cuota generada pendiente.' }));
    }
  }
  const generada = esCuota && input.mesCuota !== null && input.anioCuota !== null
    ? (await db
      .select({ id: pagos.id, monto: pagos.monto, montoBase: pagos.montoBase })
      .from(pagos)
      .where(and(
        eq(pagos.alumnoId, input.alumnoId),
        eq(pagos.conceptoId, input.conceptoId),
        eq(pagos.anioCuota, input.anioCuota),
        eq(pagos.mesCuota, input.mesCuota),
        eq(pagos.esGenerada, true),
        eq(pagos.estado, 'pendiente'),
      ))
      .limit(1))[0]
    : undefined;
  const precioActual = esCuota ? await precioCuotaDelAlumno(input.alumnoId) : null;
  const montoBase = esCuota
    ? montoBaseDeCuota(generada, precioActual)
    : null;
  if (esCuota && (montoBase === null || montoBase <= 0)) {
    throw new Error(JSON.stringify({ monto: 'El alumno debe tener un curso con precio de cuota.' }));
  }
  const cancelada = input.estado === 'cancelada';
  const descuentoPorcentaje = esCuota && !cancelada && input.descuentoFamiliar ? 20 : null;
  const monto = esCuota
    ? cancelada ? 0 : montoFinalConDescuento(montoBase!, input.descuentoFamiliar ?? false)
    : input.monto;
  const valores = {
    alumnoId: input.alumnoId,
    fecha: input.fecha,
    mesCuota: esCuota ? input.mesCuota : null,
    anioCuota: esCuota ? input.anioCuota : null,
    conceptoId: input.conceptoId,
    monto,
    montoBase,
    descuentoPorcentaje,
    estado: input.estado,
  };

  if (esCuota && input.mesCuota !== null && input.anioCuota !== null) {
    if (generada) {
      await db.update(pagos).set({
        fecha: valores.fecha,
        mesCuota: valores.mesCuota,
        anioCuota: valores.anioCuota,
        monto: valores.monto,
        montoBase: valores.montoBase,
        descuentoPorcentaje: valores.descuentoPorcentaje,
        estado: valores.estado,
      }).where(eq(pagos.id, generada.id));
      return generada.id;
    }

    const [insertada] = await db.insert(pagos).values({ ...valores, esGenerada: true })
      .onConflictDoNothing()
      .returning({ id: pagos.id });
    if (insertada) return insertada.id;
  }

  const [fila] = await db.insert(pagos).values({ ...valores, esGenerada: false })
    .returning({ id: pagos.id });
  return fila.id;
}

export async function anularPago(id: string): Promise<void> {
  const [fila] = await getDb()
    .select({ esGenerada: pagos.esGenerada })
    .from(pagos)
    .where(eq(pagos.id, id))
    .limit(1);

  if (fila?.esGenerada) throw new Error('No se puede anular una cuota generada.');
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

export async function listarItemsLista(tipo: TipoLista): Promise<ItemLista[]> {
  const db = getDb();
  switch (tipo) {
    case 'cursos':
      return db.select({ id: cursos.id, nombre: cursos.nombre, activo: cursos.activo, montoCuota: cursos.montoCuota }).from(cursos).orderBy(cursos.nombre);
    case 'conceptosPago':
      return db.select({ id: conceptosPago.id, nombre: conceptosPago.nombre, activo: conceptosPago.activo }).from(conceptosPago).orderBy(conceptosPago.nombre);
    case 'categoriasGasto':
      return db.select({ id: categoriasGasto.id, nombre: categoriasGasto.nombre, activo: categoriasGasto.activo }).from(categoriasGasto).orderBy(categoriasGasto.nombre);
    case 'tiposExamen':
      return db.select({ id: tiposExamen.id, nombre: tiposExamen.nombre, categoria: tiposExamen.categoria, activo: tiposExamen.activo }).from(tiposExamen).orderBy(tiposExamen.nombre);
  }
}

async function actualizarPreciosCuotasCurso(cursoId: string, monto: number): Promise<void> {
  const conceptoCuotaId = await obtenerConceptoIdPorNombre('Cuota');
  if (!conceptoCuotaId || monto <= 0) return;

  const ahora = new Date();
  const ids = cuotasParaReprecificar(
    await listarPagos(),
    await listarAlumnos(),
    cursoId,
    conceptoCuotaId,
    ahora.getFullYear(),
    ahora.getMonth() + 1,
  );
  if (ids.length === 0) return;

  await getDb().update(pagos)
    .set({ monto, montoBase: monto })
    .where(inArray(pagos.id, ids));
}

export async function guardarItemLista(
  tipo: TipoLista,
  nombre: string,
  categoria?: string,
  id?: string,
  montoCuota?: string | number | null,
): Promise<void> {
  const errores = tipo === 'cursos'
    ? validarCurso({ nombre, montoCuota })
    : {
      ...validarItemLista(tipo === 'tiposExamen' ? { nombre, categoria } : { nombre }),
      ...validarMontoCuota(montoCuota),
    };
  if (Object.keys(errores).length > 0) throw new Error(JSON.stringify(errores));

  const db = getDb();
  const nombreLimpio = nombre.trim();
  const montoCuotaLimpio = montoCuota === '' || montoCuota === null || montoCuota === undefined
    ? null
    : Number(montoCuota);

  if (tipo === 'tiposExamen') {
    const valores = { nombre: nombreLimpio, categoria: categoria as 'parcial' | 'final' };
    if (id) {
      await db.update(tiposExamen).set(valores).where(eq(tiposExamen.id, id));
    } else {
      const [fila] = await db.insert(tiposExamen).values(valores).onConflictDoNothing().returning({ id: tiposExamen.id });
      if (!fila) throw new Error('Ya existe ese nombre.');
    }
    return;
  }

  if (tipo === 'cursos') {
    if (id) {
      await db.update(cursos).set({ nombre: nombreLimpio, montoCuota: montoCuotaLimpio }).where(eq(cursos.id, id));
      if (montoCuotaLimpio !== null) await actualizarPreciosCuotasCurso(id, montoCuotaLimpio);
    } else {
      const [fila] = await db.insert(cursos).values({ nombre: nombreLimpio, montoCuota: montoCuotaLimpio }).onConflictDoNothing().returning({ id: cursos.id });
      if (!fila) throw new Error('Ya existe ese nombre.');
    }
    return;
  }

  if (tipo === 'conceptosPago') {
    if (id) {
      await db.update(conceptosPago).set({ nombre: nombreLimpio }).where(eq(conceptosPago.id, id));
    } else {
      const [fila] = await db.insert(conceptosPago).values({ nombre: nombreLimpio }).onConflictDoNothing().returning({ id: conceptosPago.id });
      if (!fila) throw new Error('Ya existe ese nombre.');
    }
    return;
  }

  if (id) {
    await db.update(categoriasGasto).set({ nombre: nombreLimpio }).where(eq(categoriasGasto.id, id));
  } else {
    const [fila] = await db.insert(categoriasGasto).values({ nombre: nombreLimpio }).onConflictDoNothing().returning({ id: categoriasGasto.id });
    if (!fila) throw new Error('Ya existe ese nombre.');
  }
}

export async function inactivarItemLista(tipo: TipoLista, id: string): Promise<void> {
  const db = getDb();
  switch (tipo) {
    case 'cursos':
      await db.update(cursos).set({ activo: false }).where(eq(cursos.id, id));
      break;
    case 'conceptosPago':
      await db.update(conceptosPago).set({ activo: false }).where(eq(conceptosPago.id, id));
      break;
    case 'categoriasGasto':
      await db.update(categoriasGasto).set({ activo: false }).where(eq(categoriasGasto.id, id));
      break;
    case 'tiposExamen':
      await db.update(tiposExamen).set({ activo: false }).where(eq(tiposExamen.id, id));
      break;
  }
}

export async function exportarRespaldo(): Promise<object> {
  const db = getDb();
  const [listaCursos, listaAlumnos, listaConceptos, listaPagos, listaCategorias, listaGastos, listaTipos, listaNotas, listaConfig] = await Promise.all([
    db.select().from(cursos),
    db.select().from(alumnos),
    db.select().from(conceptosPago),
    db.select().from(pagos),
    db.select().from(categoriasGasto),
    db.select().from(gastos),
    db.select().from(tiposExamen),
    db.select().from(notas),
    db.select().from(configuracion),
  ]);

  return {
    exportadoEn: new Date().toISOString(),
    cursos: listaCursos,
    alumnos: listaAlumnos,
    conceptosPago: listaConceptos,
    pagos: listaPagos,
    categoriasGasto: listaCategorias,
    gastos: listaGastos,
    tiposExamen: listaTipos,
    notas: listaNotas,
    configuracion: listaConfig,
  };
}
