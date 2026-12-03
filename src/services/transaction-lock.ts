import "server-only";
import type { Prisma } from "@/generated/prisma/client";

// Serialize concurrent buyer/seller confirmations on the same transaction row
export async function lockTransactionRow(tx: Prisma.TransactionClient, transactionId: string) {
  await tx.$queryRaw`SELECT id FROM transactions WHERE id = ${transactionId}::uuid FOR UPDATE`;
}
