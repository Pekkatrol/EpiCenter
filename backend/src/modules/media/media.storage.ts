import { join } from "node:path";
import { env } from "#config/env";

/** Pour passer à S3 ou Cloudinary : réécrire cet objet, rien d'autre n'y touche. */
export const mediaStorage = {
  async save(name: string, data: Uint8Array) {
    await Bun.write(join(env.uploadsDir, name), data);
  },
  read(name: string) {
    return Bun.file(join(env.uploadsDir, name));
  },
};
