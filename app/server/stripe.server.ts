import type { IncomingMessage } from 'node:http'
import Stripe from 'stripe'
import { loadEnv, type Connect, type Plugin } from 'vite'
import { updateUserPlan } from './auth.server.ts'

export type Plan = { name: string; priceId: string; plan: string }

const PAYMENT_EVENTS = ['checkout.session.completed', 'checkout.session.async_payment_succeeded']

async function listPlans(stripe: Stripe): Promise<Plan[]> {
  const products = await stripe.products.list({ active: true, expand: ['data.default_price'] })
  return products.data
    .flatMap((product) => {
      const price = product.default_price as Stripe.Price | null
      const plan = product.metadata.plan
      return price?.unit_amount && plan
        ? [{ name: product.name, priceId: price.id, plan, amount: price.unit_amount }]
        : []
    })
    .sort((a, b) => a.amount - b.amount)
    .map(({ name, priceId, plan }) => ({ name, priceId, plan }))
}

async function getLoggedInEmail(req: IncomingMessage): Promise<string | null> {
  const response = await fetch(`http://localhost:${req.socket.localPort}/api/auth/me`, {
    headers: { cookie: req.headers.cookie ?? '' },
  })
  const user = (await response.json().catch(() => null)) as { email?: string } | null
  return response.ok && user?.email ? user.email : null
}

async function createCheckoutSession(
  stripe: Stripe,
  priceId: string,
  email: string,
  origin: string,
): Promise<string> {
  const price = await stripe.prices.retrieve(priceId, { expand: ['product'] })
  const plan = (price.product as Stripe.Product).metadata.plan
  if (!plan) {
    throw new Error('Product has no plan')
  }

  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    line_items: [{ price: priceId, quantity: 1 }],
    metadata: { plan },
    customer_email: email,
    success_url: `${origin}/?payment=success&plan=${encodeURIComponent(plan)}`,
    cancel_url: `${origin}/`,
  })
  if (!session.url) {
    throw new Error('Checkout session has no URL')
  }
  return session.url
}

async function readBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

async function handleWebhook(
  stripe: Stripe,
  req: IncomingMessage,
  webhookSecret: string,
  usersFile: string,
) {
  const event = stripe.webhooks.constructEvent(
    await readBody(req),
    req.headers['stripe-signature'] ?? '',
    webhookSecret,
  )
  if (!PAYMENT_EVENTS.includes(event.type)) {
    return
  }
  const session = event.data.object as Stripe.Checkout.Session
  const email = session.customer_details?.email
  const plan = session.metadata?.plan
  if (session.payment_status !== 'paid' || !email || !plan) {
    return
  }
  if (!updateUserPlan(usersFile, email, plan)) {
    console.warn(`Stripe webhook: no account for ${email}`)
  }
}

export function stripePlugin(envDir: string, usersFile: string): Plugin {
  let secretKey = ''
  let webhookSecret = ''
  let client: Stripe | null = null

  function getStripe(): Stripe {
    if (!secretKey) {
      throw new Error('STRIPE_SECRET_KEY is not set')
    }
    client ??= new Stripe(secretKey)
    return client
  }

  const handler: Connect.NextHandleFunction = async (req, res, next) => {
    const url = new URL(req.url ?? '', 'http://localhost')
    try {
      if (url.pathname === '/webhook' && req.method === 'POST') {
        await handleWebhook(getStripe(), req, webhookSecret, usersFile)
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ received: true }))
      } else if (url.pathname === '/plans') {
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify(await listPlans(getStripe())))
      } else if (url.pathname === '/checkout') {
        const email = await getLoggedInEmail(req)
        const priceId = url.searchParams.get('price') ?? ''
        const location = email
          ? await createCheckoutSession(getStripe(), priceId, email, `http://${req.headers.host}`)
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
