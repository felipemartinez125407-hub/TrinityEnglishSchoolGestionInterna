'use client';

import { anularGastoAction } from '@/app/actions';
import type { Gasto } from '@/domain/tipos';
import { BotonAnular } from './BotonAnular';

interface Props {
  gastos: Gasto[];
  categorias: Array<{ id: string; nombre: string }>;
}

function fechaVisible(fecha: string): string {
  const [anio, mes, dia] = fecha.split('-');
  return `${dia}/${mes}/${anio}`;
}

export function ListaGastos({ gastos, categorias }: Props) {
  if (gastos.length === 0) return <p className="suave">Sin registros</p>;

  return (
    <table className="tabla">
      <thead>
        <tr><th>Fecha</th><th>Concepto</th><th>Categoría</th><th>Monto</th><th>Nota</th><th>Acciones</th></tr>
      </thead>
      <tbody>
        {gastos.map((gasto) => (
          <tr key={gasto.id}>
            <td>{fechaVisible(gasto.fecha)}</td>
            <td>{gasto.concepto}</td>
            <td>{categorias.find((categoria) => categoria.id === gasto.categoriaId)?.nombre ?? '—'}</td>
            <td>$ {gasto.monto.toFixed(2).replace(/\.00$/, '')}</td>
            <td>{gasto.nota ?? '—'}</td>
            <td>
              {!gasto.anulado && (
                <BotonAnular id={gasto.id ?? ''} texto="Anular gasto" accion={anularGastoAction} />
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
