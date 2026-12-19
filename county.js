const sum = (xs) => xs.reduce((a, b) => a + b, 0)
const copy = (x) => JSON.parse(JSON.stringify(x))
const randomAt = (s, k) =>
  dice((s.seed ^ Math.imul(s.q + 5, 0x9e3779b9) ^ Math.imul(k + 9, 0x85ebca6b)) >>> 0)()
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i))
const ratio = (s) => Math.round((100 * s.debt) / (s.tax + 254000))
const population = (s) => sum(s.towns.map((t) => t.pop))
const effectText = (d) =>
  Object.entries(d)
    .filter(([, v]) => v)
    .map(
      ([k, v]) =>
        indicators[k] +
        signed(v) +
        (['cash', 'tax', 'debt'].includes(k) ? '万' : k === 'income' ? '元' : ''),
    )
    .join(' · ') || '无直接变化'
const scoreGoals = (s) =>
  [
    ['一般预算收入', s.tax, 223200, '万'],
    ['居民人均收入', s.income, 43700, '元'],
    ['民心', s.heart, 78, ''],
    ['生态', s.eco, 80, ''],
    ['债务率', ratio(s), 100, '%'],
    ['廉政', s.clean, 60, ''],
  ].map(([label, v, target, u], i) => ({
    label,
    v,
    target,
    u,
    ok: i === 4 ? v <= target : v >= target,
  }))
const targets = (s) => scoreGoals(s).filter((g) => g.ok).length
function start(seed, diff = 1, name = '林知行') {
  const r = dice(seed),
    rnd = (n) => Math.floor(r() * n)
  const core = {
    levels: {},
    grid: newGrid(seed),
    city: newCity(),
    q: 0,
    pop: 8260,
    h: 68,
    e: 76,
    cash: 268,
    debt: 0,
    term: 1,
    pol: policies.map(() => false),
    tax: [8, 10],
    built: builds.map(() => 0),
    construction: -1,
    notes: [],
    end: '',
  }
  const s = {
    version: 5,
    seed,
    diff,
    name,
    q: 0,
    core,
    heart: 68,
    eco: 76,
    safe: 72,
    clean: 80,
    trust: 55,
    co: 62,
    stress: 20,
    income: 38000,
    tax: 186000,
    gdp: 286,
    cash: [62000, 45000, 36500][diff],
    debt: [375000, 420000, 466000][diff],
    towns: atlas.map(([, pop], i) => ({
      pop,
      risk: 10 + rnd(11),
      mood: 64 + rnd(10),
      skill: 66 + rnd(17),
      self: 84 - i * 7,
      debt: 5600 - i * 490,
      petitions: 1 + rnd(6),
      visits: 0,
    })),
    units: bureaus.map(([, head], i) => ({
      head,
      risk: 10 + rnd(11),
      skill: 64 + rnd(21),
      budget: 800 + rnd(1200),
      staff: 21 + rnd(63),
      suspended: false,
    })),
    families: households.map((x, i) => ({
      town: i % 8,
      people: i ? 2 + rnd(4) : 1,
      income: 26000 + rnd(24000),
      mood: 62 + rnd(15),
      memory: [],
    })),
    firms: range(40, (i) => ({
      town: i % 8,
      staff: 12 + rnd(110),
      capacity: 70 + rnd(160),
      profit: 12,
      tax: 3,
      pollution: i % 5 === 1 ? 6 : 1,
    })),
    bonus: services.map(() => 0),
    policies: [],
    projects: [],
    queue: [],
    logs: [],
    years: [],
    annual: [],
    end: '',
    win: false,
    inspection: null,
    contact: -1,
    loans: [],
    deck: [],
  }
  // 第一季固定，续篇单独入队，其余只洗牌一次。
  s.deck = range(dossier.length, (i) => i).filter((i) => i >= 3 && ![32, 33, 34].includes(i))
  for (let i = s.deck.length - 1; i; i--) {
    let j = rnd(i + 1)
    ;[s.deck[i], s.deck[j]] = [s.deck[j], s.deck[i]]
  }
  initSociety(s)
  initLocal(s)
  initFinance(s)
  openQuarter(s)
  return s
}
const issueSeason = { 5: 2, 7: 1, 12: 0, 15: 0, 22: 3, 38: 1, 39: 3, 52: 1, 54: 1, 56: 0, 58: 3 }
function openQuarter(s) {
  Object.assign(s, {
    ap: ACTIONS,
    orders: ORDERS,
    opening: s.cash,
    entries: [],
    meeting: null,
    consulted: false,
    audited: false,
    financed: false,
    hearing: false,
    briefed: false,
    worked: [],
    zoned: false,
    polChanged: false,
  })
  s.core.q = s.q
  s.core.grid.placed = 0
  s.core.construction = -1
  s.core.notes = []
  const cards = s.q ? s.queue.splice(0, 3) : [0, 1, 2].map((id) => ({ id }))
  while (cards.length < 3) {
    // 第一件优先响应当前风险。其他来报沿用洗牌顺序，避开明显不合时令的场景。
    const units =
      s.cash < 16000 || ratio(s) > 105
        ? [0]
        : s.safe < 50
          ? [11, 10]
          : s.eco < 65
            ? [7]
            : [
                [4, 2],
                [10, 11],
                [4, 5],
                [0, 3],
              ][s.q % 4]
    const timely = (id) => issueSeason[id] === undefined || issueSeason[id] === s.q % 4
    let pos = cards.length
      ? -1
      : s.deck.findIndex((id) => timely(id) && units.includes(dossier[id].unit))
    if (pos < 0) pos = s.deck.findIndex(timely)
    const [id] = s.deck.splice(Math.max(pos, 0), 1)
    cards.push({ id })
  }
  s.cards = cards
  prepareSociety(s)
  openLocal(s)
  prepareFinance(s)
}
function change(s, reason, d = {}) {
  const actual = {}
  for (const [key, v] of Object.entries(d)) {
    const old = s[key]
    s[key] = ['cash', 'debt', 'tax', 'income'].includes(key) ? Math.max(0, old + v) : clamp(old + v)
    if (s[key] !== old) actual[key] = s[key] - old
  }
  s.entries.push({ reason, d: actual })
}
function effectiveBuilt(a) {
  const built = a.built.slice()
  for (const [cell, level] of Object.entries(a.levels)) built[a.grid.site[cell]] += level - 1
  return built
}
function prospects(s) {
  return services.map((label, i) => {
    const j = [2, 3, 3, 10, 9, 8, 11, 2][i],
      b = s.units[j],
      facility = [6, 5, 24, 15, 17, 18, 21, 25][i]
    const cap =
      [93, 97, 88, 101, 94, 98, 92, 96][i] +
      s.bonus[i] +
      effectiveBuilt(s.core)[facility] * 6 +
      Math.round((b.skill - 73) / 4) +
      (b.suspended ? -8 : 0)
    const need =
      Math.round(population(s) / 2980) +
      ((s.q % 4 === 1 && i === 3) || (s.q % 4 === 3 && i === 1) ? 6 : 0)
    return { label, cap, need, gap: Math.max(0, need - cap), served: Math.min(cap, need) }
  })
}
const annualDue = (s) => !s.end && s.q % 4 === 0 && s.annual.length === s.q / 4
function ballot(s, pick) {
  const votes = schemes.map((p, i) => ({
    i,
    v:
      28 +
      Math.floor(randomAt(s, 100 + i) * 14) +
      (pick === i ? 11 : 0) +
      (p[6] >= 0 ? prospects(s)[p[6]].gap : 0) +
      (s.consulted && i === 8 ? 7 : 0),
  }))
  return votes.sort((a, b) => b.v - a.v)
}
function opinions(s) {
  const p = agenda(s.meeting)
  return members.map(([name, role, focus, key, min], i) => {
    const gap = key === 'cash' ? (s.cash - p[3] - min) / 1000 : s[key] - min
    const value = gap + (s.briefed ? 9 : 0) + (s.consulted ? 5 : 0) - (p[1] === 1 && i === 5 ? 6 : 0)
    return { name, role, focus, view: value >= 0 ? '赞成' : value >= -6 ? '保留' : '反对' }
  })
}
function reviewProblem(s) {
  const cost = agenda(s.meeting)[3]
  return s.cash < cost + 8000
    ? '需留足 8000 万元周转金'
    : ratio(s) > 115 && cost > 8000
      ? '债务率超过 115%，请压减投资'
      : cost > 9000 && !s.consulted
        ? '投资超过 9000 万元，需补充政协调研意见'
        : ''
}
function assignment(s, c) {
  const e = dossier[c.id],
    u = s.units[e.unit],
    t = s.towns[e.town]
  return clamp(
    Math.round(0.45 * u.skill + 0.25 * t.skill + 0.3 * s.co) +
      (s.contact === e.town ? 8 : 0) -
      (u.suspended ? 35 : 0),
    25,
    96,
  )
}
const permit = (s, ap, orders, cost = 0) =>
  s.end
    ? '本届任期已结束'
    : s.ap < ap
      ? '行动点不足'
      : s.orders < orders
        ? '本季交办已用完'
        : cost > s.cash
          ? '库款不足'
          : ''
function act(s, op, i, j) {
  if (op === 'promotion') return completeInspection(s)
  if (s.end) return '任期已结束'
  if (op === 'respond' || op === 'direction') return localAction(s, op, i, j)
  if (FINANCE_OPS.includes(op)) return financeAct(s, op, i, j)
  if (SOCIETY_OPS.includes(op)) return societyAct(s, op, i, j)
  const m = s.meeting,
    t = s.towns[i],
    u = s.units[i],
    c = s.cards[i]
  function doIt(ap, orders, reason, d = {}, after = () => {}) {
    const err = permit(s, ap, orders, -(d.cash || 0))
    if (err) return err
    s.ap -= ap
    s.orders -= orders
    change(s, reason, d)
    after()
    return ''
  }
  if (op === 'annual' && annualDue(s) && schemes[i]) {
    const votes = ballot(s, i),
      winner = votes[0].i,
      p = schemes[winner],
      cost = Math.round(p[3] * 0.4)
    return doIt(0, 0, '县两会票决 · ' + p[0] + '一期', { cash: -cost, co: 2 }, () => {
      s.annual.push({ q: s.q, winner, pick: i, votes })
      s.projects.push({ id: winner, left: 2, q: s.q, annual: true })
    })
  }
  if ((op === 'answer' || op === 'assign') && c && !c.done) {
    const e = dossier[c.id],
      delegated = op === 'assign',
      option = e.options[delegated ? 1 : j]
    if (!option) return '无效方案'
    const [label, d] = option
    return doIt(
      +!delegated,
      +delegated,
      e.title + ' · ' + (delegated ? '交办' : '') + label,
      delegated ? { cash: d.cash || 0 } : d,
      () => {
        c.done = label
        c.delegated = delegated
        c.chance = assignment(s, c)
        if (!delegated) remember(s, c, label, d)
      },
    )
  }
  if (op === 'visit' && t && !s.worked.includes('v' + i))
    return doIt(1, 0, '下访' + atlas[i][0], { heart: 2, stress: 3 }, () => {
      t.visits++
      t.mood = clamp(t.mood + 4)
      t.petitions = Math.max(0, t.petitions - 2)
      s.contact = i
      s.worked.push('v' + i)
    })
  if (op === 'town' && t && !s.worked.includes('t' + i))
    return doIt(0, 1, atlas[i][0] + ' · ' + atlas[i][4] + '专项协调', { cash: -650, co: 1 }, () => {
      const b = s.units[atlas[i][7]],
        good = randomAt(s, i + 200) < (t.skill + b.skill + s.co) / 300
      t.risk = clamp(t.risk - (good ? 10 : 2))
      t.mood = clamp(t.mood + (good ? 4 : 0))
      s.worked.push('t' + i)
      change(
        s,
        atlas[i][0] + (good ? '与主管部门联合办理' : '仅完成初查'),
        good ? { heart: 1, safe: 2 } : {},
      )
    })
  if (op === 'fund' && u && !s.worked.includes('f' + i))
    return doIt(0, 1, bureaus[i][0] + '增拨业务费', { cash: -800 }, () => {
      u.team.forEach((m) => (m.skill = clamp(m.skill + 5)))
      refreshTeamSkill(s, 'unit', i)
      u.budget += 80
      u.risk = clamp(u.risk + 3)
      s.worked.push('f' + i)
    })
  if (op === 'audit' && u && !s.audited)
    return doIt(
      1,
      0,
      '专项审计 · ' + bureaus[i][0],
      { cash: -360, clean: u.suspended ? 6 : 3, co: -1 },
      () => {
        s.audited = true
        u.risk = clamp(u.risk - 40)
        if (u.suspended) {
          u.suspended = false
          u.head = '代理负责人'
          u.team[0] = { ...u.team[0], name: u.head, skill: 60, inspected: true }
          refreshTeamSkill(s, 'unit', i)
        }
      },
    )
  if (op === 'consult' && !s.consulted)
    return doIt(
      0,
      1,
      '郑怀远召集委员走访，补充群众意见',
      { co: 2, heart: 1 },
      () => (s.consulted = true),
    )
  if (op === 'hearing' && !s.hearing)
    return doIt(1, 0, '向县人大报告预算执行情况', { clean: 2, trust: 2 }, () => (s.hearing = true))
  if (op === 'nominate' && !m && u && !u.suspended && [0, 1].includes(j)) {
    const c = candidate(i, j)
    if (c.head === u.head) return '该人选已在任'
    return doIt(
      0,
      1,
      '组织部考察 · ' + bureaus[i][0] + ' · ' + c.head,
      {},
      () => (s.meeting = { unit: i, pick: j, stage: 1 }),
    )
  }
  if (op === 'appoint' && m?.unit !== undefined && m.stage === 2) {
    const b = s.units[m.unit],
      c = candidate(m.unit, m.pick)
    if (b.suspended) return '案件尚未结案'
    return doIt(0, 0, '县长提请人大任命 · ' + agenda(m)[0], { co: m.pick ? 0 : 3 }, () => {
      b.budget += c.extra - (b.extra || 0)
      b.extra = c.extra
      b.head = c.head
      b.team[0] = { ...b.team[0], name: c.head, skill: c.skill, tenure: 0, inspected: true }
      refreshTeamSkill(s, 'unit', m.unit)
      m.stage = 4
    })
  }
  if (op === 'file' && !m && schemes[i] && !s.projects.some((p) => p.id === i && !p.annual))
    return doIt(0, 0, '政府常务会提出 · ' + schemes[i][0], {}, () => (s.meeting = { id: i, stage: 1 }))
  if (op === 'brief' && m?.stage === 1 && !s.briefed)
    return doIt(0, 1, '韩梅协调分歧', { co: 2 }, () => (s.briefed = true))
  if (op === 'vote' && m?.stage === 1) {
    const votes = opinions(s),
      yes = votes.filter((v) => v.view === '赞成').length,
      pass = yes >= 4 && votes.filter((v) => v.view === '反对').length < 3
    return doIt(
      1,
      0,
      '常委会 · ' + agenda(m)[0] + '，含书记共 ' + (yes + 1) + ' 票赞成，' + (pass ? '通过' : '暂缓'),
      { co: pass ? 2 : -2 },
      () => {
        m.stage = pass ? 2 : -1
        m.votes = votes
      },
    )
  }
  if (op === 'review' && m?.stage === 2 && m.unit === undefined) {
    const problem = reviewProblem(s)
    if (problem) return problem
    return doIt(0, 0, '人大审议通过 · ' + agenda(m)[0], { clean: 1 }, () => (m.stage = 3))
  }
  if (op === 'launch' && m?.stage === 3) {
    if (reviewProblem(s)) return reviewProblem(s)
    const p = schemes[m.id]
    return doIt(1, 0, '政府组织实施 · ' + p[0], { cash: -p[3] }, () => {
      s.projects.push({ id: m.id, left: p[4], q: s.q })
      s.units[p[2]].risk += 6
      m.stage = 4
    })
  }
  if (op === 'policy' && measures[i] && !s.polChanged) {
    const on = s.policies.includes(i)
    if (!on && s.policies.length === 3) return '最多同时执行三项政策'
    if (!on && s.cash < measures[i][1]) return '库款不足'
    return doIt(0, 1, (on ? '停用' : '推行') + measures[i][0], {}, () => {
      s.polChanged = true
      s.policies = on ? s.policies.filter((x) => x !== i) : [...s.policies, i]
    })
  }
  if (op === 'rest' && !s.worked.includes('rest'))
    return doIt(1, 0, '留出时间陪伴家人', { stress: -18 }, () => s.worked.push('rest'))
  if (op === 'borrow' && !s.financed && ratio(s) < 120 && s.loans.length < 3)
    return doIt(1, 0, '新增周转债 · 四季到期', { cash: 15000, debt: 15000, trust: -2 }, () => {
      s.financed = true
      s.loans.push(s.q + 4)
    })
  if (op === 'repay' && !s.financed && s.debt >= 15000 + s.loans.length * 15000)
    return doIt(
      1,
      0,
      '提前偿还存量债务',
      { cash: -15000, debt: -15000, trust: 2 },
      () => (s.financed = true),
    )
  const a = s.core
  if (op === 'zone') {
    const q = quotePlan({ ...a, cash: s.cash }, i)
    if (q.error) return q.error
    const extra = a.grid.placed + q.count > 4 && !s.zoned
    return doIt(0, +extra, '核心区调整 ' + q.count + ' 格', { cash: -q.cost }, () => {
      a.grid.use = q.use
      a.grid.placed += q.count
      if (extra) s.zoned = true
    })
  }
  if (
    op === 'upgrade' &&
    Number.isInteger(i) &&
    builds[a.grid.site[i]] &&
    a.construction < 0 &&
    (a.levels[i] || 1) < 3
  ) {
    const id = a.grid.site[i],
      b = builds[id],
      level = (a.levels[i] || 1) + 1
    return doIt(
      1,
      0,
      address(i) + ' ' + b[1] + '升至 ' + level + ' 级',
      { cash: -Math.ceil(b[2] * 0.7) },
      () => {
        a.levels[i] = level
        a.construction = id
      },
    )
  }
  if (op === 'build' && builds[i]) {
    const b = builds[i],
      err = canBuild({ ...a, cash: s.cash }, i) || siteIssue(a.grid, i, j)
    if (err) return err
    return doIt(
      1,
      0,
      address(j) + ' 建设' + b[1],
      { cash: -b[2], heart: Math.round(b[6] / 4), eco: Math.round(b[7] / 4) },
      () => {
        a.grid.site[j] = i
        a.construction = i
        a.built[i]++
      },
    )
  }
  return '本季无法办理，请检查议程、次数或前置条件'
}
function remember(s, c, label, d) {
  const e = dossier[c.id],
    t = s.towns[e.town]
  const delta = d.heart ?? (d === e.miss ? -2 : 1)
  t.mood = clamp(t.mood + delta)
  t.petitions = Math.max(0, t.petitions + (delta < 0 ? 2 : -1))
  t.risk = clamp(t.risk + (d === e.miss ? 5 : -2))
  for (const f of s.families)
    if (f.town === e.town) {
      f.memory.push(dates(s.q) + ' · ' + e.title + ' · ' + label)
      f.mood = clamp(f.mood + delta)
    }
  if (e.next !== undefined) {
    const prior = label === e.options[0][0] ? 1 : label === e.options[1][0] ? 0 : -1
    s.queue.push({ id: e.next, origin: e.title + ' · ' + label, prior })
  }
}
function consequence(c) {
  const effects = {
    32: [
      ['桥面进水，临时绕行', { safe: -3, heart: -1 }],
      ['限行分流，桥墩撑住了', { safe: 1 }],
      ['大修后的老桥通过汛期复检', { safe: 3, trust: 1 }],
    ],
    33: [
      ['投资方转往邻县', { tax: -500 }],
      ['试产带来订单，也收到排水投诉', { tax: 1600, eco: -2 }],
      ['环评和招工摸底通过复核', { eco: 1, income: 160 }],
    ],
    34: [
      ['周伯再次来信催问', { heart: -2 }],
      ['邻居轮流上门，发现新的独居户', { co: 1 }],
      ['食堂有了常客，居民主动帮厨', { heart: 2 }],
    ],
  }
  const [text, d] = effects[c.id][c.prior + 1]
  return { text, d }
}
function economy(s) {
  const a = s.core,
    built = effectiveBuilt(a),
    f = report({ ...a, built }).flow
  const gap = sum(prospects(s).map((x) => x.gap))
  let production = 0,
    workers = 0,
    taxes = 0
  s.firms.forEach((b, i) => {
    const local = s.towns[b.town],
      orders = Math.round(b.capacity * (0.64 + randomAt(s, 300 + i) * 0.5))
    const output = Math.round(
      Math.min(b.capacity, orders, b.staff * 4, b.capacity * f.cover[0], b.capacity * f.cover[2]) *
        (0.76 + local.skill * 0.003),
    )
    b.tax = Math.round(output * 0.008 * s.finance.taxRate)
    b.profit = Math.round(output * 0.45 - b.staff * 0.45 - b.tax - 6)
    b.staff = clamp(b.staff + (b.profit < 0 ? -2 : b.profit > 10 ? 1 : 0), 5, 180)
    production += output
    workers += b.staff
    taxes += b.tax
  })
  const oldStock = a.city.stock
  postCity(a, { flow: f })
  a.grid.site.forEach((j, i) => {
    if (j === 22 && a.grid.ore[i] > 0) a.grid.ore[i]--
  })
  a.pop = clamp(
    a.pop + Math.round(f.growth / 10),
    5000,
    9100 + f.grid.homes + sum(built.map((n, i) => n * builds[i][5])),
  )
  a.h = s.heart
  a.e = s.eco
  const debtService = financeDebt(s),
    principal = debtService.principal
  const income = Math.round(s.tax / 4)
  const costs = sum(s.units.map((b) => b.budget))
  const ledger = [
    ['一般预算收入', income],
    ['转移支付与基金', [64300, 63500, 62500][s.diff]],
    ['保工资与运转', -36100],
    ['基本民生', -44300],
    ['部门预算', -costs],
    ...debtService.ledger,
    [
      '核心区运营',
      f.trade -
        f.grid.fireCost -
        f.leakage +
        sum(built.map((n, i) => n * builds[i][3])) -
        sum(Object.values(a.levels).map((n) => 2 * (n - 1))),
    ],
  ]
  const net = sum(ledger.map((x) => x[1])),
    arrears = Math.max(0, -net - s.cash)
  change(s, '财政收支（含本息）', { cash: net, debt: -principal })
  if (arrears) ledger.push(['支付缺口', arrears])
  const activity = Math.round((production - 3250) * 0.15 + taxes + f.trade)
  const growth = Math.round(135 + workers * 0.063 - gap * 1.25 + f.grid.jobs * 0.03)
  change(s, '企业经营与就业', { tax: activity, income: growth })
  s.gdp = +(s.gdp * (1 + activity / 132000)).toFixed(2)
  const mood = clamp(
    Math.round(
      (growth - 240) / 140 +
        (s.eco - 80) / 40 +
        (s.clean - 80) / 55 +
        (s.co - 66) / 55 +
        (24 - gap) / 18 +
        f.grid.mood * 0.3 -
        (s.heart - 60) / 10,
    ),
    -5,
    1,
  )
  change(s, '公共服务缺口 ' + gap + ' · 就业与生活环境', {
    heart: mood,
    eco: -1 - (s.q % 2) - (s.eco > 88 ? 1 : 0) + f.grid.eco - Math.floor(f.waste / 20),
    safe: s.q % 4 === 1 ? -6 : -3,
    clean: s.q % 2 ? -2 : -1,
    co: s.co > 75 ? -3 : -1,
  })
  s.migration = societyMigrate(s, growth)
  for (const h of s.families) {
    h.income += growth
    h.mood = clamp(h.mood + Math.sign(s.towns[h.town].mood - h.mood))
  }
  return {
    ledger,
    arrears,
    stock: {
      before: oldStock,
      production: f.production,
      food: f.food,
      imports: f.imports,
      sold: f.sold,
      exported: f.exportQty,
      after: f.stock,
      waste: f.waste,
    },
  }
}
function advance(s) {
  if (s.end) return
  const missing = annualDue(s)
  if (missing) {
    change(s, '春季未提交预算，执行临时方案', { co: -5, trust: -4 })
    s.annual.push({ q: s.q, winner: -1 })
  }
  for (const [i, c] of s.cards.entries()) {
    const e = dossier[c.id]
    if (!c.done) {
      change(s, e.title + ' · 逾期', e.miss)
      remember(s, c, '逾期', e.miss)
    } else if (c.delegated) {
      const success = randomAt(s, 500 + i) * 100 < c.chance
      const { cash, ...d } = e.options[1][1]
      const result = success ? d : { co: -2, heart: -1 }
      change(s, e.title + (success ? ' · 办结' : ' · 交办延误'), result)
      remember(s, c, success ? c.done : '交办延误', result)
    }
    if (c.prior !== undefined) {
      const follow = consequence(c)
      change(s, follow.text, follow.d)
    }
  }
  if (!s.consulted && s.q % 2) change(s, '政协提案积压', { co: -2 })
  if (s.meeting && [1, 2, 3].includes(s.meeting.stage))
    change(s, '议题未走完程序，下季需重新申报', { trust: -1 })
  for (const i of s.policies) {
    const [name, cost, d] = measures[i]
    if (s.cash < cost) change(s, name + '资金不足，暂停', { trust: -1 })
    else change(s, name, { cash: -cost, ...d })
  }
  for (const p of s.projects)
    if (p.left) {
      const [label, t, u, , , , service] = schemes[p.id]
      const delay =
        (s.co + s.units[u].skill + s.towns[t].skill < 165 || s.units[u].suspended) && !p.delayed
      if (delay) {
        p.delayed = true
        change(s, label + ' · 协调不足，顺延一季', { trust: -2 })
        continue
      }
      if (!--p.left) {
        const d = schemes[p.id][5]
        change(
          s,
          label + (p.annual ? '一期' : '') + ' · 验收',
          p.annual ? Object.fromEntries(Object.entries(d).map(([k, v]) => [k, Math.round(v / 2)])) : d,
        )
        if (service >= 0) s.bonus[service] += p.annual ? 4 : 9
        s.towns[t].mood = clamp(s.towns[t].mood + 5)
      }
    }
  const local = progressLocal(s)
  financeAdvance(s)
  const spending = s.entries.filter((e) => e.d.cash).map((e) => [e.reason, e.d.cash])
  const { ledger, arrears, stock } = economy(s)
  s.units.forEach((u, i) => {
    u.risk = clamp(
      u.risk +
        Math.floor(randomAt(s, 600 + i) * 6) +
        (s.clean < 55 ? 2 : 0) -
        Math.round((teamIntegrity(s, 'unit', i) - 70) / 8),
    )
    if (u.risk >= 75 || u.suspended) {
      change(s, bureaus[i][0] + (u.suspended ? '案件未结' : '负责人停职待查'), {
        clean: u.suspended ? -2 : -5,
      })
      u.suspended = true
    }
  })
  const riskCount = s.towns.filter((t) => t.risk >= 65).length
  change(s, '基层风险与履职压力', {
    safe: -riskCount,
    stress: (ACTIONS - s.ap) * 2 + s.orders - 8,
    trust: (s.co >= 70 ? 1 : 0) - (s.safe < 45 || ratio(s) > 110 ? 2 : 0) - (s.stress > 80 ? 2 : 0),
  })
  societyAdvance(s)
  const result =
    s.personal.risk >= 85
      ? '严重违纪违法，接受审查调查'
      : s.clean < 25
        ? '廉政危机'
        : arrears || s.cash < 5000
          ? '财政支付危机'
          : ratio(s) > 150
            ? '债务危机'
            : s.safe < 20
              ? '重大安全事故'
              : s.heart < 20
                ? '民心流失'
                : s.eco < 15
                  ? '生态危机'
                  : s.co < 12
                    ? '班子失序'
                    : ''
  const first = s.cards[0],
    e = dossier[first.id],
    family = s.families[e.town]
  const voices = [
    ['桥头那趟车没白等，赶上了早自习。', '今天又绕了一大圈，鞋底全是泥。'],
    ['厂里要是真招人，先给家里打个电话。', '活还没个准信，地里又该忙了。'],
    ['午饭到了，还能跟人聊两句。', '凉了再热，凑合一天就过去了。'],
  ]
  const words =
    voices[first.id] ||
    [
      ['这些小事有人管，我心里就踏实。', '再来一趟吧，我想带你看看那条巷子。'],
      ['这阵子大伙都在打听，什么时候能完工？', '我把要说的都写在那张纸上了。'],
      ['我女儿说，下回放假带孩子回来看看。', '我还得问问，名单上到底有没有我家。'],
      ['明年春天，这里应该能有点新样子。', '照片还留在手机里，等明年再比一比。'],
    ][s.q % 4]
  const journal =
    dates(s.q) +
    '，' +
    [
      '河堤的柳枝刚冒出一点绿',
      '雨声把会议室里的说话声盖住了',
      '稻谷晒满了进城的路',
      '办公室的窗上起了一层白雾',
    ][s.q % 4] +
    '。' +
    e.story +
    ' 这件事最后记在了案卷里，处理意见是“' +
    (first.done || '逾期未办') +
    '”。' +
    atlas[e.town][0] +
    '回访时，' +
    households[e.town].split(' ')[0] +
    '说：“' +
    words[
      first.done &&
      (!first.delegated || randomAt(s, 500) * 100 < first.chance) &&
      (first.id < 3 || family.mood >= 65)
        ? 0
        : 1
    ] +
    '”'
  s.logs.unshift({
    q: s.q,
    journal,
    local,
    movement: s.migration.total,
    entries: s.entries,
    ledger: [...spending, ...ledger],
    opening: s.opening,
    closing: s.cash,
    stock,
  })
  s.q++
  if (!(s.q % 4))
    s.years.push({
      q: s.q,
      goals: targets(s),
      trust: s.trust,
      co: s.co,
      heart: s.heart,
      grades: [...s.towns, ...s.units].map((o) => Math.round((o.skill + 100 - o.risk) / 2)),
    })
  s.end = result
  if (!result && s.q === 20) {
    s.win =
      targets(s) >= [3, 4, 5][s.diff] &&
      s.clean >= 60 &&
      s.safe >= 40 &&
      ratio(s) <= 120 &&
      s.trust >= [40, 50, 60][s.diff] &&
      s.personal.risk < 60
    if (s.win) {
      s.inspection = {
        stage: 'pending',
        q: s.q,
        goals: targets(s),
        trust: s.trust,
        clean: s.clean,
        heart: s.heart,
        safe: s.safe,
        ratio: ratio(s),
        co: s.co,
        personal: s.personal.risk,
        local: sum(s.local.totals),
        score: null,
        promoted: null,
        result: '',
      }
      s.end = '完成任期目标，待上级考察'
    } else {
      s.end =
        s.clean < 60 || s.personal.risk >= 60
          ? '廉政未达标'
          : '任期届满，调整岗位'
    }
  }
  if (!s.end) openQuarter(s)
}
function completeInspection(s) {
  if (!s.inspection || s.inspection.stage !== 'pending')
    return '当前没有待完成的上级考察'
  const promoted = s.trust >= 78 && targets(s) >= 5
  const score = Math.round(
    targets(s) * 12 +
      s.trust * 0.45 +
      s.clean * 0.2 +
      s.heart * 0.2 +
      s.co * 0.15 -
      Math.max(0, ratio(s) - 100) * 0.3 -
      s.personal.risk * 0.4 +
      Math.min(20, sum(s.local.totals) * 0.4),
  )
  s.inspection.stage = 'done'
  s.inspection.promoted = promoted
  s.inspection.score = score
  s.inspection.result = promoted ? '拟任市委常委、副市长' : '继续留任县委书记'
  s.end = promoted ? '履职出色，获任新职' : '通过考核，继续留任'
  return ''
}
function restore(raw) {
  if (!raw || typeof raw !== 'object' || /[<>]/.test(JSON.stringify(raw)))
    throw Error('存档包含异常内容')
  const old = raw.a
  let s = raw
  if (old?.grid && old.city && old.built && old.pol) {
    s = start(old.grid.seed)
    s.core = migrate(copy(old))
    s.core.end = ''
    s.core.q = 0
    s.core.grid.placed = 0
    s.core.construction = -1
    s.core.levels = {}
    s.towns[0].pop += old.pop - 8260
    s.heart = old.h
    s.eco = old.e
    s.clean = old.city.clean
    s.entries.push({ reason: '原镇域数据并入溪桥县核心区', d: {} })
  }
  const valid = (x, n) => Number.isInteger(x) && x >= 0 && x < n
  const list = (a, n) => Array.isArray(a) && a.length === n
  const g = s?.core?.grid
  if (
    s?.version !== 5 ||
    !valid(s.q, 21) ||
    !valid(s.diff, 3) ||
    !valid(s.ap, ACTIONS + 1) ||
    !valid(s.orders, ORDERS + 1) ||
    !valid(s.seed, 4294967296) ||
    !g ||
    !['land', 'use', 'site', 'ore'].every((k) => list(g[k], GN) && g[k].every(Number.isInteger)) ||
    !g.site.every(
      (i) => valid(i + 1, builds.length + 1) || [100, 101, 102, 103, 104, 110].includes(i),
    ) ||
    !list(s.core.built, builds.length) ||
    !list(s.cards, 3) ||
    !s.cards.every(
      (c) =>
        valid(c.id, dossier.length) &&
        (c.prior === undefined || ([32, 33, 34].includes(c.id) && [-1, 0, 1].includes(c.prior))),
    ) ||
    !list(s.towns, 8) ||
    !list(s.units, 12) ||
    !list(s.families, 20) ||
    !list(s.firms, 40) ||
    !Object.keys(indicators).every((k) => Number.isFinite(s[k]) && s[k] >= 0) ||
    typeof s.name !== 'string' ||
    !Array.isArray(s.logs) ||
    (!s.end && s.q === 20)
  )
    throw Error('存档格式或版本不兼容，请选择完整的溪桥县或 3.0 存档。')
  const nums = (xs, n) => list(xs, n) && xs.every(Number.isFinite)
  const records = (xs, keys) =>
    Array.isArray(xs) && xs.every((o) => keys.every((k) => Number.isFinite(o[k])))
  const a = s.core,
    m = s.meeting,
    city = a.city
  const ids = (xs) => Array.isArray(xs) && xs.every((i) => valid(i, dossier.length))
  const entries = (xs) =>
    Array.isArray(xs) &&
    xs.every(
      (e) =>
        typeof e.reason === 'string' &&
        e.d &&
        Object.entries(e.d).every(([k, v]) => Object.hasOwn(indicators, k) && Number.isFinite(v)),
    )
  if (
    !Number.isFinite(s.gdp) ||
    !Number.isFinite(s.opening) ||
    typeof s.end !== 'string' ||
    !Number.isFinite(a.construction) ||
    !nums(a.built, builds.length) ||
    !a.built.every((n, i) => valid(n, builds[i][8] + 1)) ||
    !g.land.every((n) => valid(n, 6)) ||
    !g.use.every((n) => valid(n, 4)) ||
    !valid(g.placed, 9) ||
    !city ||
    !nums(city.board, 4) ||
    !city.board.every((n) => [-1, 0, 1].includes(n)) ||
    !['tenure', 'risk', 'cases'].every((k) => nums(city[k], 4)) ||
    !['shift', 'retail', 'route', 'oversight'].every((k) => valid(city[k], 3)) ||
    !Number.isFinite(city.stock) ||
    !Array.isArray(city.history) ||
    !nums(a.tax, 2) ||
    !Array.isArray(a.pol) ||
    !valid(a.pop, 1000000) ||
    !a.levels ||
    !Object.entries(a.levels).every(([i, l]) => builds[g.site[i]] && [2, 3].includes(l)) ||
    !records(s.towns, ['pop', 'mood', 'risk', 'skill', 'petitions', 'self', 'debt']) ||
    !records(s.units, ['risk', 'skill', 'budget', 'staff']) ||
    !s.units.every((u) => typeof u.head === 'string' && u.budget >= 0) ||
    !records(s.firms, ['town', 'staff', 'capacity', 'profit']) ||
    !s.firms.every((b) => valid(b.town, 8)) ||
    !s.families.every((f) => Array.isArray(f.memory) && valid(f.town, 8)) ||
    !ids(s.deck) ||
    s.deck.length + s.queue.length < (20 - s.q - 1) * 3 ||
    new Set(s.deck).size !== s.deck.length ||
    !Array.isArray(s.queue) ||
    !s.queue.every((c) => [32, 33, 34].includes(c.id) && [-1, 0, 1].includes(c.prior)) ||
    !Array.isArray(s.projects) ||
    !s.projects.every((p) => valid(p.id, schemes.length) && valid(p.left, 4)) ||
    !Array.isArray(s.policies) ||
    !s.policies.every((i) => valid(i, measures.length)) ||
    !nums(s.bonus, 8) ||
    !Array.isArray(s.worked) ||
    !Array.isArray(s.loans) ||
    !entries(s.entries) ||
    !Array.isArray(s.years) ||
    !s.years.every((y) => nums(y.grades, 20)) ||
    !Array.isArray(s.annual) ||
    !s.annual.every(
      (a) =>
        a.winner === -1 ||
        (valid(a.pick, schemes.length) &&
          valid(a.winner, schemes.length) &&
          a.votes.every((v) => valid(v.i, schemes.length))),
    ) ||
    !s.logs.every(
      (l) =>
        validLocalReport(l) &&
        entries(l.entries) &&
        Array.isArray(l.ledger) &&
        l.ledger.every((r) => Array.isArray(r) && Number.isFinite(r[1])) &&
        typeof l.journal === 'string',
    ) ||
    (m &&
      ((m.votes && !Array.isArray(m.votes)) ||
        ![-1, 1, 2, 3, 4].includes(m.stage) ||
        (m.unit === undefined
          ? !valid(m.id, schemes.length)
          : !valid(m.unit, 12) || !valid(m.pick, 2) || m.stage === 3)))
  )
    throw Error('存档中的县域数据不完整')
  initSociety(s)
  restoreLocal(s)
  initFinance(s)
  return s
}
