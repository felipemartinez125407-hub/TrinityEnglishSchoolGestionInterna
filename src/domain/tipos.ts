export type EstadoPago = 'pagado' | 'pendiente' | 'anulado';
export type CategoriaExamen = 'parcial' | 'final';

export interface Pago {
  alumnoId: string;
  fecha: string;
  mesCuota: number | null;
  anioCuota: number | null;
  conceptoId: string;
  monto: number;
  estado: EstadoPago;
}

export interface Nota {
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
  activo: boolean;
}
