import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../../../components/brand/Logo';

const SECTIONS = [
  { href: '#como-funciona', label: 'Cómo funciona' },
  { href: '#nosotros', label: 'Nosotros' },
];

const primaryLink =
  'inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2';
const secondaryLink =
  'inline-flex min-h-11 items-center justify-center rounded-lg border border-brand-300 bg-card px-4 text-sm font-semibold text-brand-600 transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2';

/**
 * Encabezado del Home público.
 * - Desktop (lg, 1024 px): secciones + Ingresar + Crear cuenta, todo a la vista.
 * - Tablet (sm–lg): logo + Ingresar + botón de menú.
 * - Celular (< 640 px): logo + botón de menú; Ingresar y Crear cuenta van adentro del menú.
 * Por qué: con la fuente de Windows (más ancha), la letra agrandada o la barra de scroll,
 * logo + Ingresar + menú no entraban en 320–390 px y la página se corría hacia la derecha.
 */
export function HomeHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  // Escape cierra el menú (navegación con teclado)
  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-card/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          to="/"
          className="rounded-md text-lg focus-visible:outline-2 focus-visible:outline-brand-500"
        >
          <Logo />
        </Link>

        <nav aria-label="Secciones" className="hidden gap-6 text-sm font-medium text-muted lg:flex">
          {SECTIONS.map((section) => (
            <a key={section.href} href={section.href} className="hover:text-ink">
              {section.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-flex">
            <Link to="/login" className={secondaryLink}>
              Ingresar
            </Link>
          </span>
          <span className="hidden lg:inline-flex">
            <Link to="/register" className={primaryLink}>
              Crear cuenta
            </Link>
          </span>
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="home-menu"
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setMenuOpen((open) => !open)}
            className="grid h-11 w-11 place-items-center rounded-lg text-brand-700 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 lg:hidden"
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true" fill="none">
              {menuOpen ? (
                <path
                  d="M6 6l12 12M18 6L6 18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d="M4 7h16M4 12h16M4 17h16"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              )}
            </svg>
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav id="home-menu" aria-label="Menú" className="border-t border-line bg-card lg:hidden">
          <ul className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3">
            {SECTIONS.map((section) => (
              <li key={section.href}>
                <a
                  href={section.href}
                  onClick={closeMenu}
                  className="flex min-h-11 items-center rounded-lg px-3 font-medium text-ink hover:bg-brand-50"
                >
                  {section.label}
                </a>
              </li>
            ))}
            <li className="flex flex-col gap-2 pt-2">
              {/* Ingresar solo en el menú del celular: desde sm ya está en la barra */}
              <Link
                to="/login"
                onClick={closeMenu}
                className={`${secondaryLink} w-full text-base sm:hidden`}
              >
                Ingresar
              </Link>
              <Link
                to="/register"
                onClick={closeMenu}
                className={`${primaryLink} w-full text-base`}
              >
                Crear cuenta
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
