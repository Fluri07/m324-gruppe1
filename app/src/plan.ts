export type Plan = 'free' | 'premium' | 'ultra'

const PLAN_ORDER: Plan[] = ['free', 'premium', 'ultra']

export const PLAN_NAMES: Record<Plan, string> = {
  free: 'Free',
  premium: 'Premium',
  ultra: 'Ultra',
}

export function toPlan(value: string | undefined): Plan {
  return PLAN_ORDER.includes(value as Plan) ? (value as Plan) : 'free'
}

export function hasAccess(plan: Plan, requiredPlan: Plan): boolean {
  return PLAN_ORDER.indexOf(plan) >= PLAN_ORDER.indexOf(requiredPlan)
}
