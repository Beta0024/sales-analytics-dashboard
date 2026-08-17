import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Order Line — Sales Dashboard',
  description: 'Analytics dashboard for outlet order line-item data.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-body bg-ink text-paper antialiased">{children}</body>
    </html>
  );
}