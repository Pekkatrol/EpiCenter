import { t, type TSchema } from "elysia";

/** Briques de validation partagées par les modules. */
export const idParams = t.Object({ id: t.String({ minLength: 1, maxLength: 64 }) });
export const Nullable = <T extends TSchema>(schema: T) => t.Optional(t.Union([schema, t.Null()]));

export const Title = t.String({ minLength: 1, maxLength: 200, pattern: "\\S" });
export const ShortText = t.String({ maxLength: 200 });
export const LongText = t.String({ maxLength: 20_000 });
export const Email = t.String({ format: "email", maxLength: 200 });
/** http(s) ou chemin interne (/api/media/…) : exclut javascript: et data:. */
export const Url = t.String({ pattern: "^(https?://|/(?!/)).+", maxLength: 2000 });
/** Plafond aligné sur les colonnes INTEGER de PostgreSQL. */
export const PositiveInt = t.Integer({ minimum: 1, maximum: 1_000_000_000 });
export const NonNegativeInt = t.Integer({ minimum: 0, maximum: 1_000_000_000 });
export const DateTime = t.Date();
/**
 * Liste de valeurs admises. À utiliser à la place de t.UnionEnum, qui remplace une valeur
 * absente par la première de la liste : un PATCH partiel écraserait alors le champ.
 */
export const OneOf = <const T extends string>(values: readonly T[]) =>
  t.Unsafe<T>(t.Union(values.map((value) => t.Literal(value))));
