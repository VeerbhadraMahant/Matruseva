import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getLocale, getT } from "@/lib/i18n/server";
import { messagesForAreas } from "@/lib/i18n/messages";
import { I18nProvider } from "@/lib/i18n/provider";
import { isDemoModeEnabled } from "@/lib/demo";

function isMarketPreview() {
  return isDemoModeEnabled() && process.env.MATRUSEVA_MARKET_PREVIEW === "1";
}

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return {
    title: "MatruSetu",
    description: t("shell.meta.description"),
    manifest: "/manifest.webmanifest",
    ...(isMarketPreview() && { robots: { index: false, follow: false } }),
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
        {isMarketPreview() && (
          <p className="bg-amber-100 px-3 py-2 text-center text-sm font-medium text-amber-950">
            {locale === "hi"
              ? "परीक्षण के लिए डेमो। केवल काल्पनिक रिकॉर्ड इस्तेमाल करें।"
              : locale === "mr"
                ? "चाचणीसाठी डेमो. फक्त काल्पनिक नोंदी वापरा."
                : "Testing preview. Use fictional records only."}
          </p>
        )}
        <I18nProvider locale={locale} messages={messagesForAreas(locale, PUBLIC_AREAS)}>
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
