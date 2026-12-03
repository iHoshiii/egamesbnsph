import type { TransactionTypeValue } from "@/types/payment";
import {
  buildAccountBindingGuideMessage,
  SYSTEM_MESSAGE_PREFIX,
} from "./transaction-messages";

export function buildPostSurrenderMessages(params: {
  transactionType: TransactionTypeValue;
  buyerName: string;
  sellerName: string;
  midmanName: string;
  infoSurrendered: boolean;
}): string[] {
  const { transactionType, buyerName, sellerName, midmanName, infoSurrendered } = params;
  if (transactionType === "ACCOUNT_SWAP") {
    return [
      `${SYSTEM_MESSAGE_PREFIX}Both parties must now vote below on whose account will be held by the midman. The owner of the held account will be **Trader 1**.`,
    ];
  }
  if (transactionType === "SWAP_WITH_CASH") {
    return [
      `${SYSTEM_MESSAGE_PREFIX}@${buyerName} is **Trader 2** (Cash Sender, account to be held) and @${sellerName} is **Trader 1** (Cash Receiver). @${midmanName}, please send the hold email address below where @${buyerName} can rebind the account.`,
    ];
  }
  const holdNotice = infoSurrendered
    ? `@${sellerName} your verification information is now on hold.`
    : `@${sellerName} payment from @${buyerName} is now on hold.`;
  return [
    buildAccountBindingGuideMessage(),
    `${holdNotice} You can now release the account to the buyer. Once both of you confirmed the transaction as done, I will release the payment. Take your time reading the system notice above.`,
  ];
}
