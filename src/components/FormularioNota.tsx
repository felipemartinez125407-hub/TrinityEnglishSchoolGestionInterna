'use client';

import { useActionState, useState } from 'react';
import { guardarNotaAction } from '@/app/actions';
import { estadoAccionInicial } from '@/domain/estado-accion';

interface Props {
  alumnos: Array<{ id: string; nombreCompleto: string }>;
  tipos: Array<{ id: string; nombre: string; categoria: string }>;
  anioLectivo: number;
  alumnoIdFijo?: string;
}

export function FormularioNota({ alumnos, tipos, anioLectivo, alumnoIdFijo }: Props) {
  const [estado, action, pendiente] = useActionState(guardarNotaAction, estadoAccionInicial);
  const [esPendiente, setEsPendiente] = useState(false);

  return (
    <form action={action} className="tarjeta">
      {estado.mensaje && (
        <p className={estado.ok ? 'mensaje' : 'mensaje error'} role="status">{estado.mensaje}</p>
      )}

      {!alumnoIdFijo && (
        <div className="campo">
          <label htmlFor="alumnoNota">Alumno</label>
          <select id="alumnoNota" name="alumnoId" defaultValue="">
            <option value="">Elija un alumno</option>
            {alumnos.map((alumno) => <option key={alumno.id} value={alumno.id}>{alumno.nombreCompleto}</option>)}
          </select>
          {estado.errores.alumnoId && <span className="error">{estado.errores.alumnoId}</span>}
        </div>
      )}
      {alumnoIdFijo && <input type="hidden" name="alumnoId" value={alumnoIdFijo} />}
      <input type="hidden" name="anioLectivo" value={anioLectivo} />

      <div className="campo">
        <label htmlFor="tipoExamen">Tipo de examen</label>
        <select id="tipoExamen" name="tipoId" defaultValue="">
          <option value="">Elija un tipo de examen</option>
          {tipos.map((tipo) => <option key={tipo.id} value={tipo.id}>{tipo.nombre}</option>)}
        </select>
        {estado.errores.tipoId && <span className="error">{estado.errores.tipoId}</span>}
      </div>

      <div className="campo">
        <label htmlFor="fechaNota">Fecha</label>
        <input id="fechaNota" name="fecha" type="date" defaultValue={new Date().toISOString().slice(0, 10)} />
        {estado.errores.fecha && <span className="error">{estado.errores.fecha}</span>}
      </div>

      <div className="campo">
        <label htmlFor="notaValor">Nota (1 a 10)</label>
        <input
          id="notaValor"
          name="nota"
          type="number"
          min="1"
          max="10"
          disabled={esPendiente}
          defaultValue=""
        />
        {estado.errores.nota && <span className="error">{estado.errores.nota}</span>}
      </div>

      <div className="campo">
        <label>
          <input
            type="checkbox"
            name="pendiente"
            checked={esPendiente}
            onChange={(evento) => setEsPendiente(evento.target.checked)}
          />
          Pendiente de rendir
        </label>
      </div>

      <button type="submit" disabled={pendiente}>Guardar nota</button>
    </form>
  );
}
