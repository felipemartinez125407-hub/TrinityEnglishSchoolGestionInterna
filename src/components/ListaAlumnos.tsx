'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { AlumnoConCurso } from '@/domain/tipos';
import { BotonInactivar } from './BotonInactivar';

export function ListaAlumnos({ alumnos }: { alumnos: AlumnoConCurso[] }) {
  const [busqueda, setBusqueda] = useState('');
  const filtrados = alumnos.filter((alumno) =>
    `${alumno.nombre} ${alumno.apellido}`.toLocaleLowerCase('es').includes(busqueda.toLocaleLowerCase('es')),
  );

  return (
    <>
      <div className="campo">
        <label htmlFor="buscarAlumno">Buscar alumno</label>
        <input id="buscarAlumno" value={busqueda} onChange={(evento) => setBusqueda(evento.target.value)} placeholder="Nombre o apellido" />
      </div>

      {filtrados.length === 0 ? <p className="suave">Sin registros</p> : (
        <table className="tabla">
          <thead>
            <tr><th>Alumno</th><th>Curso</th><th>DNI</th><th>Acciones</th></tr>
          </thead>
          <tbody>
            {filtrados.map((alumno) => (
              <tr key={alumno.id}>
                <td><Link href={`/alumnos/${alumno.id}`}>{alumno.nombre} {alumno.apellido}</Link></td>
                <td>{alumno.cursoNombre ?? '—'}</td>
                <td>{alumno.dni}</td>
                <td><BotonInactivar id={alumno.id} nombre={`${alumno.nombre} ${alumno.apellido}`} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
