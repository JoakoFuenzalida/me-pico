# 0002. Sin conexión: Dexie con cola de cambios propia

**Estado:** aceptado por Joako el 30-12-2026.

## Contexto

Se registra en lugares sin señal y se sincroniza después. Cada persona usa un celular y edita solo lo suyo, así que casi no hay conflictos. iPhone no tiene sincronización en segundo plano. Presupuesto $0.

## Opciones

| Opción | A favor | En contra | Costo |
|---|---|---|---|
| **Dexie + cola propia** | Control total, pocas dependencias, las fotos usan la misma idea | El motor lo escribimos y probamos nosotros | $0 |
| [RxDB + Supabase](https://rxdb.info/replication-supabase.md) | Trae bajada incremental, reintentos y conflictos | Impone forma a los datos. Recomienda su almacenamiento de pago para producción | $0 |
| [PowerSync](https://powersync.com/pricing.md) | Motor probado, SQL en el celular | Otro servicio que mantener. El plan gratis se desactiva tras 1 semana sin uso | $0, luego desde US$49 al mes |

## Decisión

Dexie con cola propia. Gana la última edición, por fila completa. Las reglas están en [architecture.md](../architecture.md#sincronización).

Se eligió **marcar filas pendientes** en vez de guardar cada operación. Se pierde el historial de cambios, que nadie pidió, y a cambio no hay que ordenar ni compactar operaciones.

## Consecuencias

- El motor es la parte más delicada y se prueba primero contra una Supabase local.
- Si dos celulares editan la misma salida sin señal, se pierde una de las dos ediciones completas. Aceptable mientras sea un celular por persona.
- **Cuándo cambiar a RxDB:** si aparece edición compartida entre personas, o si tras la Fase 1 siguen saliendo errores de sincronización.
