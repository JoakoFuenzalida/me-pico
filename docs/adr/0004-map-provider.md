# 0004. Mapas: MapLibre con OpenFreeMap

**Estado:** aceptado por Joako el 30-12-2026.

## Contexto

Hay que marcar spots en terreno y desde la casa, a costo $0, y ojalá ver el mapa en zonas sin señal de cordillera.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **[OpenFreeMap](https://openfreemap.org/tos/)** | Gratis, sin clave. Permite guardar zonas de hasta 3.000 tiles y 50 MB por descarga, con 4 pedidos en paralelo | Sin garantía: puede cerrar sin aviso |
| Tiles públicos de OpenStreetMap | Conocidos | [Prohíben el uso sin conexión](https://operations.osmfoundation.org/policies/tiles/) |
| PMTiles propios en Supabase | Control total | Ocupan el GB gratis que necesitan las fotos |

## Decisión

MapLibre GL con OpenFreeMap. La dirección del estilo va en la configuración, para cambiar de proveedor sin tocar el código.

El spot **no depende del mapa**: en terreno se guarda la coordenada del GPS aunque la pantalla esté en blanco.

Guardar zonas completas es la última tarea de la Fase 1. Cálculo propio: un cuadrado de 40 km en la zona central, hasta zoom 14, son unos 650 tiles como máximo, muy bajo el límite. **Falta medir** cuánto pesa: la app lo muestra al guardar una zona. El detalle está en [Mapa sin señal](../architecture.md#mapa-sin-señal).

## Consecuencias

- El mapa muestra calles, ríos y lagos, no imagen satelital. Para elegir una roca, manda el GPS.
- Hay que mostrar los créditos de OpenStreetMap y OpenFreeMap.
- **Plan B:** recortar una región con PMTiles, si OpenFreeMap cierra.
