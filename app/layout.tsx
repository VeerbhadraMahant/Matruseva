import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getLocale, getT } from "@/lib/i18n/server";
import { messagesForAreas } from "@/lib/i18n/messages";
import { I18nProvider } from "@/lib/i18n/provider";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return {
    title: "MatruSetu",
    description: t("shell.meta.description"),
    manifest: "/manifest.webmanifest",
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#3e2a5c",
};

// Client components on public pages (auth forms, LanguageSwitcher, listen player) only need these;
// the signed-in (app) layout supplies the full dictionary.
const PUBLIC_AREAS = ["common", "auth", "shell"] as const;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  return (
    <html
      lang={locale}
      className="h-full antialiased"
    >
      <body className="min-h-dvh flex flex-col">
        <I18nProvider locale={locale} messages={messagesForAreas(locale, PUBLIC_AREAS)}>
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
