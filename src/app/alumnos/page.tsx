import Link from 'next/link';
import { ListaAlumnos } from '@/components/ListaAlumnos';
import { listarAlumnos } from '@/data/repositorio';

export const dynamic = 'force-dynamic';

export default async function PaginaAlumnos() {
  const alumnos = await listarAlumnos({ soloActivos: true });

  return (
    <>
      <h1>Alumnos</h1>
      <p><Link href="/alumnos/nuevo">Nuevo alumno</Link></p>
      <section className="tarjeta">
        <ListaAlumnos alumnos={alumnos} />
      </section>
    </>
  );
}
