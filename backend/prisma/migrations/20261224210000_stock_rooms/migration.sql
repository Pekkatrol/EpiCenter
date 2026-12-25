-- Inventaire par local et par type, avec marque, compte individuel, ouverture et date d'achat.
CREATE TYPE "StockRoom" AS ENUM ('LOCAL_BDE', 'LOCAL_4EME');

-- « Consommable » devient « Nourriture ».
CREATE TYPE "StockKind_new" AS ENUM ('FOOD', 'EQUIPMENT', 'DECORATION');
ALTER TABLE "StockItem" ALTER COLUMN "kind" DROP DEFAULT;
ALTER TABLE "StockItem" ALTER COLUMN "kind" TYPE "StockKind_new"
  USING (CASE "kind"::text WHEN 'CONSUMABLE' THEN 'FOOD' ELSE "kind"::text END)::"StockKind_new";
DROP TYPE "StockKind";
ALTER TYPE "StockKind_new" RENAME TO "StockKind";
ALTER TABLE "StockItem" ALTER COLUMN "kind" SET DEFAULT 'FOOD';

ALTER TABLE "StockItem"
  ADD COLUMN "brand" TEXT,
  ADD COLUMN "room" "StockRoom" NOT NULL DEFAULT 'LOCAL_BDE',
  ADD COLUMN "pieceCount" INTEGER,
  ADD COLUMN "pieceUnit" TEXT,
  ADD COLUMN "openedCount" INTEGER,
  ADD COLUMN "purchasedAt" TIMESTAMP(3);

ALTER TABLE "StockCount"
  ADD COLUMN "room" "StockRoom" NOT NULL DEFAULT 'LOCAL_BDE',
  ADD COLUMN "kind" "StockKind";
