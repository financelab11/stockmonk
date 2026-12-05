import type { Metadata, Viewport } from "next";
import { instrumentSans } from "./fonts";
import { MarketTape } from "@/components/layout/market-tape";
import { MobileNav } from "@/components/layout/mobile-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileInstallPrompt } from "@/components/pwa/mobile-install-prompt";
import { SITE } from "@/lib/constants";
import { getLatestDataDate } from "@/lib/data-date";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  applicationName: SITE.name,
  title: {
    default: `${SITE.name} — ${SITE.tagline}`,
    template: `%s · ${SITE.name}`,
  },
  description: SITE.description,
  keywords: [
    "equity research",
    "stock analysis",
    "US stocks",
    "financial statements",
    "investing education",
    "Stockmonk",
  ],
  authors: [{ name: SITE.legalName, url: SITE.url }],
  creator: SITE.legalName,
  publisher: SITE.legalName,
  manifest: "/manifest.webmanifest",
  alternates: { canonical: "/" },
  icons: {
    icon: [
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/favicon-16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
    shortcut: "/favicon.ico",
  },
  appleWebApp: {
    capable: true,
    title: SITE.name,
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false, email: false, address: false },
  openGraph: {
    type: "website",
    siteName: SITE.name,
    locale: "en_US",
    url: SITE.url,
    title: `${SITE.name} — ${SITE.tagline}`,
    description: SITE.description,
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "Stockmonk — US equity research, screening and model portfolios",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE.name} — ${SITE.tagline}`,
    description: SITE.description,
    images: ["/og.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  category: "finance",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const asOf = getLatestDataDate();

  return (
    <html lang="en" className={`${instrumentSans.variable} h-full`}>
      <body className="min-h-full bg-paper text-ink antialiased">
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <MarketTape />
        <SiteHeader />
        <div className="pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
          <main id="main" className="min-h-[60vh]">
            {children}
          </main>
          <SiteFooter />
        </div>
        <MobileNav asOf={asOf} />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__stockmonkInstallPrompt=e;});",
          }}
        />
        <MobileInstallPrompt />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "if('serviceWorker' in navigator){window.addEventListener('load',function(){setTimeout(function(){navigator.serviceWorker.register('/serwist/sw.js',{scope:'/',updateViaCache:'none'}).catch(function(){})},6000)})}",
          }}
        />
      </body>
    </html>
  );
}
