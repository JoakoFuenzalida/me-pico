# 0005. Privacidad de spots

**Estado:** aceptado por Joako el 30-12-2026 para privado y amigos. Lo público queda **propuesto**.

## Contexto

La idea original era mostrar a todos los demás una ubicación redondeada. Joako aclaró que con sus amigos comparte los spots exactos sin problema. El grupo es de 3 a 10 personas que se conocen y entran por invitación.

## Decisión

| Visibilidad | Quién ve el punto exacto |
|---|---|
| Privado (por defecto) | Solo el dueño |
| Amigos | El dueño y sus amigos aceptados |
| Público *(propuesto)* | El dueño y sus amigos. El resto ve un punto aproximado |

RLS decide **por fila**. Mientras la fila completa se comparta o no, basta una tabla `spots`. Solo el nivel público necesita otra, `public_spot_points`, y se crea recién en la Fase 4, si alguien la pide.

Para el nivel público, si se construye:

- El punto se redondea a una grilla de 1 a 2 km **una sola vez** y se guarda. Si cambiara en cada consulta, promediando respuestas se encontraría el lugar.
- No se muestran el nombre, las notas ni las fotos del spot, que también lo delatan.
- La nube nunca entrega distancias al punto exacto. Así [se filtraron ubicaciones en Strava](https://www.darkreading.com/application-security/popular-fitness-apps-leak-location-data-even-when-users-set-privacy-zones).

## Alternativa descartada

Dos tablas desde el principio, una exacta y otra aproximada para amigos. Resolvía un problema que este grupo no tiene.

## Consecuencias

- El modelo de la Fase 1 es más simple: una tabla y una regla.
- Dejar de compartir no borra lo que un amigo ya vio.
- Compartir una captura no comparte su spot: son decisiones separadas.
