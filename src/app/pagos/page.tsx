import { GestionPagos } from '@/components/GestionPagos';
import { listarAlumnos, listarConceptosPago, listarPagos } from '@/data/repositorio';

export const dynamic = 'force-dynamic';

export default async function PaginaPagos() {
  const [alumnos, conceptos, pagos] = await Promise.all([
    listarAlumnos({ soloActivos: true }),
    listarConceptosPago(),
    listarPagos(),
  ]);

  return (
    <>
      <h1>Pagos e ingresos</h1>
      <GestionPagos
        alumnos={alumnos.map((alumno) => ({
          id: alumno.id,
          nombreCompleto: `${alumno.nombre} ${alumno.apellido}`,
          cursoNombre: alumno.cursoNombre,
          montoCuota: alumno.montoCuota ?? null,
        }))}
        conceptos={conceptos}
        pagos={pagos}
      />
    </>
  );
}
