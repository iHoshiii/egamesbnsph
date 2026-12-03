const SYSTEM_PREFIX = "[SYSTEM] ";

export function buildAccountBindingGuideMessage(): string {
  return (
    SYSTEM_PREFIX +
    [
      "**Account Binding Guide (Gmail / Moonton)**",
      "",
      "**Surrender Gmail / Gmail Binding**",
      "1. The seller **MUST** remove all recovery emails, phone numbers, and authentication methods from the Gmail account.",
      "2. The seller sends the email address to the buyer. The buyer resets the password using Forgot Password on Gmail. [Click here](/guides/binding#gmail-forgot-password) on how.",
      "3. A verification code will be sent to the email. The seller gives the verification code to the buyer.",
      "4. The seller can now click **Transaction Done** below.",
      "5. The buyer enters a new password. **DO NOT SHARE YOUR PASSWORD WITH ANYONE ONCE YOU HAVE CHANGED IT.**",
      "6. The buyer checks the Gmail account to confirm all recovery methods are safe. [Click here](/guides/binding#gmail-recovery-check) on how.",
      "7. The buyer resets the password through Forgot Password on the MLBB Moonton account and opens Mobile Legends to inspect it thoroughly. [Click here](/guides/binding#moonton-forgot-password) on how.",
      "8. A Mobile Legends recovery code will be sent to the buyer's email so the buyer can reset the Moonton password. **DO NOT SHARE YOUR PASSWORD WITH ANYONE.**",
      "9. The buyer opens the account, logs it out from all devices, and confirms access by clicking **Transaction Done** below. [Click here](/guides/binding#mlbb-logout-devices) on how to log out from all devices.",
      "",
      "**Moonton Binding**",
      "1. The buyer sends the email address where the seller will rebind the account.",
      "2. The seller rebinds the Moonton account to the buyer's email address. [Click here](/guides/binding#moonton-rebind-email) on how to rebind a Moonton email.",
      "3. A Moonton email change request will be sent to the buyer's Gmail account.",
      "4. Once the email change is confirmed, the buyer uses it to reset the Moonton account password. [Click here](/guides/binding#moonton-forgot-password) on how to reset a Moonton password.",
      "5. The buyer opens the Mobile Legends account, checks it thoroughly to avoid issues, and logs it out from all devices. [Click here](/guides/binding#mlbb-logout-devices) on how to log out from all devices.",
      "6. The buyer confirms access by clicking **Transaction Done** below.",
      "",
      "**NOTE:** The midman will no longer be liable once the buyer confirms the transaction, so please check the accounts thoroughly to avoid account recovery or retrieval. You can also watch a tutorial on how to bind accounts so you can understand it more easily. Take your time checking the account to avoid issues. The midman has the seller's information, so you can message the midman anytime if the account is ever retrieved or recovered.",
    ].join("\n")
  );
}
