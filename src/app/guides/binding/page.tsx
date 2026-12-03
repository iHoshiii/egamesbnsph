import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";
import { BINDING_GUIDE_SECTIONS } from "@/lib/constants/binding-guide-sections";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function BindingGuidePage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <Link href="/transactions" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />Back to Transactions
      </Link>

      <div className="space-y-1">
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <BookOpen className="h-6 w-6 text-cta" />Account Binding Guide
        </h1>
        <p className="text-sm text-muted-foreground">
          Follow these steps carefully before clicking Transaction Done. Never share passwords after changing them.
        </p>
      </div>

      <div className="space-y-4">
        {BINDING_GUIDE_SECTIONS.map((sec) => (
          <Card key={sec.id} id={sec.id} className="scroll-mt-20">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{sec.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="list-decimal space-y-1.5 pl-5 text-sm text-muted-foreground">
                {sec.steps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
