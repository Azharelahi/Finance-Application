import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const siteUrl = "https://finance-application-roan.vercel.app";
const previewImage =
  "https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1200&h=630&q=80";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Finance App",
  description: "A clear view of your personal finances.",
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "Finance App",
    title: "Finance App",
    description: "A clear view of your personal finances.",
    images: [
      {
        url: previewImage,
        width: 1200,
        height: 630,
        alt: "Finance planning with a calculator and notes",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Finance App",
    description: "A clear view of your personal finances.",
    images: [previewImage],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
