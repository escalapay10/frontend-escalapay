import { Link } from 'react-router-dom';

// Banner de cierre del dashboard: invita a cotizar. Solo diseño, sin datos ni lógica.
// Lleva a /operations (la pantalla real se arma en FE-4).

export function ExchangeBanner() {
  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-brand-900 p-6 text-white shadow-sm">
      <div>
        <h2 className="text-lg font-semibold">Intercambiá tus monedas</h2>
        <p className="text-sm text-brand-100">Cotizá y operá con la tasa del momento.</p>
      </div>
      <Link
        to="/operations"
        className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-brand-700 hover:bg-brand-50"
      >
        Cotizar ahora
      </Link>
    </section>
  );
}
