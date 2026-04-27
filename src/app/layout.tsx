import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import GlobalBackgroundWrapper from '@/components/layout/GlobalBackgroundWrapper';
import SmoothScrollProvider from '@/components/providers/SmoothScrollProvider';

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Tamojit Das | Full Stack Developer",
  description: "Portfolio of Tamojit Das - A passionate frontend and backend Developer from India with experience in building Web applications with JavaScript, React, Angular, Node.js, and SpringBoot.",
  keywords: ["Full Stack Developer", "React", "Node.js", "TypeScript", "Portfolio"],
  authors: [{ name: "Tamojit Das" }],
  openGraph: {
    title: "Tamojit Das | Full Stack Developer",
    description: "Portfolio of Tamojit Das - Full Stack Developer from India",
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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body suppressHydrationWarning className="min-h-full flex flex-col">
        <SmoothScrollProvider>
          <GlobalBackgroundWrapper />
          {children}
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
