import { TabProvider } from "@/components/nav/TabState";
import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Toaster } from "@/components/ui/sonner";
import { AppHeader } from "@/components/nav/AppHeader";
import { BottomNav } from "@/components/nav/BottomNav";
import "./globals.css";

const archivo = Archivo({ variable: "--archivo", subsets: ["latin"], axes: ["wdth"] });

export const metadata: Metadata = {
  title: "Espresso Tracker",
  description: "Dial in, log, and learn from every shot.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${archivo.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <TabProvider>
            <AppHeader />
            <main className="mx-auto w-full max-w-5xl flex-1 px-5 pb-[calc(4.5rem+env(safe-area-inset-bottom))] pt-[calc(1.25rem+env(safe-area-inset-top))] md:px-7 md:pt-5 md:pb-4">
              {children}
            </main>
            <BottomNav />
            <Toaster expand position="top-center" />
          </TabProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
