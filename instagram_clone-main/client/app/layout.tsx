import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/lib/theme-context";
import { CreateModalProvider } from "@/lib/createmodelcontext";
import { LanguageProvider } from "@/lib/LanguageContext";
import LanguageSwitchModal from "@/components/insta/LanguageSwitchModal";
import AuthProvider from "@/providers/AuthProvider";
import AuthGuard from "@/lib/AuthGuard";
import { Toaster } from "@/components/ui/toast";
import SocketProvider from "@/lib/SocketProvider";

export const metadata: Metadata = {
  title: "Instagram - Moments with the World",
  description: "Instagram Clone with 6 Extended Core Features",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Dancing+Script:wght@700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased font-sans">
        <ThemeProvider>
          <LanguageProvider>
            <AuthProvider>
              <CreateModalProvider>
                <AuthGuard>
                  <SocketProvider>{children}</SocketProvider>
                </AuthGuard>
                <LanguageSwitchModal />
                <Toaster />
              </CreateModalProvider>
            </AuthProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
