import { GestionConfiguracion } from '@/components/GestionConfiguracion';
import { listarItemsLista, obtenerConfiguracion } from '@/data/repositorio';
import type { TipoLista } from '@/domain/tipos';

export const dynamic = 'force-dynamic';

const tipos: TipoLista[] = ['cursos', 'conceptosPago', 'categoriasGasto', 'tiposExamen'];

export default async function PaginaConfiguracion() {
  const [umbralTexto, ...listas] = await Promise.all([
    obtenerConfiguracion('umbral_notas_bajas', '6'),
    ...tipos.map((tipo) => listarItemsLista(tipo)),
  ]);

  const listasPorTipo = Object.fromEntries(
    tipos.map((tipo, indice) => [tipo, listas[indice]]),
  ) as Record<TipoLista, Awaited<ReturnType<typeof listarItemsLista>>>;

  return (
    <>
      <h1>Configuración</h1>
      <GestionConfiguracion umbral={Number(umbralTexto) || 6} listas={listasPorTipo} />
    </>
  );
}
