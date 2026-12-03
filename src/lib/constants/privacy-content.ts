import type { LegalSection } from "./terms-content";

export const PRIVACY_UPDATED = "December 4, 2026";

export const PRIVACY_SECTIONS: LegalSection[] = [
  {
    id: "overview",
    title: "1. What This Page Covers",
    paragraphs: [
      "This Privacy Policy explains in plain words what information egamesbnsph collects, why we ask for it, who can see it, and when we delete it. We follow the Philippine Data Privacy Act of 2012 (RA 10173).",
    ],
  },
  {
    id: "account-and-listings",
    title: "2. Account, Profile, and Listing Info",
    paragraphs: [
      "When you sign up, update your profile, or post a listing, we save:",
    ],
    bullets: [
      "Your email address, password (stored securely and never visible to us), username, display name, profile photo, short bio, saved bookmarks, and optional social links.",
      "Your 2FA (Two-Factor Authentication) settings if you turn it on.",
      "Listing details you post (game, category, title, description, price, skin count, collector level, rank, midman preference) plus your listing photos and videos.",
      "Your Midman profile details if you are a verified Midman (fee tiers, swap fee, supported games, active payment channels, and social links).",
    ],
  },
  {
    id: "chats-and-payments",
    title: "3. Chats, Receipts, and Payout Details",
    paragraphs: [
      "When you message someone or enter a Midman Transaction Room, we save:",
    ],
    bullets: [
      "Your direct chat messages, transaction room messages, uploaded chat photos, proposals, reviews/vouches, and deal timeline logs.",
      "Payment details you submit: payment method (like GCash, Maya, or bank), peso amount, reference number, and receipt screenshot.",
      "A unique digital fingerprint made from each uploaded receipt file so the system can catch reused screenshots from older deals.",
      "Payout details entered by a Seller or Cash Receiver (wallet or bank name, account name, account number, or QR code photo) so the Midman can send your money.",
      "Target email addresses typed during Account Swap or Swap + Add Cash so the Midman knows where to hold and release the game account.",
      "Dispute reasons, scam report details, and any proof screenshots or files you upload when reporting a problem.",
    ],
  },
  {
    id: "info-surrender",
    title: "4. Optional Private ID Surrender (Anti-Scam Check)",
    paragraphs: [
      "During a deal, both parties may vote to require private Info Surrender to help stop account recovery ('bawi') scams. The site only asks for camera, microphone, or location permission when you choose to take these live checks, and never tracks you in the background. If you agree to surrender info, the form asks for:",
    ],
    bullets: [
      "Your full legal name.",
      "Photos of the front and back of your valid government ID.",
      "A live selfie of you holding that ID.",
      "Your live map location, timezone, and a basic check to see if a VPN is turned on at the time you submit.",
      "Facebook links of two relatives plus screenshots of real chats with them.",
      "A short live pledge video recorded with your camera and microphone.",
    ],
  },
  {
    id: "who-can-see",
    title: "5. Who Can See Your Information",
    paragraphs: [
      "We never sell your personal information. Different parts of your data have strict visibility rules:",
    ],
    bullets: [
      "Public: Your display name, username, profile photo, active listings, Midman directory info, vouches, and confirmed scammer records on Scam Check.",
      "Inside Your Deal Only: Chat messages, payment details, and dispute evidence are only visible to the Buyer, Seller, assigned Midman, and Admins.",
      "Strictly Private (ID Surrender): Your ID photos, selfie, GPS location, relative links/chats, and pledge video are ONLY visible to your assigned Midman during the deal and to Admins if a scam or dispute is reported. The other buyer or seller can NEVER view them.",
    ],
  },
  {
    id: "storage-and-retention",
    title: "6. Where Data Is Stored and When It Is Deleted",
    paragraphs: [
      "We use trusted cloud tools to run egamesbnsph safely: Supabase (accounts, database, chat, private payment storage), Cloudflare R2 (private storage for ID surrender files), and Upstash Redis (temporary cache and spam protection).",
    ],
    bullets: [
      "Listing photos and videos are automatically removed after a deal finishes or a listing is deleted (unless a dispute is open).",
      "Private ID surrender files are kept locked in private storage and can be permanently purged by Admins once a deal or investigation is closed.",
      "Stopped, paid, or disputed deal logs and confirmed scam reports are kept as safety records to protect users from repeat scammers.",
      "Basic IP addresses are temporarily checked to stop spam, bot attacks, and brute-force logins.",
    ],
  },
  {
    id: "your-rights",
    title: "7. Your Privacy Rights",
    paragraphs: [
      "Under the Philippine Data Privacy Act, you have the right to know what data we hold about you, ask to fix wrong details, or ask to delete your account and private files (except records legally needed for open disputes or confirmed scam cases).",
      "If you have a privacy question or deletion request, contact an Admin through the platform support or report tools.",
    ],
  },
];
