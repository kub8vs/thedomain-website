import type { Metadata, Viewport } from "next";
import { Inter, Instrument_Serif } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter", display: "swap" });
const serif = Instrument_Serif({ subsets: ["latin", "latin-ext"], weight: "400", style: "italic", variable: "--font-serif", display: "swap" });

export const metadata: Metadata = {
  title: "Rezerwacje online dla firm · The Domain",
  description: "System rezerwacji, który podłączysz do każdej strony jedną linijką. Kalendarz, przypomnienia SMS, panel właściciela.",
  metadataBase: new URL(process.env.APP_URL || "http://localhost:3200"),
};
export const viewport: Viewport = { themeColor: "#ffffff", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl" className={`${inter.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
