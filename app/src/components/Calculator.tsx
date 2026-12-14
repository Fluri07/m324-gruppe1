import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { calculate, cos, sin, tan, type AngleMode, type Operator } from '../calculator.ts'
import { addEntry, loadHistory, saveHistory, type HistoryEntry } from '../history.ts'
import { getPlans, startCheckout, type Plan as UpgradePlan } from '../services/stripe.service.ts'
import { hasAccess, PLAN_NAMES, toPlan, type Plan } from '../plan.ts'
import History from './History.tsx'
import './Calculator.css'

const KEYPAD_BUTTONS = [
  '7',
  '8',
  '9',
  '÷',
  '4',
  '5',
  '6',
  '×',
  '1',
  '2',
  '3',
  '-',
  '0',
  '.',
  'C',
  '+',
  '=',
]

const SCIENTIFIC_BUTTONS = ['sin', 'cos', 'tan', '√', 'x²', 'xʸ', 'ʸ√x', 'x!', 'RAD/DEG']

function requiredPlanFor(button: string): Plan {
  return SCIENTIFIC_BUTTONS.includes(button) ? 'premium' : 'free'
}

const TRIG_FUNCTIONS = { sin, cos, tan }

const ANGLE_MODE_KEY = 'blayt-angle-mode'

const OPERATORS: Operator[] = ['+', '-', '×', '÷']

const KEYBOARD_TO_BUTTON: Record<string, string> = {
  '*': '×',
  '/': '÷',
  Enter: '=',
  Escape: 'C',
}

function isOperator(button: string): button is Operator {
  return OPERATORS.includes(button as Operator)
}

function Calculator({
  plan,
  isLoggedIn,
  showPaymentSuccess,
}: {
  plan: Plan
  isLoggedIn: boolean
  showPaymentSuccess: boolean
}) {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<'calculator' | 'graph'>('calculator')

  const [firstNumber, setFirstNumber] = useState<number | null>(null)
  const [operator, setOperator] = useState<Operator | null>(null)
  const [currentInput, setCurrentInput] = useState('')
  const [result, setResult] = useState('0')
  const [lastExpression, setLastExpression] = useState<string | null>(null)
  const [upgradePlans, setUpgradePlans] = useState<UpgradePlan[]>([])
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory)
  const [requiredPlan, setRequiredPlan] = useState<Plan | null>(null)
  const [angleMode, setAngleMode] = useState<AngleMode>(() =>
    localStorage.getItem(ANGLE_MODE_KEY) === 'RAD' ? 'RAD' : 'DEG',
  )

  useEffect(() => {
    getPlans().then(setUpgradePlans)
  }, [])

  const availableUpgradePlans = upgradePlans.filter(
    (upgradePlan) => !hasAccess(plan, toPlan(upgradePlan.plan)),
  )
  const isScientificLocked = !hasAccess(plan, 'premium')
  const isGraphLocked = !hasAccess(plan, 'ultra')
  const showLockedNotice = requiredPlan !== null && !hasAccess(plan, requiredPlan)
  const requiredUpgradePlan = upgradePlans.find((upgradePlan) => upgradePlan.plan === requiredPlan)

  function showLocked(lockedPlan: Plan) {
    if (isLoggedIn) {
      setRequiredPlan(lockedPlan)
    } else {
      navigate('/login')
    }
  }

  function upgrade(priceId: string) {
    if (isLoggedIn) {
      startCheckout(priceId)
    } else {
      navigate('/login')
    }
  }

  function clear() {
    setFirstNumber(null)
    setOperator(null)
    setCurrentInput('')
    setResult('0')
    setLastExpression(null)
  }

  function pressDigit(digit: string) {
    if (digit === '.' && currentInput.includes('.')) {
      return
    }
    if (operator === null) {
      setFirstNumber(null)
    }
    setCurrentInput(currentInput + digit)
    setLastExpression(null)
  }

  function pressOperator(nextOperator: Operator) {
    if (currentInput === '') {
      if (firstNumber !== null) {
        setOperator(nextOperator)
      }
    } else if (firstNumber !== null && operator !== null) {
      pressEquals()
      setOperator(nextOperator)
    } else {
      setFirstNumber(Number(currentInput))
      setOperator(nextOperator)
      setCurrentInput('')
    }
    setLastExpression(null)
  }

  function pressEquals() {
    if (firstNumber === null || operator === null || currentInput === '') {
      return
    }

    const secondNumber = Number(currentInput)
    const expression = `${firstNumber} ${operator} ${secondNumber}`
    setLastExpression(expression)

    try {
      const answer = calculate(firstNumber, operator, secondNumber)
      setResult(String(answer))
      setFirstNumber(answer)
      updateHistory(addEntry(history, { expression, result: String(answer) }))
    } catch (error) {
      setResult(error instanceof Error ? error.message : 'Error')
      setFirstNumber(null)
    }

    setOperator(null)
    setCurrentInput('')
  }

  function updateHistory(entries: HistoryEntry[]) {
    setHistory(entries)
    saveHistory(entries)
  }

  function loadNumber(value: string) {
    if (operator === null) {
      setFirstNumber(null)
    }
    setCurrentInput(value)
    setLastExpression(null)
  }

  function toggleAngleMode() {
    const nextMode = angleMode === 'DEG' ? 'RAD' : 'DEG'
    setAngleMode(nextMode)
    localStorage.setItem(ANGLE_MODE_KEY, nextMode)
  }

  function pressTrig(name: keyof typeof TRIG_FUNCTIONS) {
    const value =
      currentInput !== '' ? Number(currentInput) : operator === null ? firstNumber : null
    if (value === null) {
      return
    }

    const trigText = `${name}(${value})`
    const expression =
      operator !== null && firstNumber !== null
        ? `${firstNumber} ${operator} ${trigText}`
        : trigText
    setLastExpression(expression)

    try {
      const trigResult = TRIG_FUNCTIONS[name](value, angleMode)
      const answer =
        operator !== null && firstNumber !== null
          ? calculate(firstNumber, operator, trigResult)
          : trigResult
      setResult(String(answer))
      setFirstNumber(answer)
      updateHistory(addEntry(history, { expression, result: String(answer) }))
    } catch (error) {
      setResult(error instanceof Error ? error.message : 'Error')
      setFirstNumber(null)
    }

    setOperator(null)
    setCurrentInput('')
  }

  function pressBackspace() {
    if (lastExpression !== null) {
      setFirstNumber(null)
    }
    setCurrentInput(currentInput.slice(0, -1))
    setLastExpression(null)
  }

  function pressButton(button: string) {
    const buttonPlan = requiredPlanFor(button)
    if (!hasAccess(plan, buttonPlan)) {
      showLocked(buttonPlan)
    } else if (button === 'C') {
      clear()
    } else if (button === '=') {
      pressEquals()
    } else if (button === 'Backspace') {
      pressBackspace()
    } else if (isOperator(button)) {
      pressOperator(button)
    } else if (/^[0-9.]$/.test(button)) {
      pressDigit(button)
    } else if (button === 'sin' || button === 'cos' || button === 'tan') {
      pressTrig(button)
    } else if (button === 'RAD/DEG') {
      toggleAngleMode()
    }
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Enter') {
        event.preventDefault()
      }
      pressButton(KEYBOARD_TO_BUTTON[event.key] ?? event.key)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  })

  const inputText = [firstNumber, operator, currentInput]
    .filter((part) => part !== null && part !== '')
    .join(' ')

  return (
    <main className="calc">
      <nav>
        <button onClick={() => setActiveTab('calculator')}>Calculator</button>
        <button onClick={() => (isGraphLocked ? showLocked('ultra') : setActiveTab('graph'))}>
          Graph {isGraphLocked && '🔒'}
        </button>
        {availableUpgradePlans.map((upgradePlan) => (
          <button key={upgradePlan.priceId} onClick={() => upgrade(upgradePlan.priceId)}>
            Upgrade {upgradePlan.name}
          </button>
        ))}
      </nav>

      {showPaymentSuccess && <p>Payment successful!</p>}

      {showLockedNotice && (
        <p className="locked-notice">
          Available with {PLAN_NAMES[requiredPlan]}{' '}
          <button
            disabled={!requiredUpgradePlan}
            onClick={() => requiredUpgradePlan && startCheckout(requiredUpgradePlan.priceId)}
          >
            Upgrade
          </button>
        </p>
      )}

      {activeTab === 'graph' && <p>Graph</p>}

      {activeTab === 'calculator' && (
        <>
          <div className="display">
            <div className="input">{lastExpression ?? (inputText || '0')}</div>
            <div className="result">
              <span className="mode">{angleMode}</span> {result}
            </div>
          </div>

          <details open>
            <summary>Scientific</summary>
            <div className="grid">
              {SCIENTIFIC_BUTTONS.map((button) => (
                <button key={button} onClick={() => pressButton(button)}>
                  {button} {isScientificLocked && '🔒'}
                </button>
              ))}
            </div>
          </details>

          <div className="grid">
            {KEYPAD_BUTTONS.map((button) => (
              <button key={button} onClick={() => pressButton(button)}>
                {button}
              </button>
            ))}
          </div>

          <History entries={history} onSelect={loadNumber} onClear={() => updateHistory([])} />
        </>
      )}
    </main>
  )
}

export default Calculator
