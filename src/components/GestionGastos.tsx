'use client';

import { useState } from 'react';
import { gastosDelMes } from '@/domain/calculos';
import type { Gasto } from '@/domain/tipos';
import { FormularioGasto } from './FormularioGasto';
import { ListaGastos } from './ListaGastos';

interface Props {
  gastos: Gasto[];
  categorias: Array<{ id: string; nombre: string }>;
}

const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

export function GestionGastos({ gastos, categorias }: Props) {
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [anio, setAnio] = useState(new Date().getFullYear());
  const [mes, setMes] = useState(new Date().getMonth() + 1);
  const total = gastosDelMes(gastos, anio, mes);

  return (
    <>
      <p><button type="button" onClick={() => setMostrarFormulario((valor) => !valor)}>Registrar gasto</button></p>
      {mostrarFormulario && <FormularioGasto categorias={categorias} />}

      <section className="tarjeta">
        <h2>Gastos del mes</h2>
        <p><strong>$ {total.toFixed(2).replace(/\.00$/, '')}</strong></p>
        <div className="campo">
          <label htmlFor="mesGastoFiltro">Mes</label>
          <select id="mesGastoFiltro" value={mes} onChange={(evento) => setMes(Number(evento.target.value))}>
            {meses.map((nombre, indice) => <option key={nombre} value={indice + 1}>{nombre}</option>)}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="anioGastoFiltro">Año</label>
          <input id="anioGastoFiltro" type="number" value={anio} onChange={(evento) => setAnio(Number(evento.target.value))} />
        </div>
      </section>

      <section className="tarjeta">
        <h2>Registro de gastos</h2>
        <ListaGastos gastos={gastos} categorias={categorias} />
      </section>
    </>
  );
}
