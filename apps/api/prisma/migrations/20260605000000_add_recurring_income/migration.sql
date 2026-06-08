-- AlterTable
ALTER TABLE "Income" ADD COLUMN     "recurringIncomeId" TEXT;

-- CreateTable
CREATE TABLE "RecurringIncome" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "source" "IncomeSource" NOT NULL,
    "categoryId" TEXT,
    "amount" DECIMAL(14,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'BOB',
    "description" TEXT,
    "paymentMethod" "PaymentMethod" NOT NULL,
    "businessId" TEXT,
    "accountId" TEXT,
    "frequency" "SubscriptionFrequency" NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE,
    "nextRunDate" DATE NOT NULL,
    "lastGeneratedDate" DATE,
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RecurringIncome_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RecurringIncome_userId_status_idx" ON "RecurringIncome"("userId", "status");

-- CreateIndex
CREATE INDEX "RecurringIncome_status_nextRunDate_idx" ON "RecurringIncome"("status", "nextRunDate");

-- CreateIndex
CREATE INDEX "Income_recurringIncomeId_idx" ON "Income"("recurringIncomeId");

-- CreateIndex
CREATE UNIQUE INDEX "Income_recurringIncomeId_date_key" ON "Income"("recurringIncomeId", "date");

-- AddForeignKey
ALTER TABLE "Income" ADD CONSTRAINT "Income_recurringIncomeId_fkey" FOREIGN KEY ("recurringIncomeId") REFERENCES "RecurringIncome"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecurringIncome" ADD CONSTRAINT "RecurringIncome_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecurringIncome" ADD CONSTRAINT "RecurringIncome_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecurringIncome" ADD CONSTRAINT "RecurringIncome_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecurringIncome" ADD CONSTRAINT "RecurringIncome_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- CHECK constraints (data-model.md): monto positivo y fin de recurrencia válido.
ALTER TABLE "RecurringIncome" ADD CONSTRAINT "RecurringIncome_amount_positive" CHECK ("amount" > 0);
ALTER TABLE "RecurringIncome" ADD CONSTRAINT "RecurringIncome_endDate_after_start" CHECK ("endDate" IS NULL OR "endDate" >= "startDate");
