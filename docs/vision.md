# Visión

## Problema

Quien pesca seguido en Chile guarda sus capturas en la memoria y en el carrete de fotos. Al tiempo no sabe qué señuelo usó, con qué marea picó ni cuántas veces volvió sin nada. Las normas están repartidas en planillas y resoluciones, y en muchos lugares no hay señal para revisarlas.

## Qué es Me Picó

Una PWA instalable que registra salidas, capturas, spots y equipo, y que funciona completa sin señal. Sobre esos datos se arma un álbum de especies que se va desbloqueando, estadísticas por spot y, más adelante, un espacio para compartir con amigos.

Es un proyecto personal, sin fines de venta.

## Usuarios

| Quién | Qué necesita |
|---|---|
| Joako (dueño del proyecto, Android) | Registrar rápido en terreno, ver su historial, completar el álbum |
| Sus amigos pescadores (Android y iPhone) | Su propia bitácora, compartir spots y capturas con el grupo |

Tamaño esperado: 3 personas, con un techo de unas 10. Cada una usa **un solo celular**.

## Principios

1. **Sin señal, todo lo de registrar funciona.** Internet sirve para respaldar y compartir, nunca para guardar.
2. **Una salida sin captura también es un dato.** Registrarla tiene que costar igual de poco.
3. **Los spots son privados hasta que su dueño decide otra cosa.** Con los amigos se comparte el punto exacto.
4. **Las normas avisan, no bloquean.** Siempre se muestran con su fuente y su fecha de revisión, y la app nunca asegura que algo es legal.
5. **Pescar menos también desbloquea.** Las especies en veda total se desbloquean con una captura devuelta.
6. **$0.** Todo en planes gratis. Cualquier cosa que pueda generar un cobro se avisa antes.

## Alcance por fase

| Fase | Entra | No entra |
|---|---|---|
| 1. MVP sin conexión | Cuenta, bitácora, spots en mapa, equipo y combos, fotos, sincronización, respaldo exportable | Álbum, normas, clima, social |
| 2 | Condiciones automáticas, álbum, normas con revisión al guardar | Predicciones |
| 3 | Estadísticas, probabilidad de pique, logros | |
| 4 | Amigos, feed, ligas, spots compartidos | |
| 5 | Reconocimiento y medición por foto | |

## Apps parecidas

La más cercana es **[jPique](https://github.com/Chxxtxs/jpique)**, chilena y gratuita: mareas, normas de Sernapesca por especie, bitácora, licencia de pesca, todo sin señal. No tiene cuentas, ni sincronización, ni inventario de equipo, ni álbum de especies, ni spots propios compartidos (revisado en su repositorio el 30-12-2026).

Eso ordena las prioridades de Me Picó: su valor propio está en **bitácora con equipo + spots + álbum + amigos**. Las mareas y las normas son un apoyo, no el centro.

El repositorio de jPique no tiene archivo de licencia, así que sirve de referencia y no para copiar código.

## Cómo sabremos que la Fase 1 sirve

- Registrar una salida sin captura toma menos de 30 segundos (meta propuesta).
- Una salida completa, con foto, se guarda en modo avión y aparece en la nube al volver la señal, sin duplicados.
- Joako la usa en salidas reales durante varias semanas sin perder un registro.
