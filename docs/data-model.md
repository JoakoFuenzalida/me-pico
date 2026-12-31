# Modelo de datos

Los nombres van en inglés. El modelo de la Fase 1 está aprobado (30-12-2026). Las Fases 2 y 4 son borradores.

## Columnas comunes

Toda tabla que se sincroniza lleva:

| Columna | Tipo | Nota |
|---|---|---|
| `id` | uuid | Creado en el celular |
| `owner_id` | uuid | La nube lo llena con `auth.uid()` |
| `created_at`, `edited_at` | timestamptz | Reloj del celular. `edited_at` decide los conflictos |
| `deleted_at` | timestamptz, null | Borrado lógico |
| `rev` | bigint | Lo asigna la nube en cada cambio. Sirve para bajar lo nuevo |

Las horas se guardan en UTC y se muestran en `America/Santiago`.

Las tablas están en `supabase/migrations/`. Una prueba compara sus columnas con `recordSchemas` de `packages/domain`: un campo nuevo va en los dos lados.

**Todavía no están en la nube**, porque nada las usa: `profiles` (llega con los amigos), `species` (el catálogo viene dentro de la app, en `packages/domain`) y `spots.location` (llega con la primera consulta que necesite PostGIS). `catches.species_id` es texto sin llave foránea: si la nube no conoce una especie nueva, la captura sube igual.

## Fase 1

```mermaid
erDiagram
  profiles ||--o{ trips : registra
  profiles ||--o{ spots : guarda
  profiles ||--o{ setups : arma
  spots |o--o{ trips : "lugar de"
  setups |o--o{ trips : "combo principal"
  trips ||--o{ catches : tiene
  species |o--o{ catches : identifica
  setups |o--o{ catches : "se uso en"
  gear_lures |o--o{ catches : "se uso en"
  gear_rods |o--o{ setups : cana
  gear_reels |o--o{ setups : carrete
  gear_lines |o--o{ setups : linea
  gear_lines |o--o{ setups : lider
  catches |o--o{ photos : muestra
  spots |o--o{ photos : muestra

  profiles {
    uuid id PK
    text display_name
  }
  spots {
    uuid id PK
    text name
    text kind
    float8 lat
    float8 lng
    geography location "calculada"
    text source "gps o pin"
    numeric accuracy_m "precision del GPS"
    text notes
  }
  trips {
    uuid id PK
    uuid spot_id FK
    uuid setup_id FK
    text code
    timestamptz started_at
    timestamptz ended_at
    text technique
    boolean had_bite
    text notes
  }
  catches {
    uuid id PK
    uuid trip_id FK
    text species_id FK
    text species_other
    int quantity
    timestamptz caught_at
    numeric length_cm
    text length_source
    numeric weight_g
    text weight_source
    uuid setup_id FK
    uuid lure_id FK
    numeric rig_weight_g
    boolean released
    text notes
  }
  photos {
    uuid id PK
    uuid catch_id FK
    uuid spot_id FK
    text original_name
    timestamptz uploaded_at
  }
  setups {
    uuid id PK
    text name
    uuid rod_id FK
    uuid reel_id FK
    uuid line_id FK
    uuid leader_id FK
    timestamptz archived_at
  }
  gear_rods {
    uuid id PK
    text name
    int length_cm
    numeric lure_min_g
    numeric lure_max_g
  }
  gear_reels {
    uuid id PK
    text name
    int size
    text gear_ratio
    numeric max_drag_kg
  }
  gear_lines {
    uuid id PK
    text name
    text role "main o leader"
    text material
    numeric diameter_mm
    numeric pe_rating
    numeric rated_kg
    numeric trusted_kg
  }
  gear_lures {
    uuid id PK
    text name
    text kind
    text brand
    numeric weight_g
    numeric length_cm
    text color
  }
  species {
    text id PK
    text common_name
    text scientific_name "vacio si falta definir"
    text water "sea, fresh o both"
    text source_url
    date checked_on
  }
```

### Reglas

- **Salida sin captura:** `trips` sin filas en `catches`. "Captura: sí/no" se calcula, no se guarda. `had_bite` sí se guarda. Si hay capturas, hubo pique.
- **Un spot por salida**, nuevo o ya guardado. Cambiar de lugar es otra salida. *Supuesto por confirmar.* `spot_id` puede quedar vacío para registrar primero y ubicar después. Si se borra un spot, sus salidas siguen apuntando a él y conservan su nombre.
- **Varios peces iguales en un registro:** `quantity`. El largo y el peso son los del ejemplar más grande. Si unos se devolvieron y otros no, son dos registros.
- **Especie fuera del catálogo:** `species_id` vacío y el nombre en `species_other`. Nunca se bloquea un registro por falta de catálogo.
- **Medido o estimado:** `length_source` y `weight_source` valen `measured` o `estimated`. Si hay medida, el origen es obligatorio.
- **Peso total del montaje:** `rig_weight_g`. En ajing importa jighead más vinilo, no el peso del señuelo solo.
- **Combos usados no cambian de piezas.** Se archivan y se duplican. Si no, cambiar la línea hoy reescribiría la historia.
- **Resistencia real:** `rated_kg` es lo que dice el envase y `trusted_kg` lo que uno le cree. Las validaciones usan `trusted_kg` si existe.
- **Una foto apunta a una captura o a un spot**, exactamente a uno. Por ahora la app guarda una por captura y las que se quieran por spot. La imagen vive en el celular en `photo_files`, con el mismo id que su fila en `photos`, y solo se escribe desde `apps/web/src/db/photos.ts`. Al borrar la foto, la imagen se elimina de verdad para liberar espacio y la fila queda con `deleted_at`.
- **Valores cerrados del equipo:** `gear_lines.material` es `braid`, `mono` o `fluorocarbon`. `gear_lures.kind` es `soft`, `jighead`, `jig`, `minnow`, `spinner` u `other`. Vacío significa que no se sabe.
- **Todo dato de equipo puede faltar.** Una caña sin rango conocido se guarda igual y la validación responde "no puedo revisarlo", nunca "está bien".

### Validaciones de equipo (`packages/domain`)

| Validación | Regla | Caso de prueba |
|---|---|---|
| Peso sobre el rango | `rig_weight_g` o `weight_g` > `lure_max_g` | Jig de 40 g en caña de hasta 35 g: avisa |
| Peso total | Se compara jighead + vinilo | Jighead 5 g + vinilo 3 g en caña de hasta 7 g: avisa |
| Freno sugerido | 25 % de la resistencia más baja entre línea y líder, con tope en el freno máximo del carrete | Línea 4,5 kg y líder de 3 kg: 0,75 kg |
| Falta un dato | Se dice cuál falta | Líder sin resistencia: no calcula con lo que queda |

### Ficha de bitácora

Una ficha por captura, o una por salida si no hubo. Este orden es fijo:

| # | Campo | Origen |
|---|---|---|
| 1 | ID (AAAA-MM-DD-número) | `trips.code` |
| 2 | Fecha y hora | `catches.caught_at`, o `trips.started_at` si no hubo captura |
| 3 | Lugar | `spots.name` |
| 4 | Captura: sí / no | ¿Tiene `catches`? |
| 5 | Especie | `species.common_name` o `species_other` |
| 6 | Tamaño (cm) y peso (g): medido / estimado | `length_*`, `weight_*` |
| 7 | Caña, carrete, multi y líder | `setups` |
| 8 | Señuelo: tipo, marca, peso o largo, color | `gear_lures` |
| 9 | Devuelto: sí / no | `catches.released` |
| 10 | Foto: nombre del archivo | `photos.original_name` |
| 11 | Notas | `catches.notes` o `trips.notes` |

A nivel de salida van además hora de inicio, hora de término y pique. En una salida sin captura no se muestran los campos que son del pez: especie, tamaño, devuelto y foto. El resto conserva el orden.

El **número** es el orden en que se registró la salida dentro de ese día. Si la salida se mueve a otro día, recibe un código nuevo, y el número de una borrada no se vuelve a usar en ese celular. Las capturas de una salida comparten el ID. *Supuesto por confirmar.* El código es para leerlo: no es la clave ni lleva restricción de único, porque un choque no debe trabar la sincronización.

## Fase 2 (borrador)

| Tabla | Contenido |
|---|---|
| `trip_conditions` | Una por salida: `snapshot` jsonb, `provider`, `model`, `fetched_at`, y si es pronóstico o dato histórico |
| `species` ampliada | Zonas, técnicas, estado de conservación, rareza, con fuente y fecha por dato |
| `species_marks` | Especies marcadas a mano como ya pescadas, para capturas antiguas sin salida |
| `species_unlocks` | **Vista**, no tabla: capturas más `species_marks`. Una especie de devolución obligatoria pide `released = true` |
| `regulations` | Ver abajo |
| `exclusion_zones` | Polígono, norma y fuente. Primer caso: estero Ojos de Agua |

`regulations`:

| Columna | Nota |
|---|---|
| `rule_type` | `min_length`, `daily_limit`, `daily_total`, `closed_season`, `release_only`, `gear` |
| `species_ids`, `region_codes`, `water_kind`, `water_body` | Ámbito. Vacío significa todos |
| `limit_count`, `limit_weight_kg` | "3 ejemplares **o** 15 kg" |
| `min_length_cm`, `length_method` | Largo total u horquilla. El jurel se mide a la horquilla |
| `season_start`, `season_end` | Vedas que se repiten cada año, como mes y día |
| `valid_from`, `valid_to` | Vigencia de la norma |
| `source_name`, `source_url`, `reviewed_on`, `verified_by` | Sin `verified_by`, la app la muestra "por verificar" |

Temporadas como "segundo viernes de noviembre" se cargan con la fecha ya calculada de cada año.

## Fase 4 (borrador)

| Tabla o columna | Contenido |
|---|---|
| `friendships` | Par de usuarios y estado (`pending`, `accepted`) |
| `spots.visibility` | `private` (por defecto), `friends`, `public` |
| `trips.visibility` | Igual. Compartir una captura no comparte el spot |
| `public_spot_points` | Solo para "público": punto aproximado, calculado una vez y guardado |

## Políticas RLS

Regla base de la Fase 1: **cada uno ve y toca solo lo suyo.**

| Tabla | Leer | Crear y editar | Borrar |
|---|---|---|---|
| `profiles` *(por crear)* | Propio | Propio | No |
| `spots`, `trips`, `catches`, `photos`, `setups`, `gear_*` | Dueño | Dueño | No se borra: `deleted_at` |
| `species` *(por crear)* | Cualquier usuario con sesión | Nadie desde la app | No |
| Bucket `photos` | Carpeta propia | Carpeta propia | Carpeta propia |

- `owner_id` va en cada tabla, también en `catches`, para que la política sea la misma y simple.
- Las llaves foráneas incluyen al dueño: `(trip_id, owner_id)` apunta a `trips (id, owner_id)`. Así nadie cuelga una captura de una salida ajena.

Desde la Fase 4:

| Quién | Spot `private` | Spot `friends` | Spot `public` |
|---|---|---|---|
| Dueño | Exacto | Exacto | Exacto |
| Amigo aceptado | Nada | **Exacto** | **Exacto** |
| Cualquier otro | Nada | Nada | Aproximado, desde `public_spot_points` *(propuesto)* |

La fila de `spots` nunca se entrega a un desconocido, tampoco por API. Detalle en [ADR 0005](adr/0005-spot-privacy.md).

### Pruebas obligatorias

Con dos usuarios, A y B, para cada tabla y para el bucket: B no lee, no edita ni borra lo de A; B no crea filas a nombre de A; B no crea una captura en una salida de A; sin sesión no se lee nada.

Están en `supabase/tests/` y se corren con `pnpm test:db`. Las de tablas recorren `recordSchemas`, así que una tabla nueva queda cubierta sola.
