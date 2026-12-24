import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import ClassicChrome from '@/components/layout/ClassicChrome';
import ThemeProvider from '@/components/theme/ThemeProvider';
import ThemeTransitionOverlay from '@/components/theme/ThemeTransitionOverlay';

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Tamojit Das | Software Engineer — Full-Stack & Agentic AI",
  description: "Software Engineer at Allstate India with 4.5+ years of experience building production agentic AI voice agents (Python, FastAPI, Google ADK, GCP) and full-stack web platforms (React.js, Java, Spring Boot).",
  keywords: ["Tamojit Das", "Software Engineer", "Agentic AI", "Full-Stack Developer", "Python", "FastAPI", "Google ADK", "GCP", "Java", "Spring Boot", "React.js"],
  authors: [{ name: "Tamojit Das" }],
  openGraph: {
    title: "Tamojit Das | Software Engineer — Full-Stack & Agentic AI",
    description: "Software Engineer at Allstate India building production agentic AI voice agents and full-stack web platforms.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body suppressHydrationWarning className="min-h-full flex flex-col">
        <ThemeProvider>
          <ClassicChrome>
            {children}
          </ClassicChrome>
          <ThemeTransitionOverlay />
        </ThemeProvider>
      </body>
    </html>
  );
}
