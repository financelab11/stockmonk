import localFont from "next/font/local";

export const inter = localFont({
  src: "./fonts/Inter-Variable.woff2",
  variable: "--font-inter",
  display: "swap",
  weight: "100 900",
  fallback: ["system-ui", "Segoe UI", "Helvetica Neue", "Arial", "sans-serif"],
});

export const newsreader = localFont({
  src: "./fonts/Newsreader-Variable.woff2",
  variable: "--font-newsreader",
  display: "swap",
  weight: "200 800",
  adjustFontFallback: "Times New Roman",
  fallback: ["Georgia", "Times New Roman", "serif"],
});
