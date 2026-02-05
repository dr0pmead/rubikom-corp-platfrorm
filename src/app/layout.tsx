import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";
import { Provider } from "@/components/ui/provider";
import type { ReactNode } from "react";
import { RPlusToastHost } from "@/components/ui/rplus-toast-host";

const outfit = Outfit({
  subsets: ["latin", "latin-ext"],
  variable: "--font-outfit",
});

import { cookies } from "next/headers";
import { I18nProvider } from "@/components/providers/i18n-provider";
import { LANG_COOKIE, DEFAULT_LANG } from "@/lib/i18n/config";

export const metadata: Metadata = {
  title: "RPlus Admin Panel",
  description: "Enterprise Microservice Platform Administration",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const cookieStore = await cookies();
  const lang = cookieStore.get(LANG_COOKIE)?.value || DEFAULT_LANG;

  return (
    <html lang={lang} suppressHydrationWarning className="h-full">
      <body
        className={`${outfit.variable} font-sans antialiased h-full`}
      >
        <I18nProvider lang={lang}>
          <Provider>
            {children}
            <RPlusToastHost />
          </Provider>
        </I18nProvider>
      </body>
    </html>
  );
}
