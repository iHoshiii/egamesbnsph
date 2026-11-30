-- Add ACKNOWLEDGE_FLOW stage for 2/2 Understand and Continue step before fee voting
ALTER TYPE "TransactionSetupStage" ADD VALUE IF NOT EXISTS 'ACKNOWLEDGE_FLOW';
