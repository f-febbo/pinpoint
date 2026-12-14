import { Inter } from "next/font/google";

// Inter for the app itself: it's drawn for small interface text. The site keeps Switzer.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return <div className={inter.variable}>{children}</div>;
}
