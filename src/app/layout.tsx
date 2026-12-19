import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Наш альбом — Егор и Кира",
  description:
    "Личный альбом для двоих: ежедневные признания, вклеенные записки, поцелуйчики и общие планы на будущее.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bad+Script&family=Caveat:wght@500;600;700&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600;1,700&family=Golos+Text:wght@400;500;600&display=swap"
        />
      </head>
      <body className="min-h-screen antialiased selection:bg-[#C76B85]/35 selection:text-white">
        {children}
      </body>
    </html>
  );
}
