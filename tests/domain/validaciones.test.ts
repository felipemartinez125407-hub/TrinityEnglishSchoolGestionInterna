import { describe, expect, it } from 'vitest';
import { validarAlumno, validarCurso, validarCuotasRepetidas, validarGasto, validarItemLista, validarMontoCuota, validarNota, validarPago, type AlumnoForm, type GastoForm, type NotaForm, type PagoForm } from '@/domain/validaciones';

function base(cambios: Partial<AlumnoForm> = {}): AlumnoForm {
  return {
    nombre: 'Ana',
    apellido: 'Pérez',
    dni: '30123456',
    telefono: '3431234567',
    esMenor: false,
    tutorNombre: '',
    tutorDni: '',
    tutorTelefono: '',
    cursoId: 'curso-1',
    anioLectivo: 2026,
    fechaInscripcion: '2026-03-01',
    observaciones: '',
    ...cambios,
  };
}

describe('validarAlumno', () => {
  it('rechaza DNI vacío', () => expect(validarAlumno(base({ dni: '' })).dni).toBeDefined());
  it('rechaza DNI con letras', () => expect(validarAlumno(base({ dni: '30abc' })).dni).toBeDefined());
  it('rechaza menor sin tutor', () => {
    const errores = validarAlumno(base({ esMenor: true, tutorNombre: '', tutorDni: '', tutorTelefono: '' }));
    expect(errores.tutorNombre).toBeDefined();
    expect(errores.tutorDni).toBeDefined();
    expect(errores.tutorTelefono).toBeDefined();
  });
  it('acepta adulto con datos mínimos', () => expect(validarAlumno(base({ esMenor: false }))).toEqual({}));
});

function pagoBase(cambios: Partial<PagoForm> = {}): PagoForm {
  return {
    alumnoId: 'a1',
    fecha: '2026-05-02',
    mesCuota: 5,
    anioCuota: 2026,
    conceptoId: 'cuota',
    monto: 100,
    estado: 'pagado',
    ...cambios,
  };
}

describe('validarPago', () => {
  it('rechaza monto 0', () => expect(validarPago(pagoBase({ monto: 0 })).monto).toBeDefined());
  it('rechaza monto negativo', () => expect(validarPago(pagoBase({ monto: -1 })).monto).toBeDefined());
  it('exige mes y año solo para el concepto Cuota', () => {
    expect(validarPago(pagoBase({ conceptoId: 'cuota', mesCuota: null, anioCuota: null })).mesCuota).toBeDefined();
    expect(validarPago(pagoBase({ conceptoId: 'examen', mesCuota: null, anioCuota: null }))).toEqual({});
  });
  it('acepta cuota cancelada con monto 0', () => {
    expect(validarPago(pagoBase({ estado: 'cancelada' as PagoForm['estado'], monto: 0 }))).toEqual({});
  });
  it('rechaza cuota cancelada con monto mayor a cero', () => {
    expect(validarPago(pagoBase({ estado: 'cancelada' as PagoForm['estado'], monto: 100 })).monto).toBeDefined();
  });
  it('rechaza cancelar un concepto que no es cuota', () => {
    expect(validarPago(pagoBase({ estado: 'cancelada' as PagoForm['estado'], conceptoId: 'examen', esCuota: false })).estado).toBeDefined();
  });
});

function gastoBase(cambios: Partial<GastoForm> = {}): GastoForm {
  return {
    fecha: '2026-05-02',
    concepto: 'Alquiler',
    monto: 500,
    categoriaId: 'alquiler',
    nota: '',
    ...cambios,
  };
}

describe('validarCurso', () => {
  it('rechaza curso sin precio de cuota', () => {
    expect(validarCurso({ nombre: 'Kids 1', montoCuota: '' }).montoCuota).toBeDefined();
  });

  it('rechaza precio de cuota igual a cero', () => {
    expect(validarCurso({ nombre: 'Kids 1', montoCuota: 0 }).montoCuota).toBeDefined();
  });

  it('acepta precio de cuota positivo', () => {
    expect(validarCurso({ nombre: 'Kids 1', montoCuota: 160 })).toEqual({});
  });
});

describe('validarCuotasRepetidas', () => {
  it('rechaza dos cuotas del mismo alumno y período', () => {
    const errores = validarCuotasRepetidas([
      { alumnoId: 'a1', anioCuota: 2026, mesCuota: 5 },
      { alumnoId: 'a1', anioCuota: 2026, mesCuota: 5 },
    ]);
    expect(errores.cuotas).toBeDefined();
  });

  it('acepta cuotas del mismo período para alumnos distintos', () => {
    expect(validarCuotasRepetidas([
      { alumnoId: 'a1', anioCuota: 2026, mesCuota: 5 },
      { alumnoId: 'a2', anioCuota: 2026, mesCuota: 5 },
    ])).toEqual({});
  });
});

describe('validarGasto', () => {
  it('rechaza concepto vacío', () => expect(validarGasto(gastoBase({ concepto: '' })).concepto).toBeDefined());
  it('rechaza monto negativo', () => expect(validarGasto(gastoBase({ monto: -5 })).monto).toBeDefined());
});

function notaBase(cambios: Partial<NotaForm> = {}): NotaForm {
  return {
    alumnoId: 'alumno-1',
    anioLectivo: 2026,
    tipoId: 'parcial-1',
    fecha: '2026-05-02',
    nota: 8,
    pendiente: false,
    ...cambios,
  };
}

describe('validarNota', () => {
  it('rechaza nota fuera de rango', () => expect(validarNota(notaBase({ nota: 11 })).nota).toBeDefined());
  it('exige nota si no está pendiente', () => expect(validarNota(notaBase({ nota: null })).nota).toBeDefined());
  it('acepta pendiente sin nota', () => expect(validarNota(notaBase({ nota: null, pendiente: true }))).toEqual({}));
});

describe('validarItemLista', () => {
  it('rechaza nombre vacío', () => expect(validarItemLista({ nombre: '  ' }).nombre).toBeDefined());
  it('exige categoría válida en tipos de examen', () => expect(validarItemLista({ nombre: 'Examen', categoria: 'otra' }).categoria).toBeDefined());
  it('acepta categoría parcial', () => expect(validarItemLista({ nombre: 'Parcial 4', categoria: 'parcial' })).toEqual({}));
});

describe('validarMontoCuota', () => {
  it('valida el monto de cuota por curso', () => {
    expect(validarMontoCuota('')).toEqual({});
    expect(validarMontoCuota('123.50')).toEqual({});
    expect(validarMontoCuota('0')).toEqual({});
    expect(validarMontoCuota('-1')).toEqual({ montoCuota: 'Ingresá un monto válido.' });
    expect(validarMontoCuota('abc')).toEqual({ montoCuota: 'Ingresá un monto válido.' });
  });
});
