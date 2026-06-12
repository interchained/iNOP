import type { Metadata, Viewport } from "next";
import "../globals.css";
import "../android.css";
import INOPLayoutClient from "./INOPLayoutClient";

export const metadata: Metadata = {
  title: "INOP - Interchained Node Operators Protocol",
  description: "Professional blockchain infrastructure platform with node management and P2P health monitoring",
  manifest: "/inop/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "INOP",
  },
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "512x512", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#84cc16",
};

export default function INOPLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="INOP" />
        <script src="/detect-android.js" />
      </head>
      <body suppressHydrationWarning>
        <INOPLayoutClient>{children}</INOPLayoutClient>
      </body>
    </html>
  );
}
