-- CreateTable
CREATE TABLE "InvoiceFolder" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "parentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InvoiceFolder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Invoice" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL,
    "description" TEXT,
    "fileName" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "folderId" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Invoice_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "InvoiceFolder_parentId_idx" ON "InvoiceFolder"("parentId");

-- CreateIndex
CREATE UNIQUE INDEX "Invoice_fileName_key" ON "Invoice"("fileName");

-- CreateIndex
CREATE INDEX "Invoice_folderId_idx" ON "Invoice"("folderId");

-- AddForeignKey
ALTER TABLE "InvoiceFolder" ADD CONSTRAINT "InvoiceFolder_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "InvoiceFolder"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "InvoiceFolder"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

