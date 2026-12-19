const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
vm.runInNewContext(
  ['data', 'grid', 'city', 'engine', 'almanac', 'county', 'society', 'local', 'finance']
    .map((f) => fs.readFileSync(f + '.js', 'utf8'))
    .join('\n') +
    `
// 税率：一次调整、预算收入随之变化，季末恢复可调。
let s = start(24)
assert.equal(s.finance.taxRate, 10)
assert(s.finance.leads.length >= 2)
const beforeTax = s.tax
assert.equal(act(s, 'tax', 1), '')
assert.equal(s.finance.taxRate, 11)
assert(s.tax > beforeTax)
assert(act(s, 'tax', 1))
advance(s)
assert.equal(s.finance.taxChanged, false)

// 城投债与项目贷款：计入现金、债务和独立明细。
s = start(25)
const cash = s.cash, debt = s.debt
assert.equal(act(s, 'financeBond'), '')
assert.equal(s.cash, cash + 15000)
assert.equal(s.debt, debt + 15000)
assert.equal(s.finance.bonds.length, 1)
assert.equal(s.finance.bonds[0].rate, 0.012)
assert(act(s, 'financeBond'))
s = start(26)
const cash2 = s.cash, debt2 = s.debt
assert.equal(act(s, 'financeLoan'), '')
assert.equal(s.cash, cash2 + 10000)
assert.equal(s.debt, debt2 + 10000)
assert.equal(s.finance.loans.length, 1)
assert.equal(s.finance.loans[0].rate, 0.01)

// 城投债到期本金进入还本付息，且债券明细移除。
s = start(27)
s.debt += 15000
s.finance.bonds = [{ amount: 15000, rate: 0.012, q: 0, due: 1 }]
s.q = 1
const service = financeDebt(s)
assert(service.principal >= 15000)
assert.equal(s.finance.bonds.length, 0)
assert(service.ledger.some(([name]) => name.includes('城投债')))

// 招商考察、签约与投产；投产增加税收和人均收入。
s = start(28)
const lead = s.finance.leads[0]
assert.equal(lead.investigated, false)
assert.equal(act(s, 'investigateLead', 0), '')
assert.equal(lead.investigated, true)
const sign = act(s, 'signLead', 0, 0)
assert.equal(sign, '')
assert(!s.finance.leads.includes(lead))
s = start(29)
const tax = s.tax, income = s.income
s.finance.investments = [
  { name: '测试项目', town: 0, invest: 10000, tax: 800, income: 200, pollution: 2, taxFactor: 0.8, left: 1 },
]
financeAdvance(s)
assert.equal(s.finance.investments.length, 0)
assert.equal(s.finance.landed.length, 1)
assert.equal(s.tax, tax + 640)
assert.equal(s.income, income + 200)

// 旧存档没有 finance 字段时自动补齐。
s = start(30)
delete s.finance
const migrated = restore(s)
assert.equal(migrated.finance.taxRate, 10)
assert(Array.isArray(migrated.finance.leads))
console.log('Tax, bonds, loans, investment leads and fiscal ledger checks passed')
`,
  { assert, structuredClone, console },
)
