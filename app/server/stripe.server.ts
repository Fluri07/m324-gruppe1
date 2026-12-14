import { createHmac, timingSafeEqual } from 'node:crypto'
import type { IncomingMessage } from 'node:http'
import { loadEnv, type Connect, type Plugin } from 'vite'
import { updateUserPlan } from './auth.server.ts'

export type Plan = { name: string; priceId: string; plan: string }

type StripeProduct = {
  name: string
  metadata: { plan?: string }
  default_price: { id: string; unit_amount: number } | null
}

type CheckoutSession = {
  payment_status: string
  metadata: { plan?: string } | null
  customer_details: { email: string | null } | null
}

type StripeEvent = { type: string; data: { object: CheckoutSession } }

const SIGNATURE_TOLERANCE_SECONDS = 300
const PAYMENT_EVENTS = ['checkout.session.completed', 'checkout.session.async_payment_succeeded']

async function stripeRequest<T>(
  secretKey: string,
  path: string,
  body?: URLSearchParams,
): Promise<T> {
  const response = await fetch(`https://api.stripe.com/v1${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${secretKey}` },
    body,
  })
  const data = (await response.json()) as T & { error?: { message: string } }
  if (!response.ok) {
    throw new Error(data.error?.message ?? 'Stripe error')
  }
  return data
}

async function listPlans(secretKey: string): Promise<Plan[]> {
  const products = await stripeRequest<{ data: StripeProduct[] }>(
    secretKey,
    '/products?active=true&expand[]=data.default_price',
  )
  return products.data
    .filter((product) => product.default_price?.unit_amount && product.metadata.plan)
    .sort((a, b) => a.default_price!.unit_amount - b.default_price!.unit_amount)
    .map((product) => ({
      name: product.name,
      priceId: product.default_price!.id,
      plan: product.metadata.plan!,
    }))
}

async function getLoggedInEmail(req: IncomingMessage): Promise<string | null> {
  const response = await fetch(`http://localhost:${req.socket.localPort}/api/auth/me`, {
    headers: { cookie: req.headers.cookie ?? '' },
  })
  const user = (await response.json().catch(() => null)) as { email?: string } | null
  return response.ok && user?.email ? user.email : null
}

async function createCheckoutSession(
  secretKey: string,
  priceId: string,
  email: string,
  origin: string,
): Promise<string> {
  const price = await stripeRequest<{ product: { metadata: { plan?: string } } }>(
    secretKey,
    `/prices/${encodeURIComponent(priceId)}?expand[]=product`,
  )
  const plan = price.product.metadata.plan
  if (!plan) {
    throw new Error('Product has no plan')
  }

  const session = await stripeRequest<{ url: string }>(
    secretKey,
    '/checkout/sessions',
    new URLSearchParams({
      mode: 'subscription',
      'line_items[0][price]': priceId,
      'line_items[0][quantity]': '1',
      'metadata[plan]': plan,
      customer_email: email,
      success_url: `${origin}/?payment=success&plan=${encodeURIComponent(plan)}`,
      cancel_url: `${origin}/`,
    }),
  )
  return session.url
}

function isValidSignature(
  payload: string,
  signatureHeader: string,
  webhookSecret: string,
): boolean {
  const parts = new URLSearchParams(signatureHeader.replaceAll(',', '&'))
  const timestamp = parts.get('t') ?? ''
  const ageInSeconds = Date.now() / 1000 - Number(timestamp)
  if (!webhookSecret || !timestamp || !(Math.abs(ageInSeconds) <= SIGNATURE_TOLERANCE_SECONDS)) {
    return false
  }

  const expected = createHmac('sha256', webhookSecret).update(`${timestamp}.${payload}`).digest()
  return parts.getAll('v1').some((signature) => {
    const received = Buffer.from(signature, 'hex')
    return received.length === expected.length && timingSafeEqual(received, expected)
  })
}

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString()
}

async function handleWebhook(req: IncomingMessage, webhookSecret: string, usersFile: string) {
  const payload = await readBody(req)
  const signature = req.headers['stripe-signature']
  if (typeof signature !== 'string' || !isValidSignature(payload, signature, webhookSecret)) {
    throw new Error('Invalid signature')
  }

  const event = JSON.parse(payload) as StripeEvent
  const session = event.data.object
  const email = session.customer_details?.email
  const plan = session.metadata?.plan
  if (
    !PAYMENT_EVENTS.includes(event.type) ||
    session.payment_status !== 'paid' ||
    !email ||
    !plan
  ) {
    return
  }
  if (!updateUserPlan(usersFile, email, plan)) {
    console.warn(`Stripe webhook: no account for ${email}`)
  }
}

export function stripePlugin(envDir: string, usersFile: string): Plugin {
  let secretKey = ''
  let webhookSecret = ''

  const handler: Connect.NextHandleFunction = async (req, res, next) => {
    const url = new URL(req.url ?? '', 'http://localhost')
    try {
      if (url.pathname === '/webhook' && req.method === 'POST') {
        await handleWebhook(req, webhookSecret, usersFile)
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ received: true }))
      } else if (url.pathname === '/plans') {
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify(await listPlans(secretKey)))
      } else if (url.pathname === '/checkout') {
        const email = await getLoggedInEmail(req)
        const priceId = url.searchParams.get('price') ?? ''
        const location = email
          ? await createCheckoutSession(secretKey, priceId, email, `http://${req.headers.host}`)
          : '/#login'
        res.writeHead(303, { Location: location }).end()
      } else {
        next()
      }
    } catch (error) {
      res.statusCode = 400
      res.end(error instanceof Error ? error.message : 'Stripe request failed')
    }
  }

  return {
    name: 'stripe',
    configResolved: (config) => {
      const env = loadEnv(config.mode, envDir, 'STRIPE_')
      secretKey = env.STRIPE_SECRET_KEY
      webhookSecret = env.STRIPE_WEBHOOK_SECRET
    },
    configureServer: (server) => void server.middlewares.use('/api/stripe', handler),
    configurePreviewServer: (server) => void server.middlewares.use('/api/stripe', handler),
  }
}
