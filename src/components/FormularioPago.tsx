'use client';

import { useActionState, useState } from 'react';
import { guardarPagoAction } from '@/app/actions';
import { esPagoDuplicado } from '@/domain/calculos';
import { estadoAccionInicial } from '@/domain/estado-accion';
import type { Pago } from '@/domain/tipos';
import { AlertaDuplicado } from './AlertaDuplicado';

interface Props {
  alumnos: Array<{ id: string; nombreCompleto: string }>;
  conceptos: Array<{ id: string; nombre: string }>;
  pagos: Pago[];
  alumnoIdFijo?: string;
}

export function FormularioPago({ alumnos, conceptos, pagos, alumnoIdFijo }: Props) {
  const [estado, action, pendiente] = useActionState(guardarPagoAction, estadoAccionInicial);
  const [alumnoId, setAlumnoId] = useState(alumnoIdFijo ?? '');
  const [conceptoId, setConceptoId] = useState('');
  const [esCuota, setEsCuota] = useState(false);
  const [mesCuota, setMesCuota] = useState(new Date().getMonth() + 1);
  const [anioCuota, setAnioCuota] = useState(new Date().getFullYear());
  const [confirmado, setConfirmado] = useState(false);

  const duplicado = !confirmado && esPagoDuplicado(pagos, { alumnoId, anioCuota, mesCuota, conceptoId });

  return (
    <form action={action} className="tarjeta">
      {estado.mensaje && (
        <p className={estado.ok ? 'mensaje' : 'mensaje error'} role="status">{estado.mensaje}</p>
      )}

      {!alumnoIdFijo && (
        <div className="campo">
          <label htmlFor="alumnoId">Alumno</label>
          <select id="alumnoId" name="alumnoId" value={alumnoId} onChange={(evento) => setAlumnoId(evento.target.value)}>
            <option value="">Elija un alumno</option>
            {alumnos.map((alumno) => <option key={alumno.id} value={alumno.id}>{alumno.nombreCompleto}</option>)}
          </select>
          {estado.errores.alumnoId && <span className="error">{estado.errores.alumnoId}</span>}
        </div>
      )}
      {alumnoIdFijo && <input type="hidden" name="alumnoId" value={alumnoIdFijo} />}
      <input type="hidden" name="esCuota" value={esCuota ? 'on' : ''} />

      <div className="campo">
        <label htmlFor="fechaPago">Fecha</label>
        <input id="fechaPago" name="fecha" type="date" defaultValue={new Date().toISOString().slice(0, 10)} />
        {estado.errores.fecha && <span className="error">{estado.errores.fecha}</span>}
      </div>

      <div className="campo">
        <label htmlFor="conceptoPago">Concepto</label>
        <select
          id="conceptoPago"
          name="conceptoId"
          value={conceptoId}
          onChange={(evento) => {
            setConceptoId(evento.target.value);
            setEsCuota(conceptos.find((concepto) => concepto.id === evento.target.value)?.nombre === 'Cuota');
            setConfirmado(false);
          }}
        >
          <option value="">Elija un concepto</option>
          {conceptos.map((concepto) => <option key={concepto.id} value={concepto.id}>{concepto.nombre}</option>)}
        </select>
        {estado.errores.conceptoId && <span className="error">{estado.errores.conceptoId}</span>}
      </div>

      {esCuota && (
        <>
          <div className="campo">
            <label htmlFor="mesCuota">Mes de la cuota</label>
            <select id="mesCuota" name="mesCuota" value={mesCuota} onChange={(evento) => { setMesCuota(Number(evento.target.value)); setConfirmado(false); }}>
              {Array.from({ length: 12 }, (_, indice) => (
                <option key={indice + 1} value={indice + 1}>{indice + 1}</option>
              ))}
            </select>
          </div>
          <div className="campo">
            <label htmlFor="anioCuota">Año de la cuota</label>
            <input id="anioCuota" name="anioCuota" type="number" value={anioCuota} onChange={(evento) => { setAnioCuota(Number(evento.target.value)); setConfirmado(false); }} />
          </div>
        </>
      )}

      <div className="campo">
        <label htmlFor="montoPago">Monto</label>
        <input id="montoPago" name="monto" type="number" step="0.01" defaultValue="" />
        {estado.errores.monto && <span className="error">{estado.errores.monto}</span>}
      </div>

      <div className="campo">
        <label htmlFor="estadoPago">Estado</label>
        <select id="estadoPago" name="estado" defaultValue="pagado">
          <option value="pagado">Pagado</option>
          <option value="pendiente">Pendiente</option>
        </select>
      </div>

      {duplicado && <AlertaDuplicado onConfirmar={setConfirmado} />}

      <button type="submit" disabled={pendiente || duplicado}>Guardar pago</button>
    </form>
  );
}
