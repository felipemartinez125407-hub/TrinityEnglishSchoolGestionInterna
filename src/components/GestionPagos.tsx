'use client';

import { useState } from 'react';
import { ingresosDelMes } from '@/domain/calculos';
import type { AlumnoParaPago, Pago } from '@/domain/tipos';
import { FormularioPago } from './FormularioPago';
import { ListaPagos } from './ListaPagos';

interface Props {
  alumnos: AlumnoParaPago[];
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
  const [categoriaId, setCategoriaId] = useState('');
  const cerrarFormulario = () => setMostrarFormulario(false);

  const visibles = alumnoIdFijo ? pagos.filter((pago) => pago.alumnoId === alumnoIdFijo) : pagos;
  const porMes = visibles.filter((pago) => pago.fecha.startsWith(`${anio}-${String(mes).padStart(2, '0')}`));
  const filtrados = porMes.filter((pago) => categoriaId === '' || pago.conceptoId === categoriaId);
  const total = mostrarTotal ? ingresosDelMes(filtrados, anio, mes) : null;

  return (
    <>
      <p><button type="button" onClick={() => setMostrarFormulario((valor) => !valor)}>Registrar pago</button></p>
      {mostrarFormulario && (
        <FormularioPago alumnos={alumnos} conceptos={conceptos} pagos={visibles} alumnoIdFijo={alumnoIdFijo} onGuardado={cerrarFormulario} />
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
          <div className="campo">
            <label htmlFor="categoriaIngresoFiltro">Filtrar por categoría</label>
            <select id="categoriaIngresoFiltro" value={categoriaId} onChange={(evento) => setCategoriaId(evento.target.value)}>
              <option value="">Todas</option>
              {conceptos.map((concepto) => <option key={concepto.id} value={concepto.id}>{concepto.nombre}</option>)}
            </select>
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
