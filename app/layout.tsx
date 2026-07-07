import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ReturnIQ AI — Reverse-Logistics & Return Fraud Profit Engine",
  description:
    "ReturnIQ AI is an AI reverse-logistics and retail-finance operating system that protects profit after the sale by predicting return risk, detecting refund abuse indicators, routing returned inventory, and calculating true return-adjusted margins.",
  applicationName: "ReturnIQ AI",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
