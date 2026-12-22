import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WemPos — Web Monitoring Performa Salesman",
  description:
    "Dashboard monitoring performa penjualan MTD, OA, EC, IPT, VIR, program berjalan, dan insentif salesman berbasis data LBP, DMP, dan EDI Flag.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#E52429",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="font-sans min-h-screen bg-[#F4F6FA] text-slate-900">
        {children}
      </body>
    </html>
  );
}
