import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nixtla Forecast Studio",
  description: "A portfolio showcase of a time-series forecasting application.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-ink-black text-off-white antialiased font-sans">{children}</body>
    </html>
  );
}
