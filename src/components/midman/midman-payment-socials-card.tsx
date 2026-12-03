import { ExternalLink, Wallet } from "lucide-react";
import { summarizePaymentChannels } from "@/lib/constants/payment-brands";
import { SocialBrandIcon } from "@/components/midman/social-brand-icon";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface MidmanPaymentSocialsCardProps {
  paymentMethods: { methodName: string }[];
  socials: { id: string; platform: string; handle: string | null; url: string }[];
}

export function MidmanPaymentSocialsCard({
  paymentMethods,
  socials,
}: MidmanPaymentSocialsCardProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-1.5 text-base">
          <Wallet className="h-4 w-4" />Payment Methods &amp; Socials
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-xs">
        <div className="grid grid-cols-2 gap-1.5">
          {paymentMethods.length > 0 ? (
            summarizePaymentChannels(paymentMethods).map((channel) => (
              <Badge key={channel} variant="outline" className="justify-center py-1 font-normal">
                {channel}
              </Badge>
            ))
          ) : (
            <span className="col-span-2 text-muted-foreground">No payment methods listed yet.</span>
          )}
        </div>
        {socials.length > 0 && (
          <div className="space-y-1.5 border-t pt-3">
            <p className="font-medium text-foreground">Social Links</p>
            <div className="grid grid-cols-2 gap-1.5">
              {socials.map((s) => (
                <a
                  key={s.id}
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-xs text-foreground hover:border-cta"
                >
                  <SocialBrandIcon platform={s.platform} size="sm" />
                  <span className="truncate">{s.handle || s.platform}</span>
                  <ExternalLink className="ml-auto h-3 w-3 shrink-0 text-muted-foreground" />
                </a>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
