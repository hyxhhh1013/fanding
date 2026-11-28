import type { Metadata, Viewport } from "next";
import { Noto_Sans_SC, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { APP_NAME, TAGLINE, APP_BADGE } from "@/lib/constants";
import { getPublicAppUrl } from "@/lib/app-url";

const appUrl = getPublicAppUrl();

const sans = Noto_Sans_SC({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["500", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: APP_NAME,
    template: `%s · ${APP_NAME}`,
  },
  description: TAGLINE,
  keywords: ["饭定了", "吃什么", "湖南农大", "农大", "聚餐", "室友"],
  applicationName: APP_NAME,
  openGraph: {
    type: "website",
    locale: "zh_CN",
    url: appUrl,
    siteName: APP_NAME,
    title: APP_NAME,
    description: TAGLINE,
  },
  twitter: {
    card: "summary_large_image",
    title: APP_NAME,
    description: TAGLINE,
  },
  other: {
    "apple-mobile-web-app-title": APP_NAME,
    "format-detection": "telephone=no",
  },
  authors: [{ name: APP_BADGE }],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#faf6f1",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className={`${sans.variable} ${mono.variable} h-full`}>
      <body className="min-h-full antialiased">{children}</body>
    </html>
  );
}
