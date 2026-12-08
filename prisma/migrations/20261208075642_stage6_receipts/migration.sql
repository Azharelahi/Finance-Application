-- CreateTable
CREATE TABLE "receipt" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "byteSize" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "receipt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "receipt_transactionId_key" ON "receipt"("transactionId");

-- CreateIndex
CREATE INDEX "receipt_ownerId_idx" ON "receipt"("ownerId");

-- RenameForeignKey
ALTER TABLE "finance_transaction" RENAME CONSTRAINT "finance_transaction_account_fkey" TO "finance_transaction_accountId_fkey";

-- RenameForeignKey
ALTER TABLE "finance_transaction" RENAME CONSTRAINT "finance_transaction_category_fkey" TO "finance_transaction_categoryId_fkey";

-- RenameForeignKey
ALTER TABLE "finance_transaction" RENAME CONSTRAINT "finance_transaction_owner_fkey" TO "finance_transaction_ownerId_fkey";

-- AddForeignKey
ALTER TABLE "receipt" ADD CONSTRAINT "receipt_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receipt" ADD CONSTRAINT "receipt_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "finance_transaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;
