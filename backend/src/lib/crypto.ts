import { createHash, randomBytes } from "node:crypto";

export const randomToken = () => randomBytes(32).toString("base64url");
/** Les jetons ne sont stockés que hachés : une fuite de la base ne donne aucune session. */
export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
