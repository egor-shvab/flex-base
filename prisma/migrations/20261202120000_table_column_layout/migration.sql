-- A new table plus one index on "WorkspaceMember": one row per membership, so the build is brief,
-- and it cannot fail on duplicates — "id" alone is already the primary key

-- CreateTable
CREATE TABLE "TableColumnLayout" (
    "workspaceId" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "tableId" TEXT NOT NULL,
    "columns" JSONB NOT NULL,

    CONSTRAINT "TableColumnLayout_pkey" PRIMARY KEY ("memberId","tableId")
);

-- CreateIndex
CREATE INDEX "TableColumnLayout_tableId_idx" ON "TableColumnLayout"("tableId");

-- CreateIndex
CREATE UNIQUE INDEX "WorkspaceMember_workspaceId_id_key" ON "WorkspaceMember"("workspaceId", "id");

-- AddForeignKey
ALTER TABLE "TableColumnLayout" ADD CONSTRAINT "TableColumnLayout_workspaceId_memberId_fkey" FOREIGN KEY ("workspaceId", "memberId") REFERENCES "WorkspaceMember"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TableColumnLayout" ADD CONSTRAINT "TableColumnLayout_workspaceId_tableId_fkey" FOREIGN KEY ("workspaceId", "tableId") REFERENCES "Table"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

