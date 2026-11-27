'use client';

import { anularPagoAction } from '@/app/actions';
import type { EstadoPago, Pago } from '@/domain/tipos';
import { BotonAnular } from './BotonAnular';

const estadosVisibles: Record<EstadoPago, string> = {
  pagado: 'Pagado',
  pendiente: 'Pendiente',
  anulado: 'Anulado',
  cancelada: 'Cancelada',
};

interface Props {
  pagos: Pago[];
  conceptos: Array<{ id: string; nombre: string }>;
  alumnos?: Array<{ id: string; nombreCompleto: string }>;
}

function fechaVisible(fecha: string): string {
  const [anio, mes, dia] = fecha.split('-');
  return `${dia}/${mes}/${anio}`;
}

export function ListaPagos({ pagos, conceptos, alumnos = [] }: Props) {
  if (pagos.length === 0) return <p className="suave">Sin registros</p>;

  return (
    <table className="tabla">
      <thead>
        <tr><th>Fecha</th>{alumnos.length > 0 && <th>Alumno</th>}<th>Concepto</th><th>Monto</th><th>Descuento</th><th>Estado</th><th>Acciones</th></tr>
      </thead>
      <tbody>
        {pagos.map((pago) => (
          <tr key={pago.id}>
            <td>{fechaVisible(pago.fecha)}</td>
            {alumnos.length > 0 && <td>{alumnos.find((alumno) => alumno.id === pago.alumnoId)?.nombreCompleto ?? '—'}</td>}
            <td>{conceptos.find((concepto) => concepto.id === pago.conceptoId)?.nombre ?? '—'}</td>
            <td>$ {pago.monto.toFixed(2).replace(/\.00$/, '')}</td>
            <td>{pago.descuentoPorcentaje ? `Familiar ${pago.descuentoPorcentaje}%` : '—'}</td>
            <td>{estadosVisibles[pago.estado] ?? pago.estado}</td>
            <td>
              {pago.estado !== 'anulado' && !pago.esGenerada && (
                <BotonAnular
                  id={pago.id ?? ''}
                  texto="Anular pago"
                  accion={(id) => anularPagoAction(id, pago.alumnoId)}
                />
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
