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
13. [Asistente (chat)](#asistente-chat)
14. [Mails de confirmación (Vercel Function)](#mails-de-confirmación-vercel-function)
15. [Testing](#testing)
16. [Despliegue en Vercel](#despliegue-en-vercel)
17. [Problemas frecuentes](#problemas-frecuentes)
18. [Seguridad](#seguridad)
19. [Limitaciones conocidas](#limitaciones-conocidas)
20. [Mejoras futuras](#mejoras-futuras)
21. [Flujo de trabajo](#flujo-de-trabajo)
22. [Equipo](#equipo)

## Funcionalidades

- **Home público** con la propuesta de Escala Pay, cómo funciona y quiénes somos; con sesión iniciada lleva directo al dashboard.
- **Registro e inicio de sesión** con validación en vivo: lo que ya está mal (un número en el nombre, un espacio en el email) se avisa al instante, y lo incompleto, al salir del campo. Rutas protegidas y confirmación antes de cerrar sesión.
- **Dashboard:** primero los saldos en USD, EUR y ARS (con el código de la moneda, ej. `ARS 8.000.000,00`), después las operaciones rápidas, el valor total estimado de la wallet y las tasas de cambio del momento.
- **Operaciones:** depositar, comprar divisas (cotizar y confirmar antes de que venza la cotización) y retirar. Una operación nunca se cobra dos veces, aunque se pierda la respuesta.
- **Movimientos:** historial con filtros por tipo, moneda y fechas, y paginación.
- **Tasas:** historial por par de monedas con gráfico y períodos de 7, 30 y 90 días o personalizado.
- **Asistente flotante:** chat de ayuda con saludo, preguntas frecuentes siempre a mano y conversación que se conserva al recargar la página. Disponible en todas las pantallas con sesión.
- **Mails de confirmación:** después de cada depósito, retiro o compra confirmados, el usuario recibe un email (Vercel Function + AWS SES).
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

### Variables de la función de mails (solo en Vercel)

Las usa la Vercel Function `api/transaction-email.ts`, que corre en el servidor de Vercel. **No llevan el prefijo `VITE_`**, así que nunca llegan al navegador. No van en el `.env` local: se cargan en _Settings → Environment Variables_ de Vercel, para Production y Preview.

| Variable | Tipo | Descripción |
| -------- | ---- | ----------- |
| `EMAIL_FUNCTION_SECRET` | Secreta | Secreto compartido con el backend. El backend lo manda en `Authorization: Bearer` |
| `AWS_ACCESS_KEY_ID` | Secreta | Clave del usuario IAM con permiso para enviar con SES |
| `AWS_SECRET_ACCESS_KEY` | Secreta | Clave secreta de ese usuario |
| `AWS_REGION` | Configuración | Región de SES donde está verificado el remitente (ej. `eu-north-1`) |
| `SES_FROM_EMAIL` | Configuración | Remitente verificado en SES |

En el backend (Railway) van `EMAIL_FUNCTION_URL` (la URL de la función en producción) y el mismo `EMAIL_FUNCTION_SECRET`.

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
api/
└── transaction-email.ts   Vercel Function: envía el mail de confirmación con AWS SES
server/
└── email/          Lógica de la función: validación (Zod), secreto compartido y plantillas del mail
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
│   └── chatbot/    Asistente flotante (POST /chat) e historial en sessionStorage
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

## Asistente (chat)

El asistente responde consultas sobre Escala Pay con `POST /chat`. **Al backend se le manda solo el mensaje nuevo** (`{ message }`): ni el historial ni el `userId`. Cada pregunta se responde por separado y no se gastan más tokens por tener una conversación larga.

- **Historial al recargar.** La conversación se guarda en `sessionStorage` con la clave `escalapay.chat.<userId>`, así un usuario no ve la de otro. Sobrevive a la recarga y se borra al cerrar la pestaña. Se guardan como máximo los **últimos 30 mensajes** (`chatbot.storage.ts`).
- **Lo guardado se valida.** Al leer se valida con Zod (`safeParse`). Si el dato está roto o lo editaron desde las DevTools, el chat arranca vacío en vez de romperse. Si el storage no está disponible, el chat funciona igual, solo en memoria.
- **Se borra al cerrar sesión.** `clearSession()` (en `AuthContext`) llama a `clearAllChatHistories()`, así se borra tanto al tocar "Cerrar sesión" como cuando el backend responde 401. No se borra al desmontar el componente porque `StrictMode`, en desarrollo, monta y desmonta a propósito y borraría el historial al cargar.
- **Saludo armado en el front.** El saludo ("¡Hola, {nombre}! Soy el asistente…") no se envía al backend ni se guarda: no gasta tokens ni ocupa lugar de los 30 mensajes.
- **Preguntas frecuentes siempre a mano.** Con el chat vacío van debajo del saludo, en un solo scroll (pensado para pantallas chicas). Con conversación, se abren y cierran con "Ver preguntas frecuentes".
- **Límite del backend.** 5 mensajes por minuto por usuario. Con un `429`, el envío se bloquea 60 s con una cuenta regresiva.

## Mails de confirmación (Vercel Function)

La consigna pide enviar un email después de cada transacción con una Vercel Function y el SDK de AWS SES. La función vive en este repositorio (`api/transaction-email.ts`) y la llama el backend:

1. El backend confirma la operación (depósito, retiro o compra) y hace el `COMMIT` en PostgreSQL.
2. Recién después llama a `POST /api/transaction-email` con el secreto compartido. Solo lo hace para operaciones nuevas: un reintento con la misma clave de idempotencia no manda otro mail. Si la función falla o tarda más de 5 s, la operación **no** se deshace: el mail es un aviso, no parte del movimiento de plata.
3. La función valida el pedido y envía el mail con `@aws-sdk/client-sesv2` (`SendEmailCommand`, texto y HTML en UTF-8).

| Respuesta | Cuándo |
| --------- | ------ |
| `202` `{ messageId }` | El mail se entregó a SES |
| `400 VALIDATION_ERROR` | El body no es JSON o no cumple el esquema de Zod (`server/email/transactionEmail.schema.ts`) |
| `401 UNAUTHORIZED` | Falta el secreto o no coincide |
| `405 METHOD_NOT_ALLOWED` | No es `POST` |
| `500 INTERNAL_SERVER_ERROR` | Faltan variables de entorno: la función nunca queda abierta |
| `502 EMAIL_SEND_FAILED` | SES rechazó el envío. En el log queda solo el nombre del error, nunca datos del usuario |

- **El secreto se compara en tiempo constante.** Se comparan los hashes SHA-256 con `timingSafeEqual`, para no dar pistas por el tiempo de respuesta.
- **El proxy no la tapa.** En `vercel.json`, el rewrite de `/api/*` hacia Railway excluye `transaction-email`, para que esa ruta la atienda la función.
- **En local no corre.** `npm run dev` (Vite) no ejecuta Vercel Functions: la lógica se prueba con los tests de `server/` y la función con el deploy de Preview de cada PR.

## Testing

La suite tiene **74 archivos y 621 tests** con Vitest y React Testing Library (entorno jsdom). Cada test está al lado del archivo que prueba (`Archivo.test.tsx`).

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
| `features/chatbot` | 9 | Validación del mensaje, límite por minuto, errores, historial guardado (recarga, otro usuario, datos rotos), saludo y preguntas frecuentes |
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
3. Para los mails, cargar también las [variables de la función](#variables-de-la-función-de-mails-solo-en-vercel), en Production y Preview, marcando las secretas como _Sensitive_.
4. `vercel.json` ya incluye el rewrite que necesita una SPA para que las rutas funcionen al recargar, y el proxy de `/api` hacia Railway (menos `/api/transaction-email`, que es la función).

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

- **Ninguna clave en el navegador.** Las claves de los proveedores de tasas y de la IA viven solo en el backend. Las de AWS y el secreto compartido están en las variables de Vercel, sin prefijo `VITE_`: solo las lee la función de mails en el servidor y nunca llegan al navegador. El código del navegador solo usa `VITE_API_URL` y `VITE_USE_MOCKS`, que no son secretas.
- **Función de mails protegida.** Exige el secreto compartido (comparado en tiempo constante) y valida todo el body con Zod antes de enviar.
- **Historial del chat acotado.** Se guarda en `sessionStorage` (no en `localStorage`), se valida al leerlo y se borra al cerrar sesión.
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
- **Mails en modo Sandbox de AWS SES.** La cuenta de SES está en Sandbox: los correos solo llegan a direcciones verificadas en SES (en la misma región que `AWS_REGION`) y hay un máximo de 200 por día. Para mandar a cualquier dirección hay que pedirle a AWS el acceso a producción.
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
