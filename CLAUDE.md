# Me Picó

PWA de pesca recreativa en Chile: bitácora de salidas, spots, equipo y álbum de especies. Funciona completa sin señal. Proyecto personal de Joako, para él y unos pocos amigos. No es comercial.

**Estado:** plan de la Fase 1 aprobado por Joako el 30-12-2026. Las tareas van en orden en `docs/roadmap.md`.

## Cómo trabajar

- Hablarle a Joako en español de Chile, cercano y claro. Código, tablas y commits en inglés. Textos de la interfaz en español (es-CL).
- Separar lo que se sabe de lo que se supone. No inventar APIs, licencias ni normas: si depende de algo externo, decir qué verificar y dónde.
- Costo $0. Avisar **antes** de cualquier cosa que pueda generar un cobro.
- Decisión técnica importante: un ADR corto en `docs/adr/` (contexto, opciones, decisión, consecuencias). Solo Joako pasa un ADR a "aceptado".
- Una rama por tarea, PR con descripción, commits chicos con Conventional Commits.

## Dónde está cada cosa

| Documento | Contenido |
|---|---|
| `docs/vision.md` | Problema, usuarios, alcance |
| `docs/architecture.md` | Stack, sincronización, límites, riesgos |
| `docs/data-model.md` | Tablas, ficha, RLS |
| `docs/roadmap.md` | Fases y tareas |
| `docs/research.md` | APIs, licencias y normas: verificado y pendiente |
| `docs/ideas.md` | Propuestas sin aprobar |
| `docs/adr/` | Decisiones |

## Reglas que no se rompen

1. **Guardar nunca depende de la red.** Las pantallas leen y escriben en Dexie. Solo el motor de sync habla con las tablas de Supabase.
2. **Dato y marca de pendiente, en la misma transacción.** Se escribe solo con `create`, `update` y `remove` de `apps/web/src/db/write.ts`. `settle` y `receive`, del mismo archivo, son solo para el motor de sync, y `restore` para importar un respaldo.
3. **Los ids se crean en el celular.** Todo envío se puede repetir sin duplicar.
4. **Borrar es `deleted_at`.**
5. **RLS en toda tabla y bucket, con prueba** de que otro usuario no lee ni escribe.
6. **Migraciones que solo agregan.** Hay celulares con versiones viejas y datos sin subir. Una columna nueva también necesita valor por defecto al leer respaldos viejos (`packages/domain/src/backup.ts`).
7. **Spots privados por defecto.** Compartido con amigos es el punto exacto. A un desconocido nunca le llega, tampoco por API.
8. **Las normas avisan y no bloquean.** Siempre con fuente y fecha de revisión. La app nunca dice que algo es legal. Ante contradicción, la regla más estricta.
9. **La ficha de bitácora respeta el orden de campos** de `docs/data-model.md`.
10. **Una medida sin origen no se guarda:** `measured` o `estimated`.
11. **Lo desconocido no es válido.** Si a una caña le falta el rango, la validación responde "no puedo revisarlo".

## Nunca en el repo (es público)

Spots reales, fotos, correos, ubicación de casa ni claves. Los datos de cada persona van en `seed/private/`, fuera de git. Los ejemplos y pruebas usan lugares inventados. La clave `service_role` de Supabase no se usa en el front.

## Convenciones

- Unidades en el nombre: `length_cm`, `weight_g`, `rated_kg`.
- Horas en UTC en la base, `America/Santiago` en pantalla. "El mismo día" es siempre el día local.
- La lógica sin pantalla ni red va en `packages/domain`, con pruebas.
- Los textos de la interfaz van en `apps/web/src/texts.ts`, no sueltos en los componentes.
- Colores y letra salen de `apps/web/src/styles.css`. Se usa al sol y con las manos mojadas: texto oscuro sobre blanco y botones de 52 px o más. El rojo del flotador marca lo activo, no se usa en texto.
- Todo dato de especie o norma guarda fuente, licencia si aplica, y fecha.

## Comandos

Node 22.22 o superior y pnpm (la versión la fija `package.json`).

| Comando | Hace |
|---|---|
| `pnpm install` | Instala todo |
| `pnpm dev` | App en local, sin service worker |
| `pnpm build` | App lista para publicar, en `apps/web/dist` |
| `pnpm check` | Tipos, lint y formato. Tiene que pasar antes de cada PR |
| `pnpm test` | Pruebas unitarias. También tiene que pasar |
| `pnpm test:e2e` | Compila y prueba la app en un Android simulado, también sin conexión. La primera vez: `pnpm --filter @me-pico/web exec playwright install chromium` |
| `pnpm format` | Corrige el formato |

TypeScript queda en 6.0 mientras `typescript-eslint` no acepte la versión 7.

GitHub Actions corre `check`, `test`, `test:e2e` y `test:db` en cada PR. Las pruebas de pantalla terminan en `.e2e.ts` y las de la nube en `.db.ts`, para que Vitest no las tome.

Las variables están en `apps/web/.env.example`. Sin las de Supabase la app funciona, pero no muestra la cuenta. `.env.e2e` es solo para las pruebas de pantalla.

La nube se prueba en local, con Docker andando y sin tocar la de verdad:

| Comando | Hace |
|---|---|
| `pnpm db:start` / `pnpm db:stop` | Prende y apaga una Supabase local. Al apagar se borran sus datos |
| `pnpm db:reset` | La rehace desde las migraciones |
| `pnpm test:db` | Permisos con dos usuarios y conflictos. Obligatorio si cambia algo en `supabase/` |

## Publicación

Vercel, plan gratis, con "Root Directory" en `apps/web`. `main` va a producción y cada PR tiene su vista previa. La configuración está en `apps/web/vercel.json`.
