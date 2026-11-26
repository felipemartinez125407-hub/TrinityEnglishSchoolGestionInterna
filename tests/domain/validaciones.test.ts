import { describe, expect, it } from 'vitest';
import { validarAlumno, type AlumnoForm } from '@/domain/validaciones';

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
