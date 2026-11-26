'use client';

import { anularNotaAction } from '@/app/actions';
import type { Nota } from '@/domain/tipos';
import { BotonAnular } from './BotonAnular';

interface Props {
  notas: Nota[];
  tipos: Array<{ id: string; nombre: string }>;
}

function fechaVisible(fecha: string): string {
  const [anio, mes, dia] = fecha.split('-');
  return `${dia}/${mes}/${anio}`;
}

export function ListaNotas({ notas, tipos }: Props) {
  if (notas.length === 0) return <p className="suave">Sin registros</p>;

  return (
    <table className="tabla">
      <thead>
        <tr><th>Examen</th><th>Fecha</th><th>Nota</th><th>Acciones</th></tr>
      </thead>
      <tbody>
        {notas.map((nota) => (
          <tr key={nota.id}>
            <td>{tipos.find((tipo) => tipo.id === nota.tipoId)?.nombre ?? '—'}</td>
            <td>{fechaVisible(nota.fecha)}</td>
            <td>{nota.pendiente ? 'pendiente' : nota.nota ?? '—'}</td>
            <td>
              {!nota.pendiente && (
                <BotonAnular
                  id={nota.id ?? ''}
                  texto="Anular nota"
                  accion={(id) => anularNotaAction(id, nota.alumnoId)}
                />
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
