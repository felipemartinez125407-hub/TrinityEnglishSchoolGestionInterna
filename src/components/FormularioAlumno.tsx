'use client';

import { useActionState, useState } from 'react';
import { estadoAccionInicial } from '@/domain/estado-accion';
import type { AlumnoConCurso } from '@/domain/tipos';
import { guardarAlumnoAction } from '@/app/actions';

interface Props {
  cursos: Array<{ id: string; nombre: string }>;
  alumno?: AlumnoConCurso;
}

export function FormularioAlumno({ cursos, alumno }: Props) {
  const [estado, action, pendiente] = useActionState(guardarAlumnoAction, estadoAccionInicial);
  const [esMenor, setEsMenor] = useState(alumno?.esMenor ?? false);
  const anio = alumno?.anioLectivo ?? new Date().getFullYear();

  return (
    <form action={action} className="tarjeta">
      {alumno && <input type="hidden" name="id" value={alumno.id} />}
      {estado.mensaje && (
        <p className={estado.ok ? 'mensaje' : 'mensaje error'} role="status">{estado.mensaje}</p>
      )}

      <div className="campo">
        <label htmlFor="nombre">Nombre</label>
        <input id="nombre" name="nombre" defaultValue={alumno?.nombre ?? ''} aria-invalid={Boolean(estado.errores.nombre)} />
        {estado.errores.nombre && <span className="error">{estado.errores.nombre}</span>}
      </div>

      <div className="campo">
        <label htmlFor="apellido">Apellido</label>
        <input id="apellido" name="apellido" defaultValue={alumno?.apellido ?? ''} aria-invalid={Boolean(estado.errores.apellido)} />
        {estado.errores.apellido && <span className="error">{estado.errores.apellido}</span>}
      </div>

      <div className="campo">
        <label htmlFor="dni">DNI</label>
        <input id="dni" name="dni" inputMode="numeric" defaultValue={alumno?.dni ?? ''} aria-invalid={Boolean(estado.errores.dni)} />
        {estado.errores.dni && <span className="error">{estado.errores.dni}</span>}
      </div>

      <div className="campo">
        <label htmlFor="telefono">Teléfono</label>
        <input id="telefono" name="telefono" defaultValue={alumno?.telefono ?? ''} aria-invalid={Boolean(estado.errores.telefono)} />
        {estado.errores.telefono && <span className="error">{estado.errores.telefono}</span>}
      </div>

      <div className="campo">
        <label htmlFor="esMenor">Menor de edad</label>
        <input id="esMenor" name="esMenor" type="checkbox" checked={esMenor} onChange={(evento) => setEsMenor(evento.target.checked)} />
      </div>

      {esMenor && (
        <>
          <div className="campo">
            <label htmlFor="tutorNombre">Nombre del tutor</label>
            <input id="tutorNombre" name="tutorNombre" defaultValue={alumno?.tutorNombre ?? ''} aria-invalid={Boolean(estado.errores.tutorNombre)} />
            {estado.errores.tutorNombre && <span className="error">{estado.errores.tutorNombre}</span>}
          </div>
          <div className="campo">
            <label htmlFor="tutorDni">DNI del tutor</label>
            <input id="tutorDni" name="tutorDni" inputMode="numeric" defaultValue={alumno?.tutorDni ?? ''} aria-invalid={Boolean(estado.errores.tutorDni)} />
            {estado.errores.tutorDni && <span className="error">{estado.errores.tutorDni}</span>}
          </div>
          <div className="campo">
            <label htmlFor="tutorTelefono">Teléfono del tutor</label>
            <input id="tutorTelefono" name="tutorTelefono" defaultValue={alumno?.tutorTelefono ?? ''} aria-invalid={Boolean(estado.errores.tutorTelefono)} />
            {estado.errores.tutorTelefono && <span className="error">{estado.errores.tutorTelefono}</span>}
          </div>
        </>
      )}

      <div className="campo">
        <label htmlFor="cursoId">Curso</label>
        <select id="cursoId" name="cursoId" defaultValue={alumno?.cursoId ?? ''} aria-invalid={Boolean(estado.errores.cursoId)}>
          <option value="">Elija un curso</option>
          {cursos.map((curso) => <option key={curso.id} value={curso.id}>{curso.nombre}</option>)}
        </select>
        {estado.errores.cursoId && <span className="error">{estado.errores.cursoId}</span>}
      </div>

      <div className="campo">
        <label htmlFor="anioLectivo">Año lectivo</label>
        <input id="anioLectivo" name="anioLectivo" type="number" defaultValue={anio} />
      </div>

      <div className="campo">
        <label htmlFor="fechaInscripcion">Fecha de inscripción</label>
        <input id="fechaInscripcion" name="fechaInscripcion" type="date" defaultValue={alumno?.fechaInscripcion ?? new Date().toISOString().slice(0, 10)} />
      </div>

      <div className="campo">
        <label htmlFor="observaciones">Observaciones</label>
        <textarea id="observaciones" name="observaciones" rows={3} defaultValue={alumno?.observaciones ?? ''} />
      </div>

      <button type="submit" disabled={pendiente}>Guardar alumno</button>
    </form>
  );
}
