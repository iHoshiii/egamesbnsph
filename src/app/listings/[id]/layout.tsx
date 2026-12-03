import type { Metadata } from "next";
import { getListingById } from "@/services/listing.service";
import { formatPhpFromCentavos } from "@/lib/utils/currency";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const listing = await getListingById(id);
  if (!listing || listing.status === "REMOVED") {
    return { title: "Listing not found" };
  }
  const price = formatPhpFromCentavos(listing.priceCentavos);
  return {
    title: `${listing.title} (${price})`,
    description: listing.description.slice(0, 160),
  };
}

export default function ListingDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
