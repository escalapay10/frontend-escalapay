import { Link } from 'react-router-dom';
import { Logo } from '../../../components/brand/Logo';
import { QuoteShowcase } from '../components/QuoteShowcase';

const STEPS = [
  {
    title: 'Creá tu cuenta',
    text: 'Registrate en un minuto y recibís un saldo inicial simulado para probar.',
  },
  {
    title: 'Cotizá antes de cambiar',
    text: 'Elegí cuánto pagás y en qué moneda. Ves la tasa, la comisión y el total antes de decidir.',
  },
  {
    title: 'Confirmá y listo',
    text: 'Tu saldo se actualiza al instante y te llega un email con el detalle.',
  },
];

const VALUES = ['Innovación', 'Transparencia', 'Seguridad'];

const TEAM = [
  { initials: 'CB', name: 'Carolina' },
  { initials: 'MG', name: 'Matías' },
  { initials: 'SM', name: 'Sebastián' },
  { initials: 'YZ', name: 'Yeiny' },
];

// Clases de los links con forma de botón (Link no puede usar <Button> sin anidar elementos interactivos)
const primaryLink =
  'inline-flex min-h-12 items-center justify-center rounded-lg bg-brand-600 px-6 font-semibold text-white transition-colors hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2';
const secondaryLink =
  'inline-flex min-h-12 items-center justify-center rounded-lg border border-brand-300 bg-card px-6 font-semibold text-brand-600 transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2';

/**
 * Home público (pedido del mentor): en el primer vistazo la persona entiende qué es Escala Pay,
 * qué la hace distinta (cotización transparente) y quién la hace, y llega al registro o al login.
 * Mobile-first: una columna en celular; el hero pasa a dos columnas desde lg (1024 px).
 */
export default function HomePage() {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-line bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            to="/"
            className="rounded-md text-lg focus-visible:outline-2 focus-visible:outline-brand-500"
          >
            <Logo />
          </Link>
          <nav
            aria-label="Secciones"
            className="hidden gap-6 text-sm font-medium text-muted md:flex"
          >
            <a href="#como-funciona" className="hover:text-ink">
              Cómo funciona
            </a>
            <a href="#nosotros" className="hover:text-ink">
              Nosotros
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/login" className={`${secondaryLink} min-h-11 px-4 text-sm`}>
              Ingresar
            </Link>
            {/* Solo desde sm: en celular el hero ya tiene "Crear mi cuenta" bien grande */}
            <span className="hidden sm:inline-flex">
              <Link to="/register" className={`${primaryLink} min-h-11 px-4 text-sm`}>
                Crear cuenta
              </Link>
            </span>
          </div>
        </div>
      </header>

      <main>
        <section className="bg-[radial-gradient(circle_at_85%_15%,var(--color-brand-100),transparent_45%)]">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:py-20">
            <div>
              <p className="inline-flex rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold text-brand-700 sm:text-sm">
                Proyecto académico · operaciones simuladas
              </p>
              <h1 className="mt-4 text-4xl leading-tight font-bold tracking-tight text-brand-900 sm:text-5xl lg:text-6xl">
                Tu dinero, <span className="block text-brand-500">en cualquier escala.</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg text-muted">
                Manejá dólares, euros y pesos en una sola billetera. Antes de confirmar cada cambio
                ves la tasa, la comisión y cuánto vas a recibir. Sin sorpresas.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link to="/register" className={primaryLink}>
                  Crear mi cuenta
                </Link>
                <Link to="/login" className={secondaryLink}>
                  Ya tengo cuenta
                </Link>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-muted">
                <li>✓ USD · EUR · ARS</li>
                <li>✓ Tasas de referencia reales</li>
                <li>✓ Email por cada operación</li>
              </ul>
            </div>
            <div className="flex justify-center lg:justify-end">
              <QuoteShowcase />
            </div>
          </div>
        </section>

        <section id="como-funciona" className="scroll-mt-16 bg-card">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <h2 className="text-3xl font-bold tracking-tight text-brand-900">Cómo funciona</h2>
            <ol className="mt-8 grid gap-4 md:grid-cols-3 md:gap-6">
              {STEPS.map((step, position) => (
                <li key={step.title} className="rounded-2xl border border-line p-6">
                  <span
                    aria-hidden="true"
                    className="grid h-10 w-10 place-items-center rounded-lg bg-brand-100 font-bold text-brand-600"
                  >
                    {position + 1}
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-ink">{step.title}</h3>
                  <p className="mt-2 text-muted">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="nosotros" className="scroll-mt-16">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <h2 className="text-3xl font-bold tracking-tight text-brand-900">Quiénes somos</h2>
            <div className="mt-8 grid gap-4 lg:grid-cols-5 lg:gap-6">
              <article className="rounded-2xl border border-line bg-card p-6 lg:col-span-3">
                <h3 className="text-sm font-bold tracking-widest text-brand-500 uppercase">
                  Nuestra misión
                </h3>
                <p className="mt-3 text-lg text-ink">
                  Transformar la manera de gestionar el dinero al viajar, con una billetera que
                  permite operar en distintas monedas de forma simple, segura y accesible.
                </p>
                <ul className="mt-5 flex flex-wrap gap-2" aria-label="Nuestros valores">
                  {VALUES.map((value) => (
                    <li
                      key={value}
                      className="rounded-full bg-brand-100 px-3 py-1 text-sm font-semibold text-brand-700"
                    >
                      {value}
                    </li>
                  ))}
                </ul>
              </article>
              <article className="rounded-2xl border border-line bg-card p-6 lg:col-span-2">
                <h3 className="text-sm font-bold tracking-widest text-brand-500 uppercase">
                  Nuestra visión
                </h3>
                <p className="mt-3 text-lg text-ink">
                  Libertad financiera para viajeros, sin fronteras ni complicaciones.
                </p>
                <h3 className="mt-6 text-sm font-bold tracking-widest text-brand-500 uppercase">
                  El equipo
                </h3>
                <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-3">
                  {TEAM.map((member) => (
                    <li
                      key={member.name}
                      className="flex items-center gap-2 font-semibold text-ink"
                    >
                      <span
                        aria-hidden="true"
                        className="grid h-9 w-9 place-items-center rounded-full bg-brand-100 text-sm text-brand-700"
                      >
                        {member.initials}
                      </span>
                      {member.name}
                    </li>
                  ))}
                </ul>
              </article>
            </div>
          </div>
        </section>

        <section className="px-4 pb-14 sm:px-6">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 rounded-3xl bg-linear-to-r from-brand-900 to-brand-600 p-8 text-white sm:p-10 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-2xl font-bold sm:text-3xl">¿Listo para tu próxima escala?</h2>
              <p className="mt-2 text-brand-100">Creá tu cuenta y probá tu primera cotización.</p>
            </div>
            <Link
              to="/register"
              className="inline-flex min-h-12 items-center justify-center rounded-lg bg-white px-7 font-semibold text-brand-700 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-700"
            >
              Crear mi cuenta
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-muted sm:px-6 md:flex-row md:justify-between">
          <span>Escala Pay · Proyecto Final Full Stack · Henry</span>
          <span>Todas las operaciones son simuladas. No se usa dinero real.</span>
        </div>
      </footer>
    </div>
  );
}
