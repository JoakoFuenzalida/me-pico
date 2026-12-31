# Roadmap

| Fase | Resultado | Estado |
|---|---|---|
| **1. MVP sin conexión** | Registrar salidas, capturas, spots y equipo sin señal, con respaldo en la nube | **Aprobada** el 30-12-2026 |
| 2 | Condiciones automáticas, álbum con desbloqueo, normas al guardar | Borrador |
| 3 | Estadísticas, probabilidad de pique, logros | Idea |
| 4 | Amigos, spots compartidos, feed, ligas | Idea |
| 5 | Reconocimiento y medición por foto | Idea |

## Fase 1

El orden busca que la app **sirva en el celular lo antes posible**. Al terminar el bloque B ya se puede registrar en terreno. La nube llega en el bloque E y sube todo lo registrado antes.

Tamaño: **S** es un cambio chico, **M** es mediano. Nada más grande: si crece, se divide. Cada tarea es una rama y un PR.

### A. Base

| # | Tarea | Listo cuando | Depende | |
|---|---|---|---|---|
| 1 | Crear el monorepo con pnpm, TypeScript, ESLint y Prettier | `pnpm check` pasa en una copia limpia | | S |
| 2 | Pruebas y CI: Vitest y GitHub Actions | Un PR con una prueba rota queda en rojo | 1 | S |
| 3 | App vacía instalable: manifest, íconos, service worker, aviso de versión nueva. Playwright, con la primera prueba sin conexión | Se instala en Android y iPhone, y abre en modo avión | 1 | M |
| 4 | Publicar en Vercel, con vista previa por PR | Cada PR tiene su enlace | 3 | S |
| 5 | Navegación, estilos base y pasos para instalar en iPhone | Cuatro secciones: Salidas, Spots, Equipo, Ajustes. Se lee a pleno sol | 3 | M |

### B. Bitácora en el celular

| # | Tarea | Listo cuando | Depende | |
|---|---|---|---|---|
| 6 | Base local con Dexie: tablas, versión y marcas de pendiente | Guardar escribe dato y marca juntos, o ninguno | 1 | M |
| 7 | Lista inicial de especies, solo nombres | Están las capturadas y pendientes de Joako, con las dudas resueltas | 6 | S |
| 8 | Crear y editar una salida, con o sin captura | Una salida sin captura se guarda en menos de 30 segundos y en modo avión | 5, 6 | M |
| 9 | Agregar capturas, con los campos en el orden de la ficha | Medido o estimado es obligatorio si hay medida. Acepta especie fuera de la lista | 7, 8 | M |
| 10 | Lista de salidas y ficha completa | La ficha muestra los campos en el orden fijo | 9 | M |
| 11 | Fotos: comprimir, quitar GPS y guardar en el celular | La foto guardada no trae EXIF. Se ofrece usar su fecha | 9 | M |

### C. Spots

| # | Tarea | Listo cuando | Depende | |
|---|---|---|---|---|
| 12 | Marcar un spot con GPS, sin mapa | Funciona en modo avión y muestra la precisión en metros | 8 | S |
| 13 | Mapa con los spots y pin a mano | Se crea y se mueve un pin desde la casa | 12 | M |
| 14 | Ficha del spot: notas, fotos e historial de salidas | Muestra sus salidas y cuántas tuvieron pique y captura | 10, 13 | S |

### D. Equipo

| # | Tarea | Listo cuando | Depende | |
|---|---|---|---|---|
| 15 | Inventario de cañas, carretes, líneas, líderes y señuelos | Se guarda aunque falten datos | 6, 5 | M |
| 16 | Combos | Un combo ya usado se archiva y se duplica, no se modifica | 15 | S |
| 17 | Validaciones: peso del señuelo y freno sugerido | Pasan los casos de prueba del modelo de datos. Si falta un dato, lo dice | 16 | S |
| 18 | Elegir combo y señuelo en la salida y la captura | Se recuerda el último usado. Avisa si el peso se pasa | 9, 17 | S |

### E. Nube

| # | Tarea | Listo cuando | Depende | |
|---|---|---|---|---|
| 19 | Esquema en Supabase, con RLS y sus pruebas | Pasan todas las pruebas con dos usuarios. Supabase local en CI | 6 | M |
| 20 | Entrar y salir. La app abre sin señal con la sesión guardada | Una sesión vencida no impide registrar | 19 | M |
| 21 | Subir cambios | Cortar la red a mitad de envío no pierde ni duplica | 20 | M |
| 22 | Bajar cambios y resolver conflictos | Un celular nuevo recupera todo. Gana la última edición | 21 | M |
| 23 | Subir y bajar fotos | Un usuario no puede abrir la foto de otro | 21, 11 | M |
| 24 | Estado de sincronización a la vista | Se ve cuánto falta por subir y qué falló | 21 | S |

### F. Cierre

| # | Tarea | Listo cuando | Depende | |
|---|---|---|---|---|
| 25 | Exportar e importar todo: JSON, CSV y fotos | Exportar, borrar e importar deja todo igual | 23 | M |
| 26 | Cargar los datos de Joako desde un archivo fuera de git | Quedan sus cañas, combos y spots. Correrlo dos veces no duplica | 25 | S |
| 27 | Prueba en terreno con Android y un iPhone | Lista de fallas anotada como tareas | 24 | S |
| 28 | Guardar una zona del mapa para verla sin señal | Se ve la zona en modo avión. Se anota cuánto pesa | 13 | M |

Mover *exportar* desde las funciones avanzadas a la Fase 1 es a propósito: el plan gratis de Supabase no hace respaldos.

La tarea 26 usa el mismo importador que la 25. Como no hay registros antiguos con formato, no se construye uno especial.

### Riesgo mayor

Las tareas 21 y 22. Se prueban contra una Supabase local con cortes, reintentos y ediciones durante el envío. Si se complican, el plan B está en el [ADR 0002](adr/0002-offline-sync.md).

## Supuestos por confirmar

Sigo con ellos si no dices otra cosa.

1. Cada salida tiene **un solo spot**. Si cambias de lugar, es otra salida.
2. El **ID de la ficha** numera las salidas del día, y las capturas de una salida lo comparten.
3. Tus amigos pueden usar **su propia bitácora desde la Fase 1**. Compartir viene después.
4. Joako crea las cuentas a mano, sin registro abierto.

## Decisiones abiertas

- Si un spot se publica "a todos", ¿se ve aproximado? Solo importa en la Fase 4.
- Licencia del código. Sin archivo de licencia, el repo se puede mirar pero nadie tiene permiso para reutilizarlo.

## Lo que viene en la Fase 2

En orden: catálogo de especies con fuentes, álbum con desbloqueo, normas cotejadas y revisión al guardar, clima y olas por salida, mareas calculadas, aviso cuando Sernapesca publica una planilla nueva.
