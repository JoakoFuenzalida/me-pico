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
    setup: "Combo",
    noSetup: "Sin anotar",
    setupHint:
      "Si lo cambias, también cambia en las capturas que tenían el mismo.",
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
      "Falta el fondo del mapa, o una parte. Sin señal, marca con el GPS.",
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
  zones: {
    title: "Mapa sin señal",
    link: "Guardar el mapa para ir sin señal",
    how: "Mueve el mapa hasta que se vea la zona donde vas a pescar. Se guarda completa, con los caminos y los ríos.",
    size: (width: string, height: string) =>
      `Se ven unos ${width} por ${height} km.`,
    tooBig: "Es mucho para una sola vez. Acerca más el mapa.",
    data: "Usa datos: mejor con wifi. Al terminar te dice cuánto pesó.",
    name: "Nombre de la zona",
    save: "Guardar esta zona",
    saving: (percent: string) => `Guardando… ${percent} %`,
    saved: "Lista. Ya puedes ver esa zona sin señal.",
    problems: {
      "too-heavy":
        "Esa zona pesa más de 50 MB. Acerca más el mapa y prueba de nuevo.",
      unreachable:
        "No llegó completa, así que no se guardó. Prueba con mejor señal.",
      failed: "No se pudo guardar. Revisa si queda espacio en el celular.",
    },
    list: "Zonas guardadas",
    details: (megabytes: string, day: string) =>
      `${megabytes} MB, guardada el ${day}`,
    delete: (name: string) => `Borrar ${name}`,
    confirmDelete: "¿Borrar esta zona del celular? Tus spots quedan.",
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
    lengthSource: "¿Largo medido o estimado?",
    weightSource: "¿Peso medido o estimado?",
    measured: "Medido",
    estimated: "Estimado",
    setup: "Combo",
    lure: "Señuelo",
    notNoted: "Sin anotar",
    noGear: "Agrega tus combos y señuelos en Equipo para elegirlos aquí.",
    rigWeight: "Peso total lanzado (g)",
    rigWeightHint: "Todo lo que vuela, como el jighead más el vinilo.",
    rigTotal: (grams: string) => `${grams}\u00a0g en total`,
    weightOk: (max: string) =>
      `El peso está dentro de lo que lanza la caña, hasta ${max} g.`,
    weightOver: (max: string) =>
      `Se pasa del peso: esta caña lanza hasta ${max} g. Puedes guardar igual.`,
    weightUnknown: {
      rod: "No puedo revisar el peso. Falta el combo con su caña.",
      lure_max_g:
        "No puedo revisar el peso. Falta el señuelo máximo de la caña, en Equipo.",
      weight: "No puedo revisar el peso. Falta el total de lo que lanzas.",
    },
    released: "¿Devuelto?",
    photo: "Foto",
    addPhoto: "Agregar foto",
    changePhoto: "Cambiar",
    removePhoto: "Quitar",
    photoOf: (name: string) => `Foto de ${name}`,
    photoComing: "Bajando la foto…",
    photoInCloud:
      "Esta foto está en la nube. Vas a poder verla cuando tengas señal.",
    photoElsewhere: "Esta foto todavía no sube desde el otro celular.",
    photoHint: "Se guarda más liviana y sin la ubicación.",
    preparingPhoto: "Preparando la foto…",
    photoFailed: "No se pudo leer esa foto. Prueba con otra.",
    usePhotoTime: (time: string) => `Usar la hora de la foto, ${time}`,
    photoOutside: (when: string) =>
      `La foto es del ${when}, fuera de esta salida.`,
    notes: "Notas",
    delete: "Borrar captura",
    confirmDelete: "¿Borrar esta captura?",
  },
  form: {
    yes: "Sí",
    no: "No",
    save: "Guardar",
    numberFormat: "Un número mayor que cero, como 32 o 32,5",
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
      "Aquí van tus cañas, carretes, líneas y señuelos. Anota lo que sepas y completa el resto después.",
    name: "Nombre",
    nameHint: "Como tú lo reconoces, por ejemplo la marca y el modelo.",
    notes: "Notas",
    unknown: "No sé",
    rods: {
      title: "Cañas",
      add: "Agregar caña",
      newTitle: "Nueva caña",
      editTitle: "Editar caña",
      delete: "Borrar caña",
      confirmDelete: "¿Borrar esta caña?",
    },
    reels: {
      title: "Carretes",
      add: "Agregar carrete",
      newTitle: "Nuevo carrete",
      editTitle: "Editar carrete",
      delete: "Borrar carrete",
      confirmDelete: "¿Borrar este carrete?",
    },
    lines: {
      title: "Líneas",
      add: "Agregar línea",
      newTitle: "Nueva línea",
      editTitle: "Editar línea",
      delete: "Borrar línea",
      confirmDelete: "¿Borrar esta línea?",
    },
    leaders: {
      title: "Líderes",
      add: "Agregar líder",
      newTitle: "Nuevo líder",
      editTitle: "Editar líder",
      delete: "Borrar líder",
      confirmDelete: "¿Borrar este líder?",
    },
    lures: {
      title: "Señuelos",
      add: "Agregar señuelo",
      newTitle: "Nuevo señuelo",
      editTitle: "Editar señuelo",
      delete: "Borrar señuelo",
      confirmDelete: "¿Borrar este señuelo?",
    },
    fields: {
      length: "Largo (cm)",
      lureMin: "Señuelo mínimo (g)",
      lureMax: "Señuelo máximo (g)",
      lureMaxHint:
        "Sale impreso en la caña. Sin este dato no se puede revisar si un señuelo se pasa.",
      size: "Tamaño",
      gearRatio: "Ratio",
      maxDrag: "Freno máximo (kg)",
      material: "Material",
      diameter: "Diámetro (mm)",
      pe: "PE",
      rated: "Resistencia que dice el envase (kg)",
      trusted: "Resistencia que tú le crees (kg)",
      trustedHint:
        "Llénala solo si crees que aguanta distinto a lo que dice el envase.",
      kind: "Tipo",
      brand: "Marca",
      weight: "Peso (g)",
      color: "Color",
    },
    materials: {
      braid: "Multifilamento",
      mono: "Nylon",
      fluorocarbon: "Fluorocarbono",
    },
    lureKinds: {
      soft: "Vinilo",
      jighead: "Jighead",
      jig: "Jig",
      minnow: "Minnow",
      spinner: "Spinner",
      other: "Otro",
    },
    minOverMax: "El señuelo mínimo no puede pesar más que el máximo.",
    range: (min: string, max: string) => `${min} a ${max} g`,
    upTo: (max: string) => `hasta ${max} g`,
    from: (min: string) => `desde ${min} g, falta el máximo`,
    noRange: "falta el rango de señuelo",
    reelSize: (size: string) => `tamaño ${size}`,
    drag: (kg: string) => `freno máximo ${kg} kg`,
    trusted: (trusted: string, rated: string) =>
      `le crees ${trusted} kg de los ${rated} del envase`,
    noStrength: "falta la resistencia",
  },
  setups: {
    title: "Combos",
    add: "Armar combo",
    newTitle: "Nuevo combo",
    editTitle: "Editar combo",
    nameHint: "Por ejemplo, para qué lo usas.",
    rod: "Caña",
    reel: "Carrete",
    line: "Línea",
    leader: "Líder",
    noPiece: "Sin anotar",
    noPieces: "Sin piezas anotadas",
    isUsed:
      "Ya saliste con este combo. Si le cambias una pieza, se guarda como uno nuevo y este queda archivado, para que tus salidas anteriores no cambien.",
    isArchived:
      "Está archivado: sigue en tus salidas anteriores, pero no aparece para elegirlo.",
    drag: "Freno sugerido",
    dragKg: (kg: string) => `${kg} kg`,
    dragLimit: {
      line: "Es el 25 % de lo que aguanta la línea, lo más débil del montaje.",
      leader:
        "Es el 25 % de lo que aguanta el líder, lo más débil del montaje.",
      reel: "Es el freno máximo del carrete: el montaje aguantaría más.",
    },
    dragNoReel: "Falta el freno máximo del carrete para saber si llega.",
    dragUnknown: (missing: string) => `No puedo calcularlo. Falta ${missing}.`,
    dragMissing: {
      line: "anotar la línea",
      leader: "anotar el líder",
      line_kg: "la resistencia de la línea",
      leader_kg: "la resistencia del líder",
    },
    archive: "Archivar combo",
    restore: "Volver a usarlo",
    archived: (count: string) => `Archivados (${count})`,
    delete: "Borrar combo",
    confirmDelete: "¿Borrar este combo? Sus piezas siguen en tu equipo.",
  },
  account: {
    title: "Tu cuenta",
    why: "La app funciona igual sin cuenta. Pídele la tuya a quien te pasó la app.",
    email: "Correo",
    password: "Contraseña",
    signIn: "Entrar",
    signingIn: "Entrando…",
    signedInAs: (email: string) => `Entraste como ${email}.`,
    allInCloud: "Todo lo tuyo está en la nube.",
    missing: (count: number) =>
      count === 1
        ? "Falta 1 registro por subir."
        : `Faltan ${String(count)} registros por subir.`,
    phases: {
      offline: "Se sube solo cuando haya señal.",
      sending: "Subiendo…",
      retry: "La nube no responde. Se vuelve a intentar solo.",
    },
    syncedAt: (when: string) => `Última sincronización: ${when}.`,
    syncNow: "Sincronizar ahora",
    rejected: (count: number) =>
      count === 1
        ? "La nube no aceptó 1 registro:"
        : `La nube no aceptó ${String(count)} registros:`,
    rejectedHint:
      "Siguen en este celular. Ábrelos, revisa los datos y guarda de nuevo. Si es una foto, quítala y agrégala otra vez.",
    rejectedTrip: (code: string) => `Salida ${code}`,
    rejectedPhoto: (name: string) => `Foto ${name}`,
    reason: (error: string) => `Código del error: ${error}`,
    notInCloud: "Sin subir",
    seeRejected: "Hay registros que la nube no aceptó",
    signInAgain: "Tu sesión venció: entra de nuevo para respaldar",
    expired:
      "Tu sesión venció. Puedes seguir registrando. Entra de nuevo cuando tengas señal.",
    problems: {
      wrong: "El correo o la contraseña no coinciden.",
      unreachable:
        "No se pudo llegar a la nube. Prueba cuando tengas señal: mientras tanto, puedes seguir registrando.",
      "someone-else":
        "En este celular hay registros de otra cuenta. Entra con esa, o ciérrala primero.",
      unknown: "No se pudo entrar. Espera un rato y vuelve a intentar.",
    },
    signOut: "Cerrar sesión",
    confirmSignOut:
      "¿Cerrar sesión? Se borra todo lo que hay en este celular. Lo que ya está en la nube vuelve cuando entres.",
    confirmLoss: (count: number) =>
      count === 1
        ? "Hay 1 registro que no está en la nube. Si cierras sesión, se borra del celular y se pierde. Puedes exportarlo antes, en Respaldo."
        : `Hay ${String(count)} registros que no están en la nube. Si cierras sesión, se borran del celular y se pierden. Puedes exportarlos antes, en Respaldo.`,
  },
  backup: {
    title: "Respaldo",
    why: "Guarda todo en un archivo: tus registros, las fotos y una planilla con tus salidas. Incluye el punto exacto de tus spots, así que ojo con quién lo compartes.",
    export: "Exportar todo",
    exporting: "Preparando el archivo…",
    exported: (name: string) => `Listo. Busca ${name} en tus descargas.`,
    missingPhotos: (count: number) =>
      count === 1
        ? "Quedó afuera 1 foto que no está en este celular. Prueba de nuevo con señal."
        : `Quedaron afuera ${String(count)} fotos que no están en este celular. Prueba de nuevo con señal.`,
    exportFailed: "No se pudo crear el archivo. Tus registros siguen igual.",
    import: "Importar un respaldo",
    reading: "Leyendo el archivo…",
    found: (when: string) => `Respaldo del ${when}`,
    /** Only what there is of each. */
    counts: {
      trips: ["salida", "salidas"],
      catches: ["captura", "capturas"],
      spots: ["spot", "spots"],
      gear: ["cosa del equipo", "cosas del equipo"],
      photos: ["foto", "fotos"],
    },
    whatHappens:
      "Se suma a lo que ya tienes. Si algo cambió después del respaldo, queda lo más nuevo. Lo que borraste después vuelve.",
    otherAccount:
      "Este respaldo se hizo con otra cuenta. Impórtalo solo si es tuyo.",
    confirm: "Importar",
    importing: "Importando…",
    imported: (count: number) =>
      count === 0
        ? "Ya tenías todo lo del respaldo."
        : count === 1
          ? "Listo. Se recuperó 1 registro."
          : `Listo. Se recuperaron ${String(count)} registros.`,
    problems: {
      "not-a-backup":
        "Ese archivo no es un respaldo de Me Picó, o está dañado. No se cambió nada.",
      "newer-app":
        "Ese respaldo es de una versión más nueva. Actualiza la app y prueba de nuevo.",
      failed:
        "No se pudo importar. Revisa si queda espacio en el celular. No se cambió nada.",
    },
    /** Of the spreadsheet, after those of the logbook page. */
    columns: {
      start: "Inicio",
      end: "Término",
      bite: "Pique",
      technique: "Técnica",
      tripNotes: "Notas de la salida",
      quantity: "Cantidad",
      length: "Largo (cm)",
      weight: "Peso (g)",
    },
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
