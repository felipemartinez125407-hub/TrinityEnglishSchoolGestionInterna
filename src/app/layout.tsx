import type { Metadata } from 'next';
import { Navegacion } from '@/components/Navegacion';
import { asegurarCuotasDelPeriodo } from '@/data/repositorio';
import '@/styles/global.css';

export const metadata: Metadata = {
  title: 'Gestión interna | Trinity English School',
  description: 'Alumnos, cobros, gastos y exámenes del instituto.',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await asegurarCuotasDelPeriodo();
  return (
    <html lang="es">
      <body>
        <Navegacion />
        <main className="contenido">{children}</main>
      </body>
    </html>
  );
}
