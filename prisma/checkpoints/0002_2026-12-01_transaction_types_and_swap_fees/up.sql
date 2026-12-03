-- CreateEnum
CREATE TYPE "TransactionType" AS ENUM ('DIRECT_BUY', 'ACCOUNT_SWAP', 'SWAP_WITH_CASH');

-- AlterEnum
ALTER TYPE "FeePayer" ADD VALUE 'SPLIT';

-- AlterEnum
ALTER TYPE "TransactionSetupStage" ADD VALUE 'ACKNOWLEDGE_FLOW';

-- AlterTable
ALTER TABLE "user_profiles" ADD COLUMN     "avatar_updated_at" TIMESTAMPTZ,
ADD COLUMN     "profile_updated_at" TIMESTAMPTZ,
ADD COLUMN     "social_links" JSONB NOT NULL DEFAULT '[]';

-- AlterTable
ALTER TABLE "midman_profiles" ADD COLUMN     "swap_fee_centavos" INTEGER NOT NULL DEFAULT 15000,
ADD COLUMN     "swap_with_cash_fee_centavos" INTEGER NOT NULL DEFAULT 20000;

-- AlterTable
ALTER TABLE "transaction_proposals" ADD COLUMN     "transaction_type" "TransactionType" NOT NULL DEFAULT 'DIRECT_BUY';

-- AlterTable
ALTER TABLE "transactions" ADD COLUMN     "transaction_type" "TransactionType" NOT NULL DEFAULT 'DIRECT_BUY';

