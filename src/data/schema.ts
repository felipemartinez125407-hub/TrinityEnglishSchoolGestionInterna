import { sql } from 'drizzle-orm';
import { boolean, date, integer, numeric, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

export const cursos = pgTable('cursos', {
  id: uuid('id').defaultRandom().primaryKey(),
  nombre: text('nombre').notNull(),
  activo: boolean('activo').default(true).notNull(),
  montoCuota: numeric('monto_cuota', { precision: 12, scale: 2, mode: 'number' }),
}, (t) => [uniqueIndex('cursos_nombre_idx').on(t.nombre)]);

export const alumnos = pgTable('alumnos', {
  id: uuid('id').defaultRandom().primaryKey(),
  nombre: text('nombre').notNull(),
  apellido: text('apellido').notNull(),
  dni: text('dni').notNull(),
  telefono: text('telefono').notNull(),
  esMenor: boolean('es_menor').default(false).notNull(),
  tutorNombre: text('tutor_nombre'),
  tutorDni: text('tutor_dni'),
  tutorTelefono: text('tutor_telefono'),
  cursoId: uuid('curso_id').references(() => cursos.id),
  anioLectivo: integer('anio_lectivo').notNull(),
  fechaInscripcion: date('fecha_inscripcion').notNull(),
  activo: boolean('activo').default(true).notNull(),
  eliminado: boolean('eliminado').default(false).notNull(),
  anioActivacion: integer('anio_activacion'),
  mesActivacion: integer('mes_activacion'),
  observaciones: text('observaciones'),
}, (t) => [uniqueIndex('alumnos_dni_idx').on(t.dni)]);

export const conceptosPago = pgTable('conceptos_pago', {
  id: uuid('id').defaultRandom().primaryKey(),
  nombre: text('nombre').notNull(),
  activo: boolean('activo').default(true).notNull(),
}, (t) => [uniqueIndex('conceptos_pago_nombre_idx').on(t.nombre)]);

export const pagos = pgTable('pagos', {
  id: uuid('id').defaultRandom().primaryKey(),
  alumnoId: uuid('alumno_id').references(() => alumnos.id).notNull(),
  fecha: date('fecha').notNull(),
  mesCuota: integer('mes_cuota'),
  anioCuota: integer('anio_cuota'),
  conceptoId: uuid('concepto_id').references(() => conceptosPago.id).notNull(),
  monto: numeric('monto', { precision: 12, scale: 2, mode: 'number' }).notNull(),
  montoBase: numeric('monto_base', { precision: 12, scale: 2, mode: 'number' }),
  descuentoPorcentaje: integer('descuento_porcentaje'),
  estado: text('estado').notNull(),
  esGenerada: boolean('es_generada').default(false).notNull(),
}, (t) => [
  uniqueIndex('pagos_alumno_anio_mes_generada_idx')
    .on(t.alumnoId, t.anioCuota, t.mesCuota)
    .where(sql`${t.esGenerada}`),
]);

export const categoriasGasto = pgTable('categorias_gasto', {
  id: uuid('id').defaultRandom().primaryKey(),
  nombre: text('nombre').notNull(),
  activo: boolean('activo').default(true).notNull(),
}, (t) => [uniqueIndex('categorias_gasto_nombre_idx').on(t.nombre)]);

export const gastos = pgTable('gastos', {
  id: uuid('id').defaultRandom().primaryKey(),
  fecha: date('fecha').notNull(),
  concepto: text('concepto').notNull(),
  monto: numeric('monto', { precision: 12, scale: 2, mode: 'number' }).notNull(),
  categoriaId: uuid('categoria_id').references(() => categoriasGasto.id).notNull(),
  nota: text('nota'),
  anulado: boolean('anulado').default(false).notNull(),
});

export const tiposExamen = pgTable('tipos_examen', {
  id: uuid('id').defaultRandom().primaryKey(),
  nombre: text('nombre').notNull(),
  categoria: text('categoria').notNull(),
  activo: boolean('activo').default(true).notNull(),
}, (t) => [uniqueIndex('tipos_examen_nombre_idx').on(t.nombre)]);

export const notas = pgTable('notas', {
  id: uuid('id').defaultRandom().primaryKey(),
  alumnoId: uuid('alumno_id').references(() => alumnos.id).notNull(),
  anioLectivo: integer('anio_lectivo').notNull(),
  tipoId: uuid('tipo_id').references(() => tiposExamen.id).notNull(),
  fecha: date('fecha').notNull(),
  nota: integer('nota'),
  pendiente: boolean('pendiente').default(false).notNull(),
}, (t) => [uniqueIndex('notas_alumno_anio_tipo_idx').on(t.alumnoId, t.anioLectivo, t.tipoId)]);

export const configuracion = pgTable('configuracion', {
  clave: text('clave').primaryKey(),
  valor: text('valor').notNull(),
});
