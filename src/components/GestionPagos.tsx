'use client';

import { useState } from 'react';
import { ingresosDelMes } from '@/domain/calculos';
import type { Pago } from '@/domain/tipos';
import { FormularioPago } from './FormularioPago';
import { ListaPagos } from './ListaPagos';

interface Props {
  alumnos: Array<{ id: string; nombreCompleto: string }>;
  conceptos: Array<{ id: string; nombre: string }>;
  pagos: Pago[];
  alumnoIdFijo?: string;
  mostrarTotal?: boolean;
}

const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

export function GestionPagos({ alumnos, conceptos, pagos, alumnoIdFijo, mostrarTotal = true }: Props) {
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [anio, setAnio] = useState(new Date().getFullYear());
  const [mes, setMes] = useState(new Date().getMonth() + 1);

  const visibles = alumnoIdFijo ? pagos.filter((pago) => pago.alumnoId === alumnoIdFijo) : pagos;
  const total = mostrarTotal ? ingresosDelMes(visibles, anio, mes) : null;
  const filtrados = visibles.filter((pago) => pago.fecha.startsWith(`${anio}-${String(mes).padStart(2, '0')}`));

  return (
    <>
      <p><button type="button" onClick={() => setMostrarFormulario((valor) => !valor)}>Registrar pago</button></p>
      {mostrarFormulario && (
        <FormularioPago alumnos={alumnos} conceptos={conceptos} pagos={visibles} alumnoIdFijo={alumnoIdFijo} />
      )}

      {mostrarTotal && (
        <section className="tarjeta">
          <h2>Ingresos del mes</h2>
          <p><strong>$ {total?.toFixed(2).replace(/\.00$/, '') ?? '0'}</strong></p>
          <div className="campo">
            <label htmlFor="mesFiltro">Mes</label>
            <select id="mesFiltro" value={mes} onChange={(evento) => setMes(Number(evento.target.value))}>
              {meses.map((nombre, indice) => <option key={nombre} value={indice + 1}>{nombre}</option>)}
            </select>
          </div>
          <div className="campo">
            <label htmlFor="anioFiltro">Año</label>
            <input id="anioFiltro" type="number" value={anio} onChange={(evento) => setAnio(Number(evento.target.value))} />
          </div>
        </section>
      )}

      <section className="tarjeta">
        <h2>Registro de pagos</h2>
        <ListaPagos pagos={filtrados} conceptos={conceptos} alumnos={alumnoIdFijo ? [] : alumnos} />
      </section>
    </>
  );
}
