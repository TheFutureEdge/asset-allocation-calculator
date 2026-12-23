// Use the largest remainder method twice so each scenario balances to the cent.
// BigInt keeps products exact for large portfolios. Ties follow the input order.
function distribute(cents, weights) {
  if (!cents) return weights.map(() => 0)
  const sum = BigInt(weights.reduce((a,b) => a+b, 0))
  const numerators = weights.map(w => BigInt(w)*BigInt(cents))
  const out = numerators.map(n => Number(n / sum))
  const remainders = numerators.map((n,i) => ({i, r:Number(n % sum)}))
  remainders.sort((a,b) => b.r - a.r || a.i - b.i)
  const left = cents - out.reduce((a,b) => a + b, 0)
  for (let i = 0; i < left; i++) out[remainders[i].i]++
  return out
}
function cents(value, max) {
  const scaled = Math.round(value * 100)
  if (!Number.isFinite(value) || value < 0 || value > max || value !== scaled / 100)
    throw new RangeError('Use nonnegative amounts up to 1 billion and weights up to 100%, with at most two decimals.')
  return scaled
}
/** Weights are percentage points. Negative trade values denote reductions. */
export function calculate({ balances, weights, contribution = 0 } = {}) {
  if (!Array.isArray(balances) || !Array.isArray(weights) || balances.length < 2 ||
      balances.length > 100 || balances.length !== weights.length)
    throw new RangeError('Provide a balance and target for each of 2 to 100 assets.')
  const holdings = Array.from(balances, x => cents(x,1e9))
  const bp = Array.from(weights, x => cents(x,100))
  const sum = values => values.reduce((a,b) => a+b,0)
  if (sum(bp) !== 10000) throw new RangeError('Target weights add up to ' + (sum(bp)/100).toFixed(2) + '%. Adjust them to total 100%.')
  const deposit = cents(contribution,1e9)
  const start = sum(holdings)
  const total = start + deposit
  if (!total) throw new RangeError('Enter a balance or a new contribution.')
  const targets = distribute(total, bp)
  const trades = targets.map((target,i) => target - holdings[i])
  const additions = distribute(deposit, trades.map(t => Math.max(t,0)))
  const rows = holdings.map((value,i) => ({
    position:i+1, balance:value/100, currentWeight:start ? 100*value/start : 0,
    targetWeight:bp[i]/100, target:targets[i]/100,
    trade:trades[i]/100, addOnly:additions[i]/100, afterDeposit:(value + additions[i])/100,
    afterWeight:100*(value + additions[i])/total,
    driftPoints:100*(value + additions[i])/total - bp[i]/100
  }))
  return { startingValue:start/100, total:total/100, contribution, sales:sum(trades.map(t => Math.max(0,-t)))/100,
    maxDrift:Math.max(...rows.map(r => Math.abs(r.driftPoints))), rows }
}
// Turn the exact model output into comparable metrics without parsing display text.
export function scenarioChanges(current, pinned) {
  function values(r) {
    return [
      ['New money', r.contribution, '$'],
      ['Sales to rebalance', r.sales, '$'],
      ['Largest drift', r.maxDrift, 'pp']
    ]
  }
  const saved = pinned ? values(pinned) : []
  return values(current).map(([label, value, unit], i) => {
    const before = saved[i]?.[1] ?? null
    const change = before === null || value === null ? null : value - before
    return { label, unit, before, value, change }
  })
}
