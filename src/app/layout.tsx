import type { Metadata } from 'next';
import { Navegacion } from '@/components/Navegacion';
import '@/styles/global.css';

export const metadata: Metadata = {
  title: 'Gestión interna | Trinity English School',
  description: 'Alumnos, cobros, gastos y exámenes del instituto.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <Navegacion />
        <main className="contenido">{children}</main>
      </body>
    </html>
  );
}
