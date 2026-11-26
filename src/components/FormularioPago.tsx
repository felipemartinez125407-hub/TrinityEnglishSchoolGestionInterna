'use client';

import { useActionState, useState } from 'react';
import { guardarPagoAction } from '@/app/actions';
import { esPagoDuplicado, montoFinalConDescuento } from '@/domain/calculos';
import { estadoAccionInicial } from '@/domain/estado-accion';
import type { AlumnoParaPago, Pago } from '@/domain/tipos';
import { AlertaDuplicado } from './AlertaDuplicado';

interface Props {
  alumnos: AlumnoParaPago[];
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
  const [descuentoFamiliar, setDescuentoFamiliar] = useState(false);

  const alumno = alumnos.find((item) => item.id === alumnoId);
  const precioCuota = alumno?.montoCuota ?? null;
  const totalCuota = precioCuota === null ? 0 : montoFinalConDescuento(precioCuota, descuentoFamiliar);
  const duplicado = !confirmado && esPagoDuplicado(pagos, { alumnoId, anioCuota, mesCuota, conceptoId });

  return (
    <form action={action} className="tarjeta">
      {estado.mensaje && (
        <p className={estado.ok ? 'mensaje' : 'mensaje error'} role="status">{estado.mensaje}</p>
      )}

      {!alumnoIdFijo && (
        <div className="campo">
          <label htmlFor="alumnoId">Alumno</label>
          <select id="alumnoId" name="alumnoId" value={alumnoId} onChange={(evento) => { setAlumnoId(evento.target.value); setDescuentoFamiliar(false); setConfirmado(false); }}>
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
            setDescuentoFamiliar(false);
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

      {esCuota && (
        <>
          <div className="fila">
            <div className="campo">
              <label htmlFor="precioCuota">Precio del curso</label>
              <input id="precioCuota" value={precioCuota ?? ''} readOnly />
            </div>
            <div className="campo">
              <label htmlFor="descuentoFamiliar">Descuento familiar</label>
              <select
                id="descuentoFamiliar"
                value={descuentoFamiliar ? '20' : '0'}
                onChange={(evento) => { setDescuentoFamiliar(evento.target.value === '20'); setConfirmado(false); }}
              >
                <option value="0">Sin descuento</option>
                <option value="20">Descuento familiar 20%</option>
              </select>
            </div>
          </div>
          {precioCuota === null && <span className="error">Elija un alumno con curso y precio de cuota.</span>}
          <div className="campo">
            <label htmlFor="totalPago">Total a pagar</label>
            <input id="totalPago" value={totalCuota} readOnly />
          </div>
          <input type="hidden" name="monto" value={totalCuota} />
        </>
      )}

      {!esCuota && (
        <div className="campo">
          <label htmlFor="montoPago">Monto</label>
          <input id="montoPago" name="monto" type="number" step="0.01" defaultValue="" />
        </div>
      )}
      {estado.errores.monto && <span className="error">{estado.errores.monto}</span>}
      <input type="hidden" name="descuentoFamiliar" value={descuentoFamiliar ? 'on' : ''} />

      <div className="campo">
        <label htmlFor="estadoPago">Estado</label>
        <select id="estadoPago" name="estado" defaultValue="pagado">
          <option value="pagado">Pagado</option>
          <option value="pendiente">Pendiente</option>
        </select>
      </div>

      {duplicado && <AlertaDuplicado onConfirmar={setConfirmado} />}

      <button type="submit" disabled={pendiente || duplicado || (esCuota && precioCuota === null)}>Guardar pago</button>
    </form>
  );
}
