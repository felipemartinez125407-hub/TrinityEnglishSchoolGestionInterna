export type EstadoPago = 'pagado' | 'pendiente' | 'anulado' | 'cancelada';
export type CategoriaExamen = 'parcial' | 'final';
export type TipoLista = 'cursos' | 'conceptosPago' | 'categoriasGasto' | 'tiposExamen';

export interface ItemLista {
  id: string;
  nombre: string;
  categoria?: string | null;
  activo: boolean;
  montoCuota?: number | null;
}

export interface Pago {
  id?: string;
  alumnoId: string;
  fecha: string;
  mesCuota: number | null;
  anioCuota: number | null;
  conceptoId: string;
  monto: number;
  montoBase?: number | null;
  descuentoPorcentaje?: number | null;
  estado: EstadoPago;
  esGenerada: boolean;
}

export interface Gasto {
  id?: string;
  fecha: string;
  concepto: string;
  monto: number;
  categoriaId: string;
  nota: string | null;
  anulado: boolean;
}

export interface Nota {
  id?: string;
  alumnoId: string;
  anioLectivo: number;
  tipoId: string;
  categoria: CategoriaExamen;
  fecha: string;
  nota: number | null;
  pendiente: boolean;
}

export interface Alumno {
  id: string;
  nombre: string;
  apellido: string;
  dni: string;
  telefono: string;
  esMenor: boolean;
  tutorNombre: string | null;
  tutorDni: string | null;
  tutorTelefono: string | null;
  cursoId: string | null;
  anioLectivo: number;
  fechaInscripcion: string;
  activo: boolean;
  eliminado: boolean;
  anioActivacion: number | null;
  mesActivacion: number | null;
  observaciones: string | null;
}

export interface AlumnoConCurso extends Alumno {
  cursoNombre: string | null;
  montoCuota?: number | null;
}

export interface AlumnoParaPago {
  id: string;
  nombreCompleto: string;
  cursoNombre: string | null;
  montoCuota: number | null;
}
