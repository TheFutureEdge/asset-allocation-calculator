import { calculate } from './index.js'

const money = (n,precise=false) => n.toLocaleString('en-US', {style:'currency',currency:'USD',maximumFractionDigits:precise ? 6 : 2})
const decimal = n => n.toLocaleString('en-US',{maximumFractionDigits:8})
function input(key,label,value,compact=false) {
  const field = `<input type="number" autocomplete="off" inputmode="decimal" step="any" name="${key}" value="${value}" aria-label="${label}" required>`
  return compact ? field : '<label>'+label+field+'</label>'
}
function summary(label,amount,sub,details) {
  return `<div class="wealth-lead"><h3>${label}</h3><strong>${amount}</strong><p>${sub}</p>
    <dl>${details.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')}</dl></div>`
}
function table(caption,labels,rows) {
  return `<div class="wealth-scroll" role="region" tabindex="0" aria-label="${caption}"><table>
    <caption>${caption}</caption><thead><tr>${labels.map(x=>'<th scope="col">'+x+'</th>').join('')}</tr></thead>
    <tbody>${rows.map(row=>'<tr><th scope="row">'+row[0]+'</th>'+row.slice(1).map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`
}

const groups = ['Stocks','Bonds','Cash','Real estate','Other']
const make = (amounts, targets, contribution) => Object.assign({contribution},...groups.map((_,i) =>
  ({['b'+i]:amounts[i], ['w'+i]:targets[i]})))
const examples = [
  ['New deposit', make([70000,30000,0,0,0],[60,40,0,0,0],10000)],
  ['Five assets', make([36500,11200,4000,5000,3300],[50,25,10,10,5],2500)],
  ['No deposit', make([48000,20000,12000,0,0],[55,35,10,0,0],0)]
]
function fields(d) {
  return input('contribution','New contribution ($)',d.contribution)+
    '<div class="wealth-grid"><span>Asset</span><span>Value ($)</span><span>Target %</span>'+
    groups.map((group,i)=>'<strong>'+group+'</strong>'+input('b'+i,group+' value',d['b'+i],true)+input('w'+i,group+' target %',d['w'+i],true)).join('')+
    '</div><p>Targets must total 100%. Count new money only once, outside current cash.</p>'
}
function parse(read) {
  return { balances:groups.map((g,i)=>read.num('b'+i)), weights:groups.map((g,i)=>read.num('w'+i)), contribution:read.num('contribution') }
}
function report(r) {
  const rows = r.rows.map((row,i)=>({...row, asset:groups[i]})).filter(row=>row.balance||row.targetWeight)
  const bars = rows.map(x=>`<div class="wealth-drift"><b>${x.asset}</b><div><i style="width:${x.afterWeight}%"></i><u style="left:${x.targetWeight}%"></u></div><span>${x.afterWeight.toFixed(2)}% / ${x.targetWeight}%</span></div>`).join('')
  return summary('Portfolio after deposit', money(r.total), r.sales ? money(r.sales)+' in sales would be needed to match your targets.' : 'No sales are needed to match the rounded targets.',
    [['Starting value', money(r.startingValue)],['New money', money(r.contribution)],['Largest gap',r.maxDrift.toFixed(2)+' pp']])+
    '<div class="wealth-chart"><h3>Deposit only vs target</h3>'+bars+'<p>Bars show weights after additions. Markers show targets. The largest gap is measured in percentage points.</p></div>'+
    table('Two ways to rebalance', ['Asset','Current %','Deposit only','After deposit','Target value','Exact change'],
      rows.map(x=>[x.asset,x.currentWeight.toFixed(2)+'%',money(x.addOnly),money(x.afterDeposit),money(x.target),money(x.trade)]))+
    '<p>Choose one approach. Deposit only splits new money without selling. Exact change includes the deposit and any sales, shown as negative amounts.</p>'
}
function csvRows(r) {
  return r.rows.map((row,i)=>({asset:groups[i],contribution:r.contribution,...row}))
}


export function renderCalculator() {
  const initial = examples[0][1]
  const read = {text:key=>String(initial[key]),num:key=>initial[key]}
  return `<div class="mix-tool"><div class="wealth-controls">
    <h2>Try a scenario</h2><div class="wealth-scenarios">${examples.map(([name],i)=>'<button type="button" data-scenario="'+i+'">'+name+'</button>').join('')}</div>
    <div class="wealth-fields">${fields(initial)}</div>
    <div class="wealth-actions"><button type="button" data-export>Download CSV</button><button type="button" data-reset>Reset</button></div>
    <p>Calculated on this device. The CSV contains your figures.</p></div>
    <div class="wealth-output"><div role="status" aria-atomic="true" class="wealth-status"></div>
    <div data-results>${report(calculate(parse(read)))}</div></div></div>`
}
export function mountCalculator(root) {
  const out = root.querySelector('[data-results]')
  const status = root.querySelector('[role=status]')
  const download = root.querySelector('[data-export]')
  const field = key => root.querySelector('[name="'+key+'"]')
  const read = {
    text:key=>field(key).value,
    num:key=>{
      const node=field(key)
      if (!Number.isFinite(node.valueAsNumber)) throw new RangeError('Enter a number for '+node.getAttribute('aria-label')+'.')
      return node.valueAsNumber
    }
  }
  function update() {
    try {
      const result = calculate(parse(read))
      // Every dynamic cell comes from the numeric model or a built-in label.
      out.innerHTML = report(result)
      status.textContent = out.querySelector('.wealth-lead').firstElementChild.textContent+' '+out.querySelector('strong').textContent
      status.className = 'wealth-status'
      download.disabled = false
      return result
    } catch(error) {
      if (!(error instanceof RangeError)) throw error
      download.disabled = true
      status.className = 'wealth-error'
      status.textContent = error.message
      out.replaceChildren()
    }
  }
  function click(event) {
    const button = event.target.closest('button')
    if (!button || !root.contains(button)) return
    if (button === download) {
      const result = update()
      if (!result) return
      const rows = csvRows(result)
      const keys = Object.keys(rows[0])
      const csv = [keys.join(','),...rows.map(row=>keys.map(key=>row[key]).join(','))].join('\r\n')
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
      a.download = 'asset-allocation-calculator.csv'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href), 1000)
    } else {
      const data = examples[Number(button.dataset.scenario ?? 0)][1]
      for (const [key,v] of Object.entries(data)) field(key).value = String(v)
      update()
    }
  }
  root.addEventListener('input', update)
  root.addEventListener('click', click)
  update()
  return () => {
    root.removeEventListener('input',update)
    root.removeEventListener('click',click)
  }
}
