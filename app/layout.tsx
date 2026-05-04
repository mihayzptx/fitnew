import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppBootstrap } from "@/components/app-bootstrap";

export const metadata: Metadata = {
  title: "Fitplan",
  description: "Premium fitness and nutrition tracking with embedded AI memory"
};

export default function RootLayout({
  children
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <AppBootstrap>{children}</AppBootstrap>
      </body>
    </html>
  );
}
