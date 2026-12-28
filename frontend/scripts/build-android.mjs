// Builds the static web bundle for the Android app and copies it into android/.
import { spawnSync } from 'node:child_process'
import nextEnv from '@next/env'

nextEnv.loadEnvConfig(process.cwd(), false)

const missing = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY'].filter(name => !process.env[name])
if (missing.length) {
  console.error(`Missing ${missing.join(' and ')}. Set them in frontend/.env.local before building the app.`)
  process.exit(1)
}

const env = { ...process.env, NEXT_PUBLIC_APP_TARGET: 'android' }
for (const command of ['npx next build', 'npx cap sync android']) {
  const { status } = spawnSync(command, { stdio: 'inherit', shell: true, env })
  if (status !== 0) process.exit(status ?? 1)
}
