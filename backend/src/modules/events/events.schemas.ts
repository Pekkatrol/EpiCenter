import { t, type Static } from "elysia";
import { DateTime, LongText, NonNegativeInt, Nullable, OneOf, PositiveInt, ShortText, Title, Url } from "#lib/schemas";

export const EventBody = t.Object({
  title: Title,
  description: Nullable(LongText),
  startsAt: DateTime,
  endsAt: DateTime,
  location: Nullable(ShortText),
  category: Nullable(ShortText),
  imageUrl: Nullable(Url),
  status: t.Optional(OneOf(["DRAFT", "PUBLISHED", "CANCELLED"])),
  registrationOpen: t.Optional(t.Boolean()),
  capacity: Nullable(PositiveInt),
  budgetCents: Nullable(NonNegativeInt),
});
export const EventPatch = t.Partial(EventBody);

export type EventInput = Static<typeof EventBody>;
export type EventPatchInput = Static<typeof EventPatch>;
