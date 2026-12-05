import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/lib/theme/theme-provider";
import { Analytics } from "@vercel/analytics/next";
import { PwaRegister } from "@/components/PwaRegister";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "TTS LALA",
  description: "Teka-teki silang harian yang selalu baru.",
  openGraph: { title: "TTS LALA", description: "Teka-teki silang harian yang selalu baru.", type: "website", locale: "id_ID", images: [{ url: "/og-image.svg", width: 1200, height: 630, alt: "TTS LALA" }] },
  twitter: { card: "summary_large_image", title: "TTS LALA", description: "Teka-teki silang harian yang selalu baru.", images: ["/og-image.svg"] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={inter.variable} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const t = localStorage.getItem('tts-lala-theme');
                if (t === 'dark') document.documentElement.classList.add('dark');
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body className="font-sans">
        <ThemeProvider>{children}</ThemeProvider>
        <PwaRegister />
        <Analytics />
      </body>
    </html>
  );
}
