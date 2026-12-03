import Link from "next/link";
import { ExternalLink, Star } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MidmanVouchForm, type EligibleVouchTransaction } from "./midman-vouch-form";

interface MidmanVouchItem {
  id: string;
  rating: number;
  comment: string;
  vouchSlug: string;
  reviewerName: string;
}

export function MidmanVouchesCard({
  midmanName,
  reviews,
  eligibleTransactions = [],
}: {
  midmanName?: string;
  reviews: MidmanVouchItem[];
  eligibleTransactions?: EligibleVouchTransaction[];
}) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Vouches</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {midmanName && eligibleTransactions.length > 0 && (
          <MidmanVouchForm
            midmanName={midmanName}
            eligibleTransactions={eligibleTransactions}
          />
        )}
        {reviews.length === 0 ? (
          <p className="text-xs text-muted-foreground">No vouches yet.</p>
        ) : (
          reviews.map((rev) => (
            <div key={rev.id} className="space-y-1 rounded-lg border p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{rev.reviewerName}</span>
                <span className="inline-flex items-center gap-1 font-medium">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  {rev.rating}/5
                </span>
              </div>
              {rev.comment && <p className="text-muted-foreground">{rev.comment}</p>}
              <Link
                href={`/vouches/${rev.vouchSlug}`}
                className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
              >
                View Vouch <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
