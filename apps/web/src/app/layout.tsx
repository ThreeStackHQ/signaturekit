import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SignatureKit — eSign Documents",
  description: "Simple, secure electronic signatures for indie SaaS.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body>{children}</body>
    </html>
  );
}
