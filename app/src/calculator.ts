export type Operator = '+' | '-' | '×' | '÷'

function round(value: number): number {
  return Number(value.toFixed(10))
}

export function calculate(a: number, operator: Operator, b: number): number {
  switch (operator) {
    case '+':
      return round(a + b)
    case '-':
      return round(a - b)
    case '×':
      return round(a * b)
    case '÷':
      if (b === 0) {
        throw new Error('Cannot divide by zero')
      }
      return round(a / b)
  }
}

export function power(base: number, exponent: number): number {
  return round(base ** exponent)
}

export function root(x: number, degree: number): number {
  if (degree === 0 || (x < 0 && degree % 2 === 0)) {
    throw new Error('Invalid input')
  }
  return round(Math.sign(x) * Math.abs(x) ** (1 / degree))
}

export function factorial(n: number): number {
  if (n < 0 || !Number.isInteger(n)) {
    throw new Error('Invalid input')
  }
  let result = 1
  for (let i = 2; i <= n; i++) {
    result *= i
  }
  return result
}

export type AngleMode = 'DEG' | 'RAD'

function toRadians(angle: number, mode: AngleMode): number {
  return mode === 'DEG' ? (angle * Math.PI) / 180 : angle
}

export function sin(angle: number, mode: AngleMode = 'DEG'): number {
  return round(Math.sin(toRadians(angle, mode)))
}

export function cos(angle: number, mode: AngleMode = 'DEG'): number {
  return round(Math.cos(toRadians(angle, mode)))
}

export function tan(angle: number, mode: AngleMode = 'DEG'): number {
  if (cos(angle, mode) === 0) {
    throw new Error('Undefined')
  }
  return round(Math.tan(toRadians(angle, mode)))
}
