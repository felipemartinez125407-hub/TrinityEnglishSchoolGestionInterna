'use client';

import { useActionState, useEffect, useState } from 'react';
import { guardarPagoAction } from '@/app/actions';
import { cuotasPendientesParaPago, esPagoDuplicado, montoBaseDeCuota, montoFinalConDescuento } from '@/domain/calculos';
import { estadoAccionInicial } from '@/domain/estado-accion';
import type { AlumnoParaPago, Pago } from '@/domain/tipos';
import { AlertaDuplicado } from './AlertaDuplicado';

interface Props {
  alumnos: AlumnoParaPago[];
  conceptos: Array<{ id: string; nombre: string }>;
  pagos: Pago[];
  alumnoIdFijo?: string;
  onGuardado?: () => void;
}

const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

export function FormularioPago({ alumnos, conceptos, pagos, alumnoIdFijo, onGuardado }: Props) {
  const [estado, action, pendiente] = useActionState(guardarPagoAction, estadoAccionInicial);
  const [alumnoId, setAlumnoId] = useState(alumnoIdFijo ?? '');
  const [conceptoId, setConceptoId] = useState('');
  const [esCuota, setEsCuota] = useState(false);
  const [mesCuota, setMesCuota] = useState(new Date().getMonth() + 1);
  const [anioCuota, setAnioCuota] = useState(new Date().getFullYear());
  const [confirmado, setConfirmado] = useState(false);
  const [descuentoFamiliar, setDescuentoFamiliar] = useState(false);
  const [estadoPago, setEstadoPago] = useState<'pagado' | 'pendiente' | 'cancelada'>('pagado');

  const alumno = alumnos.find((item) => item.id === alumnoId);
  const conceptoCuotaId = conceptos.find((concepto) => concepto.nombre === 'Cuota')?.id ?? '';
  const cuotasPendientes = cuotasPendientesParaPago(pagos, alumnoId, conceptoCuotaId);
  const cuotaElegida = cuotasPendientes.some((cuota) => cuota.anio === anioCuota && cuota.mes === mesCuota);
  const anioEfectivo = cuotaElegida ? anioCuota : cuotasPendientes[0]?.anio ?? anioCuota;
  const mesEfectivo = cuotaElegida ? mesCuota : cuotasPendientes[0]?.mes ?? mesCuota;
  const cuotaSeleccionada = pagos.find((pago) =>
    pago.esGenerada
    && pago.estado === 'pendiente'
    && pago.alumnoId === alumnoId
    && pago.conceptoId === conceptoCuotaId
    && pago.anioCuota === anioEfectivo
    && pago.mesCuota === mesEfectivo);
  const precioCuota = montoBaseDeCuota(esCuota ? cuotaSeleccionada : undefined, alumno?.montoCuota ?? null);
  const cancelada = estadoPago === 'cancelada';
  const totalCuota = cancelada || precioCuota === null ? 0 : montoFinalConDescuento(precioCuota, descuentoFamiliar);
  const duplicado = !confirmado && esPagoDuplicado(pagos, {
    alumnoId,
    anioCuota: esCuota ? anioEfectivo : anioCuota,
    mesCuota: esCuota ? mesEfectivo : mesCuota,
    conceptoId,
  });

  useEffect(() => {
    if (estado.ok) onGuardado?.();
  }, [estado.ok, onGuardado]);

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
            setEstadoPago((anterior) => anterior === 'cancelada' ? 'pagado' : anterior);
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
            <label htmlFor="cuotaPagar">Cuota a pagar</label>
            <select
              id="cuotaPagar"
              value={`${anioEfectivo}:${mesEfectivo}`}
              onChange={(evento) => {
                const [anio, mes] = evento.target.value.split(':').map(Number);
                setAnioCuota(anio);
                setMesCuota(mes);
                setConfirmado(false);
              }}
              disabled={cuotasPendientes.length === 0}
            >
              {cuotasPendientes.length === 0 && <option value="">Sin cuotas pendientes</option>}
              {cuotasPendientes.map((cuota) => (
                <option key={`${cuota.anio}:${cuota.mes}`} value={`${cuota.anio}:${cuota.mes}`}>
                  {meses[cuota.mes - 1]} {cuota.anio}
                </option>
              ))}
            </select>
            {estado.errores.mesCuota && <span className="error">{estado.errores.mesCuota}</span>}
          </div>
          <input type="hidden" name="anioCuota" value={anioEfectivo} />
          <input type="hidden" name="mesCuota" value={mesEfectivo} />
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
                disabled={cancelada}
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
        <select
          id="estadoPago"
          name="estado"
          value={estadoPago}
          onChange={(evento) => {
            setEstadoPago(evento.target.value as 'pagado' | 'pendiente' | 'cancelada');
            setConfirmado(false);
          }}
        >
          <option value="pagado">Pagado</option>
          <option value="pendiente">Pendiente</option>
          {esCuota && <option value="cancelada">Cuota cancelada</option>}
        </select>
      </div>

      {duplicado && <AlertaDuplicado onConfirmar={setConfirmado} />}

      <button type="submit" disabled={pendiente || duplicado || (esCuota && (precioCuota === null || cuotasPendientes.length === 0))}>Guardar pago</button>
    </form>
  );
}
