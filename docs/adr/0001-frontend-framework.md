# 0001. Framework de front: React + Vite

**Estado:** aceptado por Joako el 30-12-2026.

## Contexto

La app tiene que abrir, navegar y guardar sin señal. Los ids se crean en el celular, así que hay rutas como `/salidas/<id>` que el servidor no conoce. El backend es Supabase. Joako tiene más experiencia con React y Next.js.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **React + Vite + vite-plugin-pwa** | React conocido. La app completa queda precargada | Router y estructura se eligen a mano |
| Next.js + Serwist | Lo más conocido | Su servidor casi no aporta aquí. Recargar sin señal [falla sin un service worker](https://nextjs.org/docs/app/guides/offline-support.md) y el modo estático [no admite rutas con ids desconocidos al compilar](https://nextjs.org/docs/app/guides/static-exports) |
| SvelteKit | Liviano | Hay que aprenderlo y no resuelve nada que React no resuelva |

## Decisión

React + Vite como SPA, con vite-plugin-pwa y React Router.

## Consecuencias

- Vercel solo entrega archivos estáticos.
- No hay renderizado en servidor. No importa: la app es privada y no necesita aparecer en buscadores.
- vite-plugin-pwa 2.0.0 declara soporte para Vite 8 (revisado en npm el 30-12-2026).
