import type { Metadata } from "next";
import { LegalDocumentPage } from "@/components/legal/legal-document-page";
import { PRIVACY_SECTIONS, PRIVACY_UPDATED } from "@/lib/constants/privacy-content";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How egamesbnsph handles your account, chat, payment receipts, and private ID verification files.",
};

export default function PrivacyPage() {
  return (
    <LegalDocumentPage
      title="Privacy Policy"
      subtitle="A clear breakdown of every piece of information egamesbnsph asks for, who can view it, and how we keep it safe."
      updatedAt={PRIVACY_UPDATED}
      sections={PRIVACY_SECTIONS}
      otherHref="/terms"
      otherLabel="Terms of Service"
    />
  );
}
