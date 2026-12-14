import { useEffect, useState } from 'react'
import { toPlan } from './plan.ts'
import {
  clearPaymentResult,
  getPurchasedPlan,
  isPaymentSuccessful,
  waitForPlan,
} from './services/stripe.service.ts'
import Calculator from './components/Calculator.tsx'
import LoginPage from './components/LoginPage.tsx'
import RegisterPage from './components/RegisterPage.tsx'
import { allowedPage, goTo, pageFromHash, type Page } from './routes.ts'
import { getCurrentUser, logout, type User } from './services/auth.service.ts'
import './App.css'

const PAYMENT_MESSAGE_MS = 5000

function App() {
  const [page, setPage] = useState<Page>(pageFromHash)
  const [user, setUser] = useState<User | null>(null)
  const [isLoadingUser, setIsLoadingUser] = useState(true)
  const [showPaymentSuccess, setShowPaymentSuccess] = useState(isPaymentSuccessful)

  useEffect(() => {
    getCurrentUser()
      .then(setUser)
      .finally(() => setIsLoadingUser(false))
  }, [])

  useEffect(() => {
    const handleHashChange = () => setPage(pageFromHash())
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  useEffect(() => {
    const purchasedPlan = getPurchasedPlan()
    clearPaymentResult()
    if (purchasedPlan) {
      waitForPlan(purchasedPlan).then((upgradedUser) => upgradedUser && setUser(upgradedUser))
    }
  }, [])

  useEffect(() => {
    if (!showPaymentSuccess) {
      return
    }
    const timer = setTimeout(() => setShowPaymentSuccess(false), PAYMENT_MESSAGE_MS)
    return () => clearTimeout(timer)
  }, [showPaymentSuccess])

  const isLoggedIn = user !== null
  const visiblePage = allowedPage(page, isLoggedIn)

  useEffect(() => {
    if (!isLoadingUser && visiblePage !== page) {
      goTo(visiblePage)
    }
  }, [isLoadingUser, visiblePage, page])

  function handleLogin(loggedInUser: User) {
    setUser(loggedInUser)
    goTo('calculator')
  }

  async function handleLogout() {
    await logout()
    setUser(null)
  }

  if (isLoadingUser) {
    return null
  }
  if (visiblePage === 'login') {
    return <LoginPage onLogin={handleLogin} />
  }
  if (visiblePage === 'register') {
    return <RegisterPage />
  }

  const plan = toPlan(user?.plan)

  return (
    <>
      <header className="account">
        {user ? (
          <>
            {user.email} <button onClick={handleLogout}>Logout</button>
          </>
        ) : (
          <a href="#login">Login</a>
        )}
      </header>
      <Calculator plan={plan} isLoggedIn={isLoggedIn} showPaymentSuccess={showPaymentSuccess} />
    </>
  )
}

export default App
