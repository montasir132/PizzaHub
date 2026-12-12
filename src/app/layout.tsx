import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toast } from "@heroui/react";
import Navbar from "@/components/shared/navbar/Navbar";
import PublicChrome from "@/components/shared/PublicChrome";
import { CartProvider } from "@/components/shared/cart/cart-context";
import "./globals.css";
import Footer from "@/components/shared/footer/Footer";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PizzaHub - Order Your Favorite Pizza Online",
  description: "PizzaHub is your go-to online platform for ordering delicious pizzas from a wide variety of options. Customize your pizza, choose from our menu, and enjoy fast delivery right to your doorstep.",
  icons: { icon: "/icon.svg" },
};
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* CartProvider wraps everything: the public Navbar (CartButton) and
            the dashboard both read the shared cart store. */}
        <CartProvider>
          {/* Public chrome hides itself on /dashboard (which has its own sidebar + navbar). */}
          <PublicChrome>
            <Navbar />
          </PublicChrome>
          {children}
          <PublicChrome>
            <Footer />
          </PublicChrome>
          {/* Single global HeroUI toast region: `toast.*` pushes to one shared
              queue, so exactly one provider may be mounted anywhere in the app. */}
          <Toast.Provider />
        </CartProvider>
      </body>
    </html>
  );
}
