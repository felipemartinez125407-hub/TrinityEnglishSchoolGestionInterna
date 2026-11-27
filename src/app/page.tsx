import Link from 'next/link';
import { GraficoIngresosGastos } from '@/components/GraficoIngresosGastos';
import {
  listarAlumnos,
  listarGastos,
  listarNotas,
  listarPagos,
  obtenerConfiguracion,
  obtenerConceptoIdPorNombre,
} from '@/data/repositorio';
import {
  alumnosConDeudaCuotas,
  alumnosConNotasBajas,
  gastosDelMes,
  ingresosDelMes,
} from '@/domain/calculos';

export const dynamic = 'force-dynamic';

function money(valor: number): string {
  return `$ ${valor.toFixed(2).replace(/\.00$/, '')}`;
}

export default async function PaginaInicial() {
  const ahora = new Date();
  const anio = ahora.getFullYear();
  const mes = ahora.getMonth() + 1;

  const [alumnosVisibles, pagos, gastos, notas, umbralTexto, conceptoCuotaId] = await Promise.all([
    listarAlumnos(),
    listarPagos(),
    listarGastos(),
    listarNotas({ anioLectivo: anio }),
    obtenerConfiguracion('umbral_notas_bajas', '6'),
    obtenerConceptoIdPorNombre('Cuota'),
  ]);
  const alumnosActivos = alumnosVisibles.filter((alumno) => alumno.activo);

  const ingresos = ingresosDelMes(pagos, anio, mes);
  const egresos = gastosDelMes(gastos, anio, mes);
  const deudas = alumnosConDeudaCuotas(pagos, alumnosVisibles, conceptoCuotaId ?? '', anio, mes);
  const pendientes = deudas.reduce((total, deuda) => total + deuda.total, 0);
  const umbral = Number(umbralTexto) || 6;
  const notasBajas = alumnosConNotasBajas(notas, alumnosActivos, anio, umbral);

  return (
    <>
      <h1>Dashboard</h1>

      <section className="tarjeta">
        <p><strong>Alumnos activos:</strong> {alumnosActivos.length}</p>
        <p><strong>Ingresos del mes:</strong> {money(ingresos)}</p>
        <p><strong>Gastos del mes:</strong> {money(egresos)}</p>
        <p><strong>Cuotas pendientes:</strong> {money(pendientes)}</p>
      </section>

      <section className="tarjeta">
        <h2>Ingresos vs gastos</h2>
        <GraficoIngresosGastos ingresos={ingresos} gastos={egresos} />
      </section>

      <section className="tarjeta">
        <h2>Cuotas pendientes</h2>
        {deudas.length === 0 ? (
          <p className="suave">Ningún alumno debe cuotas de este período.</p>
        ) : (
          <table className="tabla">
            <thead>
              <tr><th>Alumno</th><th>Curso</th><th>Meses</th><th>Total</th></tr>
            </thead>
            <tbody>
              {deudas.map((deuda) => (
                <tr key={deuda.alumnoId}>
                  <td><Link href={`/alumnos/${deuda.alumnoId}`}>{deuda.nombreCompleto}</Link></td>
                  <td>{deuda.cursoNombre ?? '—'}</td>
                  <td>{deuda.cuotas.map((cuota) => `${String(cuota.mes).padStart(2, '0')}/${cuota.anio}`).join(', ')}</td>
                  <td>{money(deuda.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="tarjeta">
        <h2>Alumnos con notas bajas</h2>
        {notasBajas.length === 0 ? (
          <p className="suave">Ninguno por debajo de {umbral}</p>
        ) : (
          <table className="tabla">
            <thead>
              <tr><th>Alumno</th><th>Promedio de parciales</th><th>Promedio de finales</th></tr>
            </thead>
            <tbody>
              {notasBajas.map((item) => (
                <tr key={item.alumnoId}>
                  <td><Link href={`/alumnos/${item.alumnoId}`}>{item.nombreCompleto}</Link></td>
                  <td>{item.promedios.parciales ?? '—'}</td>
                  <td>{item.promedios.finales ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
