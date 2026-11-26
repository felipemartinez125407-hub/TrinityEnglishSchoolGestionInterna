'use client';

import { useActionState } from 'react';
import { guardarUmbralAction } from '@/app/actions';
import { estadoAccionInicial } from '@/domain/estado-accion';
import type { ItemLista, TipoLista } from '@/domain/tipos';
import { ListaEditable } from './ListaEditable';

interface Props {
  umbral: number;
  listas: Record<TipoLista, ItemLista[]>;
}

export function GestionConfiguracion({ umbral, listas }: Props) {
  const [estado, action, pendiente] = useActionState(guardarUmbralAction, estadoAccionInicial);

  return (
    <>
      <section className="tarjeta">
        <h2>Notas bajas</h2>
        <form action={action} className="fila">
          <div className="campo">
            <label htmlFor="umbral">Avisar cuando el promedio sea menor o igual a</label>
            <input id="umbral" name="umbral" type="number" min="1" max="10" defaultValue={umbral} />
          </div>
          <button type="submit" disabled={pendiente}>Guardar umbral</button>
        </form>
        {estado.mensaje && <p className={estado.ok ? 'mensaje' : 'mensaje error'}>{estado.mensaje}</p>}
      </section>

      <ListaEditable tipo="cursos" titulo="Cursos" items={listas.cursos} conMontoCuota />
      <ListaEditable tipo="conceptosPago" titulo="Conceptos de pago" items={listas.conceptosPago} />
      <ListaEditable tipo="categoriasGasto" titulo="Categorías de gasto" items={listas.categoriasGasto} />
      <ListaEditable tipo="tiposExamen" titulo="Tipos de examen" items={listas.tiposExamen} conCategoria />

      <section className="tarjeta">
        <h2>Respaldo</h2>
        <p>Descargá una copia de todos los datos.</p>
        <a href="/api/respaldo" download>Descargar respaldo</a>
      </section>
    </>
  );
}
