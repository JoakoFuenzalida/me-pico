# 0003. Equipo: una tabla por tipo, con líneas y líderes juntos

**Estado:** aceptado por Joako el 30-12-2026.

## Contexto

Hay cañas, carretes, líneas, líderes y señuelos, con datos distintos. Las validaciones necesitan números confiables (rango de la caña, resistencia de la línea). Los combos apuntan a piezas concretas.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **Una tabla por tipo** | Columnas con tipo y restricciones. El combo no puede poner un carrete donde va la caña. Tipos de TypeScript generados | Más tablas |
| Una tabla `gear` con tipo + jsonb | Agregar un tipo no pide migración | La base no valida lo de adentro. El combo podría apuntar a cualquier cosa |
| Una tabla con todas las columnas | Simple de consultar | Casi todo vacío en cada fila |

## Decisión

Cuatro tablas: `gear_rods`, `gear_reels`, `gear_lines` y `gear_lures`. Los líderes van en `gear_lines` con `role = leader`, porque tienen los mismos datos que una línea y un mismo carrete de fluorocarbono puede servir de ambos.

El costo de tener más tablas es bajo: el motor de sync es genérico y sumar una tabla es una línea en su lista.

## Consecuencias

- Un tipo nuevo (por ejemplo, anzuelos) pide una migración.
- Los jigheads son señuelos con `kind = jighead`. El peso lanzado se anota en la captura (`rig_weight_g`).
- Que el líder del combo tenga `role = leader` se revisa en la app, no en la base.
