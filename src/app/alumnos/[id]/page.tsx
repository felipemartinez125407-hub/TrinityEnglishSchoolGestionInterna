import Link from 'next/link';
import { notFound } from 'next/navigation';
import { GestionNotas } from '@/components/GestionNotas';
import { GestionPagos } from '@/components/GestionPagos';
import {
  listarConceptosPago,
  listarNotas,
  listarPagos,
  listarTiposExamen,
  obtenerAlumno,
} from '@/data/repositorio';

export const dynamic = 'force-dynamic';

function fechaVisible(fecha: string): string {
  const [anio, mes, dia] = fecha.split('-');
  return `${dia}/${mes}/${anio}`;
}

export default async function PaginaAlumno({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [alumno, conceptos, todosLosPagos, tiposExamen, notas] = await Promise.all([
    obtenerAlumno(id),
    listarConceptosPago(),
    listarPagos({ alumnoId: id }),
    listarTiposExamen(),
    listarNotas({ alumnoId: id }),
  ]);
  if (!alumno) notFound();
  const nombreCompleto = `${alumno.nombre} ${alumno.apellido}`;

  return (
    <>
      <h1>{nombreCompleto}</h1>
      <p><Link href="/alumnos">Volver a alumnos</Link> · <Link href={`/alumnos/${id}/editar`}>Editar</Link></p>

      <section className="tarjeta">
        <h2>Datos del alumno</h2>
        <p><strong>Curso:</strong> {alumno.cursoNombre ?? '—'}</p>
        <p><strong>Año lectivo:</strong> {alumno.anioLectivo}</p>
        <p><strong>DNI:</strong> {alumno.dni}</p>
        <p><strong>Teléfono:</strong> {alumno.telefono}</p>
        <p><strong>Fecha de inscripción:</strong> {fechaVisible(alumno.fechaInscripcion)}</p>
        {alumno.esMenor && (
          <>
            <p><strong>Tutor:</strong> {alumno.tutorNombre}</p>
            <p><strong>DNI del tutor:</strong> {alumno.tutorDni}</p>
            <p><strong>Teléfono del tutor:</strong> {alumno.tutorTelefono}</p>
          </>
        )}
        {alumno.observaciones && <p><strong>Observaciones:</strong> {alumno.observaciones}</p>}
        {!alumno.activo && <p className="suave">Alumno inactivo</p>}
      </section>

      <h2>Pagos</h2>
      <GestionPagos
        alumnos={alumno ? [{
          id: alumno.id,
          nombreCompleto: `${alumno.nombre} ${alumno.apellido}`,
          cursoNombre: alumno.cursoNombre,
          montoCuota: alumno.montoCuota ?? null,
        }] : []}
        conceptos={conceptos}
        pagos={todosLosPagos}
        alumnoIdFijo={id}
        mostrarTotal={false}
      />

      <h2>Notas</h2>
      <GestionNotas
        alumnoId={id}
        anioLectivo={alumno.anioLectivo}
        notas={notas}
        tipos={tiposExamen}
      />
    </>
  );
}
