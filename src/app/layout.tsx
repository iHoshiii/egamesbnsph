import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { QueryProvider } from "@/components/providers/query-provider";
import { AuthModalProvider } from "@/components/auth/auth-modal-provider";
import { Navbar } from "@/components/layout/navbar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { getSiteUrl } from "@/lib/utils/site-url";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = getSiteUrl();

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "egamesbnsph | PH Gaming Marketplace & Midman",
    template: "%s | egamesbnsph",
  },
  description:
    "Philippine gaming marketplace with midman coordination.",
  openGraph: {
    type: "website",
    siteName: "egamesbnsph",
    title: "egamesbnsph | PH Gaming Marketplace & Midman",
    description:
      "Philippine gaming marketplace with midman coordination.",
  },
  twitter: {
    card: "summary_large_image",
    title: "egamesbnsph | PH Gaming Marketplace & Midman",
    description:
      "Philippine gaming marketplace with midman coordination.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background text-foreground">
        <QueryProvider>
          <AuthModalProvider>
            <div className="flex min-h-dvh w-full overflow-x-clip">
              <Suspense fallback={<div className="hidden w-[72px] shrink-0 border-r border-border bg-card md:block" />}>
                <AppSidebar />
              </Suspense>
              <div className="flex min-w-0 flex-1 flex-col">
                <Navbar />
                <main className="min-w-0 flex-1 pb-[calc(4rem+env(safe-area-inset-bottom,0px))] md:pb-0">{children}</main>
              </div>
            </div>
            <Toaster richColors position="top-right" />
          </AuthModalProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
