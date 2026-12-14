import { hasAccess, toPlan, type Plan as AccountPlan } from '../plan.ts'
import type { User } from './auth.service.ts'

export type Plan = { name: string; priceId: string; plan: string }

const PLAN_CHECK_ATTEMPTS = 10
const PLAN_CHECK_INTERVAL_MS = 2000

export async function getPlans(): Promise<Plan[]> {
  const response = await fetch('/api/stripe/plans')
  return response.json()
}

export function startCheckout(priceId: string) {
  window.location.assign(`/api/stripe/checkout?price=${priceId}`)
}

export function isPaymentSuccessful(): boolean {
  return new URLSearchParams(window.location.search).get('payment') === 'success'
}

export function clearPaymentResult() {
  const url = new URL(window.location.href)
  url.searchParams.delete('payment')
  url.searchParams.delete('plan')
  window.history.replaceState(null, '', url)
}

export function getPurchasedPlan(): AccountPlan | null {
  const plan = new URLSearchParams(window.location.search).get('plan')
  return isPaymentSuccessful() && plan ? toPlan(plan) : null
}

export async function waitForPlan(plan: AccountPlan): Promise<User | null> {
  for (let attempt = 0; attempt < PLAN_CHECK_ATTEMPTS; attempt++) {
    const response = await fetch('/api/auth/me')
    const user: User | null = response.ok ? await response.json().catch(() => null) : null
    if (user && hasAccess(toPlan(user.plan), plan)) {
      return user
    }
    await new Promise((resolve) => setTimeout(resolve, PLAN_CHECK_INTERVAL_MS))
  }
  return null
}
