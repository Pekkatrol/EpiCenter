import { join } from "node:path";
import { env } from "#config/env";

/**
 * Fichiers envoyés par le BDE : images à la racine, factures sous `invoices/`.
 * Pour passer à S3 ou autre : réécrire cet objet, rien d'autre n'y touche.
 */
export const storage = {
  async save(name: string, data: Uint8Array) {
    await Bun.write(join(env.uploadsDir, name), data);
  },
  read(name: string) {
    return Bun.file(join(env.uploadsDir, name));
  },
  /** N'échoue pas : un fichier orphelin gêne moins qu'une suppression refusée. */
  async remove(name: string) {
    try {
      await Bun.file(join(env.uploadsDir, name)).delete();
    } catch (error) {
      console.error(`[storage] ${name} n'a pas pu être supprimé`, error);
    }
  },
};
