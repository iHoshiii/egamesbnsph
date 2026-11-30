import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface MediaItem {
  id: string;
  mediaType: "IMAGE" | "VIDEO";
  publicUrl: string;
}

export function ListingMediaGallery({
  title,
  description,
  media,
}: {
  title: string;
  description: string;
  media: MediaItem[];
}) {
  const images = media.filter((m) => m.mediaType === "IMAGE");
  const video = media.find((m) => m.mediaType === "VIDEO");

  return (
    <div className="space-y-6 lg:col-span-2">
      {video && (
        <div className="overflow-hidden rounded-xl border bg-black">
          <video src={video.publicUrl} controls className="max-h-96 w-full" />
        </div>
      )}

      {images.length > 0 ? (
        <div className="grid grid-cols-2 gap-3">
          {images.map((img, idx) => (
            <a
              key={img.id}
              href={img.publicUrl}
              target="_blank"
              rel="noreferrer"
              className="aspect-video overflow-hidden rounded-xl border bg-muted"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.publicUrl}
                alt={`${title} photo ${idx + 1}`}
                className="h-full w-full object-cover transition-transform hover:scale-105"
              />
            </a>
          ))}
        </div>
      ) : (
        !video && (
          <div className="flex h-56 items-center justify-center rounded-xl border bg-muted text-sm text-muted-foreground">
            No photos or video uploaded for this listing.
          </div>
        )
      )}

      {description.trim().length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Other Info &amp; Account Details</CardTitle>
          </CardHeader>
          <CardContent className="whitespace-pre-wrap text-sm leading-relaxed">
            {description}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
