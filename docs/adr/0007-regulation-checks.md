# 0007. La revisión de normas corre en el celular

**Estado:** aceptado por Joako el 30-12-2026. Aplica desde la Fase 2.

## Contexto

La idea original revisaba cada captura con un trigger o una función en la nube. Pero la captura se guarda sin señal, y el aviso sirve en ese momento, con el pez en la mano. Horas después ya no.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **En el celular, con las normas descargadas** | Avisa al tiro y sin señal. Se prueba como lógica pura | Un celular desactualizado puede usar normas viejas |
| Trigger en la nube | Una sola versión de la verdad | Llega tarde |
| Ambos | | La misma lógica en dos lenguajes, que se van a separar |

## Decisión

En `packages/domain`, con las normas en la base local. La nube solo las guarda y distribuye.

- La app avisa y sugiere devolver. Nunca bloquea ni dice "es legal".
- Cada aviso muestra la fuente y la fecha de revisión. Si la revisión es antigua, lo dice.
- Si dos normas vigentes se contradicen, se aplica **la más estricta** y se muestran ambas.
- El máximo diario cuenta solo lo **no devuelto** en el mismo día local.

## Consecuencias

- Cargar normas es un proceso humano: alguien coteja con el documento oficial y firma la revisión.
- Las normas quedan versionadas en el repo, con su historial.
