import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navigation from "@/components/Navigation";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "VideoLens — TikTok 爆款视频智能分析平台",
  description:
    "AI驱动的TikTok爆款视频逆向分析工具。上传视频，自动拆解营销策略、逐帧分析镜头、逆向AI提示词、结构化语音脚本、评论热点挖掘。",
  keywords: "TikTok, 爆款, 视频分析, AI, 提示词逆向, Sora, 短视频运营, 爆款解码",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-CN"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* Ambient Background Effects */}
        <div className="particle-bg" aria-hidden="true">
          <div className="particle" />
          <div className="particle" />
          <div className="particle" />
          <div className="particle" />
          <div className="particle" />
          <div className="particle" />
          <div className="particle" />
          <div className="particle" />
        </div>
        <div className="ambient-grid" aria-hidden="true" />
        <Navigation />
        <main className="flex-1 relative z-10">{children}</main>
      </body>
    </html>
  );
}
