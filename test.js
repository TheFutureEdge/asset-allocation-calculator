import test from 'node:test'
import assert from 'node:assert/strict'
import { calculate } from './index.js'
import { renderCalculator } from './widget.js'
const close = (x,y) => assert.ok(Math.abs(x-y)<=1e-9*Math.max(1,Math.abs(y)), x+' vs '+y)

test('exact plan sells only the excess after a contribution',()=>{
  const r=calculate({balances:[70000,30000],weights:[60,40],contribution:10000})
  assert.deepEqual(r.rows.map(x=>x.trade),[-4000,14000])
  assert.deepEqual(r.rows.map(x=>x.addOnly),[0,10000])
  close(r.maxDrift,3.63636363636)
  assert.equal(r.sales,4000)
})
test('splits pennies by remainder with stable ties',()=>{
  const r=calculate({balances:[0,0,0],weights:[33.33,33.33,33.34],contribution:.02})
  assert.deepEqual(r.rows.map(x=>x.target),[.01,0,.01])
  assert.equal(r.sales,0)
})
test('no holdings, matched weights, and zero deposit',()=>{
  for(const args of [{balances:[0,0],contribution:100},{balances:[25,75]}]){
    const r=calculate({...args,weights:[25,75]})
    close(r.sales,0)
    close(r.maxDrift,0)
  }
})
test('1,000 uneven portfolios conserve cents and buy only underweights',()=>{
  const cents=(values,key)=>values.reduce((n,x)=>n+Math.round(x[key]*100),0)
  for(let i=0;i<1000;i++){
    const contribution=(i*457%19031)/100
    const r=calculate({balances:[100,(i*211%20203)/100,i/100],weights:[40.02,59.98,0],contribution})
    for(const k of ['trade','addOnly']) assert.equal(cents(r.rows,k), Math.round(contribution*100))
    for(const k of ['target','afterDeposit']) assert.equal(cents(r.rows,k),Math.round(r.total*100))
    for(const row of r.rows) assert.ok(row.addOnly>=0 && row.addOnly<=Math.max(0,row.trade))
  }
})
test('rejects malformed totals and sub-cent entries',()=>{
  for(const balances of [null,[],[1],new Array(2),[0,0],[.005,10],[1,-1],[1,Infinity],['2',1]])
    assert.throws(()=>calculate({balances,weights:[50,50]}),RangeError)
  for(const weights of [[50,49.99],[100,1],[-1,101],[.001,99.999],new Array(2)])
    assert.throws(()=>calculate({balances:[10,20],weights}),RangeError)
})

test('renders a deterministic example with no remote resources',()=>{
  const html=renderCalculator()
  assert.equal(html,renderCalculator())
  assert.match(html,/<table>/)
  assert.match(html,/Download CSV/)
  assert.doesNotMatch(html,/NaN|Infinity|undefined|https?:|<script/)
})
test('rejects an empty request',()=>assert.throws(()=>calculate(),RangeError))
import { scenarioChanges } from './index.js'
test('compare raw model results with a pinned scenario without changing either', () => {
  const current = calculate({balances:[70000,30000],weights:[60,40],contribution:10000})
  const original = JSON.stringify(current)
  assert.equal(scenarioChanges(current).length, 3)
  for (const r of scenarioChanges(current)) {
    assert.equal(r.change, null)
    assert.ok(r.value === null || Number.isFinite(r.value))
  }
  for (const r of scenarioChanges(current, current)) assert.equal(r.change, r.value === null ? null : 0)
  assert.equal(JSON.stringify(current), original)
})
