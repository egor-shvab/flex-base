-- A new enum and an empty table: nothing existing is rewritten, and the foreign keys reuse the
-- (workspaceId, id) keys the column layout migration added

-- CreateEnum
CREATE TYPE "TableViewKind" AS ENUM ('TABLE', 'CALENDAR', 'BOARD');

-- CreateTable
CREATE TABLE "TableViewSettings" (
    "workspaceId" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "tableId" TEXT NOT NULL,
    "view" "TableViewKind" NOT NULL DEFAULT 'TABLE',
    "config" JSONB NOT NULL,

    CONSTRAINT "TableViewSettings_pkey" PRIMARY KEY ("memberId","tableId")
);

-- CreateIndex
CREATE INDEX "TableViewSettings_tableId_idx" ON "TableViewSettings"("tableId");

-- AddForeignKey
ALTER TABLE "TableViewSettings" ADD CONSTRAINT "TableViewSettings_workspaceId_memberId_fkey" FOREIGN KEY ("workspaceId", "memberId") REFERENCES "WorkspaceMember"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TableViewSettings" ADD CONSTRAINT "TableViewSettings_workspaceId_tableId_fkey" FOREIGN KEY ("workspaceId", "tableId") REFERENCES "Table"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;
