# Arquitectura

Estado al 30-12-2026. Decisiones aprobadas por Joako ese día.

## Resumen

La app vive en el celular. Cada pantalla lee y escribe en una base local (IndexedDB). Un proceso aparte copia los cambios a Supabase cuando hay señal. Si la nube está caída, pausada o sin señal, la app no se entera.

```mermaid
flowchart LR
  subgraph phone["Celular (PWA)"]
    UI["Pantallas React"]
    DOM["packages/domain<br/>reglas y validaciones"]
    DB[("Dexie / IndexedDB<br/>datos, fotos, cola")]
    SYNC["Motor de sync"]
    SW["Service worker<br/>app guardada"]
    UI --> DOM
    UI <--> DB
    DB <--> SYNC
    SW --> UI
  end
  subgraph cloud["Supabase (plan gratis)"]
    AUTH["Auth"]
    PG[("Postgres<br/>RLS en todas las tablas")]
    ST[("Storage<br/>fotos privadas")]
  end
  VERCEL["Vercel<br/>archivos estáticos"] --> SW
  SYNC <--> PG
  SYNC <--> ST
  UI --> AUTH
  MAP["OpenFreeMap"] --> UI
  METEO["Open-Meteo<br/>Fase 2"] -.-> UI
```

## Decisiones

| ADR | Tema | Decisión | Estado |
|---|---|---|---|
| [0001](adr/0001-frontend-framework.md) | Front | React + Vite | **Aceptado** |
| [0002](adr/0002-offline-sync.md) | Sin conexión | Dexie con cola de cambios propia | **Aceptado** |
| [0003](adr/0003-gear-model.md) | Equipo | Una tabla por tipo, líneas y líderes juntos | **Aceptado** |
| [0004](adr/0004-map-provider.md) | Mapas | MapLibre + OpenFreeMap | **Aceptado** |
| [0005](adr/0005-spot-privacy.md) | Privacidad de spots | Privado por defecto, exacto para amigos | **Aceptado**, salvo la parte pública |
| [0006](adr/0006-backend-and-accounts.md) | Nube y cuentas | Supabase, cuentas solo por invitación | **Aceptado** |
| [0007](adr/0007-regulation-checks.md) | Revisión de normas | En el celular, no en un trigger | **Aceptado** (Fase 2) |

## Stack

Versiones publicadas en npm al 30-12-2026. Se fijan en el lockfile al crear el repo.

| Pieza | Elección | Para qué |
|---|---|---|
| UI | React 19, Vite 8, TypeScript | |
| Rutas | React Router 8, modo SPA | Rutas con ids creados en el celular |
| PWA | vite-plugin-pwa 2 (Workbox) | Precarga la app completa |
| Datos locales | Dexie 4 + dexie-react-hooks | Las pantallas se actualizan solas al cambiar la base |
| Formularios | Zod | Un solo esquema valida formulario, importación y datos bajados |
| Mapa | MapLibre GL 6 con OpenFreeMap | Se carga solo al abrir un mapa. `VITE_MAP_STYLE_URL` cambia el proveedor |
| Estilos | Tailwind 4 | |
| Nube | Supabase (Postgres, Auth, Storage) | PostGIS se activa cuando algo lo use |
| Pruebas | Vitest, Playwright | Lógica y flujos sin conexión. La RLS se prueba con Vitest por la misma API que usa la app, contra una Supabase local |

**Lo que no usamos, y por qué**

- *TanStack Query*: los datos salen de Dexie, no de la red.
- *Edge Functions*: en las Fases 1 y 2 no hacen falta. Open-Meteo no pide clave y se puede llamar desde el celular. Así, además, cada persona usa su propia IP y no la compartida de un servidor.
- *Turborepo*: con una app y un paquete, pnpm workspaces basta.
- *Librería de i18n*: los textos van en un solo archivo tipado (`es-CL`). Cuando exista un segundo idioma se agrega la librería.

## Estructura del repo

```text
apps/web/            PWA (pantallas, base local, sync)
packages/domain/     Lógica pura, sin React ni red: validaciones de equipo,
                     unidades, código de ficha, revisión de normas
supabase/            Migraciones, pruebas de RLS, datos públicos de ejemplo
seed/private/        Datos reales de cada uno. Fuera de git
docs/                Esta documentación
```

## Sincronización

### Estado de cada registro

Lo ve el usuario en cada salida, con un contador general de pendientes.

```mermaid
stateDiagram-v2
  [*] --> Pendiente: guardar en el celular
  Pendiente --> Enviando: hay señal
  Enviando --> Sincronizado: la nube confirma
  Enviando --> Pendiente: sin red o error del servidor
  Enviando --> ConError: la nube lo rechaza
  ConError --> Pendiente: el usuario corrige
  Sincronizado --> Pendiente: editar o borrar
```

### Guardar y subir

```mermaid
sequenceDiagram
  participant P as Pantalla
  participant D as Dexie
  participant S as Sync
  participant N as Supabase
  P->>D: transacción: registro + marca de pendiente
  D-->>P: guardado (sin red)
  Note over S: al abrir, al volver la señal,<br/>tras guardar o con el botón
  S->>D: leer marcas en orden de dependencias
  S->>N: upsert por id
  N-->>S: fila final, con número de revisión
  S->>D: guardar fila y quitar la marca si no cambió mientras tanto
  S->>N: subir fotos pendientes
  S->>N: traer filas con revisión mayor a la última
  N-->>S: cambios
  S->>D: aplicar, salvo filas con marca pendiente
```

### Reglas

1. **El id se crea en el celular** (`crypto.randomUUID()`). Reintentar un envío nunca duplica.
2. **La cola guarda marcas, no copias.** Cada marca dice "esta fila cambió". Al enviar se lee la fila actual. Cien ediciones sin señal son un solo envío.
3. **Registro y marca se escriben en la misma transacción.** No puede quedar un dato sin marca.
4. **Orden de subida:** equipo, combos, spots, salidas, capturas, fichas de foto y al final los archivos de foto. Así ninguna fila llega antes que aquello a lo que apunta.
5. **Antes de cada envío se revisa de quién es la sesión.** Los datos de una persona nunca suben con la cuenta de otra.
6. **Conflictos: gana la última edición, por fila completa**, según `edited_at`. Un trigger descarta en la nube una edición más vieja que la guardada, o la misma repetida, y devuelve la fila que quedó. Con un celular por persona, y cada uno editando solo lo suyo, el caso es raro.
7. **Borrar es marcar `deleted_at`.** El otro lado se entera y no reaparece.
8. **Bajar es incremental**, por un número de revisión (`rev`) que asigna la nube. El celular recuerda hasta dónde vio en cada tabla. Primero sube lo suyo y después baja. Una fila que no entiende, de una versión más nueva de la app, se vuelve a pedir hasta que se actualice. Se repite un tramo chico de revisiones ya vistas, porque dos transacciones simultáneas pueden confirmarse en desorden. Repetir es inofensivo.
9. **Una sola sincronización a la vez**, con Web Locks, aunque haya dos pestañas abiertas.
10. **Error de red o de servidor:** se reintenta con espera creciente. **Rechazo de datos:** la marca guarda el error, no traba al resto y se reintenta al abrir la app o al editar.
11. **Las fotos van aparte.** Se comprimen en el celular, suben a `{owner_id}/{photo_id}` después de los datos, y se bajan solo al mirarlas. La que se bajó queda en el celular. `uploaded_at` dice que la imagen está en la nube: si se borra la foto, la imagen también se borra de allá y vuelve a quedar vacío.

### Cambios de esquema

Un celular puede pasar semanas sin abrir la app y después subir datos con una versión vieja. Por eso:

- Las migraciones de la nube solo **agregan**. Renombrar o borrar se hace en dos versiones separadas.
- La base local se versiona con Dexie desde el primer día, y cada salto de versión tiene prueba.
- Cuando hay versión nueva la app avisa y el usuario decide cuándo recargar, nunca en medio de un formulario.

### Diferencias entre celulares

| | Android | iPhone |
|---|---|---|
| Instalación | Aviso del navegador | Manual, desde "Agregar a inicio". La app muestra los pasos |
| Sync en segundo plano | Posible, como extra | [No existe](https://caniuse.com/background-sync). Se sincroniza al abrir |
| Riesgo de borrado local | Bajo | Safari puede borrar datos de webs no instaladas tras 7 días de uso. Instalada lleva su propia cuenta |

En ambos se pide almacenamiento persistente. Si la app no está instalada en iPhone y hay pendientes, se advierte.

### Cuenta y datos locales

- **La app se usa sin cuenta.** Entrar, desde Ajustes y con señal, solo hace falta para respaldar. Lo registrado antes se conserva.
- La app nunca espera a la nube para abrir. El celular recuerda de quién son los datos en la tabla local `account`.
- Otra cuenta no puede entrar mientras el celular tenga datos de alguien: primero hay que cerrar esa sesión.
- Si la sesión vence, se sigue registrando. Solo se detiene la sincronización hasta volver a entrar.
- Cerrar sesión borra la base local. Siempre pide confirmación, y si hay registros que no están en la nube dice cuántos se pierden.

## Fotos

Supuesto de tamaño: 250 KB por foto comprimida, unas 4.000 fotos en el GB gratis. Se mide con fotos reales en la Fase 1.

1. Se lee la fecha del EXIF para ofrecer la hora de la captura. Solo en JPEG, y tomada como hora de Chile. El GPS no se lee: el lugar viene del spot de la salida.
2. Se redibuja en WebP, 1.600 px de lado mayor. Redibujar elimina el EXIF, GPS incluido.
3. Si el navegador no sabe crear WebP, se usa JPEG. **Hay que probarlo en un iPhone real.**
4. La original queda en la galería del celular. La app no la guarda.

## Respaldo

Ajustes, "Exportar todo", crea `me-pico-AAAA-MM-DD.zip` en el celular, también sin señal:

| Archivo | Contenido |
|---|---|
| `me-pico.json` | Todas las tablas, con lo borrado. Es lo que lee "Importar". Lleva número de formato y el id de la cuenta, no el correo |
| `salidas.csv` | Una línea por captura, o por salida sin captura, en el orden de la ficha. Separada con punto y coma y con coma decimal, como la espera una planilla configurada para Chile |
| `fotos/{id}.webp` | Las imágenes. Con señal, antes se traen las que solo están en la nube. Si alguna falta, lo dice |

Al importar:

- Se lee y se valida el archivo completo antes de tocar algo, y se guarda todo o nada.
- Los ids son los mismos, así que importar dos veces no duplica.
- Si un registro cambió después del respaldo, queda lo más nuevo. **La excepción es lo borrado: vuelve**, con una fecha de edición nueva para que la nube lo acepte. La foto que se cambió por otra no vuelve.
- Todo queda pendiente de subir, también las fotos. Así sirve aunque la nube se haya perdido, a cambio de gastar datos subiéndolas de nuevo.
- Si el celular está vacío y la nube recuerda un borrado posterior, al entrar gana ese borrado. Para recuperar algo borrado hay que importar con la sesión abierta.
- El respaldo de otra cuenta se avisa antes. Mientras los registros originales existan en la nube, ella los rechaza en la cuenta nueva.

El zip lo hace `@zip.js/zip.js` (BSD-3), que trabaja foto por foto y no con todas a la vez en memoria. Se descarga aparte y queda guardado para usarse sin señal. **Hay que probar la descarga en un iPhone real** con la app instalada.

## Mapa sin señal

En Spots, "Guardar el mapa para ir sin señal", se guarda lo que muestra el mapa: la zona completa o nada.

- El mapa pide todos sus archivos por `apps/web/src/map/savedMap.ts`, que busca primero en el celular (`map_files`) y después en la red.
- Las piezas se guardan por fuente y posición, no por dirección: OpenFreeMap cambia la dirección con cada actualización.
- Se respetan sus [condiciones](https://openfreemap.org/tos/), revisadas el 31-12-2026: hasta 3.000 piezas y 50 MB por descarga, con 4 pedidos a la vez. La app se limita a 1.000 piezas, unos 50 km de lado.
- No se sube ni entra al respaldo. Cerrar sesión lo borra, porque dice dónde pesca alguien.
- No se actualiza solo. Para renovarla se borra y se guarda de nuevo.
- **Falta medir** cuánto pesa una zona real. La app lo muestra al terminar.

## Seguridad

- RLS en todas las tablas y en el bucket de fotos, con pruebas que intentan leer y escribir datos ajenos.
- El bucket es privado. Las fotos se piden con la sesión del usuario.
- La clave `anon` de Supabase es pública por diseño. La `service_role` nunca entra al front ni al repo.
- El repo es público: sin spots reales, fotos ni datos personales.

## Costos y límites

| Servicio | Límite gratis | Qué pasa si se llega |
|---|---|---|
| [Supabase](https://supabase.com/pricing.md) | 500 MB base, 1 GB archivos, 5 GB de tráfico, 2 proyectos, **sin respaldos** | Las fotos dejan de subir y quedan en el celular |
| [Pausa de Supabase](https://supabase.com/docs/guides/platform/free-project-pausing.md) | Tras una semana con poca actividad | La app sigue. Se reactiva a mano, hasta 1 año después |
| [Vercel Hobby](https://vercel.com/docs/plans/hobby.md) | 100 GB al mes, uso no comercial | Sobra |
| [Open-Meteo](https://open-meteo.com/en/terms) | 10.000 llamadas al día, no comercial | Sobra |
| [OpenFreeMap](https://openfreemap.org/tos/) | Sin garantía de servicio. Zonas de hasta 3.000 tiles y 50 MB | El GPS y los pines siguen, sin mapa de fondo |

Como el plan gratis no respalda, exportar todo a un archivo entra en la Fase 1. Ver [Respaldo](#respaldo).

## Riesgos

| Riesgo | Qué hacemos |
|---|---|
| El motor de sync es nuestro y puede perder datos | Es lo más probado del proyecto: pruebas de corte a mitad de envío, reintento y edición durante el envío. Plan B: RxDB |
| iPhone borra datos locales | Instalar, almacenamiento persistente, contador de pendientes y exportación |
| Una norma cargada con error | Fuente y fecha visibles, revisión humana antes de activar, y la app nunca dice "es legal" |
| Un amigo deja de compartir un spot y queda copia en el otro celular | Se resuelve en la Fase 4 comparando la lista completa de lo compartido. Quien ya vio el punto pudo anotarlo |
