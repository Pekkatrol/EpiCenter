import { t, type Static } from "elysia";
import { DateTime, LongText, NonNegativeInt, Nullable, PositiveInt, ShortText, Title } from "#lib/schemas";

const itemFields = {
  name: Title,
  kind: t.UnionEnum(["CONSUMABLE", "EQUIPMENT"]),
  category: Title,
  location: Nullable(ShortText),
  unit: t.String({ minLength: 1, maxLength: 40 }),
  minQuantity: NonNegativeInt,
  expiresAt: Nullable(DateTime),
  note: Nullable(LongText),
};

export const StockItemBody = t.Object({ ...itemFields, initialQuantity: NonNegativeInt });
/** La quantité est volontairement absente : elle ne change que par un mouvement. */
export const StockItemPatch = t.Partial(t.Object({ ...itemFields, archived: t.Boolean() }));

export const MovementBody = t.Object({
  type: t.UnionEnum(["IN", "OUT", "LOSS"]),
  quantity: PositiveInt,
  reason: Nullable(ShortText),
  eventId: Nullable(t.String()),
});

export const CountBody = t.Object({
  note: Nullable(ShortText),
  lines: t.Array(t.Object({ itemId: t.String(), expected: NonNegativeInt, counted: NonNegativeInt }), {
    minItems: 1,
    maxItems: 2000,
  }),
});

export type StockItemInput = Static<typeof StockItemBody>;
export type StockItemPatchInput = Static<typeof StockItemPatch>;
export type MovementInput = Static<typeof MovementBody>;
export type CountInput = Static<typeof CountBody>;
