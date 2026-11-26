import { GestionGastos } from '@/components/GestionGastos';
import { listarCategoriasGasto, listarGastos } from '@/data/repositorio';

export const dynamic = 'force-dynamic';

export default async function PaginaGastos() {
  const [gastos, categorias] = await Promise.all([
    listarGastos(),
    listarCategoriasGasto(),
  ]);

  return (
    <>
      <h1>Gastos</h1>
      <GestionGastos gastos={gastos} categorias={categorias} />
    </>
  );
}
