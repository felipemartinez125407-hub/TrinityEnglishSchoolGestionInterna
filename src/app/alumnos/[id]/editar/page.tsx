import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FormularioAlumno } from '@/components/FormularioAlumno';
import { listarCursos, obtenerAlumno } from '@/data/repositorio';

export const dynamic = 'force-dynamic';

export default async function PaginaEditarAlumno({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [alumno, cursos] = await Promise.all([obtenerAlumno(id), listarCursos()]);
  if (!alumno) notFound();

  return (
    <>
      <h1>Editar alumno</h1>
      <p><Link href={`/alumnos/${id}`}>Volver a la ficha</Link></p>
      <FormularioAlumno cursos={cursos} alumno={alumno} />
    </>
  );
}
