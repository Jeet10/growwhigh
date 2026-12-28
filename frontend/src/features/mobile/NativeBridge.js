'use client'

import { useEffect } from 'react'
import { App } from '@capacitor/app'
import { SystemBars, SystemBarsStyle } from '@capacitor/core'
import { supabase } from '../../lib/supabaseClient'
import { APP_URL_SCHEME, pagePath } from '../../lib/platform'
import { THEMES } from '../ledger/components/ThemeSwitcher'

const reportAuthError = message => window.dispatchEvent(new CustomEvent('app:auth-error', { detail: message }))

const handleDeepLink = async url => {
  if (!url?.startsWith(`${APP_URL_SCHEME}://`)) return

  const [target, query = ''] = url.slice(APP_URL_SCHEME.length + 3).split('#')[0].split('?')
  const params = new URLSearchParams(query)
  const code = params.get('code')

  if (!code) {
    reportAuthError(params.get('error_description') || 'Sign-in was not completed.')
    return
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code)
  if (error) {
    reportAuthError(error.message)
    return
  }
  if (target.replace(/\/$/, '') === 'update-password') window.location.assign(pagePath('/update-password'))
}

const syncSystemBars = () => {
  const themeId = document.documentElement.getAttribute('data-theme')
  const isLight = THEMES.find(theme => theme.id === themeId)?.mode === 'light'
  SystemBars.setStyle({ style: isLight ? SystemBarsStyle.Light : SystemBarsStyle.Dark }).catch(() => {})
}

// Connects Android events (back button, deep links) and the status bar to the web UI.
export default function NativeBridge() {
  useEffect(() => {
    const listeners = [
      App.addListener('appUrlOpen', ({ url }) => {
        handleDeepLink(url).catch(() => reportAuthError('Unable to complete sign-in.'))
      }),
      App.addListener('backButton', ({ canGoBack }) => {
        // Screens call preventDefault() when they used the press to close something.
        const unhandled = window.dispatchEvent(new CustomEvent('app:back', { cancelable: true }))
        if (!unhandled) return
        const onSubPage = window.location.pathname.endsWith('.html') && window.location.pathname !== '/index.html'
        if (onSubPage && canGoBack) window.history.back()
        else App.minimizeApp()
      }),
      App.addListener('resume', () => window.dispatchEvent(new Event('app:resume'))),
    ]

    syncSystemBars()
    const observer = new MutationObserver(syncSystemBars)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    return () => {
      observer.disconnect()
      listeners.forEach(listener => listener.then(handle => handle.remove()))
    }
  }, [])

  return null
}
