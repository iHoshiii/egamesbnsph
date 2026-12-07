import Link from "next/link";
import { Button } from "@/components/ui/button";

interface MarketplacePaginationProps {
  page: number;
  totalPages: number;
  searchParams: Record<string, string | undefined>;
}

function buildPageHref(searchParams: Record<string, string | undefined>, targetPage: number): string {
  const params = new URLSearchParams();
  for (const [key, val] of Object.entries(searchParams)) {
    if (key !== "page" && val) params.set(key, val);
  }
  if (targetPage > 1) params.set("page", String(targetPage));
  const qs = params.toString();
  return qs ? `/marketplace?${qs}` : "/marketplace";
}

export function MarketplacePagination({ page, totalPages, searchParams }: MarketplacePaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-3 pt-2">
      {page > 1 ? (
        <Link href={buildPageHref(searchParams, page - 1)}>
          <Button variant="outline" size="sm">Previous</Button>
        </Link>
      ) : (
        <Button variant="outline" size="sm" disabled>Previous</Button>
      )}
      <span className="text-xs text-muted-foreground">
        Page {page} of {totalPages}
      </span>
      {page < totalPages ? (
        <Link href={buildPageHref(searchParams, page + 1)}>
          <Button variant="outline" size="sm">Next</Button>
        </Link>
      ) : (
        <Button variant="outline" size="sm" disabled>Next</Button>
      )}
    </div>
  );
}
