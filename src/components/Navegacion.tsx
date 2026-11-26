import Link from 'next/link';

const enlaces = [
  { href: '/', texto: 'Inicio' },
  { href: '/alumnos', texto: 'Alumnos' },
  { href: '/pagos', texto: 'Pagos' },
  { href: '/gastos', texto: 'Gastos' },
  { href: '/examenes', texto: 'Exámenes' },
  { href: '/configuracion', texto: 'Configuración' },
];

export function Navegacion() {
  return (
    <header className="cabecera">
      <Link href="/" className="marca">Trinity English School</Link>
      <nav aria-label="Menú principal">
        <ul className="menu">
          {enlaces.map((enlace) => (
            <li key={enlace.href}>
              <Link href={enlace.href}>{enlace.texto}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
