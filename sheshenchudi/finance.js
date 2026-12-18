// 县域财政系统：税率、银行融资、城投债、项目贷款与招商引资。
const FINANCE_OPS = ['tax', 'financeBond', 'financeLoan', 'investigateLead', 'signLead', 'declineLead']
const financeRating = (s) => {
  const r = ratio(s)
  return r < 85 ? 'AA' : r < 100 ? 'AA-' : r < 115 ? 'A+' : 'A'
}
const FINANCE_NAMES = [
  '江州精工新能源',
  '溪桥冷链物流',
  '禾丰食品加工',
  '云山文旅发展',
  '东岭纺织科技',
  '南屿水产加工',
  '青石绿色建材',
  '柳溪农业科技',
  '河湾智能装备',
  '城关商贸配送',
]
const FINANCE_TOWNS = [1, 3, 0, 5, 4, 7, 2, 6, 1, 0]
const FINANCE_SECTORS = ['新能源配套', '冷链物流', '食品加工', '文旅康养', '纺织服装', '水产加工', '绿色建材', '农业科技', '智能制造', '商贸配送']

function initFinance(s) {
  const f = (s.finance ??= {})
  if (!Number.isFinite(f.taxRate)) f.taxRate = 10
  if (typeof f.taxChanged !== 'boolean') f.taxChanged = false
  if (!Array.isArray(f.bonds)) f.bonds = []
  if (!Array.isArray(f.loans)) f.loans = []
  if (!Array.isArray(f.leads)) f.leads = []
  if (!Array.isArray(f.investments)) f.investments = []
  if (!Array.isArray(f.landed)) f.landed = []
  if (!Number.isInteger(f.leadSerial)) f.leadSerial = 0
  return s
}
function makeLead(s) {
  const f = s.finance,
    k = f.leadSerial++,
    r = dice((s.seed ^ Math.imul(k + 1, 0x9e3779b1) ^ Math.imul(s.q + 2, 0x85ebca6b)) >>> 0)
  const name = FINANCE_NAMES[k % FINANCE_NAMES.length] + (k >= FINANCE_NAMES.length ? '二期' : '')
  return {
    id: k,
    name,
    town: FINANCE_TOWNS[k % FINANCE_TOWNS.length],
    sector: FINANCE_SECTORS[k % FINANCE_SECTORS.length],
    invest: 5000 + Math.floor(r() * 15000),
    jobs: 80 + Math.floor(r() * 320),
    tax: 400 + Math.floor(r() * 2200),
    income: 100 + Math.floor(r() * 500),
    pollution: Math.floor(r() * 7),
    subsidy: 300 + Math.floor(r() * 900),
    infra: 800 + Math.floor(r() * 1700),
    quality: 50 + Math.floor(r() * 46),
    investigated: false,
  }
}
function prepareFinance(s) {
  const f = s.finance
  f.taxChanged = false
  const count = s.q === 0 ? 2 : 1
  for (let i = 0; i < count && f.leads.length < 3; i++) f.leads.push(makeLead(s))
}
function leadChance(s, lead, term) {
  const rate = s.finance.taxRate
  let chance = 42 + (lead.quality - 50) * 0.35 + (lead.investigated ? 10 : 0)
  chance += rate <= 10 ? (10 - rate) * 2 : -(rate - 10) * 2.5
  chance += term === 1 ? 10 : term === 2 ? 12 : 0
  chance -= lead.pollution * 1.5
  return clamp(Math.round(chance), 8, 92)
}

// 每季债务本息拆分：一般债务、项目贷款、城投债分别列账。
function financeDebt(s) {
  const f = s.finance,
    bonds = f.bonds,
    loans = f.loans,
    newDebt = sum(bonds.map((b) => b.amount)) + sum(loans.map((b) => b.amount)),
    baseDebt = Math.max(0, s.debt - newDebt),
    legacyDue = s.loans.filter((q) => q <= s.q).length * 15000
  s.loans = s.loans.filter((q) => q > s.q)
  const basePrincipal = Math.min(baseDebt, 4000 + legacyDue),
    baseInterest = Math.ceil(baseDebt * 0.008)
  const dueBonds = bonds.filter((b) => b.due <= s.q),
    dueLoans = loans.filter((b) => b.due <= s.q),
    bondPrincipal = sum(dueBonds.map((b) => b.amount)),
    loanPrincipal = sum(dueLoans.map((b) => b.amount)),
    bondInterest = Math.ceil(sum(bonds.map((b) => b.amount * b.rate))),
    loanInterest = Math.ceil(sum(loans.map((b) => b.amount * b.rate)))
  f.bonds = bonds.filter((b) => b.due > s.q)
  f.loans = loans.filter((b) => b.due > s.q)
  return {
    principal: basePrincipal + bondPrincipal + loanPrincipal,
    interest: baseInterest + bondInterest + loanInterest,
    ledger: [
      ['一般债务还本付息', -(basePrincipal + baseInterest)],
      ['项目贷款还本付息', -(loanPrincipal + loanInterest)],
      ['城投债还本付息', -(bondPrincipal + bondInterest)],
    ],
  }
}
function financeAdvance(s) {
  const f = s.finance,
    done = [],
    remaining = []
  for (const inv of f.investments) {
    inv.left--
    if (inv.left <= 0) {
      const tax = Math.round(inv.tax * (inv.taxFactor || 1))
      change(s, '招商投产 · ' + inv.name + '（' + atlas[inv.town][0] + '）', {
        tax,
        income: inv.income,
        eco: -inv.pollution,
        heart: 1,
        trust: 1,
        co: 1,
      })
      s.gdp = +(s.gdp + inv.invest / 10000).toFixed(2)
      inv.finalTax = tax
      inv.done = s.q
      done.push(inv)
    } else remaining.push(inv)
  }
  f.investments = remaining
  if (done.length) f.landed.push(...done)
}
function financeSpend(s, ap, orders, cost, reason, d, after) {
  const err = permit(s, ap, orders, cost)
  if (err) return err
  s.ap -= ap
  s.orders -= orders
  change(s, reason, d || {})
  if (after) after()
  return ''
}
function financeAct(s, op, i, j) {
  if (s.end) return '任期已结束'
  const f = s.finance
  if (op === 'tax') {
    if (f.taxChanged) return '本季已调整过税率'
    const step = Number(i)
    if (![-1, 1].includes(step)) return '无效调整'
    const next = clamp(f.taxRate + step, 6, 18)
    if (next === f.taxRate) return '税率已到边界'
    const old = f.taxRate,
      tax = Math.round(s.tax * next / old)
    f.taxRate = next
    f.taxChanged = true
    return financeSpend(s, 0, 0, 0, '调整综合税率至 ' + next + '%', { tax: tax - s.tax }, () => {})
  }
  if (op === 'financeBond') {
    if (s.financed) return '本季已办理融资'
    if (f.bonds.length >= 3) return '城投债最多发行三笔'
    if (ratio(s) >= 115) return '债务率超过 115%，暂不宜再发城投债'
    return financeSpend(s, 1, 0, 0, '发行城投债 · 1.5 亿', { cash: 15000, debt: 15000, trust: -1 }, () => {
      f.bonds.push({ amount: 15000, rate: 0.012, q: s.q, due: s.q + 12 })
      s.financed = true
    })
  }
  if (op === 'financeLoan') {
    if (s.financed) return '本季已办理融资'
    if (f.loans.length >= 2) return '项目贷款最多两笔'
    if (ratio(s) >= 110) return '债务率超过 110%，暂不宜新增项目贷款'
    return financeSpend(s, 1, 0, 0, '项目贷款 · 1 亿', { cash: 10000, debt: 10000, trust: -1 }, () => {
      f.loans.push({ amount: 10000, rate: 0.01, q: s.q, due: s.q + 8 })
      s.financed = true
    })
  }
  if (op === 'investigateLead') {
    const lead = f.leads[i]
    if (!lead) return '招商线索不存在'
    if (lead.investigated) return '该线索已完成考察'
    return financeSpend(s, 0, 1, 0, '招商考察 · ' + lead.name, {}, () => {
      lead.investigated = true
    })
  }
  if (op === 'signLead') {
    const lead = f.leads[i]
    if (!lead) return '招商线索不存在'
    const term = Number(j)
    if (![0, 1, 2].includes(term)) return '无效方案'
    const cost = term === 2 ? lead.infra : 0,
      chance = leadChance(s, lead, term),
      success = randomAt(s, 1700 + i + term * 17) * 100 < chance
    return financeSpend(
      s,
      1,
      0,
      success ? cost : 0,
      '招商签约 · ' + lead.name + (success ? '' : ' · 未谈成'),
      success ? { trust: 1, co: 1 } : { trust: -1, co: -1 },
      () => {
        if (success)
          f.investments.push({
            name: lead.name,
            town: lead.town,
            sector: lead.sector,
            invest: lead.invest,
            jobs: lead.jobs,
            tax: lead.tax,
            income: lead.income,
            pollution: lead.pollution,
            taxFactor: term === 1 ? 0.8 : 1,
            left: 2 + Math.floor(randomAt(s, 1800 + i) * 3),
          })
        f.leads.splice(i, 1)
      },
    )
  }
  if (op === 'declineLead') {
    if (!f.leads[i]) return '招商线索不存在'
    f.leads.splice(i, 1)
    return ''
  }
  return '本季无法办理，请检查条件'
}
