import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";
import { ToastContainer } from "@/components/ui/ToastContainer";
import Friday from "@/components/Friday";

export const metadata: Metadata = {
  title: "ShikshaPay - Smart Tuition Attendance & UPI AutoPay SaaS",
  description:
    "Manage students, track daily attendance, notify parents instantly on WhatsApp, and collect monthly tuition fees automatically through UPI AutoPay.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans text-navy-900 bg-slate-50">
        <AppProvider>
          {children}
          <ToastContainer />
          <Friday />
        </AppProvider>
      </body>
    </html>
  );
}
