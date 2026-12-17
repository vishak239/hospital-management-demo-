import type { Metadata } from "next";
import "./globals.css";
import { DemoDataProvider } from "@/components/providers/demo-data-provider";
import { AppShell } from "@/components/shell/app-shell";

export const metadata: Metadata = {
  title: "Sattva Naturopathy Hospital — Operations Console",
  description:
    "Module 2: AI voice and text command engine with Gemini parsing, a deterministic fallback parser and live hospital state.",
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
