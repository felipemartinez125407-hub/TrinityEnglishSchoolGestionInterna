import type { Alumno, AlumnoConCurso, Nota, Pago } from './tipos';

export interface DeudaCuota {
  alumnoId: string;
  nombreCompleto: string;
  cursoNombre: string | null;
  cuotas: Array<{ anio: number; mes: number; monto: number }>;
  total: number;
}

interface MesCuota {
  anio: number;
  mes: number;
}

function redondear(valor: number): number {
  return Math.round(valor * 100) / 100;
}

export function promedio(notas: number[]): number | null {
  if (notas.length === 0) return null;
  return redondear(notas.reduce((total, nota) => total + nota, 0) / notas.length);
}

export function promediosPorAlumno(
  notas: Nota[],
  alumnoId: string,
  anioLectivo: number,
): { parciales: number | null; finales: number | null } {
  const vigentes = notas.filter(
    (nota) => nota.alumnoId === alumnoId && nota.anioLectivo === anioLectivo && !nota.pendiente,
  );
  const notasDe = (categoria: Nota['categoria']) =>
    vigentes
      .filter((nota) => nota.categoria === categoria && nota.nota !== null)
      .flatMap((nota) => (nota.nota === null ? [] : [nota.nota]));

  return {
    parciales: promedio(notasDe('parcial')),
    finales: promedio(notasDe('final')),
  };
}

export function alumnosConNotasBajas(
  notas: Nota[],
  alumnos: Alumno[],
  anioLectivo: number,
  umbral: number,
): Array<{
  alumnoId: string;
  nombreCompleto: string;
  promedios: { parciales: number | null; finales: number | null };
}> {
  return alumnos
    .filter((alumno) => alumno.activo && !alumno.eliminado)
    .flatMap((alumno) => {
      const promedios = promediosPorAlumno(notas, alumno.id, anioLectivo);
      const bajo = [promedios.parciales, promedios.finales].some(
        (valor) => valor !== null && valor <= umbral,
      );
      if (!bajo) return [];
      return [{
        alumnoId: alumno.id,
        nombreCompleto: `${alumno.nombre} ${alumno.apellido}`,
        promedios,
      }];
    });
}

export function montoFinalConDescuento(precio: number, descuentoFamiliar: boolean): number {
  return redondear(descuentoFamiliar ? precio * 0.8 : precio);
}

export function montoBaseDeCuota(
  cuota: Pick<Pago, 'monto' | 'montoBase'> | null | undefined,
  precioActual: number | null,
): number | null {
  if (cuota?.montoBase != null && cuota.montoBase > 0) return cuota.montoBase;
  if (cuota?.monto != null && cuota.monto > 0) return cuota.monto;
  return precioActual;
}

export function cuotasParaReprecificar(
  pagos: Pago[],
  alumnos: Alumno[],
  cursoId: string,
  conceptoCuotaId: string,
  anioActual: number,
  mesActual: number,
): string[] {
  const alumnosDelCurso = new Map(
    alumnos
      .filter((alumno) => alumno.activo && !alumno.eliminado && alumno.cursoId === cursoId)
      .map((alumno) => [alumno.id, alumno]),
  );
  const limite = anioActual * 12 + mesActual - 1;

  return pagos
    .filter((pago) =>
      pago.id
      && pago.esGenerada
      && pago.estado === 'pendiente'
      && pago.conceptoId === conceptoCuotaId
      && alumnosDelCurso.has(pago.alumnoId)
      && pago.anioCuota !== null
      && pago.mesCuota !== null
      && pago.mesCuota >= 3
      && pago.anioCuota * 12 + pago.mesCuota - 1 >= limite)
    .map((pago) => pago.id!);
}

export function cuotasPendientesParaPago(
  pagos: Pago[],
  alumnoId: string,
  conceptoCuotaId: string,
  hoy = new Date(),
): Array<{ anio: number; mes: number; monto: number }> {
  const limite = hoy.getFullYear() * 12 + hoy.getMonth();
  return pagos
    .filter((pago) =>
      pago.esGenerada
      && pago.estado === 'pendiente'
      && pago.alumnoId === alumnoId
      && pago.conceptoId === conceptoCuotaId
      && pago.anioCuota !== null
      && pago.mesCuota !== null
      && pago.mesCuota >= 3
      && pago.anioCuota * 12 + pago.mesCuota - 1 <= limite)
    .map((pago) => ({ anio: pago.anioCuota!, mes: pago.mesCuota!, monto: pago.monto }))
    .sort((a, b) => a.anio - b.anio || a.mes - b.mes);
}

export function ingresosDelMes(pagos: Pago[], anio: number, mes: number): number {
  const prefijo = `${anio}-${String(mes).padStart(2, '0')}`;
  return redondear(
    pagos
      .filter((pago) => pago.estado === 'pagado' && pago.fecha.startsWith(prefijo))
      .reduce((total, pago) => total + pago.monto, 0),
  );
}

export function gastosDelMes(
  gastos: Array<{ fecha: string; monto: number; anulado: boolean }>,
  anio: number,
  mes: number,
): number {
  const prefijo = `${anio}-${String(mes).padStart(2, '0')}`;
  return redondear(
    gastos
      .filter((gasto) => !gasto.anulado && gasto.fecha.startsWith(prefijo))
      .reduce((total, gasto) => total + gasto.monto, 0),
  );
}

export function montoCuotasPendientes(pagos: Pago[], anio: number): number {
  return redondear(
    pagos
      .filter((pago) => pago.estado === 'pendiente' && pago.anioCuota === anio)
      .reduce((total, pago) => total + pago.monto, 0),
  );
}

export function esPagoDuplicado(
  pagos: Pago[],
  candidato: Pick<Pago, 'alumnoId' | 'anioCuota' | 'mesCuota' | 'conceptoId'>,
): boolean {
  return pagos.some(
    (pago) =>
      !pago.esGenerada &&
      pago.estado !== 'anulado' &&
      pago.alumnoId === candidato.alumnoId &&
      pago.anioCuota === candidato.anioCuota &&
      pago.mesCuota === candidato.mesCuota &&
      pago.conceptoId === candidato.conceptoId,
  );
}

export function mesesGeneracion(anio: number, mes: number): MesCuota[] {
  if (mes < 3) return [];
  return Array.from({ length: mes - 2 }, (_, indice) => ({ anio, mes: indice + 3 }));
}

export function mesesDeuda(anio: number, mes: number): MesCuota[] {
  if (mes === 1) return [{ anio: anio - 1, mes: 12 }, { anio, mes: 1 }];
  return [{ anio, mes: mes - 1 }, { anio, mes }];
}

export function cuotasFaltantes(
  alumnos: Alumno[],
  pagosGenerados: Pago[],
  meses: MesCuota[],
  montosPorCurso: Record<string, number>,
): Array<{ alumnoId: string; anioCuota: number; mesCuota: number; monto: number; fecha: string }> {
  const generadas = new Set(
    pagosGenerados
      .filter((pago) => pago.esGenerada)
      .map((pago) => `${pago.alumnoId}:${pago.anioCuota}:${pago.mesCuota}`),
  );

  return alumnos.flatMap((alumno) => {
    if (!alumno.activo || alumno.eliminado || !alumno.cursoId) return [];
    const monto = montosPorCurso[alumno.cursoId];
    if (!monto || monto <= 0) return [];
    const limiteActivacion = alumno.anioActivacion !== null && alumno.mesActivacion !== null
      ? alumno.anioActivacion * 12 + alumno.mesActivacion - 1
      : null;

    return meses.flatMap(({ anio, mes }) => {
      if (limiteActivacion !== null && anio * 12 + mes - 1 < limiteActivacion) return [];
      if (generadas.has(`${alumno.id}:${anio}:${mes}`)) return [];
      return [{
        alumnoId: alumno.id,
        anioCuota: anio,
        mesCuota: mes,
        monto,
        fecha: `${anio}-${String(mes).padStart(2, '0')}-01`,
      }];
    });
  });
}

export function alumnosConDeudaCuotas(
  pagos: Pago[],
  alumnos: AlumnoConCurso[],
  conceptoCuotaId: string,
  anio: number,
  mes: number,
): DeudaCuota[] {
  const ventana = new Set(mesesDeuda(anio, mes).map(({ anio: a, mes: m }) => `${a}:${m}`));
  const alumnosVisibles = new Set(alumnos.filter((item) => !item.eliminado).map((item) => item.id));
  const porAlumno = new Map<string, DeudaCuota>();

  for (const pago of pagos) {
    if (!pago.esGenerada || pago.estado !== 'pendiente' || pago.conceptoId !== conceptoCuotaId) continue;
    if (!alumnosVisibles.has(pago.alumnoId)) continue;
    if (pago.anioCuota === null || pago.mesCuota === null) continue;
    if (!ventana.has(`${pago.anioCuota}:${pago.mesCuota}`)) continue;

    let deuda = porAlumno.get(pago.alumnoId);
    if (!deuda) {
      const alumno = alumnos.find((item) => item.id === pago.alumnoId);
      deuda = {
        alumnoId: pago.alumnoId,
        nombreCompleto: alumno ? `${alumno.nombre} ${alumno.apellido}` : '',
        cursoNombre: alumno?.cursoNombre ?? null,
        cuotas: [],
        total: 0,
      };
      porAlumno.set(pago.alumnoId, deuda);
    }
    deuda.cuotas.push({ anio: pago.anioCuota, mes: pago.mesCuota, monto: pago.monto });
    deuda.total = redondear(deuda.total + pago.monto);
  }

  return [...porAlumno.values()]
    .map((deuda) => ({
      ...deuda,
      cuotas: deuda.cuotas.sort((a, b) => a.anio - b.anio || a.mes - b.mes),
    }))
    .sort((a, b) => a.nombreCompleto.localeCompare(b.nombreCompleto, 'es'));
}
