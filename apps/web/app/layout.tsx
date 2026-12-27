import "./landing-fonts.css";
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SottoLink — Merchant checkout & reconciliation",
  description: "Create GHS-priced invoices, share checkout links and reconcile verified Stellar payments.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-canvas text-ink antialiased">{children}</body>
    </html>
  );
}
