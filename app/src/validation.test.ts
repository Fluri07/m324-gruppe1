import { describe, expect, it } from 'vitest'
import { credentialsSchema, getFieldErrors, loginSchema, registerSchema } from './validation.ts'

describe('loginSchema', () => {
  it('asks for missing fields', () => {
    expect(getFieldErrors(loginSchema, { email: ' ', password: '' })).toEqual({
      email: 'Please enter your e-mail',
      password: 'Please enter your password',
    })
  })

  it('rejects an invalid e-mail', () => {
    expect(getFieldErrors(loginSchema, { email: 'no-at-sign', password: 'x' })).toEqual({
      email: 'Please enter a valid e-mail',
    })
  })

  it('accepts valid input and trims the e-mail', () => {
    expect(getFieldErrors(loginSchema, { email: ' a@b.ch ', password: 'x' })).toEqual({})
    expect(loginSchema.parse({ email: ' a@b.ch ', password: 'x' }).email).toBe('a@b.ch')
  })
})

describe('registerSchema', () => {
  it('requires a password with at least 8 characters', () => {
    expect(
      getFieldErrors(registerSchema, { email: 'a@b.ch', password: '', repeatPassword: '' }),
    ).toEqual({
      password: 'Please enter a password',
      repeatPassword: 'Please repeat your password',
    })
    expect(
      getFieldErrors(registerSchema, {
        email: 'a@b.ch',
        password: 'short',
        repeatPassword: 'short',
      }),
    ).toEqual({ password: 'Password must be at least 8 characters' })
  })

  it('shows a mismatch together with other errors', () => {
    expect(
      getFieldErrors(registerSchema, {
        email: 'bad',
        password: 'long-enough',
        repeatPassword: 'x',
      }),
    ).toEqual({
      email: 'Please enter a valid e-mail',
      repeatPassword: 'Passwords do not match',
    })
  })

  it('accepts valid input', () => {
    expect(
      getFieldErrors(registerSchema, {
        email: 'a@b.ch',
        password: 'long-enough',
        repeatPassword: 'long-enough',
      }),
    ).toEqual({})
  })
})

describe('credentialsSchema', () => {
  it('rejects values that are not strings', () => {
    expect(credentialsSchema.safeParse({ email: 42, password: null }).success).toBe(false)
  })
})
