import { describe, expect, it } from 'vitest';
import type { Alumno, Nota, Pago } from '@/domain/tipos';
import {
  alumnosConNotasBajas,
  esPagoDuplicado,
  gastosDelMes,
  ingresosDelMes,
  montoCuotasPendientes,
  promedio,
  promediosPorAlumno,
} from '@/domain/calculos';

describe('promedio', () => {
  it('devuelve null si no hay notas', () => expect(promedio([])).toBeNull());
  it('promedia 7 y 9 en 8', () => expect(promedio([7, 9])).toBe(8));
});

describe('promediosPorAlumno', () => {
  it('separa parciales de finales e ignora pendientes', () => {
    const notas: Nota[] = [
      { alumnoId: 'a1', anioLectivo: 2026, tipoId: 'p1', categoria: 'parcial', fecha: '2026-04-10', nota: 8, pendiente: false },
      { alumnoId: 'a1', anioLectivo: 2026, tipoId: 'f1', categoria: 'final', fecha: '2026-07-10', nota: 6, pendiente: false },
      { alumnoId: 'a1', anioLectivo: 2026, tipoId: 'p2', categoria: 'parcial', fecha: '2026-06-10', nota: null, pendiente: true },
      { alumnoId: 'a1', anioLectivo: 2025, tipoId: 'p1', categoria: 'parcial', fecha: '2025-04-10', nota: 2, pendiente: false },
    ];
    expect(promediosPorAlumno(notas, 'a1', 2026)).toEqual({ parciales: 8, finales: 6 });
  });
});

describe('ingresosDelMes', () => {
  it('suma solo pagados por fecha de cobro', () => {
    const pagos: Pago[] = [
      { alumnoId: 'a1', fecha: '2026-05-02', mesCuota: 5, anioCuota: 2026, conceptoId: 'cuota', monto: 100, estado: 'pagado' },
      { alumnoId: 'a2', fecha: '2026-05-03', mesCuota: 5, anioCuota: 2026, conceptoId: 'cuota', monto: 50, estado: 'pendiente' },
      { alumnoId: 'a3', fecha: '2026-06-02', mesCuota: 5, anioCuota: 2026, conceptoId: 'cuota', monto: 200, estado: 'pagado' },
      { alumnoId: 'a4', fecha: '2026-05-04', mesCuota: 5, anioCuota: 2026, conceptoId: 'cuota', monto: 80, estado: 'anulado' },
    ];
    expect(ingresosDelMes(pagos, 2026, 5)).toBe(100);
  });
});

describe('montoCuotasPendientes', () => {
  it('suma pendientes del año', () => {
    const pagos: Pago[] = [
      { alumnoId: 'a1', fecha: '2026-05-02', mesCuota: 5, anioCuota: 2026, conceptoId: 'cuota', monto: 100, estado: 'pendiente' },
      { alumnoId: 'a2', fecha: '2025-05-02', mesCuota: 5, anioCuota: 2025, conceptoId: 'cuota', monto: 300, estado: 'pendiente' },
    ];
    expect(montoCuotasPendientes(pagos, 2026)).toBe(100);
  });
});

describe('gastosDelMes', () => {
  it('excluye anulados', () => {
    const gastos = [
      { id: 'g1', fecha: '2026-05-02', concepto: 'Alquiler', monto: 500, categoriaId: 'alquiler', nota: null, anulado: false },
      { id: 'g2', fecha: '2026-05-03', concepto: 'Luz', monto: 100, categoriaId: 'servicios', nota: null, anulado: true },
    ];
    expect(gastosDelMes(gastos, 2026, 5)).toBe(500);
  });
});

describe('alumnosConNotasBajas', () => {
  const alumno = (id: string, activo: boolean): Alumno => ({
    id,
    nombre: 'Ana',
    apellido: 'Pérez',
    dni: '30123456',
    telefono: '3431234567',
    esMenor: false,
    tutorNombre: null,
    tutorDni: null,
    tutorTelefono: null,
    cursoId: null,
    anioLectivo: 2026,
    fechaInscripcion: '2026-02-01',
    activo,
    observaciones: null,
  });

  it('incluye activos con algún promedio menor o igual al umbral', () => {
    const alumnos = [alumno('a1', true), alumno('a2', true), alumno('a3', false)];
    const notas: Nota[] = [
      { alumnoId: 'a1', anioLectivo: 2026, tipoId: 'p1', categoria: 'parcial', fecha: '2026-04-10', nota: 5, pendiente: false },
      { alumnoId: 'a2', anioLectivo: 2026, tipoId: 'p1', categoria: 'parcial', fecha: '2026-04-10', nota: 9, pendiente: false },
      { alumnoId: 'a2', anioLectivo: 2026, tipoId: 'f1', categoria: 'final', fecha: '2026-07-10', nota: 8, pendiente: false },
      { alumnoId: 'a3', anioLectivo: 2026, tipoId: 'p1', categoria: 'parcial', fecha: '2026-04-10', nota: 4, pendiente: false },
    ];

    const resultado = alumnosConNotasBajas(notas, alumnos, 2026, 6);
    expect(resultado.map((item) => item.alumnoId)).toEqual(['a1']);
    expect(resultado[0].nombreCompleto).toBe('Ana Pérez');
  });
});

describe('esPagoDuplicado', () => {
  it('detecta mismo alumno, año, mes y concepto', () => {
    const pagos: Pago[] = [{ alumnoId: 'a1', fecha: '2026-05-02', mesCuota: 5, anioCuota: 2026, conceptoId: 'cuota', monto: 100, estado: 'pagado' }];
    expect(esPagoDuplicado(pagos, { alumnoId: 'a1', anioCuota: 2026, mesCuota: 5, conceptoId: 'cuota' })).toBe(true);
    expect(esPagoDuplicado(pagos, { alumnoId: 'a2', anioCuota: 2026, mesCuota: 5, conceptoId: 'cuota' })).toBe(false);
  });
});
