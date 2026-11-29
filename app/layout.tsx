import type { Metadata } from 'next';
import { Bricolage_Grotesque, Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import 'leaflet/dist/leaflet.css';
import 'react-leaflet-cluster/dist/assets/MarkerCluster.css';
import 'react-leaflet-cluster/dist/assets/MarkerCluster.Default.css';
import '@livekit/components-styles';
import { CallNotificationCenter } from '@/components/call-notification-center';
import { CurrencyPreferenceBar, CurrencyPreferenceProvider } from '@/components/currency-preference';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const bricolage = Bricolage_Grotesque({
  variable: '--font-bricolage',
  subsets: ['latin'],
  display: 'swap',
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  metadataBase: process.env.APP_URL ? new URL(process.env.APP_URL) : undefined,
  title: 'Nova Domus | Global Real Estate Marketplace',
  description: 'Find homes, rentals, land, and commercial property in cities around the world, with prices shown in your currency.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${bricolage.variable} h-full antialiased`}>
      <body className="min-h-full bg-slate-50 text-slate-900">
        <CurrencyPreferenceProvider>
          <CurrencyPreferenceBar />
          {children}
          <CallNotificationCenter />
        </CurrencyPreferenceProvider>
      </body>
    </html>
  );
}
