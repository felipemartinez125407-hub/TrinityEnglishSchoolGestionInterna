import { describe, expect, it } from 'vitest';
import type { Alumno, AlumnoConCurso, Nota, Pago } from '@/domain/tipos';
import {
  alumnosConDeudaCuotas,
  alumnosConNotasBajas,
  cuotasFaltantes,
  cuotasPendientesParaPago,
  esPagoDuplicado,
  gastosDelMes,
  ingresosDelMes,
  mesesDeuda,
  cuotasParaReprecificar,
  mesesGeneracion,
  montoBaseDeCuota,
  montoCuotasPendientes,
  montoFinalConDescuento,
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

describe('montoFinalConDescuento', () => {
  it('aplica el 20% de descuento familiar', () => expect(montoFinalConDescuento(220, true)).toBe(176));
  it('mantiene el precio sin descuento', () => expect(montoFinalConDescuento(220, false)).toBe(220));
  it('redondea el resultado a dos decimales', () => expect(montoFinalConDescuento(99.99, true)).toBe(79.99));
});

describe('ingresosDelMes', () => {
  it('suma solo pagados por fecha de cobro', () => {
    const pagos: Pago[] = [
      { alumnoId: 'a1', fecha: '2026-05-02', mesCuota: 5, anioCuota: 2026, conceptoId: 'cuota', monto: 100, estado: 'pagado', esGenerada: false },
      { alumnoId: 'a2', fecha: '2026-05-03', mesCuota: 5, anioCuota: 2026, conceptoId: 'cuota', monto: 50, estado: 'pendiente', esGenerada: false },
      { alumnoId: 'a3', fecha: '2026-06-02', mesCuota: 5, anioCuota: 2026, conceptoId: 'cuota', monto: 200, estado: 'pagado', esGenerada: false },
      { alumnoId: 'a4', fecha: '2026-05-04', mesCuota: 5, anioCuota: 2026, conceptoId: 'cuota', monto: 80, estado: 'anulado', esGenerada: false },
    ];
    expect(ingresosDelMes(pagos, 2026, 5)).toBe(100);
  });
});

describe('montoCuotasPendientes', () => {
  it('suma pendientes del año', () => {
    const pagos: Pago[] = [
      { alumnoId: 'a1', fecha: '2026-05-02', mesCuota: 5, anioCuota: 2026, conceptoId: 'cuota', monto: 100, estado: 'pendiente', esGenerada: false },
      { alumnoId: 'a2', fecha: '2025-05-02', mesCuota: 5, anioCuota: 2025, conceptoId: 'cuota', monto: 300, estado: 'pendiente', esGenerada: false },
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
    eliminado: false,
    anioActivacion: null,
    mesActivacion: null,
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

describe('cuotasPendientesParaPago', () => {
  it('lista solo cuotas generadas pendientes, pasadas y de meses con clase', () => {
    const cuota = (anio: number, mes: number, estado: Pago['estado'], esGenerada: boolean, alumnoId = 'a1', conceptoId = 'cuota'): Pago => ({
      alumnoId, fecha: `${anio}-${String(mes).padStart(2, '0')}-01`, mesCuota: mes, anioCuota: anio,
      conceptoId, monto: 100, estado, esGenerada,
    });
    const pagos: Pago[] = [
      cuota(2026, 5, 'pendiente', true),
      cuota(2026, 3, 'pendiente', true),
      cuota(2026, 4, 'pagado', true),
      cuota(2026, 2, 'pendiente', true),
      cuota(2026, 7, 'pendiente', true),
      cuota(2026, 6, 'pendiente', false),
      cuota(2026, 6, 'pendiente', true, 'a2'),
      cuota(2026, 6, 'pendiente', true, 'a1', 'inscripcion'),
    ];

    expect(cuotasPendientesParaPago(pagos, 'a1', 'cuota', new Date(2026, 5, 15))).toEqual([
      { anio: 2026, mes: 3, monto: 100 },
      { anio: 2026, mes: 5, monto: 100 },
    ]);
  });
});

describe('esPagoDuplicado', () => {
  it('detecta mismo alumno, año, mes y concepto', () => {
    const pagos: Pago[] = [{ alumnoId: 'a1', fecha: '2026-05-02', mesCuota: 5, anioCuota: 2026, conceptoId: 'cuota', monto: 100, estado: 'pagado', esGenerada: false }];
    expect(esPagoDuplicado(pagos, { alumnoId: 'a1', anioCuota: 2026, mesCuota: 5, conceptoId: 'cuota' })).toBe(true);
    expect(esPagoDuplicado(pagos, { alumnoId: 'a2', anioCuota: 2026, mesCuota: 5, conceptoId: 'cuota' })).toBe(false);
  });

  it('no bloquea pagar una cuota generada pendiente', () => {
    const generada: Pago = {
      alumnoId: 'a1', fecha: '2026-03-01', mesCuota: 3, anioCuota: 2026,
      conceptoId: 'cuota', monto: 100, estado: 'pendiente', esGenerada: true,
    };
    const manual: Pago = { ...generada, esGenerada: false, estado: 'pagado' };

    expect(esPagoDuplicado([generada], { alumnoId: 'a1', anioCuota: 2026, mesCuota: 3, conceptoId: 'cuota' })).toBe(false);
    expect(esPagoDuplicado([manual], { alumnoId: 'a1', anioCuota: 2026, mesCuota: 3, conceptoId: 'cuota' })).toBe(true);
  });
});

describe('mesesGeneracion', () => {
  it('no genera nada en enero ni febrero', () => {
    expect(mesesGeneracion(2026, 1)).toEqual([]);
    expect(mesesGeneracion(2026, 2)).toEqual([]);
  });

  it('genera desde marzo hasta el mes actual', () => {
    expect(mesesGeneracion(2026, 5)).toEqual([
      { anio: 2026, mes: 3 }, { anio: 2026, mes: 4 }, { anio: 2026, mes: 5 },
    ]);
  });
});

describe('mesesDeuda', () => {
  it('en enero incluye diciembre del año anterior', () => {
    expect(mesesDeuda(2026, 1)).toEqual([
      { anio: 2025, mes: 12 }, { anio: 2026, mes: 1 },
    ]);
  });
});

describe('cuotasFaltantes', () => {
  it('ignora alumnos inactivos, sin curso o sin monto, y respeta las ya generadas', () => {
    const alumno = (id: string, activo: boolean, cursoId: string | null): Alumno => ({
      id, nombre: 'Ana', apellido: 'Pérez', dni: id, telefono: '3431234567',
      esMenor: false, tutorNombre: null, tutorDni: null, tutorTelefono: null,
      cursoId, anioLectivo: 2026, fechaInscripcion: '2026-03-01', activo,
      eliminado: false, anioActivacion: null, mesActivacion: null, observaciones: null,
    });
    const pagos: Pago[] = [{
      alumnoId: 'a1', fecha: '2026-03-01', mesCuota: 3, anioCuota: 2026,
      conceptoId: 'cuota', monto: 100, estado: 'pendiente', esGenerada: true,
    }];

    expect(cuotasFaltantes(
      [alumno('a1', true, 'c1'), alumno('a2', false, 'c1'), alumno('a3', true, null), alumno('a4', true, 'c2')],
      pagos,
      [{ anio: 2026, mes: 3 }, { anio: 2026, mes: 4 }],
      { c1: 100 },
    )).toEqual([
      { alumnoId: 'a1', anioCuota: 2026, mesCuota: 4, monto: 100, fecha: '2026-04-01' },
    ]);
  });

  it('no genera cuotas anteriores al mes de activación', () => {
    const reactivado: Alumno = {
      id: 'a1', nombre: 'Ana', apellido: 'Pérez', dni: '30123456', telefono: '3431234567',
      esMenor: false, tutorNombre: null, tutorDni: null, tutorTelefono: null,
      cursoId: 'c1', anioLectivo: 2026, fechaInscripcion: '2026-03-01', activo: true,
      eliminado: false, anioActivacion: 2026, mesActivacion: 11, observaciones: null,
    };
    const meses = Array.from({ length: 9 }, (_, indice) => ({ anio: 2026, mes: indice + 3 }));

    expect(cuotasFaltantes([reactivado], [], meses, { c1: 100 })).toEqual([
      { alumnoId: 'a1', anioCuota: 2026, mesCuota: 11, monto: 100, fecha: '2026-11-01' },
    ]);
  });
});

describe('alumnosConDeudaCuotas', () => {
  it('agrupa solo cuotas generadas pendientes del mes anterior y actual', () => {
    const alumno: AlumnoConCurso = {
      id: 'a1', nombre: 'Ana', apellido: 'Pérez', dni: '30123456', telefono: '3431234567',
      esMenor: false, tutorNombre: null, tutorDni: null, tutorTelefono: null,
      cursoId: 'c1', anioLectivo: 2026, fechaInscripcion: '2026-03-01', activo: true,
      eliminado: false, anioActivacion: null, mesActivacion: null, observaciones: null,
      cursoNombre: 'Kids 1',
    };
    const pagos: Pago[] = [
      { alumnoId: 'a1', fecha: '2026-10-01', mesCuota: 10, anioCuota: 2026, conceptoId: 'cuota', monto: 100, estado: 'pendiente', esGenerada: true },
      { alumnoId: 'a1', fecha: '2026-11-01', mesCuota: 11, anioCuota: 2026, conceptoId: 'cuota', monto: 100, estado: 'pagado', esGenerada: true },
      { alumnoId: 'a1', fecha: '2026-09-01', mesCuota: 9, anioCuota: 2026, conceptoId: 'cuota', monto: 100, estado: 'pendiente', esGenerada: true },
      { alumnoId: 'a1', fecha: '2026-11-02', mesCuota: 11, anioCuota: 2026, conceptoId: 'manual', monto: 50, estado: 'pendiente', esGenerada: false },
    ];

    expect(alumnosConDeudaCuotas(pagos, [alumno], 'cuota', 2026, 11)).toEqual([{
      alumnoId: 'a1', nombreCompleto: 'Ana Pérez', cursoNombre: 'Kids 1',
      cuotas: [{ anio: 2026, mes: 10, monto: 100 }], total: 100,
    }]);
  });

  it('mantiene la deuda de inactivos y excluye a los eliminados', () => {
    const alumno = (id: string, apellido: string, activo: boolean, eliminado: boolean): AlumnoConCurso => ({
      id, nombre: 'Ana', apellido, dni: id, telefono: '3431234567',
      esMenor: false, tutorNombre: null, tutorDni: null, tutorTelefono: null,
      cursoId: 'c1', anioLectivo: 2026, fechaInscripcion: '2026-03-01', activo,
      eliminado, anioActivacion: null, mesActivacion: null, observaciones: null,
      cursoNombre: 'Kids 1',
    });
    const pagos: Pago[] = [
      { alumnoId: 'a1', fecha: '2026-11-01', mesCuota: 11, anioCuota: 2026, conceptoId: 'cuota', monto: 100, estado: 'pendiente', esGenerada: true },
      { alumnoId: 'a2', fecha: '2026-11-01', mesCuota: 11, anioCuota: 2026, conceptoId: 'cuota', monto: 200, estado: 'pendiente', esGenerada: true },
    ];

    expect(alumnosConDeudaCuotas(pagos, [alumno('a1', 'Pérez', false, false), alumno('a2', 'Gómez', false, true)], 'cuota', 2026, 11)).toEqual([{
      alumnoId: 'a1', nombreCompleto: 'Ana Pérez', cursoNombre: 'Kids 1',
      cuotas: [{ anio: 2026, mes: 11, monto: 100 }], total: 100,
    }]);
  });
});

it('cuotasFaltantes no se duplica si se llama dos veces con las cuotas ya insertadas', () => {
  const alumno: Alumno = {
    id: 'a1', nombre: 'Ana', apellido: 'Pérez', dni: '30123456', telefono: '3431234567',
    esMenor: false, tutorNombre: null, tutorDni: null, tutorTelefono: null,
    cursoId: 'c1', anioLectivo: 2026, fechaInscripcion: '2026-03-01', activo: true,
    eliminado: false, anioActivacion: null, mesActivacion: null, observaciones: null,
  };
  const meses = [{ anio: 2026, mes: 3 }];
  const primeras = cuotasFaltantes([alumno], [], meses, { c1: 100 });
  const yaGeneradas: Pago[] = primeras.map((cuota) => ({
    alumnoId: cuota.alumnoId, fecha: cuota.fecha, mesCuota: cuota.mesCuota,
    anioCuota: cuota.anioCuota, conceptoId: 'cuota', monto: cuota.monto,
    estado: 'pendiente', esGenerada: true,
  }));

  expect(cuotasFaltantes([alumno], yaGeneradas, meses, { c1: 100 })).toEqual([]);
});

describe('montoBaseDeCuota', () => {
  const cuota = (monto: number, montoBase?: number | null): Pago => ({
    id: 'p1', alumnoId: 'a1', fecha: '2026-05-01', mesCuota: 5, anioCuota: 2026,
    conceptoId: 'cuota', monto, montoBase, estado: 'pendiente', esGenerada: true,
  });

  it('respeta el precio guardado en una cuota anterior al cambio', () => {
    expect(montoBaseDeCuota(cuota(100, 100), 200)).toBe(100);
  });

  it('usa el monto histórico cuando la cuota no tiene monto base', () => {
    expect(montoBaseDeCuota(cuota(100), 200)).toBe(100);
  });

  it('usa el precio actual cuando no hay cuota generada', () => {
    expect(montoBaseDeCuota(undefined, 200)).toBe(200);
  });
});

describe('cuotasParaReprecificar', () => {
  const alumno = (id: string, cursoId: string, activo = true): Alumno => ({
    id, nombre: 'Ana', apellido: 'Pérez', dni: id, telefono: '3431234567',
    esMenor: false, tutorNombre: null, tutorDni: null, tutorTelefono: null,
    cursoId, anioLectivo: 2026, fechaInscripcion: '2026-03-01', activo,
    eliminado: false, anioActivacion: null, mesActivacion: null, observaciones: null,
  });
  const pago = (
    id: string, alumnoId: string, anioCuota: number, mesCuota: number,
    estado: Pago['estado'] = 'pendiente', esGenerada = true, conceptoId = 'cuota',
  ): Pago => ({
    id, alumnoId, fecha: `${anioCuota}-${String(mesCuota).padStart(2, '0')}-01`,
    mesCuota, anioCuota, conceptoId, monto: 100, estado, esGenerada,
  });

  it('selecciona solo pendientes generadas del curso desde el mes actual', () => {
    const pagos = [
      pago('anterior', 'a1', 2026, 5),
      pago('actual', 'a1', 2026, 11),
      pago('futura', 'a1', 2026, 12),
      pago('pagada', 'a1', 2026, 11, 'pagado'),
      pago('manual', 'a1', 2026, 11, 'pendiente', false),
      pago('otroCurso', 'a2', 2026, 11),
      pago('otroConcepto', 'a1', 2026, 11, 'pendiente', true, 'inscripcion'),
    ];

    expect(cuotasParaReprecificar(
      pagos,
      [alumno('a1', 'c1'), alumno('a2', 'c2'), alumno('a3', 'c1', false)],
      'c1',
      'cuota',
      2026,
      11,
    )).toEqual(['actual', 'futura']);
  });
});
