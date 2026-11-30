import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const SECTIONS = [
  {
    id: "gmail-forgot-password",
    title: "1. Resetting Gmail Password via Forgot Password",
    steps: [
      "Go to accounts.google.com and enter the Gmail address given by the seller.",
      "Click Forgot password? and choose the email verification option.",
      "Ask the seller for the verification code sent to the Gmail inbox.",
      "Enter the code and set a brand new password that only you know.",
    ],
  },
  {
    id: "gmail-recovery-check",
    title: "2. Checking Gmail Recovery & Security Settings",
    steps: [
      "Open myaccount.google.com -> Security.",
      "Remove any unfamiliar recovery email, phone number, passkeys, or authenticator apps.",
      "Add your own recovery email and phone number, then turn on 2-Step Verification.",
      "Open Your devices and sign out all devices you do not recognize.",
    ],
  },
  {
    id: "moonton-rebind-email",
    title: "3. Rebinding Moonton Account Email",
    steps: [
      "Open Mobile Legends -> Profile -> Account -> Account Center.",
      "Tap Change Moonton Account Email Address.",
      "Request the verification code on the current email, then enter the buyer's email address.",
      "Have the buyer confirm the change request sent to their Gmail inbox.",
    ],
  },
  {
    id: "moonton-forgot-password",
    title: "4. Resetting Moonton Account Password",
    steps: [
      "Open Mobile Legends -> Profile -> Account -> Switch Account -> Moonton Account.",
      "Tap Forgot Password and enter the bound email address.",
      "Open the reset link or recovery code sent to your email and set a new password.",
    ],
  },
  {
    id: "mlbb-logout-devices",
    title: "5. Logging Out Mobile Legends from All Devices",
    steps: [
      "Open Mobile Legends -> Profile -> Account -> Account Center.",
      "Tap Device Management -> Log Out All Devices.",
      "Check Third-Party Accounts and unbind any leftover Facebook, TikTok, VK, or Game Center links.",
    ],
  },
];

export default function BindingGuidePage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <Link href="/transactions" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />Back to Transactions
      </Link>

      <div className="space-y-1">
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ShieldCheck className="h-6 w-6 text-cta" />Account Binding Guide
        </h1>
        <p className="text-sm text-muted-foreground">
          Follow these steps carefully before clicking Transaction Done. Never share passwords after changing them.
        </p>
      </div>

      <div className="space-y-4">
        {SECTIONS.map((sec) => (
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
