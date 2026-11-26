'use client';

import { useState } from 'react';
import { promediosPorAlumno } from '@/domain/calculos';
import type { Nota } from '@/domain/tipos';
import { FormularioNota } from './FormularioNota';
import { ListaNotas } from './ListaNotas';

interface Props {
  alumnoId: string;
  anioLectivo: number;
  notas: Nota[];
  tipos: Array<{ id: string; nombre: string; categoria: string }>;
}

function visible(valor: number | null): string {
  return valor === null ? '—' : String(valor);
}

export function GestionNotas({ alumnoId, anioLectivo, notas, tipos }: Props) {
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const promedios = promediosPorAlumno(notas, alumnoId, anioLectivo);

  return (
    <>
      <section className="tarjeta">
        <h3>Promedios</h3>
        <p>Promedio de parciales: {visible(promedios.parciales)}</p>
        <p>Promedio de finales: {visible(promedios.finales)}</p>
      </section>

      <p><button type="button" onClick={() => setMostrarFormulario((valor) => !valor)}>Registrar nota</button></p>
      {mostrarFormulario && (
        <FormularioNota alumnos={[]} tipos={tipos} anioLectivo={anioLectivo} alumnoIdFijo={alumnoId} />
      )}

      <section className="tarjeta">
        <h3>Registro de notas</h3>
        <ListaNotas notas={notas} tipos={tipos} />
      </section>
    </>
  );
}
