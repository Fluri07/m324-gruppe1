import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { login, type User } from '../services/auth.service.ts'
import { hasErrors, validateEmail, validatePassword, type FieldErrors } from '../validation.ts'
import './AuthForm.css'

function LoginPage({ onLogin }: { onLogin: (user: User) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const errors = { email: validateEmail(email), password: validatePassword(password) }
    setFieldErrors(errors)
    setFormError(null)
    if (hasErrors(errors)) {
      return
    }
    setIsSubmitting(true)
    try {
      onLogin(await login(email.trim(), password))
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Login failed')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="auth">
      <h2>Login</h2>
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
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
        </label>
        {formError && <p className="form-error">{formError}</p>}
        <button type="submit" disabled={isSubmitting}>
          Log in
        </button>
      </form>
      <p>
        No account yet? <Link to="/register">Register</Link>
      </p>
    </main>
  )
}

export default LoginPage
