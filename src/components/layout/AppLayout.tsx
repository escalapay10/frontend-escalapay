import { Outlet } from 'react-router-dom';
import { ChatbotWidget } from '../../features/chatbot/components/ChatbotWidget';
import { Navbar } from './Navbar';

/**
 * Layout de la app autenticada: Navbar + contenido.
 *
 * SLOT DEL CHATBOT (FE-7 — Seba): <ChatbotWidget /> va dentro del div #chatbot-slot (ya es
 * `fixed`), así no hace falta createPortal y el historial del chat sobrevive al cambiar de página.
 * El `pb-24` del <main> deja lugar para la burbuja: al llegar al final de la página, el último
 * botón (ej. "Siguiente" en Movimientos) queda por encima de ella y no tapado.
 */
export function AppLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 sm:px-6">
        <Outlet />
      </main>

      <div id="chatbot-slot" className="fixed right-4 bottom-4 z-40">
        <ChatbotWidget />
      </div>
    </div>
  );
}
