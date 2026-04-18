import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AutoAttend — Smart Attendance System",
  description: "Automatic face recognition attendance for schools and colleges",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
