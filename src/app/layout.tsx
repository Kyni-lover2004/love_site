import type { Metadata } from "next";
import { Bad_Script, Caveat, Cormorant_Garamond, Golos_Text } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["cyrillic", "latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-display",
});

const golos = Golos_Text({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
});

const caveat = Caveat({
  subsets: ["cyrillic", "latin"],
  weight: ["500", "600", "700"],
  variable: "--font-hand",
});

const badScript = Bad_Script({
  subsets: ["cyrillic", "latin"],
  weight: ["400"],
  variable: "--font-chalk",
});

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
    <html
      lang="ru"
      className={`${cormorant.variable} ${golos.variable} ${caveat.variable} ${badScript.variable}`}
    >
      <body className="min-h-screen antialiased selection:bg-[#C76B85]/35 selection:text-white">
        {children}
      </body>
    </html>
  );
}
