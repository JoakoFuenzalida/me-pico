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
    editTitle: "Editar salida",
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
    yes: "Sí",
    no: "No",
    notes: "Notas",
    notesHint: "Mientras no puedas marcar spots, anota aquí el lugar.",
    save: "Guardar",
    saveFailed:
      "No se pudo guardar en el celular. Lo que escribiste sigue aquí: revisa si te queda espacio y vuelve a intentar.",
    delete: "Borrar salida",
    confirmDelete: "¿Borrar esta salida? También se borran sus capturas.",
    confirmYes: "Sí, borrar",
    cancel: "Cancelar",
  },
  spots: {
    empty: "Aquí vas a marcar tus spots, con el GPS o con un pin en el mapa.",
    privacy: "Parten privados: solo los ves tú.",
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
