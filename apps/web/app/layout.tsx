import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SottoLink — Merchant checkout & reconciliation",
  description: "GHS-priced invoices paid in USDC on Stellar testnet, reconciled automatically.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-canvas text-ink antialiased">{children}</body>
    </html>
  );
}
