import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://dementia-severity-assessment.len3-max.chatgpt.site"),
  title: "JNUH PSY | 치매 중증도 평가",
  description: "면담 기반 GDS, CDR-SB, Global CDR 평가 보조 도구",
  icons: { icon: "/favicon.svg" },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    title: "JNUH PSY | 치매 중증도 평가",
    description: "면담 기반 GDS, CDR-SB, Global CDR 평가 보조 도구",
    images: [
      {
        url: "/og-v2.png",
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
    images: ["/og-v2.png"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ko"><body>{children}</body></html>;
}
