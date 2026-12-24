import type { Prisma } from "#prisma";

type Item = Omit<Prisma.StockItemCreateManyInput, "quantity"> & { quantity: number };

const day = (date: string) => new Date(`${date}T12:00:00Z`);

/** Relevé du 24/12/2026. Seulement ce qui a été noté : le reste est laissé vide. */
const localBde: Item[] = [
  // Nourriture
  { name: "Bonbons Schtroumpfs Pik", brand: "Haribo", category: "Bonbons", quantity: 20, unit: "paquet" },
  { name: "Cookies", category: "Biscuits", quantity: 2, unit: "boîte" },
  { name: "Sirop d'érable", category: "Sirops et sauces", quantity: 1 },
  { name: "Maïzena", category: "Pâtisserie", quantity: 1 },
  { name: "Extrait de café pur arabica", category: "Pâtisserie", quantity: 1 },
  { name: "Confiture de fraises", brand: "Bonne Maman", category: "Tartinables", quantity: 1, unit: "pot" },
  { name: "Sucre en poudre", category: "Pâtisserie", quantity: 9, unit: "paquet", openedCount: 2 },
  { name: "Levure chimique", category: "Pâtisserie", quantity: 1, unit: "boîte", pieceCount: 45, pieceUnit: "sachet" },
  { name: "Nutella XXL", brand: "Nutella", category: "Tartinables", quantity: 4, unit: "pot" },
  { name: "Nutella (taille normale)", brand: "Nutella", category: "Tartinables", quantity: 1, unit: "pot" },
  { name: "M&M's", brand: "M&M's", category: "Barres et chocolats", quantity: 1, unit: "boîte", pieceCount: 30 },
  { name: "Poivre noir", category: "Épicerie salée", quantity: 3, unit: "moulin" },
  { name: "Sucre vanillé", category: "Pâtisserie", quantity: 1, unit: "boîte", pieceCount: 50, pieceUnit: "sachet" },
  { name: "Sauce chocolat", category: "Sirops et sauces", quantity: 1, unit: "bouteille" },
  { name: "Sel fin", brand: "La Baleine", category: "Épicerie salée", quantity: 2, unit: "bouteille" },
  { name: "Huile de tournesol", category: "Épicerie salée", quantity: 1, unit: "bouteille" },
  { name: "Sirop de grenadine", category: "Sirops et sauces", quantity: 2, unit: "bouteille" },
  { name: "Sirop de pêche", category: "Sirops et sauces", quantity: 1, unit: "bouteille" },
  { name: "Sirop de fraise", category: "Sirops et sauces", quantity: 1, unit: "bouteille" },
  { name: "Arôme de vanille", category: "Pâtisserie", quantity: 1, unit: "bouteille" },
  { name: "Kinder Bueno White", brand: "Kinder", category: "Barres et chocolats", quantity: 6 },
  { name: "KitKat", brand: "KitKat", category: "Barres et chocolats", quantity: 20 },
  { name: "KitKat Chunky", brand: "KitKat", category: "Barres et chocolats", quantity: 5 },
  { name: "Lion", brand: "Lion", category: "Barres et chocolats", quantity: 12 },
  { name: "Crunch", brand: "Crunch", category: "Barres et chocolats", quantity: 8 },
  { name: "Smarties", brand: "Smarties", category: "Barres et chocolats", quantity: 4 },
  { name: "Pringles Texas BBQ", brand: "Pringles", category: "Chips", quantity: 6 },
  { name: "Pringles Spicy", brand: "Pringles", category: "Chips", quantity: 6 },
  { name: "Cassonade", category: "Pâtisserie", quantity: 6, unit: "boîte" },
  { name: "Panna cotta", category: "Pâtisserie", quantity: 1, unit: "sachet" },
  { name: "Farine", category: "Pâtisserie", quantity: 5, unit: "paquet", openedCount: 1 },
  { name: "Lait", category: "Boissons", quantity: 2, unit: "pack", pieceCount: 12, pieceUnit: "brique", expiresAt: day("2027-03-31"), note: "Date notée : mars 2027" },
  { name: "Pains au lait pépites de chocolat", category: "Viennoiseries", quantity: 13, unit: "paquet", expiresAt: day("2026-11-17"), note: "À consommer de préférence avant" },
  { name: "Brioche hot-dog", category: "Viennoiseries", quantity: 1, unit: "paquet", expiresAt: day("2026-11-16"), note: "À consommer de préférence avant" },
  // Matériel
  { name: "Appareil à hot-dog", kind: "EQUIPMENT", category: "Cuisine", quantity: 4, unit: "boîte" },
  { name: "Appareil à raclette", brand: "Silvercrest", kind: "EQUIPMENT", category: "Cuisine", quantity: 3 },
  { name: "Appareil à raclette", brand: "Tefal", kind: "EQUIPMENT", category: "Cuisine", quantity: 1 },
  { name: "Appareil à raclette", kind: "EQUIPMENT", category: "Cuisine", quantity: 2 },
  // Décoration
  { name: "Lego Saint-Valentin", brand: "Lego", kind: "DECORATION", category: "Saint-Valentin", quantity: 1 },
];

const local4eme: Item[] = [
  { name: "Sapin de Noël", kind: "DECORATION", category: "Noël", quantity: 1 },
  { name: "Guirlande", kind: "DECORATION", category: "Noël", quantity: 1 },
];

export const INVENTORY: Item[] = [
  ...localBde.map((item) => ({ ...item, room: "LOCAL_BDE" as const })),
  ...local4eme.map((item) => ({ ...item, room: "LOCAL_4EME" as const })),
];
