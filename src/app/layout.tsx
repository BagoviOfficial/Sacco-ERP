import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "SACCO ERP | BAGOVI TECHNOLOGIES", template: "%s | SACCO ERP" },
  description: "Transport SACCO Management and Enterprise Resource Planning System."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
