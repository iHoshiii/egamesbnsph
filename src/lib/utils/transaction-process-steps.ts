import type { TransactionTypeValue } from "@/types/payment";

const DIRECT_BUY_STEPS = [
  "Transaction Process (Direct Buy):",
  "1. Read this process before you click Understand and Continue below.",
  "2. Both parties should **AGREE** on who will pay the midman fee.",
  "3. The midman will post his/her payment methods (QR code and manual number) and the total amount to pay by the buyer. The buyer will send the payment and upload the receipt.",
  "4. Once paid, the midman will verify it. The seller **MUST WAIT** for the midman's confirmation before releasing the account.",
  "5. After the midman's confirmation, the seller will send the account or binding link to the buyer through this chat. The binding process will be sent later.",
  "6. Both the buyer and seller must confirm that the account is already on the buyer.",
  "7. After both parties confirm it, the midman will ask for the seller's payment method for releasing the payment.",
  "8. The midman will send the payment to the seller along with its receipt.",
  "9. The seller will confirm that the payment has been received.",
  "10. After all is set, the transaction will be completed and you will be redirected to your private messages.",
];

const SWAP_LIABILITY_NOTE =
  "**NOTE:** The midman's name will no longer be involved once both parties confirm the transaction, so please check the accounts thoroughly to avoid account recovery or retrieval. You can also watch a tutorial on how to bind accounts so you can understand it more easily. Take your time checking the account to avoid issues. The midman has both of your information, so you can message the midman anytime if the account is ever retrieved or recovered.";

const ACCOUNT_SWAP_STEPS = [
  "Transaction Process (Account Swap):",
  "1. Read this process before you click Understand and Continue below.",
  "2. Both parties **MUST AGREE** on who will pay the swapping fee (Party A, Party B, or 50/50 split).",
  "3. The midman will post payment methods (QR code and manual number) and the fee amount due. The assigned party (or both for 50/50 split) sends the fee and uploads the receipt.",
  "4. Once paid, the midman will verify the receipt(s). Both parties **MUST WAIT** for the midman's confirmation before releasing or binding any account.",
  "5. After confirmation, one party will surrender their account to the midman first. Both parties will vote on whose account will be held by the midman. The owner of the held account will be **Trader 1**, and the other party will be **Trader 2**.",
  "6. After both parties agree, the midman will send an email address where Trader 1 can rebind the account.",
  "7. Trader 1 will confirm once they have requested the rebind, and the midman will confirm once the account is on hold. [Click here](/guides/binding#moonton-rebind-email) on how to rebind your Moonton email.",
  "8. After the midman's confirmation, Trader 2 will directly surrender and bind their account to Trader 1. Trader 1 should secure and check the account thoroughly to avoid issues. [Click here](/guides/binding) on how to rebind.",
  "9. Trader 2 will confirm once the account is bound, and Trader 1 will check and confirm receipt. Once confirmed, Trader 2 will send their email address so the midman can release and rebind the held account to Trader 2.",
  "10. Once Trader 2 receives, checks, and secures the held account, Trader 2 will click **Confirm Transaction Done** below to complete the transaction.",
  "",
  SWAP_LIABILITY_NOTE,
];

const SWAP_WITH_CASH_STEPS = [
  "Transaction Process (Swap + Add Cash):",
  "1. Read this process before you click Understand and Continue below.",
  "2. Both parties **MUST AGREE** on who will pay the midman fee (Cash Adder, Cash Receiver, or 50/50 split).",
  "3. The midman will post payment methods (QR code and manual number) and the total add-cash amount to hold. The Cash Adder (**Trader 2**) sends the payment and uploads the receipt.",
  "4. Once paid, the midman will verify it. Both parties **MUST WAIT** for the midman's confirmation before releasing or binding any account.",
  "5. After confirmation, the Cash Sender (**Trader 2**) will surrender their account to the midman first. The midman will send an email address where Trader 2 can rebind the account.",
  "6. Trader 2 will confirm once they have requested the rebind, and the midman will confirm once the account is on hold. [Click here](/guides/binding#moonton-rebind-email) on how to rebind your Moonton email.",
  "7. After the midman's confirmation, Trader 1 (Cash Receiver) will directly surrender and bind their account to Trader 2. Trader 2 should secure and check the account thoroughly. [Click here](/guides/binding) on how to rebind.",
  "8. Trader 1 will confirm once the account is bound, and Trader 2 will check and confirm receipt. Once confirmed, Trader 1 will send their email address so the midman can release and rebind the held account to Trader 1.",
  "9. Once Trader 1 receives, checks, and secures the held account, Trader 1 will click **Confirm Transaction Done** below.",
  "10. After Trader 1 confirms, Trader 1 (Cash Receiver) submits payout details so the midman can release the add-cash payment with a receipt. Trader 1 confirms payment received to complete the transaction.",
  "",
  SWAP_LIABILITY_NOTE,
];

export function getTransactionProcessSteps(transactionType: TransactionTypeValue = "DIRECT_BUY"): string[] {
  if (transactionType === "ACCOUNT_SWAP") return ACCOUNT_SWAP_STEPS;
  if (transactionType === "SWAP_WITH_CASH") return SWAP_WITH_CASH_STEPS;
  return DIRECT_BUY_STEPS;
}
