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

export interface PagoForm {
  alumnoId: string;
  fecha: string;
  mesCuota: number | null;
  anioCuota: number | null;
  conceptoId: string;
  esCuota?: boolean;
  monto: number;
  descuentoFamiliar?: boolean;
  estado: 'pagado' | 'pendiente' | 'cancelada';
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

export interface GastoForm {
  fecha: string;
  concepto: string;
  monto: number;
  categoriaId: string;
  nota: string;
}

export function validarGasto(input: GastoForm): Record<string, string> {
  const errores: Record<string, string> = {};

  if (!FechaISO.test(input.fecha)) errores.fecha = 'Ingrese una fecha válida.';
  if (!input.concepto.trim()) errores.concepto = 'Ingrese el concepto.';
  if (!input.categoriaId) errores.categoriaId = 'Elija una categoría.';
  if (!Number.isFinite(input.monto) || input.monto <= 0) errores.monto = 'El monto debe ser mayor a cero.';

  return errores;
}

export function validarMontoCuota(valor: string | number | null | undefined): Record<string, string> {
  if (valor === '' || valor === null || valor === undefined) return {};
  const monto = typeof valor === 'number' ? valor : Number(valor);
  if (Number.isFinite(monto) && monto >= 0) return {};
  return { montoCuota: 'Ingresá un monto válido.' };
}

export function validarCurso(input: { nombre: string; montoCuota: string | number | null | undefined }): Record<string, string> {
  const errores = validarItemLista({ nombre: input.nombre });
  if (input.montoCuota === '' || input.montoCuota === null || input.montoCuota === undefined) {
    errores.montoCuota = 'Ingresá el precio de la cuota.';
    return errores;
  }

  const monto = typeof input.montoCuota === 'number' ? input.montoCuota : Number(input.montoCuota);
  if (!Number.isFinite(monto) || monto <= 0) errores.montoCuota = 'El precio de la cuota debe ser mayor a cero.';
  return errores;
}

export interface CuotaParaValidar {
  alumnoId: string;
  anioCuota: number;
  mesCuota: number;
}

export function validarCuotasRepetidas(cuotas: CuotaParaValidar[]): Record<string, string> {
  const vistas = new Set<string>();
  for (const cuota of cuotas) {
    const clave = `${cuota.alumnoId}:${cuota.anioCuota}:${cuota.mesCuota}`;
    if (vistas.has(clave)) return { cuotas: 'No puede haber dos cuotas para el mismo alumno y período.' };
    vistas.add(clave);
  }
  return {};
}

export function validarItemLista(input: { nombre: string; categoria?: string }): Record<string, string> {
  const errores: Record<string, string> = {};

  if (!input.nombre.trim()) errores.nombre = 'Ingrese el nombre.';
  if (input.categoria !== undefined && !['parcial', 'final'].includes(input.categoria)) {
    errores.categoria = 'Elija parcial o final.';
  }

  return errores;
}

export interface NotaForm {
  alumnoId: string;
  anioLectivo: number;
  tipoId: string;
  fecha: string;
  nota: number | null;
  pendiente: boolean;
}

export function validarNota(input: NotaForm): Record<string, string> {
  const errores: Record<string, string> = {};

  if (!input.alumnoId) errores.alumnoId = 'Elija un alumno.';
  if (!input.tipoId) errores.tipoId = 'Elija el tipo de examen.';
  if (!FechaISO.test(input.fecha)) errores.fecha = 'Ingrese una fecha válida.';
  if (!Number.isInteger(input.anioLectivo)) errores.anioLectivo = 'Ingrese el año lectivo.';

  if (input.pendiente) {
    if (input.nota !== null) errores.nota = 'Deje la nota vacía si está pendiente.';
  } else if (!Number.isInteger(input.nota) || input.nota === null || input.nota < 1 || input.nota > 10) {
    errores.nota = 'La nota debe estar entre 1 y 10.';
  }

  return errores;
}

export function validarPago(input: PagoForm): Record<string, string> {
  const errores: Record<string, string> = {};
  const esCuota = input.esCuota || input.conceptoId === 'cuota';
  const cancelada = input.estado === 'cancelada';

  if (!input.alumnoId) errores.alumnoId = 'Elija un alumno.';
  if (!FechaISO.test(input.fecha)) errores.fecha = 'Ingrese una fecha válida.';
  if (!input.conceptoId) errores.conceptoId = 'Elija un concepto.';
  if (!['pagado', 'pendiente', 'cancelada'].includes(input.estado)) {
    errores.estado = 'Elija un estado válido.';
  }
  if (cancelada && !esCuota) {
    errores.estado = 'La cancelación solo aplica a cuotas.';
  }
  if (cancelada) {
    if (input.monto !== 0) errores.monto = 'Una cuota cancelada debe tener monto 0.';
  } else if (!Number.isFinite(input.monto) || input.monto <= 0) {
    errores.monto = 'El monto debe ser mayor a cero.';
  }

  if (esCuota) {
    if (input.mesCuota === null || input.mesCuota < 1 || input.mesCuota > 12) {
      errores.mesCuota = 'Elija el mes de la cuota.';
    }
    if (input.anioCuota === null || !Number.isInteger(input.anioCuota)) {
      errores.anioCuota = 'Ingrese el año de la cuota.';
    }
  }

  return errores;
}
