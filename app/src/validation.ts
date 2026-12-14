import { z } from 'zod'

export const MIN_PASSWORD_LENGTH = 8

const emailSchema = z
  .string()
  .trim()
  .min(1, 'Please enter your e-mail')
  .pipe(z.email('Please enter a valid e-mail'))

const newPasswordSchema = z
  .string()
  .min(1, 'Please enter a password')
  .min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`)

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Please enter your password'),
})

export const credentialsSchema = z.object({
  email: emailSchema,
  password: newPasswordSchema,
})

const repeatSchema = z.object({
  password: z.string(),
  repeatPassword: z.string().min(1, 'Please repeat your password'),
})

export const registerSchema = credentialsSchema
  .extend({ repeatPassword: repeatSchema.shape.repeatPassword })
  .refine((data) => data.password === data.repeatPassword, {
    message: 'Passwords do not match',
    path: ['repeatPassword'],
    when: (payload) => repeatSchema.safeParse(payload.value).success,
  })

export type FieldErrors = Partial<Record<'email' | 'password' | 'repeatPassword', string>>

export function getFieldErrors(schema: z.ZodType, data: unknown): FieldErrors {
  const result = schema.safeParse(data)
  if (result.success) {
    return {}
  }
  const { fieldErrors } = z.flattenError(result.error) as { fieldErrors: Record<string, string[]> }
  return Object.fromEntries(
    Object.entries(fieldErrors).map(([field, messages]) => [field, messages[0]]),
  )
}

export function hasErrors(errors: FieldErrors): boolean {
  return Object.keys(errors).length > 0
}
