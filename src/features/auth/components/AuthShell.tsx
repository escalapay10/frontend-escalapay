import type { ReactNode } from 'react';

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  /** Pie de la tarjeta: link para alternar entre login y registro */
  footer: ReactNode;
}

/** Marco visual compartido por las pantallas públicas (login y registro). */
export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-2 text-xl font-semibold text-brand-700">
          <img src="/favicon.svg" alt="" className="h-8 w-8" aria-hidden="true" />
          Escala Pay
        </div>

        <section className="rounded-xl border border-line bg-card p-6 shadow-sm sm:p-8">
          <h1 className="text-2xl font-semibold text-ink">{title}</h1>
          <p className="mt-1 mb-6 text-sm text-muted">{subtitle}</p>
          {children}
        </section>

        <p className="mt-4 text-center text-sm text-muted">{footer}</p>
      </div>
    </main>
  );
}
