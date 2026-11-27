'use client';

import { useState, useTransition } from 'react';
import { activarAlumnoAction, eliminarAlumnoAction, inactivarAlumnoAction } from '@/app/actions';

interface Props {
  id: string;
  nombre: string;
}

interface PropsAccion {
  id: string;
  texto: string;
  accion: (id: string) => Promise<void>;
}

function BotonConConfirmacion({ id, texto, accion }: PropsAccion) {
  const [confirmando, setConfirmando] = useState(false);
  const [pendiente, startTransition] = useTransition();

  if (!confirmando) {
    return (
      <button type="button" className="secundario" onClick={() => setConfirmando(true)}>
        {texto}
      </button>
    );
  }

  return (
    <span>
      <button
        type="button"
        className="peligro"
        disabled={pendiente}
        onClick={() => startTransition(async () => {
          await accion(id);
          setConfirmando(false);
        })}
      >
        Confirmar
      </button>
      <button type="button" className="secundario" onClick={() => setConfirmando(false)}>Cancelar</button>
    </span>
  );
}

export function BotonInactivar({ id, nombre }: Props) {
  return (
    <BotonConConfirmacion
      id={id}
      texto={`Inactivar ${nombre}`}
      accion={inactivarAlumnoAction}
    />
  );
}

export function BotonActivarAlumno({ id }: { id: string }) {
  const [pendiente, startTransition] = useTransition();

  return (
    <button
      type="button"
      className="secundario"
      disabled={pendiente}
      onClick={() => startTransition(async () => { await activarAlumnoAction(id); })}
    >
      Activar nuevamente
    </button>
  );
}

export function BotonEliminarAlumno({ id }: { id: string }) {
  return <BotonConConfirmacion id={id} texto="Eliminar" accion={eliminarAlumnoAction} />;
}
