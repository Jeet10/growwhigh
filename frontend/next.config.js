const appTarget = process.env.NEXT_PUBLIC_APP_TARGET || 'web'

const nextConfig = {
  // Always defined, so the bundler can remove app-only code from web builds.
  env: { NEXT_PUBLIC_APP_TARGET: appTarget },
  // The Android app bundles a static export of this site.
  ...(appTarget === 'android' ? { output: 'export' } : {}),
}
module.exports = nextConfig
