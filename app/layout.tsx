import type { Metadata } from "next";
import "./globals.css";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  "https://jnuhpsy.com/cdr";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "JNUH PSY | 치매 중증도 평가",
  description: "면담 기반 GDS, CDR-SB, Global CDR 평가 보조 도구",
  icons: { icon: `${basePath}/favicon.svg` },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    title: "JNUH PSY | 치매 중증도 평가",
    description: "면담 기반 GDS, CDR-SB, Global CDR 평가 보조 도구",
    images: [
      {
        url: `${siteUrl}/og-v2.png`,
        width: 1200,
        height: 630,
        alt: "제주대학교병원 정신건강의학과 JNUH PSY 치매 중증도 평가",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "JNUH PSY | 치매 중증도 평가",
    description: "면담 기반 GDS, CDR-SB, Global CDR 평가 보조 도구",
    images: [`${siteUrl}/og-v2.png`],
  },
};

// Same storage key as jnuhpsy.com/dx, so both tools share one theme choice.
// Runs before paint to avoid a light flash; no saved choice follows the OS.
const themeScript = `(function(){try{var t=localStorage.getItem("jnuh-psy-theme");if(t!=="light"&&t!=="dark"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#06469b" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
