import Link from 'next/link';
import { FormularioAlumno } from '@/components/FormularioAlumno';
import { listarCursos } from '@/data/repositorio';

export const dynamic = 'force-dynamic';

export default async function PaginaNuevoAlumno() {
  const cursos = await listarCursos();

  return (
    <>
      <h1>Nuevo alumno</h1>
      <p><Link href="/alumnos">Volver a alumnos</Link></p>
      <FormularioAlumno cursos={cursos} />
    </>
  );
}
