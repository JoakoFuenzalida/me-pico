# 0006. Nube y cuentas: Supabase, solo por invitación

**Estado:** aceptado por Joako el 30-12-2026. Supabase venía en la idea original. Lo nuevo es cómo se entra.

## Contexto

Entre 3 y 10 personas que se conocen. En iPhone, un enlace de correo se abre en Safari y no en la app instalada, así que la sesión quedaría en el lugar equivocado (*comportamiento conocido, por probar en un iPhone real*). El correo incluido en Supabase manda [2 mensajes por hora](https://supabase.com/docs/guides/deployment/going-into-prod).

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **Correo y contraseña, cuentas creadas a mano** | Sin correos ni redirecciones. Nadie se registra solo | Joako crea cada cuenta en el panel |
| Enlace mágico | Sin contraseña | Falla en iPhone instalado y choca con el límite de correos |
| Entrar con Google | Cómodo | Redirección que hay que probar en iPhone. Configurar Google Cloud |
| Registro abierto | Nadie administra | Cualquiera ocuparía el espacio gratis |

## Decisión

Correo y contraseña. El registro abierto se apaga en Supabase y Joako crea las cuentas desde el panel. Para 10 personas es más simple que construir un sistema de invitaciones.

## Consecuencias

- Recuperar la clave depende de Joako, mientras no haya correo propio configurado.
- Si el grupo crece, se agrega entrar con Google sin tocar los datos.
- El proyecto se puede pausar tras una semana con poco uso. La app sigue funcionando y muestra "nube en pausa".
