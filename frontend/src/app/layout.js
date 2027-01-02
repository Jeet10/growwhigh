import './globals.css'
import './glass.css'
import { isNativeApp } from '../lib/platform'

// The literal env checks let the bundler drop app-only code from web builds.
const NativeBridge =
  process.env.NEXT_PUBLIC_APP_TARGET === 'android' ? require('../features/mobile/NativeBridge').default : null
if (process.env.NEXT_PUBLIC_APP_TARGET === 'android') require('../features/mobile/mobile.css')

export const metadata = {
  title: 'GrowwHigh — Cashflow that climbs',
  description: 'GrowwHigh helps organizations track cash movement, balances, and member activity.',
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    shortcut: '/icon.svg',
    apple: '/icon.svg',
  },
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  ...(isNativeApp ? { viewportFit: 'cover' } : {}),
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" {...(isNativeApp ? { 'data-app': 'android' } : {})}>
      <body>
        {children}
        {NativeBridge && <NativeBridge />}
      </body>
    </html>
  )
}
