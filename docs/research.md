# Investigación

Revisado el 30-12-2026. Cada tema separa lo **verificado**, con su fuente, de lo **pendiente**. Los documentos PDF se leyeron con un lector automático, así que los números de normas hay que cotejarlos a ojo antes de cargarlos.

## Resumen

| Tema | Respuesta corta |
|---|---|
| SHOA, mareas | No encontré API. Sus tablas permiten uso no comercial citando al SHOA |
| Mareas sin conexión | Se pueden calcular con datos abiertos del mareógrafo de Valparaíso |
| DGA, caudales | Hay un servicio de mapas que se puede consultar en JSON. Falta probar si trae datos al día |
| Marejadas | Avisos en la web de la Armada. No vi API ni RSS: por ahora, un enlace |
| Clima y olas | Open-Meteo cubre también salidas registradas tarde |
| Especies | FishBase, WoRMS, GBIF e iNaturalist sirven para un proyecto no comercial, citando |
| Normas | Las que anotaste calzan con la planilla oficial. Hay que agregar especies y resolver dos contradicciones |

## Mareas

**Verificado**

- El pronóstico gratis del SHOA en la web cubre solo tres meses: anterior, actual y siguiente. Las tablas completas se venden ([catálogo ODIS](https://catalogue.odis.org/view/403)).
- La publicación [3009-A](https://shoabucket.s3.amazonaws.com/shoa.cl/documentos/publicaciones/tablas_mareas/3009-A.pdf) (territorio antártico) permite copiar y distribuir citando al SHOA, sin fines comerciales y con las obras derivadas bajo las mismas condiciones.
- Open-Meteo entrega `sea_level_height_msl` por hora, con marea incluida, a unos 8 km y desde enero de 2022. Su referencia es el nivel medio del mar, y [advierte precisión limitada en la costa](https://open-meteo.com/en/docs/marine-weather-api).
- El centro [UHSLC](https://uhslc.soest.hawaii.edu/datainfo/) publica mediciones horarias de mareógrafos, Valparaíso entre ellos. Pide citar el conjunto de datos. Su página no declara una licencia específica.
- jPique ya calcula mareas así: análisis armónico de esas mediciones, con el paquete `utide` de Python, y un archivo con las horas de pleamar y bajamar por varios años.

**Propuesta para la Fase 2:** calcular nuestras propias mareas con los datos del UHSLC y guardarlas dentro de la app. Funcionan sin señal, sirven para fechas pasadas y no dependen de un servicio. Open-Meteo queda para olas y viento.

**Pendiente**

- [ ] Condiciones de uso de las tablas del SHOA que incluyen Valparaíso, y del pronóstico web. No pude abrir [shoa.cl](https://www.shoa.cl/php/mareas.php).
- [ ] Preguntar al UHSLC por la licencia, o citar según lo que piden.
- [ ] Comparar un mes calculado con la tabla oficial de Valparaíso.
- [ ] Las alturas del SHOA usan el Nivel de Reducción de Sondas y las calculadas el nivel medio del mar. Las horas se comparan directo, las alturas no.

## Olas, viento y clima

**Verificado** ([documentación](https://open-meteo.com/en/docs/marine-weather-api))

- Olas, período y dirección del swell por hora, sin clave, para uso no comercial y citando.
- Hasta 92 días atrás con `past_days`. Más atrás: olas desde octubre de 2021 a unos 8 km, y ERA5-Ocean desde 1940 a unos 50 km.
- Por eso una salida anotada días o meses después **no pierde sus condiciones**. Se guarda qué modelo se usó.

La idea original hablaba de olas a unos 5 km. Esa resolución es la del modelo europeo; para Chile son **unos 8 km en el mejor caso**.

**Pendiente**

- [ ] Probar en puntos reales de costa: pegado a la orilla, el modelo puede no traer valor o tomar una celda mar adentro.

## Caudales (DGA)

**Verificado**

- [Hidrolínea](https://dga.mop.gob.cl/hidrolinea-dga-monitoreo-en-linea-de-las-precipitaciones-caudales-y-temperatura/) muestra caudales casi en línea, sujetos a revisión. No menciona API, y el mapa pide verificar que uno es una persona, así que no conviene automatizarlo.
- El MOP tiene un servicio ArcGIS, [DGA/ALERTAS](https://rest-sit.mop.gob.cl/arcgis/rest/services/DGA/ALERTAS/MapServer), que se consulta en JSON. Describe estaciones coloreadas por alerta de crecida, con actualización cada 15 a 60 minutos. Cada estación trae código, fecha (`mod_fechra`), valor (`mod_valor`) y nivel de alerta (`mod_alerta`).
- [Estadística Hidrométrica](https://mapas2.mop.gob.cl/) permite descargar datos históricos.
- El [CR2](https://www.cr2.cl/datos-de-caudales/) ofrece series diarias históricas llenando un formulario. No declara licencia.

**Pendiente**

- [ ] Ver si ALERTAS trae datos de hoy, si `mod_valor` es caudal o altura, y en qué unidad.
- [ ] Ver si se puede llamar desde el navegador (CORS). Si no, haría falta una Edge Function.
- [ ] No está anunciado como API pública: puede cambiar sin aviso. Consultar a la DGA.

## Marejadas

**Verificado:** la [Armada](https://meteoarmada.directemar.cl/) publica avisos de marejadas por tramo de costa. En su portada no vi API, RSS ni condiciones de uso.

**Propuesta:** en la Fase 2, un enlace al aviso desde cada spot de mar, más una alerta propia según la altura de ola de Open-Meteo. Nada de scraping.

**Pendiente**

- [ ] Preguntar a la Armada si existe un canal para leer los avisos.

## Fuentes de especies

| Fuente | Sirve para | Licencia | ¿La podemos usar? |
|---|---|---|---|
| [WoRMS](https://marinespecies.org/about) | Nombre científico válido, especies de mar | Texto CC BY 4.0. Imágenes CC BY-NC-SA por defecto. No permite redistribuir la base completa | Sí, citando |
| [FishBase](https://fishbase.ca/summary/citation.php) | Tamaños y coeficientes largo-peso | CC BY-NC 4.0. Cada foto tiene su propia licencia | Sí, mientras no sea comercial. Con enlace a la ficha de origen |
| [GBIF](https://www.gbif.org/terms/data-user) | Dónde se ha registrado cada especie | La de cada conjunto de datos | Sí, revisando y citando cada conjunto |
| [iNaturalist](https://help.inaturalist.org/en/support/solutions/articles/151000173511) | Fotos de referencia. Entrenar el reconocimiento en la Fase 5 | La elige cada autor. CC BY-NC por defecto | Sí, foto por foto, con autor y licencia |
| Wikimedia Commons | Fotos para las fichas | La de cada archivo | Sí, con autor y licencia |
| Sernapesca y Subpesca | Normas, especies protegidas | No encontré licencia declarada | Usar los datos y enlazar el documento, sin copiar sus láminas |

**Consecuencias**

- Cada dato y foto del catálogo guarda fuente, licencia, autor y fecha.
- Si el repo es público, el código puede ser libre, pero los datos CC BY-NC siguen siendo no comerciales. Van en su carpeta, con su aviso.
- Si algún día la app se cobra o muestra avisos, FishBase, Open-Meteo y las fotos NC dejan de servir.

**Pendiente**

- [ ] SeaLifeBase: supongo la misma licencia que FishBase. No lo revisé.
- [ ] Entrenar un modelo con fotos NC es un tema discutido. Se ve en la Fase 5.
- [ ] Siluetas: dibujarlas nosotros o buscarlas en PhyloPic, revisando la licencia de cada una.

### Primer catálogo

Está en `packages/domain/src/species.ts`, con la fuente de cada nombre científico. Revisado el 31-12-2026, leyendo los documentos con un lector automático:

| Fuente | Especies |
|---|---|
| [Peces litorales óseos de Chile continental](https://laderasur.com/wp-content/uploads/2025/12/2025-afiche-pecesoseos-web.pdf) (TNC, Oceanósfera y SECOS, 2024) | Bonito, jurel, cabinza, corvina, vidriola, caballa, rollizo |
| Planilla de Sernapesca 2026-2027 | Truchas, pejerrey argentino, lenguado (*Paralichthys sp.*) |
| [Catálogo de especies exóticas en Chile](https://lib2.udec.cl/wp-content/uploads/2017/12/Cata%CC%81logo-EEI-Interior.pdf) (PNUD, 2017) | Carpa, salmón coho, salmón chinook. Trae solo nombres científicos |
| [Tabla de Subpesca, 29-05-2025](https://www.subpesca.cl/portal/616/articles-125905_documento.pdf) | Cojinoba, a nivel de género |

Sernapesca llama "trucha café" a la trucha marrón. En la app queda el nombre que usa Joako.

Falta que Joako las defina. Mientras tanto van con el nombre común:

| Especie | Duda |
|---|---|
| Sierrilla | Supongo que es la sierra chica, *Thyrsites atun*. No encontré una fuente que use ese nombre |
| Pejerrey chileno | Varias especies de *Basilichthys* y *Odontesthes*, de río o de mar, y de eso depende la norma |
| Lenguado | *Paralichthys adspersus* o *P. microps*. Va como género |
| Cojinoba | *Seriolella violacea* (del norte), *S. caerulea* (del sur) o *S. punctata* (moteada). Va como género |
| Cabrilla | *Paralabrax humeralis* (cabrilla común) o *Sebastes oculatus* (cabrilla o chancharro) |

## Normas

Fuente: Sernapesca, [Medidas de administración 2026-2027](https://www.sernapesca.cl/app/uploads/2026/11/medidas_de_administracion_de_pesca_recreativa_en_chile_2026-2027_v20261104.pdf), versión del 04-11-2026. También está [en Excel](https://www.sernapesca.cl/app/uploads/2026/11/medidas_de_administracion_de_pesca_recreativa_en_chile_2026-2027_v20261104.xlsx), y se listan en [esta página](https://www.sernapesca.cl/manuales_y_publicaciones/temporadas-de-pesca-recreativa-en-chile/).

### Lo que ya tenías anotado

**Todas** tus normas semilla calzan con la planilla:

| Especie | Regla | Norma |
|---|---|---|
| Truchas y salmones | Segundo viernes de noviembre al primer domingo de mayo: 13-11-2026 al 02-05-2027. 3 ejemplares o 15 kg | D.S. 320/1981 |
| Corvina | Veda 1 de octubre al 30 de noviembre. Máx. 3 | D.Ex. 758/2015, Res. 443/2025 |
| Lenguado | Mín. 40 cm de largo total. Máx. 3 | Res. 443/2025 |
| Jurel | Mín. 26 cm a la horquilla, de Arica a Los Lagos | Res. 1665/2012 |
| Bonito, sierra | Máx. 6 cada una | Res. 443/2025 |
| Vidriola | Máx. 4 | Res. 443/2025 |
| Rollizo | Máx. 5 | Res. 443/2025 |
| Total en el mar | 10 por jornada entre las especies de la Res. 443 | Res. 443/2025 |
| Pejerrey argentino, embalse | Todo el año. Máx. 73 | D. 211/1984 |
| Pejerrey argentino, río | Veda 16 de agosto al 15 de diciembre. Máx. 73 | D. 211/1984 |
| Pejerreyes *B. semotilus* y *B. microlepidotus* | Veda total del 06-10-2026 al 05-10-2046, junto a otras 28 especies nativas | DEXE202600181 |
| Estero Ojos de Agua hasta el río Juncal | Pesca prohibida, indefinida | D. 421/1977 |

### Lo que falta agregar

- Otras especies de la Res. 443: baunco, bilagay, roncacho y sargo, máx. 5 cada una. Acha, pejeperro, vieja negra y **salmón chinook en el mar**, máx. 1 cada una.
- **Pejegallo y tollo común:** devolución obligatoria.
- Trucha y salmón: plomada de hasta 100 g y chinguillo de hasta 100 cm.
- Percatrucha: del 1 de enero al 15 de abril, 3 ejemplares o 15 kg.

### Contradicciones por resolver

1. **Pejerrey nativo.** La planilla mantiene una regla antigua para *Basilichthys* y *Odontesthes* (máx. 15, con veda de invierno) y a la vez pone dos *Basilichthys* en veda total. Mientras no se aclare: **devolver siempre**.
2. **Lenguado.** Una resolución de 2010 fija 30 cm para *P. microps* y la de 2025 fija 40 cm para el género. Mientras no se aclare: **40 cm**.

**Pendiente**

- [ ] Que una persona coteje cada número con el PDF antes de activarlo en la app.
- [ ] Consultar ambas contradicciones a Sernapesca.
- [ ] Reglas propias de los ríos del sur: Los Ríos, La Araucanía y Los Lagos tienen resoluciones aparte ([listado de Subpesca](https://www.subpesca.cl/portal/normativa/Actividades-Reguladas/Pesca-recreativa/)).
- [ ] Duración y tipos de la licencia, en [pescarecreativa.sernapesca.cl](https://pescarecreativa.sernapesca.cl).

La planilla cambia cada temporada. jPique resolvió eso con una tarea diaria en GitHub que avisa si aparece un archivo nuevo. Es una buena idea para la Fase 2.

## Por probar en celulares reales

- [ ] iPhone: que los datos aguanten semanas sin abrir la app instalada.
- [ ] iPhone: que la cámara, el EXIF y WebP funcionen desde la app instalada.
- [ ] Peso real de una zona de mapa guardada y de una foto comprimida.
