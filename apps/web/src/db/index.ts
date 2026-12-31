import { openDatabase } from "./database";

/** The database of this phone. Tests open their own. */
export const db = openDatabase();
