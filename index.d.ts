export interface Input { balances:readonly number[]; weights:readonly number[]; contribution?:number }
export interface Row {
  position: number
  balance: number
  currentWeight: number
  targetWeight: number
  target: number
  trade: number
  addOnly: number
  afterDeposit: number
  afterWeight: number
  driftPoints: number
}
export interface Result {
  startingValue: number
  total: number
  contribution: number
  sales: number
  maxDrift: number
  rows: Row[]
}
export function calculate(input: Input): Result
