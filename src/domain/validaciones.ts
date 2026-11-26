export interface AlumnoForm {
  nombre: string;
  apellido: string;
  dni: string;
  telefono: string;
  esMenor: boolean;
  tutorNombre: string;
  tutorDni: string;
  tutorTelefono: string;
  cursoId: string;
  anioLectivo: number;
  fechaInscripcion: string;
  observaciones: string;
}

const FechaISO = /^\d{4}-\d{2}-\d{2}$/;

export function validarAlumno(input: AlumnoForm): Record<string, string> {
  const errores: Record<string, string> = {};

  if (!input.nombre.trim()) errores.nombre = 'Ingrese el nombre.';
  if (!input.apellido.trim()) errores.apellido = 'Ingrese el apellido.';
  if (!/^\d+$/.test(input.dni.trim())) errores.dni = 'El DNI debe tener solo números.';
  if (!input.telefono.trim()) errores.telefono = 'Ingrese el teléfono.';
  if (!input.cursoId) errores.cursoId = 'Elija un curso.';
  if (!Number.isInteger(input.anioLectivo)) errores.anioLectivo = 'Ingrese el año lectivo.';
  if (!FechaISO.test(input.fechaInscripcion)) errores.fechaInscripcion = 'Ingrese una fecha válida.';

  if (input.esMenor) {
    if (!input.tutorNombre.trim()) errores.tutorNombre = 'Ingrese el nombre del tutor.';
    if (!/^\d+$/.test(input.tutorDni.trim())) errores.tutorDni = 'El DNI del tutor debe tener solo números.';
    if (!input.tutorTelefono.trim()) errores.tutorTelefono = 'Ingrese el teléfono del tutor.';
  }

  return errores;
}
