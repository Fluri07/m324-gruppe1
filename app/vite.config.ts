import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { authPlugin } from './server/auth.server.ts'
import { stripePlugin } from './server/stripe.server.ts'

const USERS_FILE = 'data/users.json'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), stripePlugin('..', USERS_FILE), authPlugin(USERS_FILE)],
  // The Stripe forwarder in docker-compose.yml calls the app as http://app
  preview: { allowedHosts: ['app'] },
})
