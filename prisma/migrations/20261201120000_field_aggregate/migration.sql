-- A nullable column without a default: a catalogue change, no rewrite of "Field"
CREATE TYPE "FieldAggregate" AS ENUM ('SUM', 'AVERAGE', 'RANGE', 'FILLED', 'EMPTY', 'UNIQUE');

ALTER TABLE "Field" ADD COLUMN "aggregate" "FieldAggregate";
