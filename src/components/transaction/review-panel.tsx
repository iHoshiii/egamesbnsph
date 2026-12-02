"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Star } from "lucide-react";
import { createReviewAction } from "@/app/actions/trust";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface TransactionReviewItem {
  id: string;
  reviewerId: string;
  reviewerName: string;
  vouchSlug: string;
  rating: number;
  comment: string;
}

interface ReviewPanelProps {
  transactionId: string;
  currentUserId: string;
  canReview: boolean;
  reviews: TransactionReviewItem[];
  onMutated: () => void;
}

export function ReviewPanel(props: ReviewPanelProps) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  const hasReviewed = props.reviews.some((r) => r.reviewerId === props.currentUserId);
  const showForm = props.canReview && !hasReviewed;

  if (!showForm && props.reviews.length === 0) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (rating < 1 || rating > 5) {
      toast.error("Please select a star rating (1 to 5).");
      return;
    }
    setBusy(true);
    const res = await createReviewAction({
      transactionId: props.transactionId,
      rating,
      comment,
    });
    setBusy(false);
    if (res.error) { toast.error(res.error); return; }
    toast.success("Review submitted and vouch link generated.");
    setComment("");
    props.onMutated();
  }

  return (
    <div className="space-y-4">
      {showForm && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Leave a Review</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" onClick={() => setRating(n)} className="p-1">
                    <Star className={`h-5 w-5 ${n <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground"}`} />
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your feedback on the midman and transaction (optional)."
                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs"
              />
              <Button type="submit" size="sm" className="w-full" disabled={busy || rating < 1}>
                Submit Review
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {props.reviews.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-1.5 text-base">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              {props.reviews.length === 1 ? `Review (${props.reviews[0].rating}/5)` : `Reviews (${props.reviews.length})`}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {props.reviews.map((rev) => (
              <div key={rev.id} className="space-y-1 border-b pb-2.5 last:border-0 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-foreground">{rev.reviewerName}</span>
                  <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    {rev.rating}/5
                  </span>
                </div>
                {rev.comment && <p className="text-muted-foreground">{rev.comment}</p>}
                <Link href={`/vouches/${rev.vouchSlug}`} className="inline-block font-medium text-primary hover:underline">
                  View Vouch
                </Link>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
