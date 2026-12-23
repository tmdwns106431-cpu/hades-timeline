import type { Metadata, Viewport } from "next";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { SiteShell } from "@/components/site-shell";
import { SeasonalFx } from "@/components/seasonal-fx";
import { BirthdayFx } from "@/components/birthday-fx";

const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "HADES TIMELINE", template: "%s | HADES TIMELINE" },
  description: "하데스(HADES)와 함께한 모든 순간을 기록하는 타임라인 아카이브",
  icons: { icon: "/hades-mark.png" },
  openGraph: {
    title: "HADES TIMELINE",
    description: "하데스와 함께한 모든 순간, 그리고 앞으로의 이야기",
    images: ["/members/group.png"],
    locale: "ko_KR",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#070515" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&family=Orbitron:wght@500;700;800&display=swap"
        />
      </head>
      <body>
        <StoreProvider>
          <SiteShell>{children}</SiteShell>
        </StoreProvider>
        <SeasonalFx />
        <BirthdayFx />
      </body>
    </html>
  );
}
