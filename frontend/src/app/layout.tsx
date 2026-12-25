import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";

import { Providers } from "./providers";

import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FleetSense — Location de voitures au Maroc",
  description:
    "Comparez les véhicules à louer au Maroc et pilotez votre flotte avec FleetSense.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body className={jakarta.variable}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
