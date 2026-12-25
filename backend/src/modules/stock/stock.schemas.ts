import { t, type Static } from "elysia";
import { DateTime, LongText, NonNegativeInt, Nullable, OneOf, PositiveInt, ShortText, Title } from "#lib/schemas";

const Kind = OneOf(["FOOD", "EQUIPMENT", "DECORATION"]);
const Room = OneOf(["LOCAL_BDE", "LOCAL_4EME"]);

/** Absent = inchangé, null = effacé. */
const details = {
  pieceCount: Nullable(NonNegativeInt),
  openedCount: Nullable(NonNegativeInt),
};

const itemFields = {
  name: Title,
  brand: Nullable(ShortText),
  room: Room,
  kind: Kind,
  category: Title,
  location: Nullable(ShortText),
  unit: t.String({ minLength: 1, maxLength: 40 }),
  minQuantity: NonNegativeInt,
  ...details,
  pieceUnit: Nullable(t.String({ maxLength: 40 })),
  purchasedAt: Nullable(DateTime),
  expiresAt: Nullable(DateTime),
  note: Nullable(LongText),
};

export const StockItemBody = t.Object({ ...itemFields, initialQuantity: NonNegativeInt });
/** La quantité est volontairement absente : elle ne change que par un mouvement. */
export const StockItemPatch = t.Partial(t.Object({ ...itemFields, archived: t.Boolean() }));

export const MovementBody = t.Object({
  type: OneOf(["IN", "OUT", "LOSS"]),
  quantity: PositiveInt,
  reason: Nullable(ShortText),
  eventId: Nullable(t.String()),
  ...details,
});

export const StockFilter = t.Object({ room: t.Optional(Room), kind: t.Optional(Kind) });

export const CountBody = t.Object({
  room: Room,
  kind: Nullable(Kind),
  note: Nullable(ShortText),
  lines: t.Array(t.Object({ itemId: t.String(), expected: NonNegativeInt, counted: NonNegativeInt, ...details }), {
    minItems: 1,
    maxItems: 2000,
  }),
});

export type StockItemInput = Static<typeof StockItemBody>;
export type StockItemPatchInput = Static<typeof StockItemPatch>;
export type MovementInput = Static<typeof MovementBody>;
export type CountInput = Static<typeof CountBody>;
export type StockFilterInput = Static<typeof StockFilter>;
