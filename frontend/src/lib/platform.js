// Set at build time by scripts/build-android.mjs, so web builds drop all app-only code.
export const isNativeApp = process.env.NEXT_PUBLIC_APP_TARGET === 'android'

export const APP_URL_SCHEME = 'com.growwhigh.app'

// The app's local file server only serves nested pages by their exported file name.
export const pagePath = path => (isNativeApp ? `${path}.html` : path)

export const authRedirectUrl = path => (isNativeApp ? `${APP_URL_SCHEME}:/${path}` : `${window.location.origin}${path}`)
