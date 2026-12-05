import type { Metadata, Viewport } from "next";
import { Poppins, Tajawal } from "next/font/google";
import "../globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { Navbar } from "@/components/navbar/navbar";
import { Footer } from "@/components/footer";
import { NavbarUtilities } from "@/components/navbar-utilities";
import { getActiveAnnouncementAction } from "@/lib/announcements/actions";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { ClerkProvider } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { headers } from "next/headers";
import { getPageControlsAction } from "@/lib/page-control/actions";
import { QueryProvider } from "@/components/providers/query-provider";
import { getSiteUrl, isSiteIndexable } from "@/lib/seo/config";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
  fallback: ["system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
});

const tajawal = Tajawal({
  subsets: ["arabic"],
  weight: ["400", "500", "700"],
  variable: "--font-tajawal",
  display: "swap",
  fallback: ["system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
});

export async function generateMetadata({ params }: LocaleLayoutProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "SEO" });
  const keywordsStr = t("keywords");
  const keywords = keywordsStr ? keywordsStr.split(/[,،]/).map((k) => k.trim()).filter(Boolean) : undefined;
  return {
    metadataBase: getSiteUrl(),
    title: { default: t("homeTitle"), template: locale === "ar" ? "%s | مسند تك" : "%s | Musnad Tech" },
    description: t("homeDescription"),
    keywords,
    applicationName: "Musnad Tech",
    authors: [{ name: "Musnad Tech", url: getSiteUrl().origin }],
    creator: "Musnad Tech",
    publisher: "Musnad Tech",
    formatDetection: { email: false, address: false, telephone: false },
    manifest: "/manifest.webmanifest",
    icons: {
      icon: [{ url: "/favicon.ico", sizes: "any" }],
      apple: [{ url: "/brand/icon-180.png", sizes: "180x180", type: "image/png" }],
    },
    verification: {
      google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
      yandex: process.env.NEXT_PUBLIC_YANDEX_VERIFICATION || undefined,
    },
    robots: {
      index: isSiteIndexable(),
      follow: true,
      googleBot: isSiteIndexable() ? {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      } : { index: false, follow: true },
    },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#c22c22" },
    { media: "(prefers-color-scheme: dark)", color: "#c22c22" },
  ],
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

interface LocaleLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

export default async function LocaleLayout({
  children,
  params,
}: LocaleLayoutProps) {
  const { locale } = await params;

  // Validate that the incoming `locale` is supported
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  // Load message bundle for this locale
  const messages = await getMessages();

  const headerList = await headers();
  const isAdminRoute =
    headerList.get("x-is-admin-route") === "1" ||
    headerList.get("x-pathname")?.includes("/admin") === true;

  const isRtl = locale === "ar";
  const activeFont = isRtl ? tajawal : poppins;
  const announcement = isAdminRoute ? null : await getActiveAnnouncementAction(locale);

  const pageSettings = isAdminRoute ? [] : await getPageControlsAction();
  const { sessionClaims } = await auth();
  const isAdmin = sessionClaims?.metadata?.role === "admin";

  return (
    <html
      lang={locale}
      dir={isRtl ? "rtl" : "ltr"}
      suppressHydrationWarning
      className={`${poppins.variable} ${tajawal.variable} ${activeFont.className} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ClerkProvider>
          <NextIntlClientProvider locale={locale} messages={messages}>
            <ThemeProvider
              attribute="class"
              defaultTheme="system"
              enableSystem
              disableTransitionOnChange
              scriptProps={{ async: true }}
            >
              <QueryProvider>
                {isAdminRoute ? (
                  <div className="flex-1 flex flex-col min-h-screen">{children}</div>
                ) : (
                  <>
                    <Navbar
                      locale={locale}
                      direction={isRtl ? "rtl" : "ltr"}
                      announcement={announcement}
                      utilities={<NavbarUtilities />}
                      pageSettings={pageSettings}
                      isAdmin={isAdmin}
                    />
                    <main className="flex-1 flex flex-col">{children}</main>
                    <Footer
                      locale={locale}
                      direction={isRtl ? "rtl" : "ltr"}
                      pageSettings={pageSettings}
                    />
                  </>
                )}
                <Analytics />
                <SpeedInsights />
              </QueryProvider>
            </ThemeProvider>
          </NextIntlClientProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
