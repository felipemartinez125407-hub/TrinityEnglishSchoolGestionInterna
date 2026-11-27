'use client';

import { useActionState, useEffect } from 'react';
import { guardarGastoAction } from '@/app/actions';
import { estadoAccionInicial } from '@/domain/estado-accion';

interface Props {
  categorias: Array<{ id: string; nombre: string }>;
  onGuardado?: () => void;
}

export function FormularioGasto({ categorias, onGuardado }: Props) {
  const [estado, action, pendiente] = useActionState(guardarGastoAction, estadoAccionInicial);

  useEffect(() => {
    if (estado.ok) onGuardado?.();
  }, [estado.ok, onGuardado]);

  return (
    <form action={action} className="tarjeta">
      {estado.mensaje && (
        <p className={estado.ok ? 'mensaje' : 'mensaje error'} role="status">{estado.mensaje}</p>
      )}

      <div className="campo">
        <label htmlFor="fechaGasto">Fecha</label>
        <input id="fechaGasto" name="fecha" type="date" defaultValue={new Date().toISOString().slice(0, 10)} />
        {estado.errores.fecha && <span className="error">{estado.errores.fecha}</span>}
      </div>

      <div className="campo">
        <label htmlFor="conceptoGasto">Concepto</label>
        <input id="conceptoGasto" name="concepto" type="text" defaultValue="" />
        {estado.errores.concepto && <span className="error">{estado.errores.concepto}</span>}
      </div>

      <div className="campo">
        <label htmlFor="montoGasto">Monto</label>
        <input id="montoGasto" name="monto" type="number" step="0.01" defaultValue="" />
        {estado.errores.monto && <span className="error">{estado.errores.monto}</span>}
      </div>

      <div className="campo">
        <label htmlFor="categoriaGasto">Categoría</label>
        <select id="categoriaGasto" name="categoriaId" defaultValue="">
          <option value="">Elija una categoría</option>
          {categorias.map((categoria) => (
            <option key={categoria.id} value={categoria.id}>{categoria.nombre}</option>
          ))}
        </select>
        {estado.errores.categoriaId && <span className="error">{estado.errores.categoriaId}</span>}
      </div>

      <div className="campo">
        <label htmlFor="notaGasto">Nota (opcional)</label>
        <textarea id="notaGasto" name="nota" rows={2} />
      </div>

      <button type="submit" disabled={pendiente}>Guardar gasto</button>
    </form>
  );
}
