import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { QueryProvider } from "@/components/providers/query-provider";
import { Navbar } from "@/components/layout/navbar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://egamesbnsph.com";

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
    "Philippine gaming marketplace with verified midman coordination.",
  openGraph: {
    type: "website",
    siteName: "egamesbnsph",
    title: "egamesbnsph | PH Gaming Marketplace & Midman",
    description:
      "Philippine gaming marketplace with verified midman coordination.",
  },
  twitter: {
    card: "summary_large_image",
    title: "egamesbnsph | PH Gaming Marketplace & Midman",
    description:
      "Philippine gaming marketplace with verified midman coordination.",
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
          <div className="flex min-h-screen w-full overflow-x-clip">
            <Suspense fallback={<div className="hidden w-[72px] shrink-0 border-r border-border bg-card md:block" />}>
              <AppSidebar />
            </Suspense>
            <div className="flex min-w-0 flex-1 flex-col">
              <Navbar />
              <main className="min-w-0 flex-1 pb-[calc(4rem+env(safe-area-inset-bottom,0px))] md:pb-0">{children}</main>
            </div>
          </div>
          <Toaster richColors position="top-right" />
        </QueryProvider>
      </body>
    </html>
  );
}
