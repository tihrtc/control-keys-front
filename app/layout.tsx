import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ReduxProvider } from "@/providers/ReduxProvider";
import { AppHeader } from "@/components";
import { SsoProvider } from "@/providers/SsoProvider";
import packageJson from "../package.json";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Controle de Chaves",
  description: "Sistema hospitalar de gerenciamento de chaves",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ReduxProvider>
          <AppHeader />
          <SsoProvider>
            <div className="flex-1">{children}</div>
          </SsoProvider>
          <footer className="no-print border-t border-borderSubtle bg-surface py-3 px-4 text-center text-xs text-secondary">
            Desenvolvido por{" "}
            <span className="font-semibold text-primary">Murilo Couto</span>
            {packageJson?.version && (
              <span className="ml-2 font-mono text-[11px] text-secondary/80">
                • v{packageJson.version}
              </span>
            )}
          </footer>
        </ReduxProvider>
      </body>
    </html>
  );
}