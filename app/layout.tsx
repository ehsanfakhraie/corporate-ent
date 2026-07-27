import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import "@fontsource-variable/vazirmatn";
import "./globals.css";

export const metadata: Metadata = {
  title: "ممیزی کارآفرینی سازمانی",
  description: "پرسشنامه ارزیابی معماری و محیط کارآفرینی سازمان",
  applicationName: "ممیزی کارآفرینی سازمانی",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#f5f4ee",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="fa" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
