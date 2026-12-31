import type { Results } from "@me-pico/domain";

/** Every interface text lives here, so a second language is one more file. */
export const texts = {
  appName: "Me Picó",
  nav: {
    label: "Secciones",
    trips: "Salidas",
    spots: "Spots",
    gear: "Equipo",
    settings: "Ajustes",
  },
  trips: {
    empty: "Aquí van a quedar tus salidas, también las que vuelves sin nada.",
    add: "Registrar salida",
    bite: "con pique",
    noBite: "sin pique",
    span: (start: string, end: string) => `${start} a ${end}`,
    install: "Instalar en tu celular",
  },
  trip: {
    newTitle: "Nueva salida",
    title: "Salida",
    edit: "Editar salida",
    day: "Día",
    start: "Inicio",
    end: "Término",
    endHint:
      "Si aún no terminas, déjalo vacío. Si terminas pasada la medianoche, pon la hora no más.",
    technique: "Técnica",
    techniques: ["Spinning", "Ajing", "Light game", "Jigging"],
    otherTechnique: "Otra",
    whichTechnique: "¿Cuál?",
    hadBite: "¿Hubo pique?",
    notes: "Notas",
    place: "Lugar",
    noPlace: "Sin anotar",
    newPlace: "Marcar un spot nuevo",
    needsPoint:
      "Falta marcar el punto del spot nuevo. Si no puedes, deja el lugar sin anotar.",
    saveAndAddCatch: "Guardar y agregar captura",
    delete: "Borrar salida",
    confirmDelete: "¿Borrar esta salida? También se borran sus capturas.",
  },
  ficha: {
    title: "Ficha",
    unknown: "Sin anotar",
    fields: {
      code: "ID",
      when: "Fecha y hora",
      place: "Lugar",
      caught: "Captura",
      species: "Especie",
      size: "Tamaño y peso",
      setup: "Caña, carrete, multi y líder",
      lure: "Señuelo",
      released: "Devuelto",
      photo: "Foto",
      notes: "Notas",
    },
  },
  map: {
    loading: "Cargando el mapa…",
    failed: "No se pudo abrir el mapa. Puedes marcar el punto con el GPS.",
    noBackground:
      "No se pudo cargar el fondo del mapa. Sin señal, marca con el GPS.",
    howToPick: "Mueve el mapa hasta que la punta del pin quede en tu spot.",
    pick: "Poner el pin aquí",
    zoomIn: "Acerca más el mapa",
    /** What the map itself says. The keys are MapLibre's. */
    locale: {
      "AttributionControl.ToggleAttribution": "Créditos del mapa",
      "Map.Title": "Mapa",
      "NavigationControl.ZoomIn": "Acercar",
      "NavigationControl.ZoomOut": "Alejar",
      "CooperativeGesturesHandler.WindowsHelpText":
        "Usa Ctrl y la rueda para acercar el mapa",
      "CooperativeGesturesHandler.MacHelpText":
        "Usa ⌘ y la rueda para acercar el mapa",
      "CooperativeGesturesHandler.MobileHelpText":
        "Usa dos dedos para mover el mapa",
    },
  },
  catches: {
    title: "Capturas",
    add: "Agregar captura",
    newTitle: "Nueva captura",
    editTitle: "Editar captura",
    time: "Hora",
    timeOutside: "Esa hora queda fuera de la salida.",
    species: "Especie",
    chooseSpecies: "Elige una",
    otherSpecies: "Otra especie",
    whichSpecies: "¿Cuál?",
    quantity: "Cantidad",
    quantityHint:
      "El largo y el peso son los del más grande. Si devolviste solo algunos, haz dos registros.",
    length: "Largo (cm)",
    weight: "Peso (g)",
    measureFormat: "Un número mayor que cero, como 32 o 32,5",
    lengthSource: "¿Largo medido o estimado?",
    weightSource: "¿Peso medido o estimado?",
    measured: "Medido",
    estimated: "Estimado",
    released: "¿Devuelto?",
    photo: "Foto",
    addPhoto: "Agregar foto",
    changePhoto: "Cambiar",
    removePhoto: "Quitar",
    photoOf: (name: string) => `Foto de ${name}`,
    photoHint: "Se guarda más liviana y sin la ubicación.",
    preparingPhoto: "Preparando la foto…",
    photoFailed: "No se pudo leer esa foto. Prueba con otra.",
    usePhotoTime: (time: string) => `Usar la hora de la foto, ${time}`,
    photoOutside: (when: string) =>
      `La foto es del ${when}, fuera de esta salida.`,
    notes: "Notas",
    notesHint: "Mientras no esté tu equipo, anota aquí el combo y el señuelo.",
    delete: "Borrar captura",
    confirmDelete: "¿Borrar esta captura?",
  },
  form: {
    yes: "Sí",
    no: "No",
    save: "Guardar",
    saveFailed:
      "No se pudo guardar en el celular. Lo que escribiste sigue aquí: revisa si te queda espacio y vuelve a intentar.",
    confirmYes: "Sí, borrar",
    cancel: "Cancelar",
  },
  spots: {
    empty: "Aquí vas a marcar tus spots, con el GPS o con un pin en el mapa.",
    privacy: "Parten privados: solo los ves tú.",
    add: "Marcar spot",
    newTitle: "Nuevo spot",
    editTitle: "Editar spot",
    name: "Nombre",
    kind: "Tipo",
    kinds: {
      pier: "Muelle",
      rocks: "Rocas",
      beach: "Playa",
      river: "Río",
      lagoon: "Laguna",
      reservoir: "Embalse",
      boat: "Embarcado",
    },
    notes: "Notas",
    notesHint:
      "Lo que sirve saber la próxima vez, como dónde pararse o con qué marea.",
    locate: "Marcar donde estoy",
    locateAgain: "Marcar de nuevo",
    searching:
      "Buscando tu ubicación. Sin señal puede tardar un par de minutos, y a cielo abierto anda mejor.",
    needsPoint: "Para guardar falta marcar el punto.",
    improving: "Afinando el punto…",
    marked: "Punto marcado",
    accuracy: (meters: string) => `Precisión: ${meters} m`,
    byHand: "A mano, en el mapa",
    onMap: "Marcar en el mapa",
    moveOnMap: "Mover en el mapa",
    closeMap: "Cerrar el mapa",
    imprecise:
      "Es poco preciso. Muévete a un lugar despejado y márcalo de nuevo.",
    denied:
      "La app no tiene permiso para ver tu ubicación. Actívalo en los permisos del sitio y vuelve a intentar.",
    unavailable:
      "No se pudo obtener tu ubicación. Revisa que el GPS esté prendido y vuelve a intentar.",
    trips: "Salidas aquí",
    noTrips:
      "Aún no registras salidas aquí. Van a aparecer las que tengan este lugar.",
    results: ({ trips, withBite, withCatch }: Results) =>
      `${trips === 1 ? "1 salida" : `${trips.toString()} salidas`}: ${withBite.toString()} con pique y ${withCatch.toString()} con captura.`,
    where: "En el mapa",
    photos: "Fotos",
    addPhoto: "Agregar foto del spot",
    photoOf: (position: number, name: string) =>
      `Foto ${position.toString()} de ${name}`,
    deletePhoto: "Borrar foto",
    confirmDeletePhoto: "¿Borrar esta foto?",
    delete: "Borrar spot",
    confirmDelete:
      "¿Borrar este spot de tu lista? Las salidas que hiciste ahí conservan su nombre. Sus fotos se borran.",
  },
  gear: {
    empty:
      "Aquí van tus cañas, carretes, líneas y señuelos, y los combos que armas con ellos.",
  },
  install: {
    title: "Instalar la app",
    why: "Instalada abre sin señal y el celular cuida mejor lo que registras.",
    button: "Instalar",
    done: "Ya la tienes instalada.",
    iosSteps: [
      "Toca Compartir. Si no lo ves, está en el menú de los tres puntos.",
      "Baja y elige “Agregar a inicio”.",
      "Toca “Agregar” y ábrela desde el ícono nuevo.",
    ],
    manual:
      "Abre el menú del navegador y elige “Instalar app” o “Agregar a pantalla principal”.",
  },
  notFound: {
    title: "No encontramos esta página",
    back: "Ir a tus salidas",
  },
  update: {
    available: "Hay una versión nueva",
    reload: "Actualizar",
    later: "Después",
  },
};
