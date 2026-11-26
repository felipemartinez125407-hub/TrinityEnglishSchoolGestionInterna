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
}

export function ListaEditable({ tipo, titulo, items, conCategoria = false }: Props) {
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
        <button type="submit" disabled={pendiente}>Agregar</button>
      </form>

      {estado.mensaje && <p className={estado.ok ? 'mensaje' : 'mensaje error'}>{estado.mensaje}</p>}
      {estado.errores.nombre && <span className="error">{estado.errores.nombre}</span>}

      <table className="tabla">
        <thead>
          <tr><th>Nombre</th>{conCategoria && <th>Categoría</th>}<th>Estado</th><th>Acciones</th></tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>{item.nombre}</td>
              {conCategoria && <td>{item.categoria}</td>}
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
