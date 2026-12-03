import type { Metadata } from "next";
import { LegalDocumentPage } from "@/components/legal/legal-document-page";
import { TERMS_SECTIONS, TERMS_UPDATED } from "@/lib/constants/terms-content";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Plain-language rules for buying, selling, and swapping gaming accounts on egamesbnsph.",
};

export default function TermsPage() {
  return (
    <LegalDocumentPage
      title="Terms of Service"
      subtitle="Simple rules for buying, selling, swapping, and using a Midman on egamesbnsph. Please read this before making a deal."
      updatedAt={TERMS_UPDATED}
      sections={TERMS_SECTIONS}
      otherHref="/privacy"
      otherLabel="Privacy Policy"
    />
  );
}
