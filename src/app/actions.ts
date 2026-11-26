'use server';

import { revalidatePath } from 'next/cache';
import { guardarAlumno, inactivarAlumno } from '@/data/repositorio';
import type { EstadoAccion } from '@/domain/estado-accion';
import type { AlumnoForm } from '@/domain/validaciones';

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

export async function inactivarAlumnoAction(id: string): Promise<void> {
  await inactivarAlumno(id);
  revalidatePath('/alumnos');
}
