import { useEffect, useState } from 'react'
import { Link, Navigate, Outlet, Route, Routes, useSearchParams } from 'react-router'
import { toPlan } from './plan.ts'
import { readPaymentResult, waitForPlan } from './services/stripe.service.ts'
import Calculator from './components/Calculator.tsx'
import LoginPage from './components/LoginPage.tsx'
import RegisterPage from './components/RegisterPage.tsx'
import { getCurrentUser, logout, type User } from './services/auth.service.ts'
import './App.css'

const PAYMENT_MESSAGE_MS = 5000

function GuestOnly({ isLoggedIn }: { isLoggedIn: boolean }) {
  return isLoggedIn ? <Navigate to="/" replace /> : <Outlet />
}

function App() {
  const [user, setUser] = useState<User | null>(null)
  const [isLoadingUser, setIsLoadingUser] = useState(true)
  const [searchParams, setSearchParams] = useSearchParams()
  const [paymentResult] = useState(() => readPaymentResult(searchParams))
  const [showPaymentSuccess, setShowPaymentSuccess] = useState(paymentResult.isSuccessful)

  useEffect(() => {
    getCurrentUser()
      .then(setUser)
      .finally(() => setIsLoadingUser(false))
  }, [])

  useEffect(() => {
    if (!paymentResult.isSuccessful) {
      return
    }
    setSearchParams(
      (params) => {
        params.delete('payment')
        params.delete('plan')
        return params
      },
      { replace: true },
    )
    if (paymentResult.plan) {
      waitForPlan(paymentResult.plan).then((upgradedUser) => upgradedUser && setUser(upgradedUser))
    }
    const timer = setTimeout(() => setShowPaymentSuccess(false), PAYMENT_MESSAGE_MS)
    return () => clearTimeout(timer)
  }, [paymentResult, setSearchParams])

  async function handleLogout() {
    await logout()
    setUser(null)
  }

  if (isLoadingUser) {
    return null
  }

  const isLoggedIn = user !== null

  return (
    <Routes>
      <Route element={<GuestOnly isLoggedIn={isLoggedIn} />}>
        <Route path="/login" element={<LoginPage onLogin={setUser} />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route
        path="/"
        element={
          <>
            <header className="account">
              {user ? (
                <>
                  {user.email} <button onClick={handleLogout}>Logout</button>
                </>
              ) : (
                <Link to="/login">Login</Link>
              )}
            </header>
            <Calculator
              plan={toPlan(user?.plan)}
              isLoggedIn={isLoggedIn}
              showPaymentSuccess={showPaymentSuccess}
            />
          </>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
