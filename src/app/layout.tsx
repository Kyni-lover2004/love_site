import type { Metadata } from "next";
import { SakuraPetals } from "@/components/SakuraPetals";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Наш альбом — Егор и Кира",
  description:
    "Личный альбом для двоих: ежедневные признания, вклеенные листочки, фото и общие планы на будущее.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" data-theme="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;500;600&family=Jura:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen antialiased">
        <ThemeProvider>
          <SakuraPetals />
          <div className="relative z-20">{children}</div>
        </ThemeProvider>
      </body>
    </html>
  );
}
