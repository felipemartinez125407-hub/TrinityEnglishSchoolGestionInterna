import { exportarRespaldo } from '@/data/repositorio';

export const dynamic = 'force-dynamic';

export async function GET() {
  const respaldo = await exportarRespaldo();
  const fecha = new Date().toISOString().slice(0, 10);

  return new Response(JSON.stringify(respaldo, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="trinity-respaldo-${fecha}.json"`,
    },
  });
}
