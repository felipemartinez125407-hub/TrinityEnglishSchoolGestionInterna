'use client';

import { useState, useTransition } from 'react';

interface Props {
  id: string;
  texto: string;
  accion: (id: string) => Promise<void>;
}

export function BotonAnular({ id, texto, accion }: Props) {
  const [confirmando, setConfirmando] = useState(false);
  const [pendiente, startTransition] = useTransition();

  if (!confirmando) {
    return <button type="button" className="secundario" onClick={() => setConfirmando(true)}>{texto}</button>;
  }

  return (
    <span>
      <button
        type="button"
        className="peligro"
        disabled={pendiente}
        onClick={() => startTransition(async () => { await accion(id); })}
      >
        Confirmar
      </button>
      <button type="button" className="secundario" onClick={() => setConfirmando(false)}>Cancelar</button>
    </span>
  );
}
