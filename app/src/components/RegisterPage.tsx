import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { register } from '../services/auth.service.ts'
import {
  hasErrors,
  validateEmail,
  validateNewPassword,
  validateRepeatPassword,
  type FieldErrors,
} from '../validation.ts'
import './AuthForm.css'

function RegisterPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [repeatPassword, setRepeatPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const errors = {
      email: validateEmail(email),
      password: validateNewPassword(password),
      repeatPassword: validateRepeatPassword(password, repeatPassword),
    }
    setFieldErrors(errors)
    setFormError(null)
    if (hasErrors(errors)) {
      return
    }
    setIsSubmitting(true)
    try {
      const user = await register(email.trim(), password)
      setRegisteredEmail(user.email)
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Registration failed')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (registeredEmail) {
    return (
      <main className="auth">
        <h2>Register</h2>
        <p className="form-success">Account for {registeredEmail} created.</p>
        <p>
          <Link to="/login">Log in</Link>
        </p>
      </main>
    )
  }

  return (
    <main className="auth">
      <h2>Register</h2>
      <form onSubmit={handleSubmit} noValidate>
        <label>
          E-mail
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
        </label>
        <label>
          Repeat password
          <input
            type="password"
            autoComplete="new-password"
            value={repeatPassword}
            onChange={(event) => setRepeatPassword(event.target.value)}
          />
          {fieldErrors.repeatPassword && (
            <span className="field-error">{fieldErrors.repeatPassword}</span>
          )}
        </label>
        {formError && <p className="form-error">{formError}</p>}
        <button type="submit" disabled={isSubmitting}>
          Register
        </button>
      </form>
      <p>
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </main>
  )
}

export default RegisterPage
