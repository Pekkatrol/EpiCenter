/** Erreur métier : `message` est affiché tel quel à l'utilisateur. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export const badRequest = (message: string) => new AppError(400, message);
export const unauthorized = (message = "Non authentifié") => new AppError(401, message);
export const forbidden = (message = "Accès refusé") => new AppError(403, message);
export const notFound = (message = "Introuvable") => new AppError(404, message);
export const conflict = (message: string) => new AppError(409, message);
export const tooManyRequests = () => new AppError(429, "Trop de tentatives, réessaie dans quelques minutes");
