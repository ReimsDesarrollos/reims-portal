import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";

const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin"], weight: ["200", "300", "400", "500", "600", "800"] });

export const metadata: Metadata = {
  title: { default: "REIMS Desarrollos", template: "%s · REIMS Desarrollos" },
  description: "Portal de gestión de proyectos, obra y finanzas de REIMS Desarrollos.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" className={`${montserrat.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
