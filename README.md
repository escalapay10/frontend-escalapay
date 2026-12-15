# Escala Pay — Frontend

Billetera digital multidivisa (USD, EUR, ARS) pensada para viajeros. Este repositorio contiene **solo el frontend**; el backend (Express + PostgreSQL) vive en su propio repositorio.

> Proyecto Final Full Stack de Henry · Equipo **Escala Pay**.
> Todas las operaciones son simuladas: no se usa dinero real.

- **App en producción:** https://frontend-escalapay.vercel.app
- **API (backend en Railway):** https://back-escalapay-production.up.railway.app/api
- **Repositorio del backend:** https://github.com/escalapay10/back-escalapay

## Índice

1. [Funcionalidades](#funcionalidades)
2. [Stack](#stack)
3. [Instalación y setup local](#instalación-y-setup-local)
4. [Variables de entorno](#variables-de-entorno)
5. [Scripts](#scripts)
6. [Estructura del proyecto](#estructura-del-proyecto)
7. [Decisiones técnicas](#decisiones-técnicas)
8. [Autenticación](#autenticación)
9. [Saldos (dashboard)](#saldos-dashboard)
10. [Montos](#montos)
11. [Operaciones](#operaciones)
12. [Operaciones con dinero: respuestas perdidas](#operaciones-con-dinero-respuestas-perdidas)
13. [Testing](#testing)
14. [Despliegue en Vercel](#despliegue-en-vercel)
15. [Problemas frecuentes](#problemas-frecuentes)
16. [Seguridad](#seguridad)
17. [Limitaciones conocidas](#limitaciones-conocidas)
18. [Mejoras futuras](#mejoras-futuras)
19. [Flujo de trabajo](#flujo-de-trabajo)
20. [Equipo](#equipo)

## Funcionalidades

- **Home público** con la propuesta de Escala Pay, cómo funciona y quiénes somos; con sesión iniciada lleva directo al dashboard.
- **Registro e inicio de sesión** con validación en vivo: lo que ya está mal (un número en el nombre, un espacio en el email) se avisa al instante, y lo incompleto, al salir del campo. Rutas protegidas y confirmación antes de cerrar sesión.
- **Dashboard:** saldos en USD, EUR y ARS, valor total estimado de la wallet, operaciones rápidas y tasas de cambio del momento.
- **Operaciones:** depositar, comprar divisas (cotizar y confirmar antes de que venza la cotización) y retirar. Una operación nunca se cobra dos veces, aunque se pierda la respuesta.
- **Movimientos:** historial con filtros por tipo, moneda y fechas, y paginación.
- **Tasas:** historial por par de monedas con gráfico y períodos de 7, 30 y 90 días o personalizado.
- **Asistente flotante:** chat de ayuda con preguntas frecuentes, disponible en todas las pantallas con sesión.
- **Mobile-first y accesible:** probado de 320 px a escritorio, también con letra grande del sistema.

## Stack

- React 19 + TypeScript (archivos `.tsx`) creado con Vite
- React Router, axios, Tailwind CSS
- Vitest + React Testing Library
- ESLint + Prettier
- Despliegue en Vercel

## Requisitos

- Node.js **20.19 o superior** (o 22.12+), requisito de Vite
- npm

## Instalación y setup local

```bash
# 1. Clonar el repositorio y entrar a la carpeta
git clone https://github.com/escalapay10/frontend-escalapay.git
cd frontend-escalapay

# 2. Instalar dependencias
npm install

# 3. Crear el archivo de variables de entorno
cp .env.example .env          # en Windows (PowerShell): copy .env.example .env

# 4. Levantar el servidor de desarrollo
npm run dev
```

La app queda disponible en `http://localhost:5173`.

## Variables de entorno

Solo las variables con prefijo `VITE_` llegan al navegador. **Nunca** se guardan API keys en el frontend: las claves de los proveedores de tasas y de IA viven únicamente en el backend.

| Variable         | Descripción                                                                        |
| ---------------- | ---------------------------------------------------------------------------------- |
| `VITE_API_URL`   | URL base del backend **incluyendo el prefijo `/api`** (ej. `https://escalapay-backend.up.railway.app/api`) |
| `VITE_USE_MOCKS` | `true` usa datos simulados (sin backend); `false` usa el backend real en `VITE_API_URL` |

### Conexión con el backend: dos modos

| Modo | `VITE_API_URL` | Cuándo conviene |
| ---- | -------------- | --------------- |
| Directo | `https://back-escalapay-production.up.railway.app/api` | Cuando el backend ya habilitó CORS para el origen del front |
| Proxy | `/api` | Siempre funciona: las llamadas las reenvía el servidor de Vite (desarrollo) o Vercel (producción) al backend, así el navegador ve un solo origen y no aplica CORS |

El proxy está configurado en `vite.config.ts` (desarrollo) y en `vercel.json` (producción). Cambiar de modo es solo cambiar esa variable, y recordar reiniciar `npm run dev` o volver a desplegar en Vercel.

### Probar sin backend (mocks)

Con `VITE_USE_MOCKS=true` el login y el registro funcionan contra un backend simulado en memoria. Usuario de prueba:

- Email: `demo@escalapay.com`
- Contraseña: `Demo1234`

Los usuarios que registres con el mock se pierden al recargar la página (a propósito: no se guardan contraseñas en el navegador).

Para conectar con el backend real: `VITE_USE_MOCKS=false` y `VITE_API_URL` apuntando a Railway. Después de cambiar un `.env` hay que reiniciar `npm run dev`.

> **Vercel:** Vite incorpora las variables `VITE_*` en el momento del build. Si cambiás una en _Settings → Environment Variables_, hay que **volver a desplegar** para que tenga efecto.

## Scripts

| Comando                | Qué hace                                       |
| ---------------------- | ---------------------------------------------- |
| `npm run dev`          | Servidor de desarrollo                         |
| `npm run build`        | Verifica tipos (`tsc -b`) y genera el build    |
| `npm run preview`      | Sirve el build de producción localmente        |
| `npm test`             | Ejecuta los tests (Vitest) una vez             |
| `npm run test:watch`   | Tests en modo watch                            |
| `npm run lint`         | ESLint                                         |
| `npm run format`       | Formatea con Prettier                          |
| `npm run format:check` | Verifica el formato sin modificar archivos     |

## Estructura del proyecto

```
src/
├── app/            Router, providers y página 404
├── components/
│   ├── brand/      Logo
│   ├── layout/     AppLayout (con el lugar del chat) y Navbar
│   └── ui/         Button, Input, PasswordInput, Select, CurrencySelect,
│                   CurrencyFlag, ConfirmDialog, Spinner, ErrorMessage
├── features/
│   ├── home/       Página de bienvenida pública
│   ├── auth/       Login, registro, sesión y guards de rutas
│   ├── wallet/     Dashboard: saldos, total estimado, operaciones rápidas y tasas
│   ├── operations/ Depósito, compra de divisas y retiro
│   ├── transactions/ Historial de movimientos con filtros y paginación
│   ├── rates/      Historial de tasas con gráfico
│   └── chatbot/    Asistente flotante (POST /chat)
├── lib/            apiClient (axios), env, formateo, montos (money), UUID y validación en vivo
├── types/          Tipos compartidos con el backend
├── styles/         Tokens de diseño (Tailwind)
└── test/           Configuración de Vitest
```

## Decisiones técnicas

- **Una carpeta por funcionalidad.** Cada feature (`operations/`, `wallet/`, etc.) tiene sus componentes, páginas, mocks y su capa de API. Lo compartido vive en `components/`, `lib/` y `types/`. Así cada integrante trabaja en su carpeta y casi no hay conflictos entre ramas.
- **Los componentes no llaman al backend directamente.** Cada feature tiene un `*.api.ts` que hace el pedido, adapta la respuesta al tipo del front (por ejemplo, de snake_case a camelCase en el depósito) y convierte los errores en errores tipados con su `code`. Si cambia el contrato, se cambia en un solo lugar, y los tests pueden simular esa capa.
- **Mocks con el mismo contrato que el backend real.** Con `VITE_USE_MOCKS=true`, la misma función de API responde desde un backend simulado en memoria. Permitió avanzar sin depender de que cada endpoint estuviera listo, y probar casos difíciles de provocar a mano (respuesta perdida, cotización vencida).
- **El dinero nunca pasa por `Number`.** Los montos viajan como string y, cuando hay que operar (validar un monto, sumar el total estimado), se pasan a centavos con `BigInt`. Con `Number`, `0.1 + 0.2` no da `0.3`.
- **El front no calcula operaciones.** Comisiones, tasas aplicadas y saldos finales los calcula el backend; el front solo muestra la cotización y la confirma. El total estimado del dashboard es solo informativo.
- **Idempotencia en las operaciones con dinero.** Cada operación manda una clave única; si se pierde la respuesta, se bloquean los datos y se reintenta con la misma clave (ver [respuestas perdidas](#operaciones-con-dinero-respuestas-perdidas)).
- **Errores por `code`, no por texto.** Cada operación tiene su catálogo de mensajes en español para los `code` del backend. Si llega uno desconocido, se muestra un mensaje genérico y nunca el texto técnico.
- **Proxy `/api`.** En desarrollo (Vite) y en producción (Vercel) el navegador habla con su mismo origen y el servidor reenvía a Railway, así no depende de la configuración de CORS.
- **Mobile-first y accesibilidad.** Campos de 16 px (en iOS no hace zoom), botones de al menos 44 px, grillas que bajan de fila cuando no entra el contenido, mensajes de error asociados a cada campo y foco visible para navegar con teclado.
- **Validación en vivo con criterio.** Lo que ya es seguro que está mal (un número en el nombre, un espacio en el email, una confirmación que dejó de coincidir, un depósito por encima del máximo) se avisa al instante, porque escribir más no lo arregla. Lo incompleto ("C", "caro@gmai", un monto debajo del mínimo) se avisa al salir del campo o al enviar, para no marcar error en la primera letra. Es lo que recomiendan [Nielsen Norman Group](https://www.nngroup.com/articles/hostile-error-messages/) y [Baymard](https://baymard.com/blog/inline-form-validation). El error se va apenas se corrige.

## Autenticación

Endpoints del backend (todos bajo el prefijo `/api`, que va en `VITE_API_URL`):

- `POST /auth/register` y `POST /auth/login` → devuelven `{ token, user }`.
- `GET /auth/me` → ruta protegida; el front la usa para validar la sesión guardada al cargar la página.

Cómo funciona en el front:

- El token (JWT, dura 1 día y **no hay refresh token**) se envía en cada request con `Authorization: Bearer <token>` (interceptor de axios).
- Al cargar la página, si hay una sesión guardada se valida con `/auth/me`. Mientras tanto los guards muestran un spinner y no redirigen, para no expulsar a un usuario válido al recargar. Si el token venció, se limpia la sesión y se redirige a `/login`. Si no hay conexión para validar, se conserva la sesión (el backend vuelve a verificar el token en cada request).
- Si cualquier request protegido responde `401`, se cierra la sesión dentro de React y el guard redirige a `/login` **sin recargar la página**. En login y registro un `401` solo significa "datos incorrectos".
- Rutas privadas (`/dashboard`, etc.): sin sesión redirigen a `/login`. Con sesión, `/login` y `/register` redirigen al dashboard (o a la página que se quería ver).
- Los errores se interpretan por `code` (`INVALID_CREDENTIALS`, `EMAIL_ALREADY_EXISTS`, ...) y no por el texto del backend. El mensaje de credenciales incorrectas es el mismo para email inexistente y contraseña errónea.
- Contraseña: mínimo 8 caracteres (misma regla que el backend).

## Saldos (dashboard)

El dashboard pide `GET /api/wallet/balances` apenas hay sesión (el usuario se identifica por el token; nunca se envía un `walletId`). La pantalla consume un ViewModel (`balances.viewmodel.ts`) con las monedas siempre en el orden USD, EUR, ARS y maneja tres estados: **cargando**, **error con reintento** y **éxito**. Tres saldos en `0.00` se muestran como saldos (con la aclaración "Todavía no tenés fondos"), no como un estado vacío.

Con `VITE_USE_MOCKS=true` el usuario demo (`demo@escalapay.com`) tiene USD 1000.00 y una cuenta nueva arranca en cero.

Las **operaciones rápidas** (Depositar, Comprar, Retirar) y el botón **Cotizar ahora** abren directamente su pestaña en Operaciones (`/operations?tab=…`).

## Montos

Los montos viajan como **string** en la API para no perder precisión con los `NUMERIC` de PostgreSQL. En el front no se hacen cuentas con `Number` sobre dinero: solo se convierte para mostrar con `formatMoney` (`src/lib/format.ts`).

## Operaciones

La página `/operations` tiene tres pestañas, en este orden: **Depositar**, **Comprar** y **Retirar**. Cada una se puede abrir directo con `?tab=depositar`, `?tab=comprar` o `?tab=retirar`; sin `tab` (o con uno que no existe) se abre la primera. Después de cada operación se vuelven a pedir los saldos.

| Operación | Endpoint | Body | Reglas |
| --------- | -------- | ---- | ------ |
| Depósito | `POST /deposits` | `{ currency, amount, idempotencyKey }` | Mínimos: USD 2, EUR 2, ARS 1.500. Máximos: USD 5.000, EUR 5.000, ARS 8.000.000 (los límites exactos están permitidos). Hasta 2 decimales. |
| Cotización | `POST /quotes` | `{ sourceCurrency, targetCurrency, amount, mode: "SEND" }` | Mínimos: USD 5, EUR 5, ARS 10.000. Comisión del 1 %, incluida en el monto. Vence a los 60 s. |
| Compra | `POST /transactions` | `{ type: "BUY", quoteId, idempotencyKey }` | **`type: "BUY"` es obligatorio**: sin ese campo el backend responde `400 VALIDATION_ERROR`. |
| Retiro | `POST /withdrawals` | `{ currency, amount, idempotencyKey }` | Mínimos: USD 2, EUR 2, ARS 1.000. Saldo suficiente. Sin comisión. |

La compra se hace en dos pasos: primero se **cotiza** (el backend calcula y guarda la cotización con su vencimiento) y después se **confirma** con el `quoteId`. Si la cotización venció, hay que volver a cotizar.

Todos los montos se envían como string con punto decimal y sin separador de miles (`"1500.50"`); el usuario puede escribirlos con coma. Los errores se muestran según el `code` del backend (`INSUFFICIENT_FUNDS`, `QUOTE_EXPIRED`, `WITHDRAWAL_BELOW_MINIMUM`, `INVALID_AMOUNT`, ...), no según el texto.

## Operaciones con dinero: respuestas perdidas

Depósito, compra y retiro mandan una **clave de idempotencia** (UUID). Si se reintenta la misma operación con la misma clave, el backend devuelve la operación original y **no la procesa dos veces** (no acredita ni descuenta dos veces).

Cuando no llega la respuesta (sin conexión o error 5xx), el front no sabe si la operación se hizo. En ese caso:

- Se **bloquean** los datos (monto y monedas) y solo queda **Reintentar** con la misma clave.
- Se vuelven a pedir los saldos y un aviso pide **revisar los movimientos** antes de hacer otra operación, con un link a Movimientos.
- Si el reintento confirma la operación, se muestra el éxito. Si el backend responde que no se hizo, se desbloquea, pero el aviso de revisar los movimientos sigue visible.

**Limitación conocida:** la clave y el bloqueo viven en la memoria de la pantalla. Si la persona sale en ese estado (cambia de pestaña en Operaciones, recarga o vuelve atrás), el formulario vuelve limpio, sin aviso. Una operación nueva usa otra clave, así que lo que evita el cobro doble en ese caso es revisar los movimientos, que es lo que indica el aviso. Para cubrirlo, la operación pendiente tendría que guardarse fuera de la pantalla (por ejemplo, en `sessionStorage`).

Con `VITE_USE_MOCKS=true` se puede probar con montos especiales:

- `13,13` (depósito, compra y retiro): la operación se hace pero la respuesta se pierde. Al reintentar se confirma y se acredita o descuenta una sola vez.
- `14,14` (compra): el pedido se pierde antes de llegar. Si se reintenta antes de que venza la cotización, se compra una vez; si se reintenta después del minuto, responde que venció.

## Testing

La suite tiene **73 archivos y 599 tests** con Vitest y React Testing Library (entorno jsdom). Cada test está al lado del archivo que prueba (`Archivo.test.tsx`).

| Área | Archivos | Qué cubren |
| ---- | -------- | ---------- |
| `lib/` | 5 | Montos en centavos, formato, UUID, cliente HTTP y validación en vivo |
| `types/` | 1 | Que los tipos de saldos coincidan con el contrato del backend |
| `app/` y `components/` | 7 | Componentes compartidos (botón, inputs, selector de moneda, Navbar, logo) y la página 404 |
| `features/auth` | 8 | Login, registro (errores al instante y al salir del campo), sesión, rutas protegidas y errores |
| `features/home` | 3 | Home público |
| `features/wallet` | 11 | Saldos, total estimado (cálculo con centavos), tasas y dashboard |
| `features/operations` | 13 | Depósito, compra y retiro: validaciones, límites del depósito, errores, idempotencia, respuesta perdida y mocks |
| `features/transactions` | 5 | Filtros, paginación y formato de movimientos |
| `features/rates` | 9 | Historial de tasas, períodos y gráfico |
| `features/chatbot` | 8 | Validación del mensaje, límite por minuto y errores del chat |
| `server/` | 3 | Función de mails: validación del pedido, secreto compartido y armado del mail |

Los tests no usan el backend real ni el `.env`: `vite.config.ts` fuerza `VITE_USE_MOCKS=false` para probar la capa de API contra un fetch simulado.

```bash
npm test                                                # toda la suite una vez
npm run test:watch                                      # se vuelve a ejecutar al guardar
npx vitest run src/features/operations/amount.test.ts   # un solo archivo
npx vitest run -t "respuesta perdida"                   # solo los tests cuyo nombre contiene ese texto
```

El aviso "jsdom was created N times" es una nota de rendimiento, no un error. En computadoras lentas, si algún test falla por tiempo, conviene cerrar `npm run dev` y volver a ejecutar.

## Despliegue en Vercel

1. Importar el repositorio en Vercel (framework: Vite).
2. En _Settings → Environment Variables_ definir `VITE_API_URL` (URL del backend en Railway) y `VITE_USE_MOCKS=false`.
3. `vercel.json` ya incluye el rewrite que necesita una SPA para que las rutas funcionen al recargar.

## Problemas frecuentes

| Síntoma | Causa probable | Qué hacer |
| ------- | -------------- | --------- |
| Error de CORS o el login no responde en local | `VITE_API_URL` mal escrita (por ejemplo, sin `https:` o con `//` adelante) | Usar `/api` (modo proxy) y reiniciar `npm run dev` |
| "Credenciales incorrectas" con `demo@escalapay.com` | Ese usuario existe solo en los mocks | Con el backend real, registrar un usuario propio |
| Un cambio en el `.env` no tiene efecto | Vite lee las variables al arrancar | Reiniciar `npm run dev`; en Vercel, volver a desplegar |
| 404 al recargar una página en Vercel | Falta el rewrite de la SPA | Verificar que `vercel.json` esté en la raíz del repositorio |
| El dashboard muestra error en las tasas | El backend respondió 503 porque fallaron los proveedores de tasas | Tocar "Reintentar"; si persiste, revisar el backend |
| `npx tsc -b` dice `Cannot find module` después de un `git pull` | El pull trajo dependencias nuevas en `package.json`, pero no se instalaron | Ejecutar `npm install` |

## Seguridad

- **Ninguna clave en el front.** Las claves de los proveedores de tasas, de la IA y de AWS viven solo en el backend. El front solo usa `VITE_API_URL` y `VITE_USE_MOCKS`, que no son secretas.
- **Token en cada pedido.** El JWT viaja en `Authorization: Bearer`; si el backend responde 401, se cierra la sesión y se vuelve al login.
- **Sin detalles internos en pantalla.** Los errores se muestran con mensajes propios según su `code`, nunca con el texto técnico del backend.
- **Respuestas del chat como texto plano.** React las muestra como texto; nunca se interpretan como HTML.
- **Claves de idempotencia aleatorias.** Se generan con `crypto` y no con `Math.random()`, que no es suficientemente aleatorio.
- **`.env` fuera del repositorio.** Está en `.gitignore`; `.env.example` solo tiene los nombres de las variables.

## Limitaciones conocidas

- **Sesión en `localStorage`.** El token y el usuario se guardan ahí, y un script malicioso en la página podría leerlos. Lo más seguro serían cookies `httpOnly`, que requieren cambios en el backend. El token dura 1 día y no hay refresh token.
- **La operación pendiente vive en la memoria de la pantalla.** Ver la limitación en [respuestas perdidas](#operaciones-con-dinero-respuestas-perdidas).
- **El total estimado es aproximado.** Se calcula con las tasas de referencia del momento; puede diferir en centavos de multiplicar a mano, porque pasa por pesos.
- **Tasas cuando fallan los proveedores.** Si fallan los dos proveedores y venció la caché del backend, las tasas responden 503 y el front muestra un error con "Reintentar".
- **Mails en modo Sandbox (backend).** Los correos de confirmación de AWS SES solo llegan a direcciones verificadas.
- **Los mocks viven en memoria.** Los usuarios y operaciones simuladas se pierden al recargar la página.

## Mejoras futuras

- Migrar la sesión a cookies `httpOnly`, junto con el backend.
- Guardar la operación pendiente en `sessionStorage` para conservar el aviso si se recarga la página.
- Mostrar un mensaje específico cuando el monto supera los 16 dígitos enteros (hoy se rechaza con el mensaje general).
- En la compra, armar el body como `{ ...request, type: 'BUY' }` para que el valor fijo siempre prevalezca.

## Flujo de trabajo

- Nadie trabaja directo sobre `main`: ramas por persona/feature y Pull Request con revisión cruzada.
- Commits descriptivos con convención: `feat:`, `fix:`, `chore:`, `docs:`, `test:`.
- Antes de abrir un PR: `npm run build && npm test && npm run lint`.

## Equipo

Frontend: Carolina Betlienski y Sebastián Machello.
Equipo completo: Carolina Betlienski, Matías Gaitan, Sebastián Machello, Yeiny Zapata.
