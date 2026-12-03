import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShieldCheck, Star } from "lucide-react";
import { getReviewByVouchSlug } from "@/services/review.service";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { getTransactionPartyOptions } from "@/lib/utils/swap-flow";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const review = await getReviewByVouchSlug(slug);
  if (!review) return { title: "Vouch not found" };
  return {
    title: `Transaction Vouch for ${review.midmanProfile.displayName} (${review.rating}/5)`,
    description: review.comment
      ? review.comment.slice(0, 160)
      : `${review.rating}/5 vouch for ${review.midmanProfile.displayName}.`,
  };
}

async function VouchContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const review = await getReviewByVouchSlug(slug);
  if (!review) notFound();

  const reviewerName =
    review.reviewer.profile?.displayName ??
    review.reviewer.profile?.username ??
    "Reviewer";
  const parties = getTransactionPartyOptions({
    transactionType: review.transaction.transactionType,
    buyerId: review.transaction.buyerId,
    buyerName: "",
    sellerId: review.transaction.sellerId,
    sellerName: "",
    fulfillmentNotes: review.transaction.fulfillmentNotes,
  });
  const reviewerRole =
    parties.find((p) => p.id === review.reviewerId)?.role ?? "Reviewer";

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <Badge className="gap-1">
              <ShieldCheck className="h-3.5 w-3.5" />
              Transaction Vouch
            </Badge>
            <span className="flex items-center gap-1 text-sm font-semibold">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              {review.rating}/5
            </span>
          </div>
          <CardTitle className="pt-2 text-xl">
            Midman: {review.midmanProfile.displayName}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          {review.comment && (
            <p className="rounded-lg bg-muted/50 p-4 italic">&ldquo;{review.comment}&rdquo;</p>
          )}
          <dl className="space-y-1.5 text-xs text-muted-foreground">
            <div className="flex justify-between">
              <dt>{reviewerRole}</dt>
              <dd className="font-medium text-foreground">{reviewerName}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Listing</dt>
              <dd className="font-medium text-foreground">{review.transaction.listing.title}</dd>
            </div>
            {review.transaction.agreedAmountCentavos && (
              <div className="flex justify-between">
                <dt>Amount</dt>
                <dd className="font-medium text-foreground">
                  {formatPhpFromCentavos(review.transaction.agreedAmountCentavos)}
                </dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt>Date</dt>
              <dd>{review.createdAt.toLocaleDateString()}</dd>
            </div>
          </dl>
          <div className="pt-2 text-center">
            <Link href="/midmen" className="text-xs font-medium text-primary hover:underline">
              View All Midmen
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function VouchPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-xl px-4 py-12"><div className="h-64 animate-pulse rounded-xl bg-muted" /></div>}>
      <VouchContent params={params} />
    </Suspense>
  );
}
