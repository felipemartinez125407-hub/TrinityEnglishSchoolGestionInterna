'use server';

import { revalidatePath } from 'next/cache';
import {
  activarAlumno,
  anularGasto,
  anularNota,
  anularPago,
  eliminarAlumno,
  guardarAlumno,
  guardarGasto,
  guardarConfiguracion,
  guardarItemLista,
  guardarNota,
  guardarPago,
  inactivarAlumno,
  inactivarItemLista,
} from '@/data/repositorio';
import type { EstadoAccion } from '@/domain/estado-accion';
import type { TipoLista } from '@/domain/tipos';
import type { AlumnoForm, GastoForm, NotaForm, PagoForm } from '@/domain/validaciones';

export async function guardarAlumnoAction(
  _estado: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  const input: AlumnoForm = {
    nombre: String(formData.get('nombre') ?? ''),
    apellido: String(formData.get('apellido') ?? ''),
    dni: String(formData.get('dni') ?? ''),
    telefono: String(formData.get('telefono') ?? ''),
    esMenor: formData.get('esMenor') === 'on',
    tutorNombre: String(formData.get('tutorNombre') ?? ''),
    tutorDni: String(formData.get('tutorDni') ?? ''),
    tutorTelefono: String(formData.get('tutorTelefono') ?? ''),
    cursoId: String(formData.get('cursoId') ?? ''),
    anioLectivo: Number(formData.get('anioLectivo')),
    fechaInscripcion: String(formData.get('fechaInscripcion') ?? ''),
    observaciones: String(formData.get('observaciones') ?? ''),
  };

  try {
    const id = String(formData.get('id') ?? '') || undefined;
    const guardado = await guardarAlumno(input, id);
    revalidatePath('/alumnos');
    revalidatePath(`/alumnos/${guardado}`);
    return { ok: true, mensaje: 'Alumno guardado', errores: {} };
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : '';
    if (mensaje.startsWith('{')) {
      return {
        ok: false,
        mensaje: 'Revisá los campos marcados.',
        errores: JSON.parse(mensaje) as Record<string, string>,
      };
    }
    return { ok: false, mensaje: 'No se pudo guardar el alumno. Intente nuevamente.', errores: {} };
  }
}

function revalidarAlumno(id: string): void {
  revalidatePath('/');
  revalidatePath('/alumnos');
  revalidatePath('/pagos');
  revalidatePath(`/alumnos/${id}`);
}

export async function inactivarAlumnoAction(id: string): Promise<void> {
  await inactivarAlumno(id);
  revalidarAlumno(id);
}

export async function activarAlumnoAction(id: string): Promise<void> {
  await activarAlumno(id);
  revalidarAlumno(id);
}

export async function eliminarAlumnoAction(id: string): Promise<void> {
  await eliminarAlumno(id);
  revalidarAlumno(id);
}

function resultadoError(error: unknown, mensaje: string): EstadoAccion {
  const texto = error instanceof Error ? error.message : '';
  if (texto.startsWith('{')) {
    return {
      ok: false,
      mensaje: 'Revisá los campos marcados.',
      errores: JSON.parse(texto) as Record<string, string>,
    };
  }
  return { ok: false, mensaje, errores: {} };
}

export async function guardarPagoAction(
  _estado: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  const conceptoId = String(formData.get('conceptoId') ?? '');
  const input: PagoForm = {
    alumnoId: String(formData.get('alumnoId') ?? ''),
    fecha: String(formData.get('fecha') ?? ''),
    mesCuota: formData.get('mesCuota') ? Number(formData.get('mesCuota')) : null,
    anioCuota: formData.get('anioCuota') ? Number(formData.get('anioCuota')) : null,
    conceptoId,
    esCuota: formData.get('esCuota') === 'on',
    monto: Number(formData.get('monto')),
    descuentoFamiliar: formData.get('descuentoFamiliar') === 'on',
    estado: String(formData.get('estado') ?? '') as PagoForm['estado'],
  };

  try {
    const alumnoId = input.alumnoId;
    await guardarPago(input);
    revalidatePath('/');
    revalidatePath('/pagos');
    revalidatePath(`/alumnos/${alumnoId}`);
    return { ok: true, mensaje: 'Pago guardado', errores: {} };
  } catch (error) {
    return resultadoError(error, 'No se pudo guardar el pago. Intente nuevamente.');
  }
}

export async function anularPagoAction(id: string, alumnoId: string): Promise<void> {
  await anularPago(id);
  revalidatePath('/pagos');
  revalidatePath(`/alumnos/${alumnoId}`);
}

export async function guardarGastoAction(
  _estado: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  const input: GastoForm = {
    fecha: String(formData.get('fecha') ?? ''),
    concepto: String(formData.get('concepto') ?? ''),
    monto: Number(formData.get('monto')),
    categoriaId: String(formData.get('categoriaId') ?? ''),
    nota: String(formData.get('nota') ?? ''),
  };

  try {
    await guardarGasto(input);
    revalidatePath('/gastos');
    return { ok: true, mensaje: 'Gasto guardado', errores: {} };
  } catch (error) {
    return resultadoError(error, 'No se pudo guardar el gasto. Intente nuevamente.');
  }
}

export async function anularGastoAction(id: string): Promise<void> {
  await anularGasto(id);
  revalidatePath('/gastos');
}

export async function guardarNotaAction(
  _estado: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  const pendiente = formData.get('pendiente') === 'on';
  const notaCruda = String(formData.get('nota') ?? '').trim();
  const input: NotaForm = {
    alumnoId: String(formData.get('alumnoId') ?? ''),
    anioLectivo: Number(formData.get('anioLectivo')),
    tipoId: String(formData.get('tipoId') ?? ''),
    fecha: String(formData.get('fecha') ?? ''),
    nota: pendiente || notaCruda === '' ? null : Number(notaCruda),
    pendiente,
  };

  try {
    await guardarNota(input);
    revalidatePath(`/alumnos/${input.alumnoId}`);
    return { ok: true, mensaje: 'Nota guardada', errores: {} };
  } catch (error) {
    return resultadoError(error, 'No se pudo guardar la nota. Intente nuevamente.');
  }
}

export async function anularNotaAction(id: string, alumnoId: string): Promise<void> {
  await anularNota(id);
  revalidatePath(`/alumnos/${alumnoId}`);
}

function revalidarListas(): void {
  revalidatePath('/configuracion');
  revalidatePath('/alumnos/nuevo');
  revalidatePath('/pagos');
  revalidatePath('/gastos');
}

export async function guardarItemListaAction(
  _estado: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  const tipo = String(formData.get('tipo') ?? '') as TipoLista;
  const tiposValidos: TipoLista[] = ['cursos', 'conceptosPago', 'categoriasGasto', 'tiposExamen'];
  if (!tiposValidos.includes(tipo)) {
    return { ok: false, mensaje: 'Tipo de lista no válido.', errores: {} };
  }

  try {
    await guardarItemLista(
      tipo,
      String(formData.get('nombre') ?? ''),
      String(formData.get('categoria') ?? '') || undefined,
      String(formData.get('id') ?? '') || undefined,
      String(formData.get('montoCuota') ?? ''),
    );
    revalidarListas();
    return { ok: true, mensaje: 'Guardado', errores: {} };
  } catch (error) {
    return resultadoError(error, 'No se pudo guardar. Intente nuevamente.');
  }
}

export async function inactivarItemListaAction(tipo: TipoLista, id: string): Promise<void> {
  await inactivarItemLista(tipo, id);
  revalidarListas();
}

export async function guardarUmbralAction(
  _estado: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  const valor = Number(formData.get('umbral'));
  if (!Number.isInteger(valor) || valor < 1 || valor > 10) {
    return { ok: false, mensaje: 'El umbral debe estar entre 1 y 10.', errores: { umbral: 'Valor no válido.' } };
  }

  await guardarConfiguracion('umbral_notas_bajas', String(valor));
  revalidatePath('/');
  revalidatePath('/configuracion');
  return { ok: true, mensaje: 'Umbral guardado', errores: {} };
}
