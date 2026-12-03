-- AlterEnum
BEGIN;
CREATE TYPE "FeePayer_new" AS ENUM ('BUYER', 'SELLER');
ALTER TABLE "transaction_proposals" ALTER COLUMN "fee_payer" DROP DEFAULT;
ALTER TABLE "transactions" ALTER COLUMN "fee_payer" DROP DEFAULT;
ALTER TABLE "transaction_proposals" ALTER COLUMN "fee_payer" TYPE "FeePayer_new" USING ("fee_payer"::text::"FeePayer_new");
ALTER TABLE "transactions" ALTER COLUMN "fee_payer" TYPE "FeePayer_new" USING ("fee_payer"::text::"FeePayer_new");
ALTER TYPE "FeePayer" RENAME TO "FeePayer_old";
ALTER TYPE "FeePayer_new" RENAME TO "FeePayer";
DROP TYPE "FeePayer_old";
ALTER TABLE "transaction_proposals" ALTER COLUMN "fee_payer" SET DEFAULT 'BUYER';
ALTER TABLE "transactions" ALTER COLUMN "fee_payer" SET DEFAULT 'BUYER';
COMMIT;

-- AlterEnum
BEGIN;
CREATE TYPE "TransactionSetupStage_new" AS ENUM ('WAITING_MIDMAN', 'ROLE_VOTE', 'FEE_PAYER_VOTE', 'READY_TO_PROCEED', 'STARTED');
ALTER TABLE "transactions" ALTER COLUMN "setup_stage" DROP DEFAULT;
ALTER TABLE "transactions" ALTER COLUMN "setup_stage" TYPE "TransactionSetupStage_new" USING ("setup_stage"::text::"TransactionSetupStage_new");
ALTER TYPE "TransactionSetupStage" RENAME TO "TransactionSetupStage_old";
ALTER TYPE "TransactionSetupStage_new" RENAME TO "TransactionSetupStage";
DROP TYPE "TransactionSetupStage_old";
ALTER TABLE "transactions" ALTER COLUMN "setup_stage" SET DEFAULT 'WAITING_MIDMAN';
COMMIT;

-- AlterTable
ALTER TABLE "user_profiles" DROP COLUMN "avatar_updated_at",
DROP COLUMN "profile_updated_at",
DROP COLUMN "social_links";

-- AlterTable
ALTER TABLE "midman_profiles" DROP COLUMN "swap_fee_centavos",
DROP COLUMN "swap_with_cash_fee_centavos";

-- AlterTable
ALTER TABLE "transaction_proposals" DROP COLUMN "transaction_type";

-- AlterTable
ALTER TABLE "transactions" DROP COLUMN "transaction_type";

-- DropEnum
DROP TYPE "TransactionType";

