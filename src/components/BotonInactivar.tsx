'use client';

import { useState, useTransition } from 'react';
import { inactivarAlumnoAction } from '@/app/actions';

interface Props {
  id: string;
  nombre: string;
}

export function BotonInactivar({ id, nombre }: Props) {
  const [confirmando, setConfirmando] = useState(false);
  const [pendiente, startTransition] = useTransition();

  if (!confirmando) {
    return (
      <button type="button" className="secundario" onClick={() => setConfirmando(true)}>
        Inactivar {nombre}
      </button>
    );
  }

  return (
    <span>
      <button
        type="button"
        className="peligro"
        disabled={pendiente}
        onClick={() => startTransition(async () => { await inactivarAlumnoAction(id); })}
      >
        Confirmar
      </button>
      <button type="button" className="secundario" onClick={() => setConfirmando(false)}>Cancelar</button>
    </span>
  );
}
