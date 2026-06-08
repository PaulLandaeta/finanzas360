-- CreateEnum
CREATE TYPE "DebtStatus" AS ENUM ('ACTIVE', 'PAUSED', 'PAID', 'CANCELLED');

-- AlterTable
ALTER TABLE "HouseholdService" ADD COLUMN     "defaultAmount" DECIMAL(14,2),
ADD COLUMN     "frequency" "SubscriptionFrequency",
ADD COLUMN     "nextDueDate" DATE,
ADD COLUMN     "recurring" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "startDate" DATE,
ADD COLUMN     "variableAmount" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "Debt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "creditor" TEXT NOT NULL,
    "description" TEXT,
    "principal" DECIMAL(14,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'BOB',
    "interestRate" DECIMAL(14,4),
    "installmentAmount" DECIMAL(14,2) NOT NULL,
    "installments" INTEGER NOT NULL,
    "frequency" "SubscriptionFrequency" NOT NULL DEFAULT 'MONTHLY',
    "startDate" DATE NOT NULL,
    "nextDueDate" DATE NOT NULL,
    "status" "DebtStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Debt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DebtPayment" (
    "id" TEXT NOT NULL,
    "debtId" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'BOB',
    "dueDate" DATE NOT NULL,
    "paidDate" DATE,
    "status" "ServicePaymentStatus" NOT NULL DEFAULT 'PENDING',
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DebtPayment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Debt_userId_status_idx" ON "Debt"("userId", "status");

-- CreateIndex
CREATE INDEX "Debt_status_nextDueDate_idx" ON "Debt"("status", "nextDueDate");

-- CreateIndex
CREATE INDEX "DebtPayment_debtId_dueDate_idx" ON "DebtPayment"("debtId", "dueDate");

-- CreateIndex
CREATE UNIQUE INDEX "DebtPayment_debtId_dueDate_key" ON "DebtPayment"("debtId", "dueDate");

-- CreateIndex
CREATE INDEX "HouseholdService_recurring_nextDueDate_idx" ON "HouseholdService"("recurring", "nextDueDate");

-- AddForeignKey
ALTER TABLE "Debt" ADD CONSTRAINT "Debt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DebtPayment" ADD CONSTRAINT "DebtPayment_debtId_fkey" FOREIGN KEY ("debtId") REFERENCES "Debt"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- CHECK constraints (data-model.md): montos válidos y nº de cuotas positivo.
ALTER TABLE "Debt" ADD CONSTRAINT "Debt_principal_positive" CHECK ("principal" > 0);
ALTER TABLE "Debt" ADD CONSTRAINT "Debt_installmentAmount_positive" CHECK ("installmentAmount" > 0);
ALTER TABLE "Debt" ADD CONSTRAINT "Debt_installments_positive" CHECK ("installments" > 0);
ALTER TABLE "Debt" ADD CONSTRAINT "Debt_interestRate_nonneg" CHECK ("interestRate" IS NULL OR "interestRate" >= 0);
ALTER TABLE "DebtPayment" ADD CONSTRAINT "DebtPayment_amount_positive" CHECK ("amount" > 0);
ALTER TABLE "HouseholdService" ADD CONSTRAINT "HouseholdService_defaultAmount_positive" CHECK ("defaultAmount" IS NULL OR "defaultAmount" > 0);
