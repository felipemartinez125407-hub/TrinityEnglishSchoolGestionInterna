import type { Alumno, Nota, Pago } from './tipos';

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
    .filter((alumno) => alumno.activo)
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
      pago.estado !== 'anulado' &&
      pago.alumnoId === candidato.alumnoId &&
      pago.anioCuota === candidato.anioCuota &&
      pago.mesCuota === candidato.mesCuota &&
      pago.conceptoId === candidato.conceptoId,
  );
}
