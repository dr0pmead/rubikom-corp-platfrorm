import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";
import { Provider } from "@/components/ui/provider";
import type { ReactNode } from "react";

const outfit = Outfit({
  subsets: ["latin", "latin-ext"],
  variable: "--font-outfit",
});

export const metadata: Metadata = {
  title: "RPlus Admin Panel",
  description: "Enterprise Microservice Platform Administration",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${outfit.variable} font-sans antialiased`}
      >
        <Provider>
          {children}
        </Provider>
      </body>
    </html>
  );
}
