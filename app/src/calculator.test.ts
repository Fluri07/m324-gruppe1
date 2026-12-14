import { describe, expect, it } from 'vitest'
import { calculate } from './calculator.ts'

describe('calculate', () => {
  it('adds two numbers', () => {
    expect(calculate(12, '+', 3)).toBe(15)
  })
})
