import type { Metadata } from "next";
import "./globals.css";
import { DemoDataProvider } from "@/components/providers/demo-data-provider";
import { AppShell } from "@/components/shell/app-shell";

export const metadata: Metadata = {
  title: "Sattva Naturopathy Hospital — Operations Console",
  description:
    "Module 1 shell: demo data schema, role switcher, live clock and therapy slot board.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="bg-sand-50 text-ink antialiased">
        <DemoDataProvider>
          <AppShell>{children}</AppShell>
        </DemoDataProvider>
      </body>
    </html>
  );
}
