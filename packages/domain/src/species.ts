/** `both`: lives in the sea and runs up rivers. */
export type Water = "sea" | "fresh" | "both";

export type Species = {
  /** Never changes once published: catches point to it. */
  id: string;
  common_name: string;
  /** A genus when the exact species is open. Null when even that is unknown. */
  scientific_name: string | null;
  water: Water | null;
  /** Where the scientific name was checked. */
  source_url: string | null;
  checked_on: string | null;
};

const checked_on = "2026-12-31";

// Coastal bony fishes of Chile, by TNC, Oceanósfera and SECOS (2024).
const coastal = {
  source_url:
    "https://laderasur.com/wp-content/uploads/2025/12/2025-afiche-pecesoseos-web.pdf",
  checked_on,
};

// Sernapesca, recreational fishing measures 2026-2027.
const sernapesca = {
  source_url:
    "https://www.sernapesca.cl/app/uploads/2026/11/medidas_de_administracion_de_pesca_recreativa_en_chile_2026-2027_v20261104.pdf",
  checked_on,
};

// Catalog of naturalized exotic species in Chile, by UNDP and the Ministry of the Environment (2017).
const exotic = {
  source_url:
    "https://lib2.udec.cl/wp-content/uploads/2017/12/Cata%CC%81logo-EEI-Interior.pdf",
  checked_on,
};

// Subpesca, resolution table of May 29, 2025.
const subpesca = {
  source_url:
    "https://www.subpesca.cl/portal/616/articles-125905_documento.pdf",
  checked_on,
};

const unresolved = { source_url: null, checked_on: null };

/** Starter list, names only. A fish that is not here goes in `species_other`. */
export const speciesCatalog: readonly Species[] = [
  {
    id: "trucha-arcoiris",
    common_name: "Trucha arcoíris",
    scientific_name: "Oncorhynchus mykiss",
    water: "fresh",
    ...sernapesca,
  },
  {
    id: "trucha-marron",
    common_name: "Trucha marrón",
    scientific_name: "Salmo trutta",
    water: "fresh",
    ...sernapesca,
  },
  {
    id: "trucha-de-arroyo",
    common_name: "Trucha de arroyo",
    scientific_name: "Salvelinus fontinalis",
    water: "fresh",
    ...sernapesca,
  },
  {
    id: "salmon-coho",
    common_name: "Salmón coho",
    scientific_name: "Oncorhynchus kisutch",
    water: "both",
    ...exotic,
  },
  {
    id: "salmon-chinook",
    common_name: "Salmón chinook",
    scientific_name: "Oncorhynchus tshawytscha",
    water: "both",
    ...exotic,
  },
  {
    id: "carpa",
    common_name: "Carpa",
    scientific_name: "Cyprinus carpio",
    water: "fresh",
    ...exotic,
  },
  {
    id: "pejerrey-argentino",
    common_name: "Pejerrey argentino",
    scientific_name: "Odontesthes bonariensis",
    water: "fresh",
    ...sernapesca,
  },
  {
    // Several species share the name, and the closed season depends on which one.
    id: "pejerrey-chileno",
    common_name: "Pejerrey chileno",
    scientific_name: null,
    water: null,
    ...unresolved,
  },
  {
    id: "bonito",
    common_name: "Bonito",
    scientific_name: "Sarda chiliensis",
    water: "sea",
    ...coastal,
  },
  {
    id: "jurel",
    common_name: "Jurel",
    scientific_name: "Trachurus murphyi",
    water: "sea",
    ...coastal,
  },
  {
    id: "cabinza",
    common_name: "Cabinza",
    scientific_name: "Isacia conceptionis",
    water: "sea",
    ...coastal,
  },
  {
    // Maybe a small Thyrsites atun ("sierra"). To be confirmed.
    id: "sierrilla",
    common_name: "Sierrilla",
    scientific_name: null,
    water: "sea",
    ...unresolved,
  },
  {
    id: "lenguado",
    common_name: "Lenguado",
    scientific_name: "Paralichthys",
    water: "sea",
    ...sernapesca,
  },
  {
    id: "corvina",
    common_name: "Corvina",
    scientific_name: "Cilus gilberti",
    water: "sea",
    ...coastal,
  },
  {
    id: "vidriola",
    common_name: "Vidriola",
    scientific_name: "Seriola lalandi",
    water: "sea",
    ...coastal,
  },
  {
    id: "caballa",
    common_name: "Caballa",
    scientific_name: "Scomber japonicus",
    water: "sea",
    ...coastal,
  },
  {
    id: "cojinoba",
    common_name: "Cojinoba",
    scientific_name: "Seriolella",
    water: "sea",
    ...subpesca,
  },
  {
    id: "rollizo",
    common_name: "Rollizo",
    scientific_name: "Pinguipes chilensis",
    water: "sea",
    ...coastal,
  },
  {
    // Paralabrax humeralis or Sebastes oculatus: Chilean guides use the name for both.
    id: "cabrilla",
    common_name: "Cabrilla",
    scientific_name: null,
    water: "sea",
    ...unresolved,
  },
];
