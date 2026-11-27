'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { AlumnoConCurso } from '@/domain/tipos';
import { BotonActivarAlumno, BotonEliminarAlumno, BotonInactivar } from './BotonInactivar';

export function ListaAlumnos({ alumnos }: { alumnos: AlumnoConCurso[] }) {
  const [busqueda, setBusqueda] = useState('');
  const [curso, setCurso] = useState('');
  const cursos = [...new Set(alumnos.map((alumno) => alumno.cursoNombre ?? 'Sin curso'))].sort((a, b) => a.localeCompare(b, 'es'));
  const filtrados = alumnos.filter((alumno) =>
    `${alumno.nombre} ${alumno.apellido}`.toLocaleLowerCase('es').includes(busqueda.toLocaleLowerCase('es'))
    && (curso === '' || (alumno.cursoNombre ?? 'Sin curso') === curso),
  );

  return (
    <>
      <div className="fila">
        <div className="campo">
          <label htmlFor="buscarAlumno">Buscar alumno</label>
          <input id="buscarAlumno" value={busqueda} onChange={(evento) => setBusqueda(evento.target.value)} placeholder="Nombre o apellido" />
        </div>
        <div className="campo">
          <label htmlFor="filtrarCurso">Curso</label>
          <select id="filtrarCurso" value={curso} onChange={(evento) => setCurso(evento.target.value)}>
            <option value="">Todos</option>
            {cursos.map((nombre) => <option key={nombre} value={nombre}>{nombre}</option>)}
          </select>
        </div>
      </div>

      {filtrados.length === 0 ? <p className="suave">Sin registros</p> : (
        <table className="tabla">
          <thead>
            <tr><th>Alumno</th><th>Curso</th><th>DNI</th><th>Estado</th><th>Acciones</th></tr>
          </thead>
          <tbody>
            {filtrados.map((alumno) => (
              <tr key={alumno.id}>
                <td><Link href={`/alumnos/${alumno.id}`}>{alumno.nombre} {alumno.apellido}</Link></td>
                <td>{alumno.cursoNombre ?? '—'}</td>
                <td>{alumno.dni}</td>
                <td>{alumno.activo ? 'Activo' : 'Inactivo'}</td>
                <td>
                  {alumno.activo ? (
                    <BotonInactivar id={alumno.id} nombre={`${alumno.nombre} ${alumno.apellido}`} />
                  ) : (
                    <>
                      <BotonActivarAlumno id={alumno.id} />
                      <BotonEliminarAlumno id={alumno.id} />
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
