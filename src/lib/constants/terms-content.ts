export interface LegalSection {
  id: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
}

export const TERMS_UPDATED = "December 4, 2026";

export const TERMS_SECTIONS: LegalSection[] = [
  {
    id: "what-we-do",
    title: "1. What egamesbnsph Is",
    paragraphs: [
      "egamesbnsph is an online marketplace where gamers in the Philippines can buy, sell, or swap game accounts with the help of a verified Midman.",
      "We are not owned by or connected to Moonton, Supercell, Riot Games, Activision, Garena, or Krafton. Game publishers have their own rules about account trading, so you use this site at your own risk.",
    ],
  },
  {
    id: "your-account",
    title: "2. Your Account and Age",
    paragraphs: [
      "You must be at least 18 years old to use egamesbnsph, or have a parent or guardian agree for you. Keep your password private and do not share your account with anyone else.",
    ],
    bullets: [
      "Give honest profile info. Fake identities or pretending to be a Midman or Admin is banned.",
      "Do not spam listings, fake chats, or try to break or bypass any step in a deal.",
      "Midmen and Admins must keep Two-Factor Authentication (2FA) turned on for safety.",
    ],
  },
  {
    id: "listings",
    title: "3. Posting Listings",
    paragraphs: [
      "Only post game accounts or items that truly belong to you. Be honest about skin count, rank, collector level, price, and any linked emails or third-party logins.",
    ],
    bullets: [
      "You have 30 minutes to edit a new listing before it locks (and you cannot edit while a deal is active).",
      "Listing photos and videos are deleted automatically after a listing is sold or removed, unless there is an open dispute.",
    ],
  },
  {
    id: "how-deals-work",
    title: "4. How Midman Deals Work",
    paragraphs: [
      "Every deal runs inside a private Transaction Room with the Buyer, Seller, and assigned Midman. Always follow the on-screen steps and never move payments outside the room.",
    ],
    bullets: [
      "Direct Buy: The listing owner is always the Seller and the person who clicked Message is always the Buyer. Buyer sends payment to the Midman first, Seller hands over the account, both click Transaction Done, then the Midman sends payout to the Seller.",
      "Account Swap: Both traders pay the flat swap fee and vote whose account the Midman holds first (Trader 1). Trader 2 hands over their account directly to Trader 1. Once Trader 1 confirms, the Midman releases the held account to Trader 2.",
      "Swap + Add Cash: The Cash Adder gives both the add cash and their account to the Midman first. The Cash Receiver hands over their account directly to the Cash Adder. Once confirmed, the Midman releases the held account first and sends the add cash last.",
      "Midman Fees: Both sides vote on who pays the fee (Buyer/Adder, Seller/Receiver, or 50/50 Split). If the add cash is smaller than the fee (or half fee), the Cash Receiver pays their fee share directly so they still receive 100% of the add cash at payout.",
    ],
  },
  {
    id: "timers-and-rules",
    title: "5. Timers, Cancels, and Ghosting",
    paragraphs: [
      "To stop deals from staying stuck forever, these timers apply automatically:",
    ],
    bullets: [
      "Before Payment (3 Hours): If a deal stays inactive before payment is verified, the system sends a 1-hour warning and auto-cancels after 3 hours. The listing opens again so you can pick another Midman.",
      "Payout Confirmation (24 Hours): After the Midman uploads a payout receipt, the Seller has 24 hours to click Payment Received (with reminders at 12 hours, 3 hours, and 1 hour left). If there is no dispute after 24 hours, the deal completes automatically.",
      "Midman 24-Hour Override: If one side receives the account and disappears for 24 hours without clicking Confirm, the Midman can force-release only after uploading proof and a reason. This button is locked if a Dispute is open.",
      "Stopping a Deal: A Midman can stop a deal for Scam or Cancellation with a written reason (and refund proof if money was already verified). Automated system messages and paid or stopped deal rooms stay saved as proof in case someone reports a scam.",
    ],
  },
  {
    id: "safety-and-scams",
    title: "6. Checking Accounts, Disputes, and Scam Reports",
    paragraphs: [
      "Before clicking Confirm, always check the account yourself. Make sure old recovery emails, phone numbers, trusted devices, and third-party logins are removed.",
    ],
    bullets: [
      "Open a Dispute right away if anything looks wrong or if you did not receive the account or money. Opening a Dispute freezes the deal so only an Admin can decide.",
      "Reused payment screenshots or fake receipts are flagged automatically. Midmen still check their real GCash, Maya, or bank app before approving any payment.",
      "Confirmed scammers (including their Game ID, GCash number, Facebook link, or username) can be banned and added to our public Scam Check blacklist to protect other players.",
    ],
  },
  {
    id: "changes",
    title: "7. Changes to These Rules",
    paragraphs: [
      "We may update these rules as egamesbnsph grows. When we update them, we will change the date at the top of this page. Continuing to use the site means you agree to the updated rules.",
    ],
  },
];
