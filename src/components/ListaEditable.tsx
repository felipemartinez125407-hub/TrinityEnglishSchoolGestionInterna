'use client';

import { useActionState } from 'react';
import { guardarItemListaAction, inactivarItemListaAction } from '@/app/actions';
import { estadoAccionInicial } from '@/domain/estado-accion';
import type { ItemLista, TipoLista } from '@/domain/tipos';
import { BotonAnular } from './BotonAnular';

interface Props {
  tipo: TipoLista;
  titulo: string;
  items: ItemLista[];
  conCategoria?: boolean;
  conMontoCuota?: boolean;
}

export function ListaEditable({ tipo, titulo, items, conCategoria = false, conMontoCuota = false }: Props) {
  const [estado, action, pendiente] = useActionState(guardarItemListaAction, estadoAccionInicial);

  return (
    <section className="tarjeta">
      <h2>{titulo}</h2>

      <form action={action} className="fila">
        <input type="hidden" name="tipo" value={tipo} />
        <div className="campo">
          <label htmlFor={`nombre-${tipo}`}>Nombre</label>
          <input id={`nombre-${tipo}`} name="nombre" type="text" defaultValue="" />
        </div>
        {conCategoria && (
          <div className="campo">
            <label htmlFor={`categoria-${tipo}`}>Categoría</label>
            <select id={`categoria-${tipo}`} name="categoria" defaultValue="parcial">
              <option value="parcial">Parcial</option>
              <option value="final">Final</option>
            </select>
          </div>
        )}
        {conMontoCuota && (
          <div className="campo">
            <label htmlFor={`monto-nuevo-${tipo}`}>Cuota mensual</label>
            <input id={`monto-nuevo-${tipo}`} name="montoCuota" type="number" min="0.01" step="0.01" required />
          </div>
        )}
        <button type="submit" disabled={pendiente}>Agregar</button>
      </form>

      {estado.mensaje && <p className={estado.ok ? 'mensaje' : 'mensaje error'}>{estado.mensaje}</p>}
      {estado.errores.nombre && <span className="error">{estado.errores.nombre}</span>}

      <table className="tabla">
        <thead>
          <tr><th>Nombre</th>{conCategoria && <th>Categoría</th>}{conMontoCuota && <th>Cuota mensual</th>}<th>Estado</th><th>Acciones</th></tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>{item.nombre}</td>
              {conCategoria && <td>{item.categoria}</td>}
              {conMontoCuota && (
                <td>
                  <form action={action} className="fila">
                    <input type="hidden" name="tipo" value={tipo} />
                    <input type="hidden" name="nombre" value={item.nombre} />
                    <input type="hidden" name="id" value={item.id} />
                    <div className="campo">
                      <label htmlFor={`monto-${item.id}`}>Cuota mensual de {item.nombre}</label>
                      <input id={`monto-${item.id}`} name="montoCuota" type="number" min="0.01" step="0.01" required defaultValue={item.montoCuota ?? ''} />
                    </div>
                    <button type="submit" disabled={pendiente}>Guardar {item.nombre}</button>
                  </form>
                </td>
              )}
              <td>{item.activo ? 'activo' : 'inactivo'}</td>
              <td>
                {item.activo && (
                  <BotonAnular
                    id={item.id}
                    texto="Inactivar"
                    accion={(id) => inactivarItemListaAction(tipo, id)}
                  />
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
