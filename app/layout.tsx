import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TryRecall — an agent that doesn't forget",
  description:
    "A testnet wallet agent with persistent memory, built on Cognee for The Hangover Part AI hackathon.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="font-mono">{children}</body>
    </html>
  );
}
